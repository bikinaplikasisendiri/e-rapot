// Penyimpanan utama: Cloudflare D1 (/api/sync) -> IndexedDB -> localStorage -> memori
const NAMA = "erapor-sma-it-al-ghifari";
const STORE = "kv";
let dbp: Promise<IDBDatabase | null> | null = null;
const mem = new Map<string, string>();
export let modePenyimpanan: "Cloudflare D1" | "IndexedDB" | "LocalStorage" | "Memori sementara" = "Cloudflare D1";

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

// Helper simpan ke cache lokal (IndexedDB / LocalStorage)
async function simpanLokal(key: string, s: string): Promise<boolean> {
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
      return true;
    } catch { /* lanjut */ }
  }
  try {
    localStorage.setItem(NAMA + ":" + key, s);
    return true;
  } catch { /* lanjut */ }
  mem.set(key, s);
  return false;
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  // 1. Coba ambil data terbaru dari Cloudflare D1 terlebih dahulu
  try {
    const res = await fetch(`/api/sync?key=${encodeURIComponent(key)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const text = await res.text();
      if (text && text !== "null") {
        modePenyimpanan = "Cloudflare D1";
        await simpanLokal(key, text); // Perbarui cache lokal
        return JSON.parse(text) as T;
      }
      // Jika D1 terhubung tapi datanya masih kosong (belum pernah diisi)
      modePenyimpanan = "Cloudflare D1";
      return undefined;
    }
  } catch {
    /* Jika offline atau gagal konek D1, fallback ke penyimpanan lokal di bawah */
  }

  // 2. Cadangan lokal (IndexedDB -> LocalStorage -> Memori)
  const db = await buka();
  if (db) {
    try {
      const v = await new Promise<string | undefined>((res, rej) => {
        const r = db.transaction(STORE).objectStore(STORE).get(key);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });
      if (v !== undefined) {
        modePenyimpanan = "IndexedDB";
        return JSON.parse(v) as T;
      }
    } catch { /* lanjut ke cadangan */ }
  }
  try {
    const v = localStorage.getItem(NAMA + ":" + key);
    if (v) {
      modePenyimpanan = "LocalStorage";
      return JSON.parse(v) as T;
    }
  } catch { /* abaikan */ }
  const m = mem.get(key);
  if (m) {
    modePenyimpanan = "Memori sementara";
    return JSON.parse(m) as T;
  }
  return undefined;
}

export async function kvSet(key: string, val: unknown): Promise<boolean> {
  const s = JSON.stringify(val);

  // Simpan salinan lokal terlebih dahulu agar respons cepat
  const lokalOk = await simpanLokal(key, s);

  // Kirim dan simpan permanen ke Cloudflare D1
  try {
    const res = await fetch(`/api/sync?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: s,
    });
    if (res.ok) {
      modePenyimpanan = "Cloudflare D1";
      return true;
    }
  } catch {
    /* Gagal konek D1, gunakan status lokal */
  }

  modePenyimpanan = lokalOk ? "IndexedDB" : "Memori sementara";
  return lokalOk;
}

export async function kvDel(key: string) {
  try {
    await fetch(`/api/sync?key=${encodeURIComponent(key)}`, { method: "DELETE" });
  } catch { /* abaikan */ }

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
