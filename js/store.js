// Progress lives in localStorage; audio recordings live in IndexedDB.

const KEY = "tereo-progress-v1";

const empty = () => ({
  cards: {},        // "cardId|dir" -> { box, due: "YYYY-MM-DD", seen, right, wrong }
  drills: {},       // drillType -> { best, played }
  days: [],         // ISO dates on which you practised (for the streak)
  settings: { newPerSession: 10 },
});

let state = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return empty();
    const s = JSON.parse(raw);
    return { ...empty(), ...s, settings: { ...empty().settings, ...(s.settings || {}) } };
  } catch {
    return empty();
  }
}

export function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function get() {
  return state;
}

export function replace(newState) {
  state = { ...empty(), ...newState };
  save();
}

export function reset() {
  state = empty();
  save();
}

export function today(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function markPractised() {
  const t = today();
  if (!state.days.includes(t)) {
    state.days.push(t);
    state.days = state.days.slice(-400);
    save();
  }
}

export function streak() {
  const set = new Set(state.days);
  let n = 0;
  // A streak still counts if you haven't practised yet today.
  let offset = set.has(today()) ? 0 : -1;
  while (set.has(today(offset))) {
    n++;
    offset--;
  }
  return n;
}

export function recordDrill(type, score, total) {
  const d = state.drills[type] || { best: 0, played: 0 };
  d.played++;
  const pct = Math.round((score / total) * 100);
  if (pct > d.best) d.best = pct;
  state.drills[type] = d;
  markPractised();
  save();
}

// ---------- IndexedDB for audio ----------
let dbPromise;
function db() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open("tereo-audio", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("clips");
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

function tx(mode, fn) {
  return db().then(
    (d) =>
      new Promise((resolve, reject) => {
        const t = d.transaction("clips", mode);
        const req = fn(t.objectStore("clips"));
        t.oncomplete = () => resolve(req && req.result);
        t.onerror = () => reject(t.error);
      })
  );
}

export const audioStore = {
  get: (id) => tx("readonly", (s) => s.get(id)),
  put: (id, blob) => tx("readwrite", (s) => s.put(blob, id)),
  del: (id) => tx("readwrite", (s) => s.delete(id)),
  keys: () => tx("readonly", (s) => s.getAllKeys()),
};
