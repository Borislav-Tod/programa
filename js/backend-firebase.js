// Хранилище в Firebase: вход с акаунт и синхронизация между всички устройства.
// Работи и без интернет (данните се пазят на устройството и се качват при връзка).
//
// Firestore:
//   users/{uid}                 – { user, state, drafts }
//   users/{uid}/sessions/{id}   – една запазена тренировка
// Правилата в Firebase позволяват на всеки акаунт да чете и пише само своите данни.

const VERSION = '13.5.1';
const BASE = `https://www.gstatic.com/firebasejs/${VERSION}/`;
export const EMAIL_DOMAIN = 'programa.app';

const norm = (u) => String(u || '').trim().toLowerCase().replace(/\s+/g, ' ');
export const emailOf = (user) => norm(user) + '@' + EMAIL_DOMAIN;
const bySessionOrder = (a, b) => (a.date === b.date ? a.id - b.id : a.date < b.date ? -1 : 1);

function errorCode(e) {
  const c = (e && e.code) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email|invalid-login/.test(c)) return 'bad';
  if (/network-request-failed/.test(c)) return 'network';
  if (/too-many-requests/.test(c)) return 'many';
  if (/user-disabled/.test(c)) return 'disabled';
  return c || 'unknown';
}

export async function createFirebaseBackend(config, players) {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(BASE + 'firebase-app.js'),
    import(BASE + 'firebase-auth.js'),
    import(BASE + 'firebase-firestore.js'),
  ]);

  const app = initializeApp(config);
  const auth = A.getAuth(app);
  let db;
  try {
    db = F.initializeFirestore(app, {
      ignoreUndefinedProperties: true,
      localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
    });
  } catch (e) {
    db = F.initializeFirestore(app, { ignoreUndefinedProperties: true });
  }

  const data = { sessions: [], state: {}, drafts: {} };
  let uid = null;
  let profile = null;
  let unsubs = [];
  let onChange = () => {};
  const meta = { user: { pending: false, cache: true }, sessions: { pending: false, cache: true } };
  const draftTimers = {};

  const userRef = () => F.doc(db, 'users', uid);
  const sessionRef = (id) => F.doc(db, 'users', uid, 'sessions', String(id));
  const playerOf = (fbUser) => players.find((p) => emailOf(p.user) === String(fbUser.email || '').toLowerCase()) || null;

  window.addEventListener('online', () => onChange());
  window.addEventListener('offline', () => onChange());

  function listen() {
    let gotUser = false;
    let gotSessions = false;
    return new Promise((resolve) => {
      const ready = () => gotUser && gotSessions && resolve();
      setTimeout(resolve, 8000); // no connection and nothing cached yet: start with empty data
      unsubs.push(F.onSnapshot(userRef(), { includeMetadataChanges: true }, (snap) => {
        const d = snap.exists() ? snap.data() : {};
        data.state = d.state || {};
        const remote = d.drafts || {};
        const drafts = {};
        Object.keys(remote).forEach((k) => { drafts[k] = remote[k]; });
        Object.keys(draftTimers).forEach((k) => { drafts[k] = data.drafts[k]; }); // keep unsent local typing
        data.drafts = drafts;
        meta.user = { pending: snap.metadata.hasPendingWrites, cache: snap.metadata.fromCache };
        gotUser = true;
        ready();
        onChange();
      }, () => onChange()));
      unsubs.push(F.onSnapshot(F.collection(db, 'users', uid, 'sessions'), { includeMetadataChanges: true }, (qs) => {
        data.sessions = qs.docs.map((x) => x.data()).sort(bySessionOrder);
        meta.sessions = { pending: qs.metadata.hasPendingWrites, cache: qs.metadata.fromCache };
        gotSessions = true;
        ready();
        onChange();
      }, () => onChange()));
    });
  }

  async function start(fbUser) {
    profile = playerOf(fbUser);
    if (!profile) {
      await A.signOut(auth);
      throw { code: 'noplayer' };
    }
    uid = fbUser.uid;
    F.setDoc(userRef(), { user: norm(profile.user) }, { merge: true }).catch(() => {});
    await listen();
    migrateLocal();
    return profile;
  }

  // History typed on this phone before sync existed is uploaded once.
  function migrateLocal() {
    const user = norm(profile.user);
    const flag = 'vp.migrated.' + user;
    if (localStorage.getItem(flag)) return;
    const old = window.readOldLocalData ? window.readOldLocalData(user) : null;
    if (old && (old.sessions || []).length) {
      api.importData(old.sessions, data.state.week ? {} : old.state || {});
    }
    localStorage.setItem(flag, '1');
  }

  function stop() {
    unsubs.forEach((u) => u());
    unsubs = [];
    Object.keys(draftTimers).forEach((k) => { clearTimeout(draftTimers[k]); delete draftTimers[k]; });
    uid = null;
    profile = null;
    data.sessions = [];
    data.state = {};
    data.drafts = {};
  }

  function flushDraft(day) {
    clearTimeout(draftTimers[day]);
    delete draftTimers[day];
    if (!uid) return;
    const d = data.drafts[day];
    F.setDoc(userRef(), { drafts: { [day]: d ? d : F.deleteField() } }, { merge: true }).catch(() => onChange());
  }

  const api = {
    kind: 'firebase',
    data,

    // 'synced' – everything is on the server; 'pending' – waiting to upload; 'offline' – no connection
    status() {
      if (meta.user.pending || meta.sessions.pending || Object.keys(draftTimers).length) return navigator.onLine === false ? 'offline' : 'pending';
      if (navigator.onLine === false || meta.user.cache || meta.sessions.cache) return 'offline';
      return 'synced';
    },

    init(cb) {
      onChange = cb || onChange;
      return new Promise((resolve) => {
        const off = A.onAuthStateChanged(auth, async (fbUser) => {
          off();
          if (!fbUser) return resolve(null);
          try {
            resolve(await start(fbUser));
          } catch (e) {
            resolve(null);
          }
        });
      });
    },

    async signIn(user, pin) {
      let cred;
      try {
        cred = await A.signInWithEmailAndPassword(auth, emailOf(user), String(pin).trim());
      } catch (e) {
        throw { code: errorCode(e) };
      }
      return start(cred.user);
    },

    async signOut() {
      Object.keys(draftTimers).forEach(flushDraft);
      stop();
      await A.signOut(auth);
    },

    addSession(session, statePatch) {
      clearTimeout(draftTimers[session.day]);
      delete draftTimers[session.day];
      data.sessions = data.sessions.concat(session).sort(bySessionOrder);
      delete data.drafts[session.day];
      Object.assign(data.state, statePatch || {});
      const b = F.writeBatch(db);
      b.set(sessionRef(session.id), session);
      b.set(userRef(), { state: data.state, drafts: { [session.day]: F.deleteField() } }, { merge: true });
      b.commit().catch(() => onChange());
    },

    deleteSession(id) {
      data.sessions = data.sessions.filter((s) => String(s.id) !== String(id));
      F.deleteDoc(sessionRef(id)).catch(() => onChange());
    },

    setDraft(day, draft) {
      if (draft) data.drafts[day] = draft;
      else delete data.drafts[day];
      clearTimeout(draftTimers[day]);
      if (!draft) return flushDraft(day);
      draftTimers[day] = setTimeout(() => flushDraft(day), 800);
    },

    setState(patch) {
      Object.assign(data.state, patch);
      F.setDoc(userRef(), { state: data.state }, { merge: true }).catch(() => onChange());
    },

    importData(sessions, statePatch) {
      const ids = new Set(data.sessions.map((s) => String(s.id)));
      const fresh = (sessions || []).filter((s) => s && s.id != null && !ids.has(String(s.id)));
      for (let i = 0; i < fresh.length; i += 400) {
        const b = F.writeBatch(db);
        fresh.slice(i, i + 400).forEach((s) => b.set(sessionRef(s.id), s));
        b.commit().catch(() => onChange());
      }
      data.sessions = data.sessions.concat(fresh).sort(bySessionOrder);
      if (statePatch && Object.keys(statePatch).length) api.setState(statePatch);
      return fresh.length;
    },
  };

  return api;
}
