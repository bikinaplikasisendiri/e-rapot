import { useEffect, useState } from "react";
import { useApp, NAMA_ROLE, normalisasi } from "../store";
import { Badge, Btn, BukaFile, Card, Catatan, CrudPage, Modal, PageHead, Table, opsi } from "../components/ui";
import { DB, Komponen, Kategori, Role, User, fmtWaktu, k, nowISO, uid } from "../types";
import { bacaTeks, eksporCSV, eksporXLSX, unduh, Baris } from "../lib/io";
import { hashPin, hitungNilai, rombelNama, siswaMapelRombel } from "../lib/calc";
import { dbDemo, dbKosong, isiNilaiDemo } from "../lib/seed";
import { cadangInternal, kvGet, lsGet, lsSet, modePenyimpanan } from "../lib/storage";

/* ============ Bobot Penilaian ============ */
export function BobotPage() {
  const { db, user, update, can, toast } = useApp();
  const bolehBobot = can("bobot");
  const [kat, setKat] = useState<Kategori[]>(db.kategori);
  const [p, setP] = useState({ skalaMin: db.pengaturan.skalaMin, skalaMax: db.pengaturan.skalaMax, kkm: db.pengaturan.kkm, desimal: db.pengaturan.desimal });
  const [pred, setPred] = useState(db.pengaturan.predikat);
  const total = kat.filter((c) => c.aktif).reduce((a, c) => a + Number(c.bobot || 0), 0);
  const punya = db.mapel.find((m) => Object.values(m.pengampu).includes(user.guruId ?? "-"));
  const bolehKomp = user.role === "guru" ? !!punya : can("komponen");
  const simpanBobot = () => {
    if (total !== 100) return toast(`Total bobot kategori aktif harus 100% (sekarang ${total}%).`, "err");
    if (kat.some((c) => !c.nama.trim())) return toast("Nama kategori tidak boleh kosong.", "err");
    if (kat.some((c) => c.bobot < 0 || c.bobot > 100)) return toast("Bobot harus 0–100.", "err");
    update((d) => { d.kategori = kat.map((c) => ({ ...c, bobot: Number(c.bobot) })); }, { perm: "bobot", log: "Ubah bobot penilaian: " + kat.filter((c) => c.aktif).map((c) => `${c.nama} ${c.bobot}%`).join(", "), ok: "Bobot penilaian disimpan." });
  };
  const simpanSkala = () => {
    if (p.skalaMin >= p.skalaMax) return toast("Nilai minimum harus lebih kecil dari maksimum.", "err");
    if (p.kkm < p.skalaMin || p.kkm > p.skalaMax) return toast("KKM harus berada dalam rentang nilai.", "err");
    if (pred.some((x) => !x.huruf.trim())) return toast("Predikat tidak boleh kosong.", "err");
    update((d) => { d.pengaturan = { ...d.pengaturan, ...p, predikat: [...pred].sort((a, b) => b.min - a.min) }; }, { perm: "bobot", log: "Ubah skala/predikat nilai", ok: "Skala dan predikat disimpan." });
  };
  const adaNilaiKomp = (id: string) => Object.keys(db.nilai).some((x) => x.split("|")[4] === id);
  return (
    <div>
      <PageHead judul="Pengaturan Bobot Penilaian" desk="Nilai Akhir = Σ (rata-rata kategori × bobot). Contoh: (Formatif × 30%) + (Sumatif × 70%). Total bobot kategori aktif harus 100%." />
      {!bolehBobot && <Catatan w="biru">Bobot kategori dan skala hanya dapat diubah Admin/Waka Kurikulum. Anda dapat mengelola komponen penilaian mata pelajaran yang Anda ampu.</Catatan>}
      <Card className="mb-4" judul="Kategori penilaian & bobot" aksi={<Badge w={total === 100 ? "hijau" : "merah"}>Total aktif: {total}%</Badge>}>
        <Table rows={kat} cols={[
          { key: "nama", label: "Kategori", render: (c) => <input className="inp" disabled={!bolehBobot} value={c.nama} onChange={(e) => setKat(kat.map((x) => (x.id === c.id ? { ...x, nama: e.target.value } : x)))} /> },
          { key: "bobot", label: "Bobot (%)", render: (c) => <input className="inp w-24" type="number" min={0} max={100} disabled={!bolehBobot} value={c.bobot} onChange={(e) => setKat(kat.map((x) => (x.id === c.id ? { ...x, bobot: Number(e.target.value) } : x)))} /> },
          { key: "aktif", label: "Digunakan", render: (c) => <label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={!bolehBobot} checked={c.aktif} onChange={(e) => setKat(kat.map((x) => (x.id === c.id ? { ...x, aktif: e.target.checked } : x)))} /> {c.aktif ? "Aktif" : "Nonaktif"}</label> },
          { key: "n", label: "Komponen", render: (c) => db.komponen.filter((x) => x.kategoriId === c.id).length },
          { key: "x", label: "", render: (c) => bolehBobot && <Btn v="danger" sm onClick={() => { if (db.komponen.some((x) => x.kategoriId === c.id)) return toast("Hapus/pindahkan komponen kategori ini terlebih dahulu.", "err"); setKat(kat.filter((x) => x.id !== c.id)); }}>Hapus</Btn> },
        ]} />
        {bolehBobot && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Btn v="ghost" onClick={() => setKat([...kat, { id: "kat" + uid(), nama: "Kategori baru", bobot: 0, aktif: false }])}>＋ Tambah kategori</Btn>
            <Btn onClick={simpanBobot}>💾 Simpan bobot</Btn>
            {JSON.stringify(kat) !== JSON.stringify(db.kategori) && <span className="self-center text-xs text-amber-700">Ada perubahan yang belum disimpan.</span>}
          </div>
        )}
      </Card>
      <Card className="mb-4" judul="Rentang nilai, KKM, pembulatan, dan predikat">
        <div className="grid gap-3 sm:grid-cols-4">
          {([["skalaMin", "Nilai minimum"], ["skalaMax", "Nilai maksimum"], ["kkm", "KKM / ketuntasan TP"], ["desimal", "Desimal nilai akhir (0–2)"]] as const).map(([key, label]) => (
            <label key={key} className="text-sm font-medium text-slate-700">{label}<input className="inp mt-0.5" type="number" disabled={!bolehBobot} min={0} max={key === "desimal" ? 2 : undefined} value={p[key]} onChange={(e) => setP({ ...p, [key]: Number(e.target.value) })} /></label>
          ))}
        </div>
        <div className="mt-3 text-sm font-medium text-slate-700">Predikat nilai</div>
        <div className="mt-1 grid gap-2 sm:grid-cols-2">
          {pred.map((x, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-xs text-slate-500">≥</span><input className="inp w-20" type="number" disabled={!bolehBobot} value={x.min} onChange={(e) => setPred(pred.map((y, j) => (j === i ? { ...y, min: Number(e.target.value) } : y)))} />
              <input className="inp w-16" disabled={!bolehBobot} value={x.huruf} onChange={(e) => setPred(pred.map((y, j) => (j === i ? { ...y, huruf: e.target.value } : y)))} />
              <input className="inp" disabled={!bolehBobot} value={x.ket} onChange={(e) => setPred(pred.map((y, j) => (j === i ? { ...y, ket: e.target.value } : y)))} />
              {bolehBobot && <Btn v="ghost" sm onClick={() => setPred(pred.filter((_, j) => j !== i))}>✕</Btn>}
            </div>
          ))}
        </div>
        {bolehBobot && <div className="mt-3 flex gap-2"><Btn v="ghost" onClick={() => setPred([...pred, { min: 0, huruf: "", ket: "" }])}>＋ Predikat</Btn><Btn onClick={simpanSkala}>💾 Simpan skala & predikat</Btn></div>}
      </Card>
      <CrudPage<Komponen>
        judul="Komponen penilaian" desk="Tambah/ubah/hapus komponen (mis. Formatif 1, Sumatif Lingkup Materi, Praktik, Proyek). Kosongkan “mata pelajaran” agar berlaku untuk semua." label="komponen"
        rows={user.role === "guru" ? db.komponen.filter((c) => c.mapelIds.length === 0 || c.mapelIds.some((m) => db.mapel.find((x) => x.id === m)?.pengampu && Object.values(db.mapel.find((x) => x.id === m)!.pengampu).includes(user.guruId ?? "-"))) : db.komponen}
        boleh={bolehKomp} teks={(c) => c.nama}
        baru={() => ({ id: "", nama: "", kategoriId: db.kategori[0]?.id ?? "", aktif: true, wajib: false, mapelIds: [] })}
        fields={[
          { key: "nama", label: "Nama komponen", wajib: true }, { key: "kategoriId", label: "Kategori", type: "select", wajib: true, opsi: opsi(db.kategori, (c) => c.id, (c) => c.nama) },
          { key: "aktif", label: "Aktif (digunakan)", type: "checkbox" }, { key: "wajib", label: "Wajib diisi (nilai akhir tidak dihitung bila kosong)", type: "checkbox" },
          { key: "mapelIds", label: "Berlaku untuk mata pelajaran (kosong = semua)", type: "multi", opsi: opsi(db.mapel.filter((m) => user.role !== "guru" || Object.values(m.pengampu).includes(user.guruId ?? "-")), (m) => m.id, (m) => m.nama) },
        ]}
        cols={[
          { key: "nama", label: "Komponen" }, { key: "kat", label: "Kategori", render: (c) => db.kategori.find((x) => x.id === c.kategoriId)?.nama },
          { key: "aktif", label: "Status", render: (c) => <Badge w={c.aktif ? "hijau" : "abu"}>{c.aktif ? "Aktif" : "Nonaktif"}</Badge> }, { key: "wajib", label: "Wajib", render: (c) => (c.wajib ? "Ya" : "Tidak") },
          { key: "m", label: "Mata pelajaran", render: (c) => (c.mapelIds.length ? c.mapelIds.map((m) => db.mapel.find((x) => x.id === m)?.kode).join(", ") : "Semua") },
        ]}
        onSave={(v, baru) => {
          if (user.role === "guru" && !(v.mapelIds as string[]).length) return "Guru harus memilih mata pelajaran yang diampu.";
          const scope = { mapelId: (v.mapelIds as string[])[0] };
          return update((d) => { if (baru) d.komponen.push({ ...(v as Komponen), id: uid() }); else d.komponen = d.komponen.map((c) => (c.id === v.id ? (v as Komponen) : c)); }, { perm: "komponen", scope, log: `Simpan komponen ${v.nama}`, ok: "Komponen disimpan." });
        }}
        onDelete={(c) => {
          if (adaNilaiKomp(c.id)) return update(() => "Komponen sudah memiliki nilai. Nonaktifkan saja agar data nilai aman.");
          update((d) => { d.komponen = d.komponen.filter((x) => x.id !== c.id); d.tp.forEach((t) => (t.komponenIds = t.komponenIds.filter((x) => x !== c.id))); }, { perm: "komponen", scope: { mapelId: c.mapelIds[0] }, log: `Hapus komponen ${c.nama}`, ok: "Komponen dihapus." });
        }}
      />
    </div>
  );
}

