// Програма – тренировъчният план на играча според поста му.
// Играчът избира ден, вписва килограмите за всяка серия и записва тренировката.
// Данните (история, тегло, следени упражнения, седмица) се пазят в хранилище:
// Firebase (синхронизирано между устройствата) или само на устройството (js/backend-local.js).
(function () {
  'use strict';

  const app = document.getElementById('app');
  const POSITIONS = window.POSITIONS || {};
  const PROGRAMS = window.PROGRAMS || {};
  const PLAYERS = window.PLAYERS || [];
  const WEEKS = { 1: 'Седм. 1', 2: 'Седм. 2', 3: 'Седм. 3', 4: 'Разтов.' };
  const WEEK_NAMES = { 1: 'Седмица 1', 2: 'Седмица 2', 3: 'Седмица 3', 4: 'Разтоварваща седмица' };

  let backend = null;
  let player = null;

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  const normUser = (u) => String(u || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const clone = (o) => JSON.parse(JSON.stringify(o));

  function isoOf(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  const todayISO = () => isoOf(new Date());

  function fmtDate(iso) {
    if (iso === todayISO()) return 'днес';
    const y = new Date();
    y.setDate(y.getDate() - 1);
    if (iso === isoOf(y)) return 'вчера';
    const [yy, mm, dd] = iso.split('-');
    return dd + '.' + mm + (String(new Date().getFullYear()) === yy ? '' : '.' + yy);
  }
  const shortDate = (iso) => iso.slice(8, 10) + '.' + iso.slice(5, 7);

  // Number of sets from text like "4 x 4-5" or "2 x 30 sec/leg"; 1 if there is none.
  function setCount(text) {
    const m = String(text || '').match(/(\d+)\s*[x×х]/i);
    return m ? Math.min(Math.max(Number(m[1]), 1), 10) : 1;
  }

  const cleanKg = (v) => String(v || '').trim().replace(',', '.');
  const fmtKg = (kg) => String(Math.round(Number(kg) * 100) / 100).replace('.', ',');
  const fmtKgText = (kg) => String(kg).replace('.', ',');
  function fmtDiff(d) {
    const r = Math.round(d * 100) / 100;
    if (r > 0) return '+' + fmtKg(r);
    if (r < 0) return '−' + fmtKg(-r);
    return '0';
  }

  // All exercises of a day, flattened; key is the exercise name (stable while the name stays).
  function dayExercises(day) {
    const list = [];
    (day.parts || []).forEach((part) => (part.items || []).forEach((it) => list.push({ key: it.name, item: it, part: part.title })));
    return list;
  }

  function topKg(sets) {
    const nums = (sets || []).map((s) => parseFloat(s.kg)).filter((n) => n > 0);
    return nums.length ? Math.max(...nums) : 0;
  }

  const shortName = (name) => name.replace(/\s*\([^)]*\)/g, '').trim() || name;

  function toast(text) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('show'), 10);
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, 2800);
  }

  // ---------- data from the backend ----------
  const D = () => backend.data;
  const sessions = () => D().sessions || [];
  const state = () => D().state || {};
  const currentWeek = () => state().week || 1;
  const currentCycle = () => state().cycle || 1;

  // Sets of an exercise from the most recent saved session of that day.
  function lastSets(dayIndex, key) {
    const log = sessions();
    for (let i = log.length - 1; i >= 0; i--) {
      const s = log[i];
      if (s.day !== dayIndex) continue;
      const ex = (s.ex || []).find((e) => e.key === key);
      if (ex && ex.sets.some((x) => x.kg || x.done)) return { date: s.date, week: s.week, sets: ex.sets };
    }
    return null;
  }

  // Heaviest set per session for one exercise, oldest first.
  function exerciseHistory(dayIndex, key) {
    return sessions()
      .filter((s) => s.day === dayIndex)
      .map((s) => ({ date: s.date, week: s.week, top: topKg(((s.ex || []).find((e) => e.key === key) || {}).sets) }))
      .filter((e) => e.top > 0);
  }

  // Latest heaviest set vs the one before it; deload weeks are left out.
  function exerciseTrend(dayIndex, key) {
    const hist = exerciseHistory(dayIndex, key).filter((e) => e.week !== 4);
    if (!hist.length) return { kind: 'none', hist };
    const last = hist[hist.length - 1];
    if (hist.length === 1) return { kind: 'one', last, hist };
    const prev = hist[hist.length - 2];
    const diff = last.top - prev.top;
    return { kind: diff > 0 ? 'up' : diff < 0 ? 'down' : 'same', last, prev, diff, hist };
  }

  function suggestedDay(program) {
    const n = program.days.length;
    const done = state().doneDays || [];
    const log = sessions();
    const last = log[log.length - 1];
    const start = last ? (last.day + 1) % n : 0;
    for (let i = 0; i < n; i++) {
      const d = (start + i) % n;
      if (!done.includes(d)) return d;
    }
    return start;
  }

  // Week/cycle after saving a session: when every day of the week is done, the next week
  // starts; after the deload week a new cycle starts at week 1.
  function advanceState(st, session, nDays) {
    let week = st.week || 1;
    let cycle = st.cycle || 1;
    let done = (st.doneDays || []).slice();
    let notice = !!st.newCycleNotice;
    let advanced = null;
    if (session.week !== week) {
      week = session.week;
      done = [];
    }
    if (notice && week === 1) notice = false;
    if (!done.includes(session.day)) done.push(session.day);
    if (done.length >= nDays) {
      if (week === 4) {
        week = 1;
        cycle += 1;
        notice = true;
        advanced = 'cycle';
      } else {
        week += 1;
        advanced = 'week';
      }
      done = [];
    }
    return { patch: { week, cycle, doneDays: done, newCycleNotice: notice }, advanced };
  }

  // ---------- navigation ----------
  // "Назад" goes back in history when the screen was opened from inside the app,
  // so the phone's own back button/gesture keeps working as expected.
  let navigated = false;
  function goHome() {
    if (navigated && location.hash) history.back();
    else if (location.hash) location.replace('#');
    else render();
  }
  document.addEventListener('click', (ev) => {
    const back = ev.target.closest('[data-back]');
    if (!back) return;
    ev.preventDefault();
    goHome();
  });

  // ---------- login ----------
  function renderLogin(error) {
    app.innerHTML = `
      <section class="login">
        <img class="logo" src="icons/icon-192.png" alt="">
        <h1>Програма</h1>
        <p class="muted">Влез, за да видиш тренировката си.</p>
        <form id="loginForm" autocomplete="on" novalidate>
          <label>Потребителско име
            <input id="user" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required>
          </label>
          <label>ПИН код
            <input id="pin" name="password" type="password" inputmode="numeric" autocomplete="current-password" required>
          </label>
          ${error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}
          <button class="primary" type="submit" id="loginBtn">Вход</button>
        </form>
      </section>`;
    const form = document.getElementById('loginForm');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = normUser(form.user.value);
      const pin = form.pin.value.trim();
      if (!user || !pin) return renderLogin('Попълни име и ПИН.');
      if (!/^[a-z0-9._-]+$/.test(user)) return renderLogin('Потребителското име е с латински букви, цифри, точка или тире.');
      if (pin.length < 6) return renderLogin('ПИН кодът е поне 6 цифри.');
      const btn = document.getElementById('loginBtn');
      btn.disabled = true;
      btn.textContent = 'Влизане…';
      try {
        player = await backend.signIn(user, pin);
      } catch (err) {
        const code = (err && err.code) || 'unknown';
        return renderLogin({
          bad: 'Грешно име или ПИН.',
          network: 'Няма връзка с интернет. Първото влизане изисква интернет.',
          many: 'Твърде много опити. Опитай пак след малко.',
          noplayer: 'Профилът не е в списъка с играчи (data/players.js).',
          disabled: 'Профилът е спрян.',
        }[code] || 'Грешка при влизане (' + code + ').');
      }
      location.hash = '';
      render();
    });
  }

  // ---------- home ----------
  function syncBadge() {
    const st = backend.status();
    const text = { synced: 'Синхронизирано', pending: 'Синхронизиране…', offline: 'Без връзка – ще се синхронизира', local: 'Само на това устройство' }[st];
    return `<div class="sync sync-${st}" id="sync"><span class="dot" aria-hidden="true"></span>${esc(text)}</div>`;
  }

  function header() {
    return `
      <header class="top">
        <div>
          <div class="hello">Здравей, ${esc(player.name.split(' ')[0])}</div>
          <div class="chip">${esc(POSITIONS[player.position] || player.position)}</div>
          ${syncBadge()}
        </div>
        <button class="ghost" id="logout">Изход</button>
      </header>`;
  }

  function bindLogout() {
    document.getElementById('logout').addEventListener('click', async () => {
      if (!confirm('Изход от профила?')) return;
      await backend.signOut();
      player = null;
      location.hash = '';
      render();
    });
  }

  function ringSvg(ratio) {
    const r = 30;
    const c = 2 * Math.PI * r;
    const len = Math.min(Math.max(ratio, 0), 1) * c;
    return `
      <svg class="ring" viewBox="0 0 72 72" aria-hidden="true">
        <circle class="ring-track" cx="36" cy="36" r="${r}"></circle>
        ${len > 0 ? `<circle class="ring-fill" cx="36" cy="36" r="${r}" stroke-dasharray="${len.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 36 36)"></circle>` : ''}
      </svg>`;
  }

  function trackedList(program) {
    return (state().tracked || [])
      .map((key) => {
        const i = key.indexOf('|');
        const d = Number(key.slice(0, i));
        const name = key.slice(i + 1);
        const day = program.days[d];
        const ex = day && dayExercises(day).find((e) => e.key === name);
        return ex ? { key, day: d, dayTitle: day.title, name } : null;
      })
      .filter(Boolean);
  }

  let openRing = null;

  function ringsHtml(program) {
    const list = trackedList(program);
    const cards = list.map((t) => {
      const tr = exerciseTrend(t.day, t.name);
      let ratio = 0;
      let center = '–';
      let line = 'още няма кг';
      let verdict = '';
      if (tr.kind === 'one') {
        center = fmtKg(tr.last.top);
        line = fmtKg(tr.last.top) + ' кг';
        verdict = 'нужна е още 1 тренировка';
      } else if (tr.kind !== 'none') {
        ratio = tr.kind === 'down' ? tr.last.top / tr.prev.top : 1;
        center = tr.kind === 'same' ? '=' : fmtDiff(tr.diff);
        line = fmtKg(tr.prev.top) + ' → ' + fmtKg(tr.last.top) + ' кг';
        verdict = { up: '▲ ръст', down: '▼ спад', same: '= без промяна' }[tr.kind];
      }
      const label = shortName(t.name);
      return `
        <div class="ring-card trend-${tr.kind}${openRing === t.key ? ' open' : ''}">
          <button class="ring-main" data-ring="${esc(t.key)}" aria-expanded="${openRing === t.key}"
            aria-label="${esc(label)}, ${esc(t.dayTitle)}: ${esc(line)}${verdict ? ', ' + esc(verdict) : ''}">
            <span class="ring-wrap">${ringSvg(ratio)}<span class="ring-value">${esc(center)}</span></span>
            <span class="ring-label">${esc(label)}</span>
            <span class="ring-sub">${esc(t.dayTitle)}</span>
            <span class="ring-sub strong">${esc(line)}</span>
            ${verdict ? `<span class="ring-sub">${esc(verdict)}</span>` : ''}
          </button>
          <button class="ring-remove" data-untrack="${esc(t.key)}" aria-label="Спри да следиш ${esc(label)}">×</button>
        </div>`;
    }).join('');

    const open = list.find((t) => t.key === openRing);
    let details = '';
    if (open) {
      const hist = exerciseHistory(open.day, open.name).slice(-8).reverse();
      details = `
        <div class="group-details">
          <h3>${esc(open.name)} <span class="muted">· ${esc(open.dayTitle)}</span></h3>
          ${hist.length ? `<ul>${hist.map((h) => `
            <li><span>${esc(fmtDate(h.date))}${h.week ? ' · ' + esc(WEEKS[h.week] || '') : ''}</span><span class="gd-val">${esc(fmtKg(h.top))} кг</span></li>`).join('')}</ul>`
            : '<p class="muted">Още няма записани килограми за това упражнение.</p>'}
        </div>`;
    }

    return `
      <h2>Прогрес</h2>
      <div class="rings">
        ${cards}
        <a class="ring-card ring-add" href="#track">
          <span class="plus" aria-hidden="true">+</span>
          <span class="ring-label">${list.length ? 'Добави' : 'Добави упражнение'}</span>
        </a>
      </div>
      <p class="rings-help muted">${list.length
        ? 'Сравнява най-тежката серия от последната тренировка с предишната (без разтоварващата седмица). Докосни кръг за историята, × спира следенето.'
        : 'Натисни + и избери упражненията, чийто прогрес искаш да следиш.'}</p>
      ${details}`;
  }

  // Body weight: latest value, change from the previous and the first entry, and a line chart.
  function weightPoints() {
    return sessions().filter((s) => Number(s.bodyWeight) > 0).map((s) => ({ date: s.date, w: Number(s.bodyWeight) }));
  }

  function weightHtml() {
    const pts = weightPoints();
    if (!pts.length) {
      return `<h2>Моето тегло</h2>
        <div class="weight-card"><p class="muted">Ще се появи след първата тренировка, в която впишеш теглото си (в края на тренировката).</p></div>`;
    }
    const last = pts[pts.length - 1];
    const prev = pts[pts.length - 2];
    const first = pts[0];
    const delta = (a, b, what) => {
      const d = a - b;
      const r = Math.round(d * 10) / 10;
      const arrow = r > 0 ? '▲' : r < 0 ? '▼' : '=';
      return `<span class="wdelta">${arrow} ${esc(fmtDiff(r))} кг <span class="muted">${esc(what)}</span></span>`;
    };
    return `<h2>Моето тегло</h2>
      <div class="weight-card">
        <div class="weight-now"><b>${esc(fmtKg(last.w))} кг</b> <span class="muted">${esc(fmtDate(last.date))}</span></div>
        <div class="weight-deltas">
          ${prev ? delta(last.w, prev.w, 'от предишното') : '<span class="muted">Първо записано тегло</span>'}
          ${pts.length > 2 ? delta(last.w, first.w, 'от ' + shortDate(first.date)) : ''}
        </div>
        ${weightChartPoints(pts).length >= 2 ? weightChart(weightChartPoints(pts).slice(-30)) : ''}
      </div>`;
  }

  // One point per day for the chart: the last weight written that day.
  function weightChartPoints(pts) {
    const byDate = new Map();
    pts.forEach((p) => byDate.set(p.date, p));
    return Array.from(byDate.values());
  }

  function weightChart(pts) {
    const W = 320;
    const H = 120;
    const L = 38;
    const R = 10;
    const T = 12;
    const B = 22;
    const ts = pts.map((p) => Date.parse(p.date));
    const t0 = Math.min(...ts);
    const t1 = Math.max(...ts);
    let lo = Math.min(...pts.map((p) => p.w));
    let hi = Math.max(...pts.map((p) => p.w));
    if (hi - lo < 1) { lo -= 0.5; hi += 0.5; }
    const x = (t) => (t1 === t0 ? (L + W - R) / 2 : L + ((t - t0) / (t1 - t0)) * (W - L - R));
    const y = (w) => T + (1 - (w - lo) / (hi - lo)) * (H - T - B);
    const xy = pts.map((p, i) => [x(ts[i]), y(p.w)]);
    const path = xy.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const lastP = xy[xy.length - 1];
    return `
      <div class="wchart" data-points='${esc(JSON.stringify(pts.map((p, i) => ({ d: p.date, w: p.w, x: xy[i][0], y: xy[i][1] }))))}'>
        <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Тегло от ${esc(shortDate(pts[0].date))} до ${esc(shortDate(pts[pts.length - 1].date))}: от ${esc(fmtKg(pts[0].w))} до ${esc(fmtKg(pts[pts.length - 1].w))} кг">
          <line class="grid" x1="${L}" x2="${W - R}" y1="${y(hi).toFixed(1)}" y2="${y(hi).toFixed(1)}"></line>
          <line class="grid" x1="${L}" x2="${W - R}" y1="${y(lo).toFixed(1)}" y2="${y(lo).toFixed(1)}"></line>
          <text class="axis" x="${L - 6}" y="${(y(hi) + 4).toFixed(1)}" text-anchor="end">${esc(fmtKg(Math.round(hi * 10) / 10))}</text>
          <text class="axis" x="${L - 6}" y="${(y(lo) + 4).toFixed(1)}" text-anchor="end">${esc(fmtKg(Math.round(lo * 10) / 10))}</text>
          <text class="axis" x="${L}" y="${H - 6}" text-anchor="start">${esc(shortDate(pts[0].date))}</text>
          <text class="axis" x="${W - R}" y="${H - 6}" text-anchor="end">${esc(shortDate(pts[pts.length - 1].date))}</text>
          <path class="wline" d="${path}"></path>
          <circle class="wdot" cx="${lastP[0].toFixed(1)}" cy="${lastP[1].toFixed(1)}" r="4"></circle>
          <line class="wcross" x1="0" x2="0" y1="${T}" y2="${H - B}" style="display:none"></line>
          <circle class="wdot wpick" r="5" style="display:none"></circle>
          <rect class="whit" x="0" y="0" width="${W}" height="${H}"></rect>
        </svg>
        <div class="wreadout muted" aria-live="polite">Докосни графиката, за да видиш стойност.</div>
      </div>`;
  }

  function bindWeightChart() {
    const box = app.querySelector('.wchart');
    if (!box) return;
    const pts = JSON.parse(box.dataset.points);
    const svg = box.querySelector('svg');
    const cross = box.querySelector('.wcross');
    const pick = box.querySelector('.wpick');
    const out = box.querySelector('.wreadout');
    const show = (ev) => {
      const r = svg.getBoundingClientRect();
      const vx = ((ev.clientX - r.left) / r.width) * 320;
      let best = pts[0];
      pts.forEach((p) => { if (Math.abs(p.x - vx) < Math.abs(best.x - vx)) best = p; });
      cross.setAttribute('x1', best.x);
      cross.setAttribute('x2', best.x);
      cross.style.display = '';
      pick.setAttribute('cx', best.x);
      pick.setAttribute('cy', best.y);
      pick.style.display = '';
      out.textContent = fmtDate(best.d) + ' · ' + fmtKg(best.w) + ' кг';
    };
    svg.addEventListener('pointerdown', show);
    svg.addEventListener('pointermove', (ev) => { if (ev.pointerType === 'mouse' || ev.buttons) show(ev); });
  }

  function cycleHtml(program) {
    const st = state();
    const done = (st.doneDays || []).length;
    return `
      <p class="cycle"><b>Цикъл ${currentCycle()}</b> · ${esc(WEEK_NAMES[currentWeek()])} · направени ${done}/${program.days.length} дни</p>
      ${st.newCycleNotice ? '<p class="notice good">Нов цикъл! Добави 2,5–5 кг към тежестите спрямо миналия цикъл.</p>' : ''}`;
  }

  function renderHome(program) {
    const log = sessions();
    const drafts = D().drafts || {};
    const suggested = suggestedDay(program);
    const doneDays = state().doneDays || [];

    const cards = program.days.map((day, i) => {
      const exs = dayExercises(day);
      const draft = drafts[i];
      const lastDone = [...log].reverse().find((l) => l.day === i);
      const meta = [exs.length + ' упражнения'];
      if (lastDone) meta.push('последно: ' + fmtDate(lastDone.date));
      let progress = '';
      if (draft && draft.ex) {
        let total = 0;
        let done = 0;
        exs.forEach((e) => {
          const sets = draft.ex[e.key] || [];
          total += sets.length || setCount(e.item.sets);
          done += sets.filter((s) => s.done).length;
        });
        progress = `<div class="bar"><span style="width:${total ? Math.round((done / total) * 100) : 0}%"></span></div>
          <div class="card-meta">Започнат: ${done}/${total} серии</div>`;
      }
      return `
        <a class="card ${i === suggested ? 'suggested' : ''}" href="#den-${i + 1}">
          <div class="card-head">
            <span class="card-title">${esc(day.title || 'Ден ' + (i + 1))}</span>
            ${i === suggested ? '<span class="badge">Следващ</span>' : doneDays.includes(i) ? '<span class="badge done">✓ тази седмица</span>' : ''}
          </div>
          ${day.focus ? `<div class="card-focus">${esc(day.focus)}</div>` : ''}
          <div class="card-meta">${esc(meta.join(' · '))}</div>
          ${progress}
        </a>`;
    }).join('');

    app.innerHTML = header() + `
      ${program.sample ? '<p class="notice">Това е примерна програма – скоро ще бъде заменена с истинската.</p>' : ''}
      ${cycleHtml(program)}
      <div id="rings">${ringsHtml(program)}</div>
      ${weightHtml()}
      <h2>Избери тренировка за днес</h2>
      <nav class="cards">${cards}</nav>
      <nav class="links">
        ${program.info && program.info.length ? '<a class="link-row" href="#info"><span>Как да тренирам</span><span class="muted">›</span></a>' : ''}
        <a class="link-row" href="#history"><span>История и килограми</span><span class="muted">${log.length ? log.length + ' ›' : '›'}</span></a>
      </nav>`;
    bindLogout();
    bindWeightChart();
    document.getElementById('rings').addEventListener('click', (ev) => {
      const rm = ev.target.closest('[data-untrack]');
      if (rm) {
        const key = rm.dataset.untrack;
        backend.setState({ tracked: (state().tracked || []).filter((k) => k !== key) });
        if (openRing === key) openRing = null;
        document.getElementById('rings').innerHTML = ringsHtml(program);
        return;
      }
      const b = ev.target.closest('[data-ring]');
      if (!b) return;
      openRing = openRing === b.dataset.ring ? null : b.dataset.ring;
      document.getElementById('rings').innerHTML = ringsHtml(program);
    });
  }

  // ---------- choose exercises to track ----------
  function renderTrack(program) {
    const tracked = new Set(state().tracked || []);
    app.innerHTML = `
      <header class="top"><a class="ghost back" href="#" data-back>‹ Назад</a></header>
      <h1 class="day-title">Следени упражнения</h1>
      <p class="muted day-focus">Избери на кои упражнения да се вижда прогресът на началния екран.</p>
      ${program.days.map((day, d) => `
        <section class="part">
          <h3>${esc(day.title)} <span class="muted">· ${esc(day.focus || '')}</span></h3>
          <ul class="pick-list">
            ${dayExercises(day).map((e) => {
              const key = d + '|' + e.key;
              const on = tracked.has(key);
              return `
                <li><button class="pick ${on ? 'on' : ''}" role="checkbox" aria-checked="${on}" data-key="${esc(key)}">
                  <span class="box" aria-hidden="true"></span>
                  <span class="pick-name">${esc(e.item.name)}<span class="muted"> · ${esc(e.item.sets || '')}</span></span>
                </button></li>`;
            }).join('')}
          </ul>
        </section>`).join('')}
      <div class="actions"><button class="primary" data-back>Готово</button></div>`;
    app.querySelectorAll('.pick').forEach((b) => b.addEventListener('click', () => {
      const key = b.dataset.key;
      const list = (state().tracked || []).slice();
      const i = list.indexOf(key);
      if (i >= 0) list.splice(i, 1);
      else list.push(key);
      backend.setState({ tracked: list });
      const on = i < 0;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', String(on));
    }));
  }

  // ---------- info ----------
  function renderInfo(program) {
    app.innerHTML = `
      <header class="top"><a class="ghost back" href="#" data-back>‹ Назад</a></header>
      <h1 class="day-title">Как да тренирам</h1>
      ${program.title ? `<p class="muted day-focus">${esc(program.title)}</p>` : ''}
      <div class="info">
        ${(program.info || []).map((it) => `<section class="info-item"><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></section>`).join('')}
      </div>`;
  }

  // ---------- day ----------
  function renderDay(program, index) {
    const day = program.days[index];
    if (!day) {
      location.hash = '';
      return;
    }
    const exs = dayExercises(day);
    const stored = (D().drafts || {})[index];
    const draft = stored ? clone(stored) : { week: currentWeek(), ex: {} };
    if (!draft.ex) draft.ex = {};
    exs.forEach((e) => {
      if (!draft.ex[e.key]) draft.ex[e.key] = Array.from({ length: setCount(e.item.sets) }, () => ({ kg: '', done: false }));
    });
    const prev = {};
    exs.forEach((e) => { prev[e.key] = lastSets(index, e.key); });
    const weights = weightPoints();
    const lastWeight = weights.length ? weights[weights.length - 1].w : null;

    // Nothing is stored until the player changes something.
    const save = () => backend.setDraft(index, clone(draft));

    const exCard = (e, n) => {
      const it = e.item;
      const sets = draft.ex[e.key];
      const p = prev[e.key];
      const chips = [
        it.sets ? `<span class="tag strong">${esc(it.sets)}</span>` : '',
        it.rpe ? `<span class="tag">RPE ${esc(it.rpe)}</span>` : '',
        it.rest ? `<span class="tag">Почивка ${esc(it.rest)}</span>` : '',
      ].join('');
      const prevText = p
        ? 'Последно (' + fmtDate(p.date) + '): ' + p.sets.map((s) => (s.kg ? fmtKgText(s.kg) : '–')).join(' · ') + ' кг'
        : '';
      return `
        <article class="ex" data-key="${esc(e.key)}" data-n="${n}">
          <h4 class="ex-name">${esc(it.name)}</h4>
          <div class="tags">${chips}</div>
          ${it.note ? `<p class="ex-note">${esc(it.note)}</p>` : ''}
          ${prevText ? `<p class="ex-prev">${esc(prevText)}</p>` : ''}
          <ol class="sets">
            ${sets.map((s, si) => {
              const ph = p && p.sets[si] && p.sets[si].kg ? fmtKgText(p.sets[si].kg) : '';
              return `
                <li class="set ${s.done ? 'done' : ''}">
                  <span class="set-no">Серия ${si + 1}</span>
                  <label class="kg">
                    <input class="kg-input" data-si="${si}" type="text" inputmode="decimal" autocomplete="off" value="${esc(s.kg ? fmtKgText(s.kg) : '')}" placeholder="${esc(ph)}" aria-label="${esc(it.name)}, серия ${si + 1}, килограми">
                    <span>кг</span>
                  </label>
                  <button class="set-done" data-si="${si}" role="checkbox" aria-checked="${s.done}" aria-label="Серия ${si + 1} направена"><span class="box" aria-hidden="true"></span></button>
                </li>`;
            }).join('')}
          </ol>
          <div class="set-tools">
            <button class="ghost small" data-act="del">− серия</button>
            <button class="ghost small" data-act="add">+ серия</button>
          </div>
        </article>`;
    };

    let n = 0;
    const partsHtml = (day.parts || []).map((part) => `
      <section class="part">
        <h3>${esc(part.title)}</h3>
        ${(part.items || []).map(() => exCard(exs[n], n++)).join('')}
      </section>`).join('');

    app.innerHTML = `
      <header class="top"><a class="ghost back" href="#" data-back>‹ Назад</a></header>
      <h1 class="day-title">${esc(day.title)}</h1>
      ${day.focus ? `<p class="muted day-focus">${esc(day.focus)}</p>` : ''}
      <div class="weeks" role="radiogroup" aria-label="Седмица от цикъла">
        ${Object.keys(WEEKS).map((w) => `<button role="radio" aria-checked="${Number(w) === draft.week}" data-week="${w}">${WEEKS[w]}</button>`).join('')}
      </div>
      <p class="week-hint muted" id="weekHint"></p>
      <div class="progress"><div class="bar"><span id="barFill"></span></div><span id="count"></span></div>
      ${day.warmup ? `<section class="warmup"><h3>Загрявка</h3><p>${esc(day.warmup)}</p></section>` : ''}
      ${partsHtml}
      <section class="bodyweight">
        <h3>Моето тегло</h3>
        <label class="kg">
          <input id="bw" type="text" inputmode="decimal" autocomplete="off" value="${esc(draft.bodyWeight ? fmtKgText(draft.bodyWeight) : '')}" placeholder="${esc(lastWeight ? fmtKg(lastWeight) : '')}" aria-label="Моето тегло в килограми">
          <span>кг</span>
        </label>
        <p class="muted small-text">По желание. Впиши теглото си днес, за да следиш дали качваш или сваляш.</p>
      </section>
      <div class="actions">
        <button class="primary" id="finish">Готово – запази тренировката</button>
        <button class="ghost" id="reset">Изчисти въведеното</button>
      </div>`;

    const update = () => {
      let total = 0;
      let done = 0;
      exs.forEach((e) => {
        total += draft.ex[e.key].length;
        done += draft.ex[e.key].filter((s) => s.done).length;
      });
      document.getElementById('barFill').style.width = (total ? Math.round((done / total) * 100) : 0) + '%';
      document.getElementById('count').textContent = done + '/' + total + ' серии';
      document.getElementById('weekHint').textContent = draft.week === 4
        ? 'Разтоварваща седмица: същите упражнения, ~60% от тежестта, 2 серии по-малко, RPE около 6.'
        : '';
    };
    update();

    app.querySelector('.weeks').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-week]');
      if (!b) return;
      draft.week = Number(b.dataset.week);
      app.querySelectorAll('[data-week]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      save();
      update();
    });

    document.getElementById('bw').addEventListener('input', (ev) => {
      draft.bodyWeight = cleanKg(ev.target.value);
      save();
    });

    app.addEventListener('input', onInput);
    app.addEventListener('click', onClick);

    function exOf(el) {
      const card = el.closest('.ex');
      return card ? { card, e: exs[Number(card.dataset.n)] } : null;
    }

    function onInput(ev) {
      if (!ev.target.classList.contains('kg-input')) return;
      const { e } = exOf(ev.target);
      draft.ex[e.key][Number(ev.target.dataset.si)].kg = cleanKg(ev.target.value);
      save();
    }

    function onClick(ev) {
      const t = ev.target.closest('.set-done, [data-act]');
      if (!t || !app.contains(t)) return;
      const { card, e } = exOf(t);
      const sets = draft.ex[e.key];
      if (t.classList.contains('set-done')) {
        const si = Number(t.dataset.si);
        const s = sets[si];
        s.done = !s.done;
        const input = card.querySelector(`.kg-input[data-si="${si}"]`);
        if (s.done && !s.kg && input.placeholder) {
          s.kg = cleanKg(input.placeholder);
          input.value = input.placeholder;
        }
        t.setAttribute('aria-checked', String(s.done));
        t.closest('.set').classList.toggle('done', s.done);
      } else if (t.dataset.act === 'add') {
        if (sets.length >= 10) return;
        const lastKg = sets.map((s) => s.kg).filter(Boolean).pop() || '';
        sets.push({ kg: lastKg, done: false });
        card.outerHTML = exCard(e, Number(card.dataset.n));
      } else if (t.dataset.act === 'del') {
        if (sets.length <= 1) return;
        sets.pop();
        card.outerHTML = exCard(e, Number(card.dataset.n));
      }
      save();
      update();
    }

    document.getElementById('reset').addEventListener('click', () => {
      if (!confirm('Да изчистя всички килограми и отметки за този ден?')) return;
      backend.setDraft(index, null);
      cleanup();
      renderDay(program, index);
    });

    document.getElementById('finish').addEventListener('click', () => {
      const ex = exs
        .map((e) => ({ key: e.key, name: e.item.name, sets: draft.ex[e.key].map((s) => ({ kg: s.kg, done: s.done })) }))
        .filter((x) => x.sets.some((s) => s.kg || s.done));
      const allDone = exs.every((e) => draft.ex[e.key].every((s) => s.done));
      if (!ex.length) {
        if (!confirm('Нищо не е въведено. Да отбележа деня като направен без килограми?')) return;
      } else if (!allDone && !confirm('Не всички серии са отметнати. Да запазя тренировката така?')) {
        return;
      }
      const session = { id: Date.now(), day: index, title: day.title, date: todayISO(), week: draft.week, cycle: currentCycle(), ex };
      const bw = parseFloat(cleanKg(draft.bodyWeight));
      if (bw > 0) session.bodyWeight = bw;
      const { patch, advanced } = advanceState(state(), session, program.days.length);
      backend.addSession(session, patch);
      cleanup();
      goHome();
      if (advanced === 'cycle') toast('Цикълът е завършен! Следва Седмица 1 – добави 2,5–5 кг.');
      else if (advanced === 'week') toast('Браво! Седмицата е завършена – следва ' + WEEK_NAMES[patch.week] + '.');
      else toast('Браво! ' + day.title + ' е запазен.');
    });

    // The listeners sit on #app, so they are removed when leaving the day screen.
    function cleanup() {
      app.removeEventListener('input', onInput);
      app.removeEventListener('click', onClick);
    }
    window.addEventListener('hashchange', cleanup, { once: true });
  }

  // ---------- history ----------
  function renderHistory(program) {
    const log = sessions();
    const list = log.slice().reverse().map((s) => `
      <article class="session">
        <div class="session-head">
          <span><b>${esc(s.title)}</b> · ${esc(fmtDate(s.date))}${s.week ? ' · ' + (s.cycle ? 'Ц' + esc(s.cycle) + ' ' : '') + esc(WEEKS[s.week] || '') : ''}</span>
          <button class="ghost small" data-del="${esc(s.id)}" aria-label="Изтрий записа">Изтрий</button>
        </div>
        ${s.bodyWeight ? `<p class="session-bw">Моето тегло: <b>${esc(fmtKg(s.bodyWeight))} кг</b></p>` : ''}
        ${s.ex && s.ex.length ? `<ul>${s.ex.map((e) => `
          <li><span>${esc(e.name)}</span><span class="kgs">${esc(e.sets.map((x) => (x.kg ? fmtKgText(x.kg) : x.done ? '✓' : '–')).join(' · '))}${e.sets.some((x) => x.kg) ? ' кг' : ''}</span></li>`).join('')}</ul>`
          : '<p class="muted">Без въведени килограми.</p>'}
      </article>`).join('');

    const where = backend.kind === 'firebase'
      ? 'Историята е синхронизирана между всичките ти устройства. Копието е допълнителна защита.'
      : 'Данните се пазят само на това устройство. Свали си копие от време на време.';

    app.innerHTML = `
      <header class="top"><a class="ghost back" href="#" data-back>‹ Назад</a></header>
      <h1 class="day-title">История</h1>
      <p class="muted day-focus">${esc(where)}</p>
      <div class="backup">
        <button class="ghost outline" id="export">Свали копие</button>
        <label class="ghost outline">Възстанови от копие<input type="file" id="import" accept=".json,application/json" hidden></label>
      </div>
      ${list || '<p class="muted">Още няма запазени тренировки.</p>'}`;

    app.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
      if (!confirm('Да изтрия този запис?')) return;
      backend.deleteSession(b.dataset.del);
      renderHistory(program);
    }));

    document.getElementById('export').addEventListener('click', () => {
      const user = normUser(player.user);
      const payload = JSON.stringify({
        app: 'programa',
        version: 2,
        user,
        exported: new Date().toISOString(),
        sessions: sessions(),
        state: { tracked: state().tracked || [] },
      }, null, 1);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
      a.download = 'programa-' + user.replace(/[^a-z0-9]+/gi, '_') + '-' + todayISO() + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
    });

    document.getElementById('import').addEventListener('change', async (ev) => {
      const file = ev.target.files[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        const list = Array.isArray(data.sessions) ? data.sessions : data.log; // version 1 files had "log"
        if (data.app !== 'programa' || !Array.isArray(list)) throw new Error('bad');
        const tracked = Array.from(new Set((state().tracked || []).concat((data.state && data.state.tracked) || [])));
        const added = backend.importData(list, { tracked });
        toast('Възстановени: ' + added + ' записа');
        renderHistory(program);
      } catch (e) {
        alert('Файлът не е копие от това приложение.');
      }
    });
  }

  // ---------- router ----------
  function render(keepScroll) {
    if (!backend) return;
    if (!player) return renderLogin();
    const program = PROGRAMS[player.position];
    if (!program || !program.days || !program.days.length) {
      app.innerHTML = header() + `
        <section class="empty"><p>Все още няма програма за поста ти.</p><p class="muted">Ще се появи тук, щом бъде добавена.</p></section>`;
      bindLogout();
      return;
    }
    const y = window.scrollY;
    const h = location.hash;
    const m = h.match(/^#den-(\d+)$/);
    if (m) renderDay(program, Number(m[1]) - 1);
    else if (h === '#info') renderInfo(program);
    else if (h === '#history') renderHistory(program);
    else if (h === '#track') renderTrack(program);
    else renderHome(program);
    window.scrollTo(0, keepScroll ? y : 0);
  }

  // Changes that arrive from another device (or finish uploading) refresh the screen,
  // except the training screen, so typing is never interrupted.
  let remoteTimer = null;
  function onRemoteChange() {
    clearTimeout(remoteTimer);
    remoteTimer = setTimeout(() => {
      if (!player) return;
      const badge = document.getElementById('sync');
      if (/^#den-\d+$/.test(location.hash) || /^#(track|info)$/.test(location.hash)) return;
      if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        if (badge) badge.outerHTML = syncBadge();
        return;
      }
      render(true);
    }, 200);
  }

  window.addEventListener('hashchange', () => {
    navigated = true;
    render();
  });

  async function makeBackend() {
    if (window.FIREBASE_CONFIG) {
      const mod = await import(new URL('js/backend-firebase.js', document.baseURI).href);
      return mod.createFirebaseBackend(window.FIREBASE_CONFIG, PLAYERS);
    }
    return window.createLocalBackend(PLAYERS);
  }

  app.innerHTML = '<p class="loading muted">Зареждане…</p>';
  window.programaReady = (async () => {
    try {
      backend = await makeBackend();
    } catch (e) {
      app.innerHTML = '<section class="empty"><p>Приложението не можа да се зареди.</p><p class="muted">Провери интернет връзката и опитай пак. Първото отваряне изисква интернет.</p></section>';
      return;
    }
    player = await backend.init(onRemoteChange);
    render();
  })();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js');
  }
})();
