// One store API, two backends:
//  - Firebase Firestore (when VITE_FIREBASE_* env vars are set): shared by the whole group,
//    works offline (IndexedDB cache) and syncs when back online.
//  - Local (no env vars): everything in this browser's localStorage. Handy for dev / solo use.
//
// Data layout (Firestore):
//   tripSecrets/{tripId}            { code }            never readable by clients
//   trips/{tripId}                  { name, people, payments, createdBy, createdAt }
//   trips/{tripId}/members/{uid}    { name, code, joinedAt }
//   trips/{tripId}/places|checklist|reminders|diary|expenses/{id}
import { PLACES, CHECKLIST, REMINDERS, TRIP } from "./data.js";

const env = import.meta.env;
export const FIREBASE = !!env.VITE_FIREBASE_API_KEY;
export const COLS = ["places", "checklist", "reminders", "diary", "expenses", "members"];
const SESSION = "mgl-session";

const loadSession = () => { try { return JSON.parse(localStorage.getItem(SESSION) || "null"); } catch { return null; } };
const saveSession = (s) => { try { s ? localStorage.setItem(SESSION, JSON.stringify(s)) : localStorage.removeItem(SESSION); } catch {} };

function seedDocs(by) {
  const now = Date.now();
  return {
    places: PLACES.map(({ id, ...p }) => [id, { ...p, done: false, doneAt: null, doneBy: null, createdAt: now, createdBy: by, preset: true }]),
    checklist: CHECKLIST.map((c, i) => ["c" + String(i).padStart(2, "0"), { ...c, done: false, doneBy: null, createdAt: now }]),
    reminders: REMINDERS.map((r, i) => ["r" + String(i).padStart(2, "0"), { ...r, done: false, createdAt: now }]),
  };
}

/* ======================= Firebase ======================= */
async function firebaseStore() {
  const [{ initializeApp }, A, F] = await Promise.all([import("firebase/app"), import("firebase/auth"), import("firebase/firestore")]);
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  });
  const auth = A.getAuth(app);
  let db;
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch { db = F.getFirestore(app); }

  const user = await new Promise((res) => {
    const off = A.onAuthStateChanged(auth, (u) => { if (u) { off(); res(u); } });
    A.signInAnonymously(auth).catch(() => {}); // if offline on first ever open, waits until online
  });

  let session = loadSession();
  const pending = new Set();
  const statusCbs = new Set();
  const emit = () => statusCbs.forEach((cb) => cb({ online: navigator.onLine, pending: pending.size > 0 }));
  addEventListener("online", emit); addEventListener("offline", emit);
  const track = (p, key) => { pending.add(key); emit(); return p.finally(() => { pending.delete(key); emit(); }); };
  const base = () => ["trips", session.tripId];
  const col = (c) => F.collection(db, ...base(), c);
  const ref = (c, id) => F.doc(db, ...base(), c, id);

  // writes resolve when the server acks; offline they stay queued (and still apply locally)
  const write = (p) => { const k = Math.random(); track(p, k).catch((e) => console.warn("write failed", e)); return Promise.resolve(); };

  return {
    mode: "firebase",
    uid: user.uid,
    session: () => session,
    async join({ tripId, code, name, create }) {
      tripId = tripId.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-");
      const tRef = F.doc(db, "trips", tripId), mRef = F.doc(db, "trips", tripId, "members", user.uid);
      if (create) {
        const b = F.writeBatch(db);
        b.set(F.doc(db, "tripSecrets", tripId), { code, createdBy: user.uid, createdAt: Date.now() });
        b.set(mRef, { name, code, joinedAt: Date.now() });
        b.set(tRef, { name: TRIP.name, people: TRIP.people, payments: {}, createdBy: user.uid, createdAt: Date.now() });
        await b.commit();
        session = { tripId, name };
        const s = seedDocs(name);
        const b2 = F.writeBatch(db);
        for (const c of Object.keys(s)) for (const [id, d] of s[c]) b2.set(ref(c, id), d);
        await b2.commit();
      } else {
        await F.setDoc(mRef, { name, code, joinedAt: Date.now() });
        session = { tripId, name };
      }
      saveSession(session);
      return session;
    },
    leave() { session = null; saveSession(null); },
    sub(c, cb) {
      const q = c === "members" ? col("members") : col(c);
      return F.onSnapshot(q, { includeMetadataChanges: false }, (snap) => {
        cb(snap.docs.map((d) => { const v = { ...d.data(), id: d.id }; delete v.code; return v; }), { fromCache: snap.metadata.fromCache });
      }, (e) => { console.warn(c, e); cb(null, { error: e }); });
    },
    subTrip(cb) { return F.onSnapshot(F.doc(db, ...base()), (s) => cb(s.exists() ? s.data() : {}), () => {}); },
    updateTrip(patch) { return write(F.updateDoc(F.doc(db, ...base()), patch)); },
    add(c, data) { const r = F.doc(col(c)); write(F.setDoc(r, { ...data, createdAt: Date.now(), createdBy: session.name })); return r.id; },
    set(c, id, data) { return write(F.setDoc(ref(c, id), data)); },
    update(c, id, patch) { return write(F.updateDoc(ref(c, id), { ...patch, updatedAt: Date.now() })); },
    remove(c, id) { return write(F.deleteDoc(ref(c, id))); },
    async reseed(which) {
      const s = seedDocs(session.name);
      const b = F.writeBatch(db);
      for (const [id, d] of s[which]) b.set(ref(which, id), d);
      return write(b.commit());
    },
    onStatus(cb) { statusCbs.add(cb); emit(); },
  };
}