/* ============ Format Rapor ============ */
export function FormatPage() {
  const { db, update, can, toast } = useApp();
  const [p, setP] = useState({ ...db.pengaturan });
  const [dim, setDim] = useState(db.pengaturan.dimensiKarakter.join("\n"));
  const boleh = can("pengaturan");
  const cb = (key: "nomorHalaman" | "tampilLogo" | "kolomDeskripsi" | "ttdOrtu", label: string) => (
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={!boleh} checked={p[key]} onChange={(e) => setP({ ...p, [key]: e.target.checked })} /> {label}</label>
  );
  return (
    <div>
      <PageHead judul="Pengaturan Format Rapor" desk="Atur tampilan rapor A4. Perubahan berlaku untuk pratinjau dan cetak; rapor terbit (arsip) mengikuti isi saat diterbitkan, format cetak mengikuti pengaturan ini." />
      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Judul rapor<input className="inp mt-0.5" disabled={!boleh} value={p.judul} onChange={(e) => setP({ ...p, judul: e.target.value })} /></label>
          <label className="text-sm font-medium">Tempat penerbitan (kosong = kota sekolah)<input className="inp mt-0.5" disabled={!boleh} value={p.tempat} onChange={(e) => setP({ ...p, tempat: e.target.value })} /></label>
          <label className="text-sm font-medium">Margin halaman (mm)<input className="inp mt-0.5" type="number" min={5} max={40} disabled={!boleh} value={p.margin} onChange={(e) => setP({ ...p, margin: Number(e.target.value) })} /></label>
          <label className="text-sm font-medium">Ukuran huruf (pt)<input className="inp mt-0.5" type="number" min={8} max={14} disabled={!boleh} value={p.fontPt} onChange={(e) => setP({ ...p, fontPt: Number(e.target.value) })} /></label>
          <label className="text-sm font-medium">Orientasi kertas A4
            <select className="inp mt-0.5" disabled={!boleh} value={p.orientasi} onChange={(e) => setP({ ...p, orientasi: e.target.value as "portrait" | "landscape" })}><option value="portrait">Potret (portrait)</option><option value="landscape">Lanskap (landscape)</option></select></label>
          <div className="space-y-2 pt-1">{cb("nomorHalaman", "Tampilkan nomor halaman")}{cb("tampilLogo", "Tampilkan logo sekolah")}{cb("kolomDeskripsi", "Tampilkan kolom capaian pembelajaran")}{cb("ttdOrtu", "Tampilkan kolom tanda tangan orang tua/wali")}</div>
          <label className="text-sm font-medium sm:col-span-2">Dimensi perkembangan karakter (satu per baris)<textarea rows={5} className="inp mt-0.5" disabled={!boleh} value={dim} onChange={(e) => setDim(e.target.value)} /></label>
        </div>
        {boleh && <div className="mt-4 flex justify-end"><Btn onClick={() => {
          if (p.margin < 5 || p.margin > 40) return toast("Margin 5–40 mm.", "err");
          update((d) => { d.pengaturan = { ...d.pengaturan, ...p, dimensiKarakter: dim.split("\n").map((x) => x.trim()).filter(Boolean) }; }, { perm: "pengaturan", log: "Ubah format rapor", ok: "Format rapor disimpan." });
        }}>💾 Simpan format</Btn></div>}
      </Card>
    </div>
  );
}

