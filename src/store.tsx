import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { DB, Role, Semester, User, uid, nowISO } from "./types";
import { dbKosong } from "./lib/seed";
import { hashPin } from "./lib/calc";
import { kvGetD1, kvSet, kvSetD1, lsGet, lsSet, ssGet, ssSet, modePenyimpanan } from "./lib/storage";

export type Perm =
  | "master" | "kurikulum" | "bobot" | "komponen" | "tp" | "nilai" | "kunci" | "bukaKunci" | "manual" | "deskripsi" | "wali"
  | "raporValidasi" | "raporTerbit" | "raporCetak" | "pengaturan" | "backup" | "user";
export interface Scope { mapelId?: string; rombelId?: string }

const ROLES: Record<Perm, Role[]> = {
  master: ["admin"], kurikulum: ["admin", "waka"], bobot: ["admin", "waka"], komponen: ["admin", "waka", "guru"],
  tp: ["admin", "waka", "guru"], nilai: ["admin", "guru"], kunci: ["admin", "waka", "guru"], bukaKunci: ["admin", "waka"],
  manual: ["admin", "waka"], deskripsi: ["admin", "guru"], wali: ["admin", "guru"],
  raporValidasi: ["admin", "waka", "guru"], raporTerbit: ["admin", "kepsek"], raporCetak: ["admin", "kepsek", "waka", "guru"],
  pengaturan: ["admin"], backup: ["admin"], user: ["admin"],
};
const MAPEL_SCOPED: Perm[] = ["tp", "nilai", "kunci", "deskripsi", "komponen"];
const WALI_SCOPED: Perm[] = ["wali", "raporValidasi", "raporCetak"];
export const NAMA_ROLE: Record<Role, string> = { admin: "Admin/Operator", kepsek: "Kepala Sekolah", waka: "Waka Kurikulum", guru: "Guru / Wali Kelas" };

export function izin(db: DB, user: User | null, perm: Perm, scope?: Scope): boolean {
  if (!user) return false;
  if (!ROLES[perm].includes(user.role)) return false;
  if (user.role !== "guru") return true;
  const gid = user.guruId;
  if (MAPEL_SCOPED.includes(perm)) {
    if (!scope?.mapelId) return false;
    const m = db.mapel.find((x) => x.id === scope.mapelId);
    if (!m) return false;
    return scope.rombelId ? m.pengampu[scope.rombelId] === gid : Object.values(m.pengampu).includes(gid ?? "-");
  }
  if (WALI_SCOPED.includes(perm)) {
    if (!scope?.rombelId) return false;
    return db.rombel.find((r) => r.id === scope.rombelId)?.waliId === gid;
  }
  return false;
}

interface Toast { id: string; pesan: string; tipe: "ok" | "err" | "info" }
interface Konfirm { judul: string; pesan: string; yaLabel: string; bahaya: boolean; selesai: (v: boolean) => void }
type Mutator = (d: DB) => void | string;
interface UpdateOpt { perm?: Perm; scope?: Scope; log?: string; ok?: string }

interface Ctx {
  db: DB; user: User; year: string; sem: Semester; setYear: (v: string) => void; setSem: (v: Semester) => void;
  can: (p: Perm, s?: Scope) => boolean; update: (fn: Mutator, o?: UpdateOpt) => boolean;
  toast: (pesan: string, tipe?: Toast["tipe"]) => void; konfirm: (pesan: string, o?: { judul?: string; yaLabel?: string; bahaya?: boolean }) => Promise<boolean>;
  page: string; params: Record<string, string>; go: (p: string, params?: Record<string, string>) => void;
  simpan: "tersimpan" | "menyimpan" | "peringatan"; mode: string; logout: () => void; replaceDB: (d: DB, log?: string) => void;
  simpanSekarang: () => Promise<void>;
}
const C = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(C);
  if (!c) throw new Error("useApp di luar provider");
  return c;
};

