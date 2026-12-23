// Програма – тренировъчният план на играча според поста му.
// Играчът избира ден, вписва килограмите за всяка серия и записва тренировката.
// Всичко въведено (килограми, история) се пази само на неговия телефон.
(function () {
  'use strict';

  const app = document.getElementById('app');
  const POSITIONS = window.POSITIONS || {};
  const PROGRAMS = window.PROGRAMS || {};
  const PLAYERS = window.PLAYERS || [];
  const WEEKS = { 1: 'Седм. 1', 2: 'Седм. 2', 3: 'Седм. 3', 4: 'Разтов.' };

  // ---------- storage ----------
  const store = {
    get(key, fallback) {
      try {
        const v = localStorage.getItem(key);
        return v === null ? fallback : JSON.parse(v);
      } catch (e) {
        return fallback;
      }
    },
    set(key, value) {
      localStorage.setItem(key, JSON.stringify(value));
    },
    remove(key) {
      localStorage.removeItem(key);
    },
  };

  const SESSION_KEY = 'vp.session';
  const logKey = (user) => 'vp.log.' + user;
  const draftKey = (user, day) => 'vp.draft.' + user + '.' + day;
  const weekKey = (user) => 'vp.week.' + user;

  // ---------- helpers ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
  }

  function normUser(u) {
    return String(u || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  async function pinHash(user, pin) {
    const data = new TextEncoder().encode(normUser(user) + ':' + String(pin).trim());
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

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

  // Number of sets from text like "4 x 4-5" or "2 x 30 sec/leg"; 1 if there is none.
  function setCount(text) {
    const m = String(text || '').match(/(\d+)\s*[x×х]/i);
    return m ? Math.min(Math.max(Number(m[1]), 1), 10) : 1;
  }

  function cleanKg(v) {
    return String(v || '').trim().replace(',', '.');
  }

  function fmtKg(kg) {
    return String(kg).replace('.', ',');
  }

  // All exercises of a day, flattened, each with a key that is stable while the name stays.
  function dayExercises(day) {
    const list = [];
    (day.parts || []).forEach((part) => (part.items || []).forEach((it) => list.push({ key: it.name, item: it, part: part.title })));
    return list;
  }

  function currentPlayer() {
    const user = store.get(SESSION_KEY, null);
    return PLAYERS.find((p) => normUser(p.user) === user) || null;
  }

  function toast(text) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = text;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('show'), 10);
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 300);
    }, 2400);
  }

  // Sets of an exercise from the most recent saved session of that day.
  function lastSets(user, dayIndex, key) {
    const log = store.get(logKey(user), []);
    for (let i = log.length - 1; i >= 0; i--) {
      const s = log[i];
      if (s.day !== dayIndex) continue;
      const ex = (s.ex || []).find((e) => e.key === key);
      if (ex && ex.sets.some((x) => x.kg || x.done)) return { date: s.date, week: s.week, sets: ex.sets };
    }
    return null;
  }

  function weekStartISO() {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // Monday
    return isoOf(d);
  }

  function topKg(sets) {
    const nums = (sets || []).map((s) => parseFloat(s.kg)).filter((n) => n > 0);
    return nums.length ? Math.max(...nums) : 0;
  }

  // Progress per muscle group:
  //   planned/done – sets in the program for one week vs sets ticked since Monday
  //   pct          – average change of the heaviest set per exercise, first vs latest
  //                  session (deload weeks left out), over exercises logged at least twice
  function groupStats(user, program) {
    const groups = window.GROUPS || {};
    const log = store.get(logKey(user), []);
    const monday = weekStartISO();
    const stats = {};
    const byKey = {};
    program.days.forEach((day, d) => dayExercises(day).forEach((e) => {
      const g = e.item.group;
      if (!groups[g]) return;
      if (!stats[g]) stats[g] = { id: g, label: groups[g], planned: 0, done: 0, exercises: [] };
      stats[g].planned += setCount(e.item.sets);
      const ex = { name: e.item.name, day: d, dayTitle: day.title, key: e.key, planned: setCount(e.item.sets), done: 0, tops: [] };
      stats[g].exercises.push(ex);
      byKey[d + '|' + e.key] = { g, ex };
    }));
    log.forEach((s) => (s.ex || []).forEach((x) => {
      const hit = byKey[s.day + '|' + x.key];
      if (!hit) return;
      if (s.date >= monday) {
        const n = x.sets.filter((z) => z.done).length;
        hit.ex.done += n;
        stats[hit.g].done += n;
      }
      const top = topKg(x.sets);
      if (top && s.week !== 4) hit.ex.tops.push(top);
    }));
    return Object.keys(groups).filter((g) => stats[g]).map((g) => {
      const st = stats[g];
      const pcts = [];
      st.exercises.forEach((ex) => {
        if (ex.tops.length >= 2) {
          ex.first = ex.tops[0];
          ex.last = ex.tops[ex.tops.length - 1];
          pcts.push(((ex.last - ex.first) / ex.first) * 100);
        } else if (ex.tops.length === 1) {
          ex.first = ex.last = ex.tops[0];
        }
      });
      st.pct = pcts.length ? pcts.reduce((a, b) => a + b, 0) / pcts.length : null;
      return st;
    });
  }

  function fmtPct(p) {
    const r = Math.round(p);
    if (r > 0) return '▲ ' + r + '%';
    if (r < 0) return '▼ ' + Math.abs(r) + '%';
    return '= 0%';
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

  let openGroup = null;

  function progressHtml(stats) {
    if (!stats.length) return '';
    const rings = stats.map((st) => {
      const ratio = st.planned ? st.done / st.planned : 0;
      const pctText = st.pct === null ? 'кг: още няма' : fmtPct(st.pct) + ' кг';
      return `
        <button class="ring-card" data-group="${st.id}" aria-expanded="${openGroup === st.id}"
          aria-label="${esc(st.label)}: ${st.done} от ${st.planned} серии тази седмица, ${esc(pctText)}">
          <span class="ring-wrap">${ringSvg(ratio)}<span class="ring-value">${Math.round(ratio * 100)}%</span></span>
          <span class="ring-label">${esc(st.label)}</span>
          <span class="ring-sub">${st.done}/${st.planned} серии</span>
          <span class="ring-sub ${st.pct === null ? '' : 'strong'}">${esc(pctText)}</span>
        </button>`;
    }).join('');
    const open = stats.find((st) => st.id === openGroup);
    const details = open ? `
      <div class="group-details">
        <h3>${esc(open.label)}</h3>
        <ul>
          ${open.exercises.map((ex) => `
            <li>
              <span class="gd-name">${esc(ex.name)} <span class="muted">· ${esc(ex.dayTitle)}</span></span>
              <span class="gd-val">${ex.first ? (ex.first === ex.last ? fmtKg(ex.last) : fmtKg(ex.first) + ' → ' + fmtKg(ex.last)) + ' кг' : '–'}<br><span class="muted">${ex.done}/${ex.planned} серии</span></span>
            </li>`).join('')}
        </ul>
      </div>` : '';
    return `
      <h2>Прогрес тази седмица</h2>
      <div class="rings">${rings}</div>
      <p class="rings-help muted">Кръгът показва направените серии от седмичния план. ▲/▼ е промяната в килограмите от първата до последната тренировка. Докосни група за подробности.</p>
      ${details}`;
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
          <button class="primary" type="submit">Вход</button>
        </form>
      </section>`;
    const form = document.getElementById('loginForm');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const user = form.user.value;
      const pin = form.pin.value;
      if (!normUser(user) || !pin.trim()) return renderLogin('Попълни име и ПИН.');
      const player = PLAYERS.find((p) => normUser(p.user) === normUser(user));
      const hash = await pinHash(user, pin);
      if (!player || player.pin !== hash) return renderLogin('Грешно име или ПИН.');
      store.set(SESSION_KEY, normUser(player.user));
      location.hash = '';
      render();
    });
  }

  // ---------- home ----------
  function header(player) {
    return `
      <header class="top">
        <div>
          <div class="hello">Здравей, ${esc(player.name.split(' ')[0])}</div>
          <div class="chip">${esc(POSITIONS[player.position] || player.position)}</div>
        </div>
        <button class="ghost" id="logout">Изход</button>
      </header>`;
  }

  function bindLogout() {
    document.getElementById('logout').addEventListener('click', () => {
      if (!confirm('Изход от профила?')) return;
      store.remove(SESSION_KEY);
      location.hash = '';
      render();
    });
  }

  function renderHome(player, program) {
    const user = normUser(player.user);
    const log = store.get(logKey(user), []);
    const last = log[log.length - 1];
    const suggested = last ? (last.day + 1) % program.days.length : 0;

    const cards = program.days.map((day, i) => {
      const exs = dayExercises(day);
      const draft = store.get(draftKey(user, i), null);
      const lastDone = [...log].reverse().find((l) => l.day === i);
      const meta = [exs.length + ' упражнения'];
      if (lastDone) meta.push('последно: ' + fmtDate(lastDone.date));
      let progress = '';
      if (draft) {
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
            ${i === suggested ? '<span class="badge">Следващ</span>' : ''}
          </div>
          ${day.focus ? `<div class="card-focus">${esc(day.focus)}</div>` : ''}
          <div class="card-meta">${esc(meta.join(' · '))}</div>
          ${progress}
        </a>`;
    }).join('');

    app.innerHTML = header(player) + `
      ${program.sample ? '<p class="notice">Това е примерна програма – скоро ще бъде заменена с истинската.</p>' : ''}
      <div id="progress">${progressHtml(groupStats(user, program))}</div>
      <h2>Избери тренировка за днес</h2>
      <nav class="cards">${cards}</nav>
      <nav class="links">
        ${program.info && program.info.length ? '<a class="link-row" href="#info"><span>Как да тренирам</span><span class="muted">›</span></a>' : ''}
        <a class="link-row" href="#history"><span>История и килограми</span><span class="muted">${log.length ? log.length + ' ›' : '›'}</span></a>
      </nav>`;
    bindLogout();
    document.getElementById('progress').addEventListener('click', (ev) => {
      const b = ev.target.closest('[data-group]');
      if (!b) return;
      openGroup = openGroup === b.dataset.group ? null : b.dataset.group;
      document.getElementById('progress').innerHTML = progressHtml(groupStats(user, program));
    });
  }

  // ---------- info ----------
  function renderInfo(player, program) {
    app.innerHTML = `
      <header class="top"><a class="ghost back" href="#" data-back>‹ Назад</a></header>
      <h1 class="day-title">Как да тренирам</h1>
      ${program.title ? `<p class="muted day-focus">${esc(program.title)}</p>` : ''}
      <div class="info">
        ${(program.info || []).map((it) => `<section class="info-item"><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></section>`).join('')}
      </div>`;
  }

  // ---------- day ----------
  function renderDay(player, program, index) {
    const day = program.days[index];
    if (!day) {
      location.hash = '';
      return;
    }
    const user = normUser(player.user);
    const exs = dayExercises(day);
    const stored = store.get(draftKey(user, index), null);
    const draft = stored || { week: store.get(weekKey(user), 1), ex: {} };
    exs.forEach((e) => {
      if (!draft.ex[e.key]) draft.ex[e.key] = Array.from({ length: setCount(e.item.sets) }, () => ({ kg: '', done: false }));
    });
    const prev = {};
    exs.forEach((e) => { prev[e.key] = lastSets(user, index, e.key); });

    // Nothing is stored until the player changes something.
    const save = () => store.set(draftKey(user, index), draft);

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
        ? 'Последно (' + fmtDate(p.date) + '): ' + p.sets.map((s) => (s.kg ? fmtKg(s.kg) : '–')).join(' · ') + ' кг'
        : '';
      return `
        <article class="ex" data-key="${esc(e.key)}" data-n="${n}">
          <h4 class="ex-name">${esc(it.name)}</h4>
          <div class="tags">${chips}</div>
          ${it.note ? `<p class="ex-note">${esc(it.note)}</p>` : ''}
          ${prevText ? `<p class="ex-prev">${esc(prevText)}</p>` : ''}
          <ol class="sets">
            ${sets.map((s, si) => {
              const ph = p && p.sets[si] && p.sets[si].kg ? fmtKg(p.sets[si].kg) : '';
              return `
                <li class="set ${s.done ? 'done' : ''}">
                  <span class="set-no">Серия ${si + 1}</span>
                  <label class="kg">
                    <input class="kg-input" data-si="${si}" type="text" inputmode="decimal" autocomplete="off" value="${esc(s.kg ? fmtKg(s.kg) : '')}" placeholder="${esc(ph)}" aria-label="${esc(it.name)}, серия ${si + 1}, килограми">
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
      store.set(weekKey(user), draft.week);
      app.querySelectorAll('[data-week]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      save();
      update();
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
      store.remove(draftKey(user, index));
      cleanup();
      renderDay(player, program, index);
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
      const log = store.get(logKey(user), []);
      log.push({ id: Date.now(), day: index, title: day.title, date: todayISO(), week: draft.week, ex });
      store.set(logKey(user), log.slice(-500));
      store.remove(draftKey(user, index));
      cleanup();
      goHome();
      toast('Браво! ' + day.title + ' е запазен.');
    });

    // The listeners sit on #app, so they are removed when leaving the day screen.
    function cleanup() {
      app.removeEventListener('input', onInput);
      app.removeEventListener('click', onClick);
    }
    window.addEventListener('hashchange', cleanup, { once: true });
  }

  // ---------- history ----------
  function renderHistory(player, program) {
    const user = normUser(player.user);
    const log = store.get(logKey(user), []);
    const sessions = log.slice().reverse().map((s) => `
      <article class="session">
        <div class="session-head">
          <span><b>${esc(s.title)}</b> · ${esc(fmtDate(s.date))}${s.week ? ' · ' + esc(WEEKS[s.week] || '') : ''}</span>
          <button class="ghost small" data-del="${s.id}" aria-label="Изтрий записа">Изтрий</button>
        </div>
        ${s.ex && s.ex.length ? `<ul>${s.ex.map((e) => `
          <li><span>${esc(e.name)}</span><span class="kgs">${esc(e.sets.map((x) => (x.kg ? fmtKg(x.kg) : x.done ? '✓' : '–')).join(' · '))}${e.sets.some((x) => x.kg) ? ' кг' : ''}</span></li>`).join('')}</ul>`
          : '<p class="muted">Без въведени килограми.</p>'}
      </article>`).join('');

    app.innerHTML = `
      <header class="top"><a class="ghost back" href="#" data-back>‹ Назад</a></header>
      <h1 class="day-title">История</h1>
      <p class="muted day-focus">Данните се пазят само на този телефон. Свали си копие от време на време.</p>
      <div class="backup">
        <button class="ghost outline" id="export">Свали копие</button>
        <label class="ghost outline">Възстанови от копие<input type="file" id="import" accept=".json,application/json" hidden></label>
      </div>
      ${sessions || '<p class="muted">Още няма запазени тренировки.</p>'}`;

    app.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => {
      if (!confirm('Да изтрия този запис?')) return;
      store.set(logKey(user), store.get(logKey(user), []).filter((s) => String(s.id) !== b.dataset.del));
      renderHistory(player, program);
    }));

    document.getElementById('export').addEventListener('click', () => {
      const data = JSON.stringify({ app: 'programa', user, exported: new Date().toISOString(), log: store.get(logKey(user), []) }, null, 1);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      a.download = 'programa-' + user.replace(/[^a-z0-9а-я]+/gi, '_') + '-' + todayISO() + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
    });

    document.getElementById('import').addEventListener('change', async (ev) => {
      const file = ev.target.files[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (data.app !== 'programa' || !Array.isArray(data.log)) throw new Error('bad');
        const mine = store.get(logKey(user), []);
        const ids = new Set(mine.map((s) => s.id));
        const merged = mine.concat(data.log.filter((s) => !ids.has(s.id))).sort((a, b) => (a.date + a.id < b.date + b.id ? -1 : 1));
        store.set(logKey(user), merged.slice(-500));
        toast('Възстановени: ' + (merged.length - mine.length) + ' записа');
        renderHistory(player, program);
      } catch (e) {
        alert('Файлът не е копие от това приложение.');
      }
    });
  }

  // ---------- router ----------
  function render() {
    const player = currentPlayer();
    if (!player) return renderLogin();
    const program = PROGRAMS[player.position];
    if (!program || !program.days || !program.days.length) {
      app.innerHTML = header(player) + `
        <section class="empty"><p>Все още няма програма за поста ти.</p><p class="muted">Ще се появи тук, щом бъде добавена.</p></section>`;
      bindLogout();
      return;
    }
    const h = location.hash;
    const m = h.match(/^#den-(\d+)$/);
    if (m) renderDay(player, program, Number(m[1]) - 1);
    else if (h === '#info') renderInfo(player, program);
    else if (h === '#history') renderHistory(player, program);
    else renderHome(player, program);
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', () => {
    navigated = true;
    render();
  });
  render();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js');
  }
})();