/* ============ Hak Akses ============ */
export function AksesPage() {
  const { db, user, update, can } = useApp();
  return (
    <CrudPage<User>
      judul="Pengaturan Hak Akses" desk="Akun lokal dengan PIN/kata sandi. Hak akses diterapkan pada setiap fungsi penyimpanan, bukan hanya menyembunyikan menu." label="pengguna"
      rows={db.users} boleh={can("user")} teks={(u) => u.nama + u.username}
      catatan={<Catatan>PIN disimpan dalam bentuk hash pada perangkat ini. Ganti PIN bawaan <b>1234</b> sebelum digunakan. Admin: kelola semua · Kepala Sekolah: lihat/menerbitkan rapor · Waka: kurikulum, validasi & buka kunci nilai · Guru: input nilai mapel yang diampu; wali kelas: administrasi & rapor kelasnya.</Catatan>}
      baru={() => ({ id: "", username: "", nama: "", role: "guru", pin: "", guruId: "" })}
      toFormVals={(u) => ({ ...u, pin: "" })}
      fields={[
        { key: "username", label: "Nama pengguna", wajib: true }, { key: "nama", label: "Nama tampilan", wajib: true },
        { key: "role", label: "Peran", type: "select", wajib: true, opsi: (Object.keys(NAMA_ROLE) as Role[]).map((r) => ({ value: r, label: NAMA_ROLE[r] })) },
        { key: "guruId", label: "Terhubung ke data guru (wajib untuk peran Guru)", type: "select", opsi: opsi(db.guru, (g) => g.id, (g) => g.nama) },
        { key: "pin", label: "PIN / kata sandi baru", type: "password", hint: "Minimal 4 karakter. Kosongkan saat ubah bila tidak ingin mengganti." },
      ]}
      cols={[{ key: "username", label: "Pengguna" }, { key: "nama", label: "Nama" }, { key: "role", label: "Peran", render: (u) => NAMA_ROLE[u.role] }, { key: "g", label: "Guru", render: (u) => db.guru.find((g) => g.id === u.guruId)?.nama ?? "-" }]}
      onSave={(v, baru) => {
        const un = String(v.username).trim();
        if (db.users.some((u) => u.username.toLowerCase() === un.toLowerCase() && u.id !== v.id)) return "Nama pengguna sudah digunakan.";
        if (v.role === "guru" && !v.guruId) return "Pilih data guru untuk peran Guru.";
        if (baru && String(v.pin).length < 4) return "PIN minimal 4 karakter.";
        if (v.pin && String(v.pin).length < 4) return "PIN minimal 4 karakter.";
        const lama = db.users.find((u) => u.id === v.id);
        if (lama?.role === "admin" && v.role !== "admin" && db.users.filter((u) => u.role === "admin").length === 1) return "Harus ada minimal satu Admin.";
        return update((d) => {
          const x: User = { id: v.id || uid(), username: un, nama: v.nama, role: v.role, guruId: v.role === "guru" ? v.guruId : undefined, pin: v.pin ? hashPin(v.pin) : lama?.pin ?? "" };
          if (baru) d.users.push(x); else d.users = d.users.map((u) => (u.id === x.id ? x : u));
        }, { perm: "user", log: `${baru ? "Tambah" : "Ubah"} pengguna ${un}`, ok: "Pengguna disimpan." });
      }}
      onDelete={(u) => {
        if (u.id === user.id) return update(() => "Anda tidak dapat menghapus akun yang sedang digunakan.");
        if (u.role === "admin" && db.users.filter((x) => x.role === "admin").length === 1) return update(() => "Harus ada minimal satu Admin.");
        update((d) => { d.users = d.users.filter((x) => x.id !== u.id); }, { perm: "user", log: `Hapus pengguna ${u.username}`, ok: "Pengguna dihapus." });
      }}
    />
  );
}

