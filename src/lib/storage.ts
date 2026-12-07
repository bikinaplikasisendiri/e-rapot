// Penyimpanan lokal: IndexedDB (utama) -> localStorage -> memori (cadangan terakhir)
const NAMA = "erapor-sma-it-al-ghifari";
const STORE = "kv";
let dbp: Promise<IDBDatabase | null> | null = null;
const mem = new Map<string, string>();
export let modePenyimpanan: "IndexedDB" | "LocalStorage" | "Memori sementara" = "IndexedDB";

function buka(): Promise<IDBDatabase | null> {
  if (dbp) return dbp;
  dbp = new Promise((res) => {
    try {
      if (typeof indexedDB === "undefined") return res(null);
      const rq = indexedDB.open(NAMA, 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore(STORE);
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => res(null);
      rq.onblocked = () => res(null);
    } catch {
      res(null);
    }
  });
  return dbp;
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  const db = await buka();
  if (db) {
    try {
      const v = await new Promise<string | undefined>((res, rej) => {
        const r = db.transaction(STORE).objectStore(STORE).get(key);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      if (v !== undefined) return JSON.parse(v) as T;
    } catch { /* lanjut ke cadangan */ }
  }
  try {
    const v = localStorage.getItem(NAMA + ":" + key);
    if (v) { if (!db) modePenyimpanan = "LocalStorage"; return JSON.parse(v) as T; }
  } catch { /* abaikan */ }
  const m = mem.get(key);
  return m ? (JSON.parse(m) as T) : undefined;
}

export async function kvSet(key: string, val: unknown): Promise<boolean> {
  const s = JSON.stringify(val);
  const db = await buka();
  if (db) {
    try {
      await new Promise<void>((res, rej) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).put(s, key);
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
        tx.onabort = () => rej(tx.error);
      });
      modePenyimpanan = "IndexedDB";
      return true;
    } catch { /* lanjut */ }
  }
  try {
    localStorage.setItem(NAMA + ":" + key, s);
    modePenyimpanan = "LocalStorage";
    return true;
  } catch { /* lanjut */ }
  mem.set(key, s);
  modePenyimpanan = "Memori sementara";
  return false;
}

export async function kvDel(key: string) {
  const db = await buka();
  if (db) {
    try { db.transaction(STORE, "readwrite").objectStore(STORE).delete(key); } catch { /* abaikan */ }
  }
  try { localStorage.removeItem(NAMA + ":" + key); } catch { /* abaikan */ }
  mem.delete(key);
}

export const lsGet = (key: string) => { try { return localStorage.getItem(NAMA + ":" + key); } catch { return null; } };
export const lsSet = (key: string, v: string) => { try { localStorage.setItem(NAMA + ":" + key, v); } catch { /* abaikan */ } };
export const ssGet = (key: string) => { try { return sessionStorage.getItem(NAMA + ":" + key); } catch { return null; } };
export const ssSet = (key: string, v: string | null) => {
  try { if (v === null) sessionStorage.removeItem(NAMA + ":" + key); else sessionStorage.setItem(NAMA + ":" + key, v); } catch { /* abaikan */ }
};

// Cadangan internal otomatis sebelum perubahan besar (3 slot bergilir)
export async function cadangInternal(db: unknown, label: string) {
  const slot = (Number(lsGet("preslot") ?? "0") + 1) % 3;
  lsSet("preslot", String(slot));
  await kvSet("pra-" + slot, { waktu: new Date().toISOString(), label, db });
}
