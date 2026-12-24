// Хранилище само в този браузър (localStorage). Ползва се от тестовете и когато
// js/firebase-config.js няма настройки за Firebase. Има същите функции като
// js/backend-firebase.js, така че приложението не различава двете.
(function () {
  'use strict';

  const norm = (u) => String(u || '').trim().toLowerCase().replace(/\s+/g, ' ');

  function read(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) {
      return fallback;
    }
  }

  const bySessionOrder = (a, b) => (a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1);

  // Data saved by the first versions of the app (before sync): log, drafts and week, per user.
  window.readOldLocalData = function (user) {
    user = norm(user);
    const own = read('vp.data.' + user, null);
    if (own) return own;
    const sessions = read('vp.log.' + user, []);
    const drafts = {};
    for (let i = 0; i < 20; i++) {
      const d = read('vp.draft.' + user + '.' + i, null);
      if (d) drafts[i] = d;
    }
    const week = read('vp.week.' + user, null);
    if (!sessions.length && !Object.keys(drafts).length && !week) return null;
    return { sessions, drafts, state: week ? { week } : {} };
  };

  window.mergeSessions = function (mine, incoming) {
    const ids = new Set(mine.map((s) => String(s.id)));
    const added = (incoming || []).filter((s) => s && s.id != null && !ids.has(String(s.id)));
    return { all: mine.concat(added).sort(bySessionOrder), added: added.length };
  };

  async function pinHash(user, pin) {
    const bytes = new TextEncoder().encode(norm(user) + ':' + String(pin).trim());
    const buf = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  window.createLocalBackend = function (players) {
    const SESSION_KEY = 'vp.session';
    const data = { sessions: [], state: {}, drafts: {} };
    let user = null;

    function load() {
      const d = window.readOldLocalData(user) || {};
      data.sessions = (d.sessions || []).slice().sort(bySessionOrder);
      data.state = d.state || {};
      data.drafts = d.drafts || {};
    }
    function save() {
      localStorage.setItem('vp.data.' + user, JSON.stringify(data));
    }
    const playerOf = (u) => players.find((p) => norm(p.user) === norm(u)) || null;

    return {
      kind: 'local',
      data,
      status: () => 'local',

      async init() {
        const p = playerOf(read(SESSION_KEY, null));
        if (!p) return null;
        user = norm(p.user);
        load();
        return p;
      },

      async signIn(u, pin) {
        const p = playerOf(u);
        if (!p || !p.pin || p.pin !== (await pinHash(u, pin))) throw { code: 'bad' };
        user = norm(p.user);
        localStorage.setItem(SESSION_KEY, JSON.stringify(user));
        load();
        return p;
      },

      async signOut() {
        localStorage.removeItem(SESSION_KEY);
        user = null;
        data.sessions = [];
        data.state = {};
        data.drafts = {};
      },

      addSession(session, statePatch) {
        data.sessions = data.sessions.concat(session).sort(bySessionOrder);
        delete data.drafts[session.day];
        Object.assign(data.state, statePatch || {});
        save();
      },

      deleteSession(id) {
        data.sessions = data.sessions.filter((s) => String(s.id) !== String(id));
        save();
      },

      setDraft(day, draft) {
        if (draft) data.drafts[day] = draft;
        else delete data.drafts[day];
        save();
      },

      setState(patch) {
        Object.assign(data.state, patch);
        save();
      },

      importData(sessions, statePatch) {
        const m = window.mergeSessions(data.sessions, sessions);
        data.sessions = m.all;
        Object.assign(data.state, statePatch || {});
        save();
        return m.added;
      },
    };
  };
})();