export function GantiPin({ onClose }: { onClose: () => void }) {
  const { user, update } = useApp();
  const [a, setA] = useState(""), [b, setB] = useState(""), [c, setC] = useState(""), [err, setErr] = useState("");
  return (
    <Modal judul="Ganti PIN saya" onClose={onClose} lebar="max-w-sm" footer={<><Btn v="ghost" onClick={onClose}>Batal</Btn><Btn onClick={() => {
      if (user.pin !== hashPin(a)) return setErr("PIN lama salah.");
      if (b.length < 4) return setErr("PIN baru minimal 4 karakter.");
      if (b !== c) return setErr("Konfirmasi PIN tidak sama.");
      if (update((d) => { d.users.find((u) => u.id === user.id)!.pin = hashPin(b); }, { log: "Ganti PIN", ok: "PIN berhasil diganti." })) onClose();
    }}>Simpan</Btn></>}>
      {err && <div className="mb-2 rounded bg-red-50 p-2 text-sm text-red-700">{err}</div>}
      {[["PIN lama", a, setA], ["PIN baru", b, setB], ["Ulangi PIN baru", c, setC]].map(([l, v, s]) => (
        <label key={l as string} className="mb-2 block text-sm font-medium">{l as string}<input type="password" className="inp mt-0.5" value={v as string} onChange={(e) => (s as (x: string) => void)(e.target.value)} /></label>
      ))}
    </Modal>
  );
}