/* ======================= Local ======================= */
function localStore() {
  const KEY = "mgl-local-db";
  let data;
  try { data = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { data = null; }
  const subs = {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {} };
  const fire = (c) => (subs[c] || []).forEach((cb) => cb(c === "trip" ? { ...data.trip } : Object.entries(data[c] || {}).map(([id, v]) => ({ ...v, id })), {}));
  let session = loadSession();
  const statusCbs = new Set();
  const emit = () => statusCbs.forEach((cb) => cb({ online: navigator.onLine, pending: false, local: true }));
  addEventListener("online", emit); addEventListener("offline", emit);
  // other tabs
  addEventListener("storage", (e) => { if (e.key === KEY) { try { data = JSON.parse(e.newValue); } catch {} COLS.concat("trip").forEach(fire); } });

  return {
    mode: "local",
    uid: "me",
    session: () => session,
    async join({ name }) {
      session = { tripId: "local", name };
      saveSession(session);
      if (!data) {
        data = { trip: { name: TRIP.name, people: TRIP.people, payments: {} }, members: { me: { name } } };
        const s = seedDocs(name);
        for (const c of Object.keys(s)) data[c] = Object.fromEntries(s[c]);
        data.diary = {}; data.expenses = {};
        save();
      } else { data.members = { me: { name } }; save(); }
      return session;
    },
    leave() { session = null; saveSession(null); },
    sub(c, cb) { (subs[c] ||= []).push(cb); queueMicrotask(() => fire(c)); return () => (subs[c] = subs[c].filter((x) => x !== cb)); },
    subTrip(cb) { return this.sub("trip", cb); },
    updateTrip(patch) {
      for (const [k, v] of Object.entries(patch)) {
        const parts = k.split(".");
        let o = data.trip;
        while (parts.length > 1) { const p = parts.shift(); o = o[p] ||= {}; }
        o[parts[0]] = v;
      }
      save(); fire("trip");
    },
    add(c, d) { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); (data[c] ||= {})[id] = { ...d, createdAt: Date.now(), createdBy: session.name }; save(); fire(c); return id; },
    set(c, id, d) { (data[c] ||= {})[id] = d; save(); fire(c); },
    update(c, id, patch) { if (!data[c]?.[id]) return; Object.assign(data[c][id], patch, { updatedAt: Date.now() }); save(); fire(c); },
    remove(c, id) { if (data[c]) delete data[c][id]; save(); fire(c); },
    reseed(which) { const s = seedDocs(session.name); for (const [id, d] of s[which]) data[which][id] = d; save(); fire(which); },
    onStatus(cb) { statusCbs.add(cb); emit(); },
  };
}

export async function createStore() {
  if (FIREBASE) {
    try { return await firebaseStore(); }
    catch (e) { console.error("Firebase failed, using local mode", e); }
  }
  return localStore();
}
