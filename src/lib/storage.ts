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
  // 1. Coba Cloudflare D1, tetapi hanya terima respons JSON yang valid.
  try {
    const res = await fetch(`/api/sync?key=${encodeURIComponent(key)}`, {
      cache: "no-store",
    });

    const contentType = res.headers.get("content-type") ?? "";

    if (res.ok && contentType.includes("application/json")) {
      const text = await res.text();

      if (text.trim() === "null") {
        modePenyimpanan = "Cloudflare D1";
        return undefined;
      }

      if (text.trim()) {
        const data = JSON.parse(text) as T;

        // Cache hanya setelah JSON berhasil dibaca.
        await simpanLokal(key, text);
        modePenyimpanan = "Cloudflare D1";
        return data;
      }
    }
  } catch {
    // API tidak tersedia atau respons tidak valid: lanjut ke penyimpanan lokal.
  }

  // 2. Cadangan lokal: IndexedDB.
  const db = await buka();
  if (db) {
    try {
      const v = await new Promise<string | undefined>((res, rej) => {
        const r = db.transaction(STORE).objectStore(STORE).get(key);
        r.onsuccess = () => res(r.result);
        r.onerror = () => rej(r.error);
      });

      if (v !== undefined) {
        const data = JSON.parse(v) as T;
        modePenyimpanan = "IndexedDB";
        return data;
      }
    } catch {
      // Lanjut ke LocalStorage.
    }
  }

  // 3. Cadangan LocalStorage.
  try {
    const v = localStorage.getItem(NAMA + ":" + key);
    if (v) {
      const data = JSON.parse(v) as T;
      modePenyimpanan = "LocalStorage";
      return data;
    }
  } catch {
    // Lanjut ke memori.
  }

  // 4. Cadangan memori sementara.
  const m = mem.get(key);
  if (m) {
    try {
      const data = JSON.parse(m) as T;
      modePenyimpanan = "Memori sementara";
      return data;
    } catch {
      // Tidak ada data valid.
    }
  }

  return undefined;
}

export async function kvSet(key: string, val: unknown): Promise<boolean> {
  const s = JSON.stringify(val);

  // Simpan lokal terlebih dahulu.
  const lokalOk = await simpanLokal(key, s);

  // Cloudflare hanya dianggap berhasil jika mengembalikan JSON konfirmasi.
  try {
    const res = await fetch(`/api/sync?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: s,
    });

    const contentType = res.headers.get("content-type") ?? "";

    if (res.ok && contentType.includes("application/json")) {
      const hasil = await res.json() as { ok?: boolean };

      if (hasil.ok === true) {
        modePenyimpanan = "Cloudflare D1";
        return true;
      }
    }
  } catch {
    // API tidak tersedia: gunakan hasil penyimpanan lokal.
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

// Pembacaan khusus database utama: hanya menerima data dari D1.
export type HasilBacaD1<T> =
  | { status: "ada"; data: T }
  | { status: "kosong" }
  | { status: "gagal"; pesan: string };

export async function kvGetD1<T>(key: string): Promise<HasilBacaD1<T>> {
  try {
    const res = await fetch(`/api/sync?key=${encodeURIComponent(key)}`, {
      cache: "no-store",
    });

    const contentType = res.headers.get("content-type") ?? "";

    if (!res.ok || !contentType.includes("application/json")) {
      return {
        status: "gagal",
        pesan: `D1 memberikan respons tidak valid (HTTP ${res.status}).`,
      };
    }

    const text = await res.text();

    if (text.trim() === "null") {
      modePenyimpanan = "Cloudflare D1";
      return { status: "kosong" };
    }

    if (!text.trim()) {
      return { status: "gagal", pesan: "Respons D1 kosong." };
    }

    const data = JSON.parse(text) as T;
    await simpanLokal(key, text);
    modePenyimpanan = "Cloudflare D1";

    return { status: "ada", data };
  } catch {
    return {
      status: "gagal",
      pesan: "D1 tidak dapat dihubungi atau mengembalikan data yang tidak valid.",
    };
  }
}

// Penyimpanan database utama: hanya berhasil jika Cloudflare D1 mengonfirmasi.
export async function kvSetD1(key: string, val: unknown): Promise<boolean> {
  try {
    const body = JSON.stringify(val);

    const res = await fetch(`/api/sync?key=${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });

    const contentType = res.headers.get("content-type") ?? "";

    if (!res.ok || !contentType.includes("application/json")) {
      return false;
    }

    const hasil = await res.json() as { ok?: boolean };

    if (hasil.ok !== true) {
      return false;
    }

    // Cache lokal hanya diperbarui setelah D1 mengonfirmasi penyimpanan.
    await simpanLokal(key, body);
    modePenyimpanan = "Cloudflare D1";

    return true;
  } catch {
    return false;
  }
}