/* ============ Backup & Restore ============ */
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
function validasiBackup(o: unknown): { db?: DB; error?: string; waktu?: string } {
  try {
    const x = o as { db?: Partial<DB>; app?: string; waktu?: string } & Partial<DB>;
    const d = (x.app ? x.db : x) as Partial<DB> | undefined;
    if (!d || typeof d !== "object") return { error: "Struktur file tidak dikenali." };
    const wajibArr = ["siswa", "guru", "rombel", "mapel", "tahun", "sem", "users", "kategori", "komponen"] as const;
    for (const key of wajibArr) if (!Array.isArray(d[key])) return { error: `Data "${key}" tidak ditemukan atau rusak.` };
    for (const key of ["nilai", "kunci", "hadir", "rapor"] as const) if (!d[key] || typeof d[key] !== "object") return { error: `Data "${key}" tidak ditemukan atau rusak.` };
    if (!d.sekolah || !d.pengaturan || !d.aktif) return { error: "Data sekolah/pengaturan tidak lengkap." };
    if (!d.users!.some((u) => u.role === "admin")) return { error: "File tidak memuat akun Admin." };
    return { db: normalisasi(d), waktu: x.waktu };
  } catch { return { error: "File tidak dapat diproses." }; }
}

export function BackupPage() {
  const { db, replaceDB, konfirm, toast, go } = useApp();
  const [pre, setPre] = useState<{ db: DB; nama: string; waktu?: string } | null>(null);
  const [auto, setAuto] = useState<{ key: string; waktu: string; label: string; db: DB }[]>([]);
  const [, setTick] = useState(0);
  useEffect(() => {
    (async () => {
      const out: { key: string; waktu: string; label: string; db: DB }[] = [];
      for (const kk of ["auto-0", "auto-1", "auto-2", "pra-0", "pra-1", "pra-2"]) {
        const v = await kvGet<{ waktu: string; label?: string; db: DB }>(kk);
        if (v?.db) out.push({ key: kk, waktu: v.waktu, label: kk.startsWith("auto") ? "Otomatis" : "Sebelum perubahan: " + (v.label ?? ""), db: v.db });
      }
      setAuto(out.sort((a, b) => b.waktu.localeCompare(a.waktu)));
    })();
  }, []);
  const backup = () => {
    unduh(`backup-erapor-alghifari-${stamp()}.json`, JSON.stringify({ app: "e-rapor-sma-it-al-ghifari", versi: 1, waktu: nowISO(), db }), "application/json");
    lsSet("lastBackup", nowISO()); setTick((x) => x + 1); toast("Backup diunduh. Simpan file di tempat aman (flashdisk/cloud pribadi).");
  };
  const pilihFile = async (f: File) => {
    try {
      const r = validasiBackup(JSON.parse(await bacaTeks(f)));
      if (r.error || !r.db) return toast("File tidak valid: " + (r.error ?? ""), "err");
      setPre({ db: r.db, nama: f.name, waktu: r.waktu });
    } catch { toast("File bukan JSON yang valid.", "err"); }
  };
  const pulihkan = async (d: DB, ket: string) => {
    if (!(await konfirm(`Pulihkan data dari ${ket}?\n\nSeluruh data saat ini akan DIGANTI. Cadangan otomatis data saat ini dibuat dan diunduh sebelum pemulihan.`, { judul: "Konfirmasi restore", yaLabel: "Ya, pulihkan", bahaya: true }))) return;
    await cadangInternal(db, "sebelum restore");
    unduh(`pra-restore-${stamp()}.json`, JSON.stringify({ app: "e-rapor-sma-it-al-ghifari", versi: 1, waktu: nowISO(), db }), "application/json");
    replaceDB(d, "Restore data dari " + ket);
    setPre(null); toast("Data berhasil dipulihkan.");
  };
  const terakhir = lsGet("lastBackup");
  const nilaiRows = (): Baris[] => {
    const out: Baris[] = [];
    for (const m of db.mapel) for (const rid of m.rombelIds) for (const s of siswaMapelRombel(db, m, rid)) {
      for (const sm of ["Ganjil", "Genap"] as const) for (const y of db.tahun) {
        const h = hitungNilai(db, y.id, sm, m.id, s.id);
        if (h.status === "kosong" && !h.manual) continue;
        const r: Baris = { "Tahun Pelajaran": y.nama, Semester: sm, Rombel: rombelNama(db, rid), NIS: s.nis, Nama: s.nama, "Mata Pelajaran": m.nama };
        db.komponen.filter((c) => db.nilai[k(y.id, sm, m.id, s.id, c.id)] !== undefined).forEach((c) => { r[c.nama] = db.nilai[k(y.id, sm, m.id, s.id, c.id)]; });
        r["Nilai Akhir"] = h.akhir ?? ""; out.push(r);
      }
    }
    return out;
  };
  return (
    <div>
      <PageHead judul="Backup dan Restore" desk="Seluruh data tersimpan di perangkat ini. Lakukan backup berkala ke file JSON dan simpan di tempat terpisah." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card judul="💾 Backup seluruh database">
          <p className="mb-3 text-sm text-slate-600">Terakhir backup: <b>{terakhir ? fmtWaktu(terakhir) : "belum pernah"}</b></p>
          <Btn v="gold" onClick={backup}>⬇ Unduh backup (JSON)</Btn>
        </Card>
        <Card judul="♻️ Restore dari file">
          <p className="mb-3 text-sm text-slate-600">File divalidasi lebih dahulu. Sebelum data diganti, cadangan otomatis dibuat.</p>
          <BukaFile label="⬆ Pilih file backup (.json)" accept=".json,application/json" onFile={pilihFile} v="navy" />
        </Card>
        <Card judul="📤 Ekspor data">
          <div className="flex flex-wrap gap-2">
            <Btn v="ghost" onClick={() => eksporXLSX("data-peserta-didik", { Siswa: db.siswa.map((s) => ({ NIS: s.nis, NISN: s.nisn, Nama: s.nama, JK: s.jk, Rombel: rombelNama(db, s.rombelId), Status: s.status, Ayah: s.ayah, Ibu: s.ibu, Telepon: s.telpOrtu })) })}>Peserta didik (Excel)</Btn>
            <Btn v="ghost" onClick={() => eksporCSV("data-guru", db.guru.map((g) => ({ NIP: g.nip, Nama: g.nama, JK: g.jk, Telepon: g.telepon, Status: g.status })))}>Guru (CSV)</Btn>
            <Btn v="ghost" onClick={() => eksporXLSX("nilai-seluruhnya", { Nilai: nilaiRows() })}>Nilai (Excel)</Btn>
            <Btn v="ghost" onClick={() => eksporCSV("nilai-seluruhnya", nilaiRows())}>Nilai (CSV)</Btn>
            <Btn v="ghost" onClick={() => eksporCSV("kehadiran", Object.entries(db.hadir).map(([key, h]) => { const [y, s, id] = key.split("|"); const sw = db.siswa.find((x) => x.id === id); return { "Tahun Pelajaran": db.tahun.find((t) => t.id === y)?.nama ?? y, Semester: s, NIS: sw?.nis ?? "", Nama: sw?.nama ?? "", Sakit: h.sakit, Izin: h.izin, Alpa: h.alpa, "Hari efektif": h.efektif ?? "" }; }))}>Kehadiran (CSV)</Btn>
          </div>
        </Card>
        <Card judul="🖨 Rapor & arsip">
          <div className="flex flex-wrap gap-2"><Btn v="ghost" onClick={() => go("r-massal")}>Cetak seluruh rapor (PDF) →</Btn><Btn v="ghost" onClick={() => go("r-arsip")}>Arsip per tahun/semester →</Btn></div>
        </Card>
      </div>
      <Card className="mt-4" judul="🛟 Pemulihan dari cadangan internal otomatis">
        <p className="mb-2 text-xs text-slate-500">Dibuat otomatis tiap beberapa menit setelah ada perubahan, serta sebelum restore, hapus siswa, kenaikan kelas, dan kelulusan (masing-masing 3 slot terakhir).</p>
        <Table rows={auto.map((a) => ({ ...a, id: a.key }))} kosong="Belum ada cadangan internal." cols={[
          { key: "waktu", label: "Waktu", render: (a) => fmtWaktu(a.waktu) }, { key: "label", label: "Jenis" }, { key: "n", label: "Isi", render: (a) => `${a.db.siswa?.length ?? 0} siswa · ${a.db.mapel?.length ?? 0} mapel` },
          { key: "a", label: "", render: (a) => <Btn v="soft" sm onClick={() => pulihkan(normalisasi(a.db), "cadangan internal " + fmtWaktu(a.waktu))}>Pulihkan</Btn> },
        ]} />
      </Card>
      {pre && (
        <Modal judul="Konfirmasi restore" onClose={() => setPre(null)} footer={<><Btn v="ghost" onClick={() => setPre(null)}>Batal</Btn><Btn v="danger" onClick={() => pulihkan(pre.db, "file " + pre.nama)}>Ganti data dengan file ini</Btn></>}>
          <p className="mb-2 text-sm">File <b>{pre.nama}</b> valid{pre.waktu ? ` (dibuat ${fmtWaktu(pre.waktu)})` : ""}. Isi:</p>
          <ul className="mb-3 list-disc pl-6 text-sm"><li>{pre.db.siswa.length} peserta didik, {pre.db.guru.length} guru, {pre.db.rombel.length} rombel, {pre.db.mapel.length} mata pelajaran</li><li>{Object.keys(pre.db.nilai).length} entri nilai, {Object.values(pre.db.rapor).filter((r) => r.status === "terbit").length} rapor terbit</li><li>Sekolah: {pre.db.sekolah.nama}</li></ul>
          <Catatan w="merah">Data saat ini akan diganti. Cadangan otomatis akan diunduh terlebih dahulu.</Catatan>
        </Modal>
      )}
    </div>
  );
}