export function normalisasi(raw: Partial<DB>): DB {
  const base = dbKosong();
  const db = { ...base, ...raw, pengaturan: { ...base.pengaturan, ...(raw.pengaturan ?? {}) }, sekolah: { ...base.sekolah, ...(raw.sekolah ?? {}) } } as DB;
  db.strukturMapel = Array.isArray(raw.strukturMapel) ? raw.strukturMapel : [];
  return db;
}

export function Provider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB | null>(null);
  const dbRef = useRef<DB | null>(null);
  const [userId, setUserId] = useState<string | null>(ssGet("user"));
  const [year, setYear] = useState("");
  const [sem, setSem] = useState<Semester>("Ganjil");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [kon, setKon] = useState<Konfirm | null>(null);
  const [page, setPage] = useState("dashboard");
  const [params, setParams] = useState<Record<string, string>>({});
  const [simpan, setSimpan] = useState<Ctx["simpan"]>("tersimpan");
  const [muatError, setMuatError] = useState<string | null>(null);
  const dirty = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const simpanBerjalan = useRef<Promise<boolean> | null>(null);

  // Muat database utama hanya dari Cloudflare D1.
// D1 kosong atau gagal tidak boleh diganti dengan data DEMO.
  useEffect(() => {
    let aktif = true;

    (async () => {
      const hasil = await kvGetD1<Partial<DB>>("db");

      if (!aktif) return;

      if (hasil.status === "gagal") {
        setMuatError(
          "Database sekolah tidak dapat dibaca dari Cloudflare D1. " +
          hasil.pesan +
          " Data DEMO tidak dimuat untuk melindungi data sekolah. Periksa koneksi dan konfigurasi server."
        );
        setSimpan("peringatan");
        return;
      }

      if (hasil.status === "kosong") {
        setMuatError(
          "Database utama Cloudflare D1 belum berisi data sekolah. " +
          "Data DEMO tidak dimuat dan tidak ada data yang ditulis."
        );
        setSimpan("peringatan");
        return;
      }

      try {
        const d = normalisasi(hasil.data);
        dbRef.current = d;
        setDb(d);
        setYear(d.aktif.tahunId);
        setSem(d.aktif.semester);
      } catch {
        setMuatError(
          "Data dari Cloudflare D1 tidak dapat diproses. " +
          "Data asli tidak diubah. Hubungi administrator."
        );
        setSimpan("peringatan");
      }
    })();

    return () => {
      aktif = false;
    };
  }, []);

  const tulis = useCallback(async (): Promise<boolean> => {
    // Cegah dua permintaan penyimpanan utama berjalan bersamaan.
    if (simpanBerjalan.current) {
      return simpanBerjalan.current;
    }

    const proses = (async (): Promise<boolean> => {
      while (true) {
        const data = dbRef.current;
        if (!data) return false;

        const ok = await kvSetD1("db", data);

        if (!ok) {
          dirty.current = true;
          setSimpan("peringatan");
          return false;
        }

        // Jika ada perubahan selama proses penyimpanan,
        // ulangi dengan data paling baru.
        if (dbRef.current === data) {
          dirty.current = false;
          setSimpan("tersimpan");
          return true;
        }
      }
    })();

    simpanBerjalan.current = proses;

    try {
      return await proses;
    } finally {
      if (simpanBerjalan.current === proses) {
        simpanBerjalan.current = null;
      }
    }
  }, []);

  useEffect(() => {
    if (!db || !dirty.current) return;

    setSimpan("menyimpan");
    window.clearTimeout(timer.current);

    timer.current = window.setTimeout(() => {
      void tulis();
    }, 350);
  }, [db, tulis]);

  useEffect(() => {
    const h = () => { if (dirty.current) { void tulis(); } };
    window.addEventListener("beforeunload", h);
    window.addEventListener("pagehide", h);
    return () => { window.removeEventListener("beforeunload", h); window.removeEventListener("pagehide", h); };
  }, [tulis]);

  // Cadangan otomatis internal (3 slot bergilir)
  const autoDirty = useRef(false);
  useEffect(() => {
    const id = window.setInterval(async () => {
      const d = dbRef.current;
      if (!d || !d.pengaturan.autoBackup || !autoDirty.current) return;
      autoDirty.current = false;
      const slot = (Number(lsGet("autoslot") ?? "0") + 1) % 3;
      lsSet("autoslot", String(slot));
      await kvSet("auto-" + slot, { waktu: nowISO(), db: d });
    }, 120000);
    return () => window.clearInterval(id);
  }, []);

  const user = useMemo(() => db?.users.find((u) => u.id === userId) ?? null, [db, userId]);

  const toast = useCallback((pesan: string, tipe: Toast["tipe"] = "ok") => {
    const id = uid();
    setToasts((t) => [...t, { id, pesan, tipe }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tipe === "err" ? 6000 : 3000);
  }, []);

  const konfirm: Ctx["konfirm"] = useCallback(
    (pesan, o = {}) => new Promise<boolean>((res) => setKon({ pesan, judul: o.judul ?? "Konfirmasi", yaLabel: o.yaLabel ?? "Ya, lanjutkan", bahaya: o.bahaya ?? false, selesai: res })),
    []
  );

  const can = useCallback((p: Perm, s?: Scope) => izin(dbRef.current ?? dbKosong(), user, p, s), [user]);

  const update: Ctx["update"] = useCallback((fn, o = {}) => {
    const cur = dbRef.current;
    if (!cur) return false;
    if (o.perm && !izin(cur, user, o.perm, o.scope)) {
      toast("Anda tidak memiliki hak akses untuk tindakan ini.", "err");
      return false;
    }
    const next = structuredClone(cur);
    const err = fn(next);
    if (typeof err === "string") { toast(err, "err"); return false; }
    if (o.log) {
      next.audit.unshift({ id: uid(), waktu: nowISO(), user: user?.username ?? "-", aksi: o.log, detail: "" });
      if (next.audit.length > 1000) next.audit.length = 1000;
    }
    dbRef.current = next; dirty.current = true; autoDirty.current = true;
    setDb(next);
    if (o.ok) toast(o.ok);
    return true;
  }, [user, toast]);

  const replaceDB = useCallback((d: DB, log?: string) => {
    const n = normalisasi(d);
    if (log) n.audit.unshift({ id: uid(), waktu: nowISO(), user: user?.username ?? "-", aksi: log, detail: "" });
    dbRef.current = n; dirty.current = true; autoDirty.current = true;
    setDb(n); setYear(n.aktif.tahunId); setSem(n.aktif.semester);
    if (!n.users.some((u) => u.id === userId)) { setUserId(null); ssSet("user", null); }
  }, [user, userId]);

  const go = useCallback((p: string, pr: Record<string, string> = {}) => { setPage(p); setParams(pr); window.scrollTo?.(0, 0); }, []);

  const logout = useCallback(() => { setUserId(null); ssSet("user", null); setPage("dashboard"); }, []);
  if (!db) return (
    <div className="flex min-h-screen items-center justify-center bg-navy-900 p-6 text-white">
      <div className="w-full max-w-xl rounded-xl border border-white/20 bg-white/10 p-6">
        <h1 className="mb-3 text-xl font-bold">Database E-Rapor belum tersedia</h1>
        <p className="whitespace-pre-line text-sm leading-6 text-white/90">
          {muatError ?? "Sedang memuat database sekolah..."}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900"
        >
          Coba lagi
        </button>
      </div>
    </div>
  );

  const overlays = (
    <>
      <div className="no-print fixed right-4 top-4 z-[100] flex w-80 max-w-[90vw] flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.id} className={`animate-[pop_.25s_ease-out] rounded-lg border-l-4 bg-white px-4 py-3 text-sm shadow-lg ${t.tipe === "ok" ? "border-emerald-500" : t.tipe === "err" ? "border-red-500" : "border-sky-500"}`}>
            <span className="mr-1">{t.tipe === "ok" ? "✅" : t.tipe === "err" ? "⚠️" : "ℹ️"}</span>{t.pesan}
          </div>
        ))}
      </div>
      {kon && (
        <div className="no-print fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4" role="dialog">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <h3 className="mb-2 text-lg font-bold text-navy-900">{kon.judul}</h3>
            <p className="mb-5 whitespace-pre-line text-sm text-slate-600">{kon.pesan}</p>
            <div className="flex justify-end gap-2">
              <button className="rounded-lg border px-4 py-2 text-sm hover:bg-slate-50" onClick={() => { kon.selesai(false); setKon(null); }}>Batal</button>
              <button className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${kon.bahaya ? "bg-red-600 hover:bg-red-700" : "bg-navy-800 hover:bg-navy-900"}`} onClick={() => { kon.selesai(true); setKon(null); }}>{kon.yaLabel}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );

  if (!user) {
    return (
      <>
        <Login db={db} onLogin={(u) => { setUserId(u.id); ssSet("user", u.id); setPage("dashboard"); }} />
        {overlays}
      </>
    );
  }

  const value: Ctx = {
    db, user, year: year || db.aktif.tahunId, sem, setYear, setSem, can, update, toast, konfirm, page, params, go, simpan, mode: modePenyimpanan, logout, replaceDB,
    simpanSekarang: async () => { await tulis(); },
  };
  return <C.Provider value={value}>{children}{overlays}</C.Provider>;
}

function Login({ db, onLogin }: { db: DB; onLogin: (u: User) => void }) {
  const [username, setUsername] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const u = db.users.find((x) => x.username.toLowerCase() === username.trim().toLowerCase());
    if (!u || u.pin !== hashPin(pin)) return setErr("Nama pengguna atau PIN salah.");
    onLogin(u);
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-navy-900 via-navy-800 to-sky-900 p-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-white p-8 shadow-2xl">
        <div className="mb-6 text-center">
          {db.sekolah.logo ? <img src={db.sekolah.logo} alt="Logo" className="mx-auto mb-3 h-16 w-16 object-contain" /> : <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-900 text-3xl text-gold">🎓</div>}
          <h1 className="text-xl font-extrabold text-navy-900">E-RAPOR DIGITAL</h1>
          <p className="text-sm font-semibold text-gold-dark">{db.sekolah.nama}</p>
          <p className="text-xs text-slate-500">Kurikulum Merdeka · Tahun Pelajaran {db.tahun.find((t) => t.id === db.aktif.tahunId)?.nama}</p>
        </div>
        <label className="mb-1 block text-sm font-medium text-slate-700">Nama pengguna</label>
        <input autoFocus value={username} onChange={(e) => setUsername(e.target.value)} className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-navy-800" />
        <label className="mb-1 block text-sm font-medium text-slate-700">PIN / Kata sandi</label>
        <input type="password" value={pin} onChange={(e) => setPin(e.target.value)} className="mb-3 w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-navy-800" />
        {err && <p className="mb-3 text-sm text-red-600">{err}</p>}
        <button className="w-full rounded-lg bg-navy-900 py-2.5 font-semibold text-white hover:bg-navy-800">Masuk</button>
        {db.pengaturan.demoDimuat && (
          <div className="mt-5 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
            <b>Akun DEMO</b> (PIN bawaan <b>1234</b>): <code>admin</code>, <code>kepsek</code>, <code>waka</code>, <code>guru1</code> … <code>guru8</code>. Guru 1–4 juga wali kelas X-A, X-B, XI-A, XII-A. Segera ganti PIN di Pengaturan › Hak Akses.
          </div>
        )}
        <p className="mt-4 text-center text-xs text-slate-400">Berjalan offline · data tersimpan di perangkat ini</p>
      </form>
    </div>
  );
}