/* ============ Pengaturan Aplikasi ============ */
export function AplikasiPage() {
  const { db, user, update, replaceDB, konfirm, toast, simpan } = useApp();
  const [persist, setPersist] = useState<string>("—");
  useEffect(() => { navigator.storage?.persisted?.().then((x) => setPersist(x ? "Aktif" : "Belum")).catch(() => setPersist("Tidak didukung")); }, []);
  return (
    <div>
      <PageHead judul="Pengaturan Aplikasi" desk="Penyimpanan, cadangan otomatis, dan pengelolaan data DEMO." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card judul="Penyimpanan">
          <ul className="space-y-1 text-sm"><li>Mesin penyimpanan: <b>{modePenyimpanan}</b></li><li>Status: <Badge w={simpan === "tersimpan" ? "hijau" : "kuning"}>{simpan}</Badge></li><li>Penyimpanan permanen browser: <b>{persist}</b></li><li>Pengguna masuk: <b>{user.nama}</b></li></ul>
          <div className="mt-3 flex flex-wrap gap-2">
            <Btn v="ghost" onClick={async () => { const ok = await navigator.storage?.persist?.(); setPersist(ok ? "Aktif" : "Ditolak"); toast(ok ? "Penyimpanan permanen diaktifkan." : "Browser tidak memberi izin penyimpanan permanen.", ok ? "ok" : "info"); }}>Minta penyimpanan permanen</Btn>
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={db.pengaturan.autoBackup} onChange={(e) => update((d) => { d.pengaturan.autoBackup = e.target.checked; }, { perm: "pengaturan", log: "Ubah cadangan otomatis" })} /> Cadangan internal otomatis (setiap ±2 menit bila ada perubahan)</label>
          <p className="mt-3 rounded bg-amber-50 p-2 text-xs text-amber-900">Data tersimpan di browser perangkat ini. Menghapus data situs/riwayat browser dapat menghapusnya — selalu lakukan backup JSON berkala.</p>
        </Card>
        <Card judul="Data DEMO">
          <p className="mb-3 text-sm text-slate-600">Data contoh diberi label DEMO dan tidak berisi data peserta didik asli. Nilai contoh hanya dibuat atas permintaan Anda.</p>
          <div className="flex flex-col items-start gap-2">
            <Btn v="soft" onClick={async () => { if (await konfirm("Isi nilai contoh DEMO (angka acak deterministik) untuk SELURUH mapel pada periode aktif? Digunakan hanya untuk uji coba; tidak menimpa nilai yang sudah diisi guru pada sel lain.", { yaLabel: "Isi nilai DEMO" })) { update((d) => { isiNilaiDemo(d); }, { perm: "pengaturan", ok: "Nilai contoh DEMO diisi untuk periode aktif." }); } }}>🧪 Isi nilai contoh DEMO (periode aktif)</Btn>
            <Btn v="ghost" onClick={async () => { if (await konfirm("Ganti seluruh data dengan data master DEMO (tanpa nilai)? Data saat ini akan hilang — cadangan internal dibuat otomatis.", { bahaya: true, yaLabel: "Ganti dengan DEMO" })) { await cadangInternal(db, "sebelum muat DEMO"); replaceDB(dbDemo(), "Muat data DEMO"); toast("Data DEMO dimuat. Silakan masuk kembali bila diminta."); } }}>♻ Muat ulang data master DEMO</Btn>
            <Btn v="danger" onClick={async () => {
              if (!(await konfirm("Kosongkan SEMUA data (peserta didik, guru, rombel, mapel, nilai, rapor, dsb.) dan mulai dari nol?\n\nIdentitas sekolah, pengaturan, dan akun Admin dipertahankan. Cadangan internal dibuat otomatis.", { bahaya: true, yaLabel: "Kosongkan data", judul: "Kosongkan data" }))) return;
              await cadangInternal(db, "sebelum kosongkan data");
              const baru = dbKosong();
              baru.sekolah = { ...db.sekolah, kepsek: db.sekolah.kepsek.includes("DEMO") ? "" : db.sekolah.kepsek, waka: db.sekolah.waka.includes("DEMO") ? "" : db.sekolah.waka };
              baru.pengaturan = { ...db.pengaturan, demoDimuat: false };
              baru.users = db.users.filter((u) => u.role === "admin");
              baru.tahun = db.tahun; baru.sem = db.sem; baru.aktif = db.aktif; baru.kategori = db.kategori; baru.kelompok = db.kelompok;
              baru.komponen = db.komponen;
              replaceDB(baru, "Kosongkan data (mulai baru)"); toast("Data dikosongkan. Mulai dengan mengisi guru, rombel, mata pelajaran, dan peserta didik.");
            }}>🗑 Kosongkan semua data (mulai baru)</Btn>
          </div>
        </Card>
        <Card judul="Tentang aplikasi" className="lg:col-span-2">
          <p className="text-sm text-slate-600">E-Rapor Digital {db.sekolah.nama} · Kurikulum Merdeka (Fase E & F) · Berjalan offline sepenuhnya di browser, tanpa server. Seluruh pustaka (termasuk pengolah Excel/CSV) dibundel lokal dalam satu berkas <code>index.html</code>.</p>
        </Card>
      </div>
    </div>
  );
}
