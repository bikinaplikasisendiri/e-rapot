import { ReactNode, useEffect, useMemo, useState } from "react";
import { Provider, useApp, NAMA_ROLE } from "./store";
import { Role, SEMESTERS, Semester } from "./types";
import { Dashboard } from "./pages/Dashboard";
import { Sekolah, GuruPage, SiswaPage, RombelPage, MapelPage, WaliPage, TahunPage } from "./pages/Master";
import { Struktur, CpTp, Kokurikuler } from "./pages/Kurikulum";
import { InputNilai, Olah, Deskripsi, Rekap } from "./pages/Penilaian";
import { Kehadiran, EkskulPage, CatatanPage, KarakterPage, PrestasiPage } from "./pages/Administrasi";
import { Pratinjau, CetakMassal, Arsip, StatusRapor, RiwayatRaporPage } from "./pages/Rapor";
import { BobotPage, FormatPage, AksesPage, BackupPage, AplikasiPage, GantiPin } from "./pages/Pengaturan";
import { Panduan } from "./pages/Panduan";

interface Item { id: string; label: string; ikon: string; roles?: Role[]; el: ReactNode }
interface Grup { id: string; label: string; ikon: string; items: Item[] }

function buatMenu(): Grup[] {
  return [
    { id: "dash", label: "Dashboard", ikon: "📊", items: [{ id: "dashboard", label: "Dashboard", ikon: "📊", el: <Dashboard /> }] },
    {
      id: "master", label: "Data Master", ikon: "🗂️", items: [
        { id: "m-sekolah", label: "Identitas Sekolah", ikon: "🏫", el: <Sekolah /> },
        { id: "m-guru", label: "Data Guru", ikon: "👨‍🏫", el: <GuruPage /> },
        { id: "m-siswa", label: "Data Peserta Didik", ikon: "🧑‍🎓", el: <SiswaPage /> },
        { id: "m-rombel", label: "Rombongan Belajar", ikon: "👥", el: <RombelPage /> },
        { id: "m-mapel", label: "Mata Pelajaran", ikon: "📚", el: <MapelPage /> },
        { id: "m-wali", label: "Wali Kelas", ikon: "🧑‍💼", el: <WaliPage /> },
        { id: "m-tahun", label: "Tahun Pelajaran & Semester", ikon: "📅", el: <TahunPage /> },
      ],
    },
    {
      id: "kur", label: "Kurikulum", ikon: "📘", items: [
        { id: "k-struktur", label: "Struktur Kurikulum", ikon: "🧱", el: <Struktur /> },
        { id: "k-cp", label: "Capaian Pembelajaran (CP)", ikon: "🎯", el: <CpTp mode="cp" /> },
        { id: "k-tp", label: "Tujuan Pembelajaran (TP)", ikon: "📝", el: <CpTp mode="tp" /> },
        { id: "k-atp", label: "Alur Tujuan Pembelajaran", ikon: "🧭", el: <CpTp mode="atp" /> },
        { id: "k-kok", label: "Kegiatan Kokurikuler", ikon: "🌱", el: <Kokurikuler /> },
      ],
    },
    {
      id: "nilai", label: "Penilaian", ikon: "✏️", items: [
        { id: "n-input", label: "Input Nilai", ikon: "⌨️", el: <InputNilai kategori="" /> },
        { id: "n-formatif", label: "Penilaian Formatif", ikon: "🔹", el: <InputNilai kategori="formatif" /> },
        { id: "n-sumatif", label: "Penilaian Sumatif", ikon: "🔷", el: <InputNilai kategori="sumatif" /> },
        { id: "n-praktik", label: "Penilaian Praktik", ikon: "🛠️", el: <InputNilai kategori="praktik" /> },
        { id: "n-proyek", label: "Penilaian Proyek", ikon: "🧩", el: <InputNilai kategori="proyek" /> },
        { id: "n-portofolio", label: "Penilaian Portofolio", ikon: "🗃️", el: <InputNilai kategori="portofolio" /> },
        { id: "n-olah", label: "Pengolahan Nilai Akhir", ikon: "🧮", el: <Olah /> },
        { id: "n-deskripsi", label: "Deskripsi Capaian", ikon: "💬", el: <Deskripsi /> },
        { id: "n-rekap", label: "Rekapitulasi Nilai", ikon: "📈", el: <Rekap /> },
      ],
    },
    {
      id: "adm", label: "Administrasi Peserta Didik", ikon: "🗒️", items: [
        { id: "a-hadir", label: "Data Kehadiran", ikon: "🕘", el: <Kehadiran /> },
        { id: "a-ekskul", label: "Ekstrakurikuler", ikon: "⚽", el: <EkskulPage /> },
        { id: "a-catatan", label: "Catatan Wali Kelas", ikon: "📓", el: <CatatanPage /> },
        { id: "a-karakter", label: "Perkembangan Karakter", ikon: "🌟", el: <KarakterPage /> },
        { id: "a-prestasi", label: "Prestasi Peserta Didik", ikon: "🏆", el: <PrestasiPage /> },
      ],
    },
    {
      id: "rapor", label: "Pengelolaan Rapor", ikon: "🖨️", items: [
        { id: "r-pratinjau", label: "Pratinjau & Cetak Rapor", ikon: "👁️", el: <Pratinjau /> },
        { id: "r-massal", label: "Cetak Rapor Massal", ikon: "📑", el: <CetakMassal /> },
        { id: "r-status", label: "Status Validasi Rapor", ikon: "✅", el: <StatusRapor /> },
        { id: "r-arsip", label: "Arsip Rapor", ikon: "🗄️", el: <Arsip /> },
        { id: "r-riwayat", label: "Riwayat Penerbitan", ikon: "🕓", el: <RiwayatRaporPage /> },
      ],
    },
    {
      id: "set", label: "Pengaturan", ikon: "⚙️", items: [
        { id: "p-identitas", label: "Identitas Sekolah", ikon: "🏫", roles: ["admin"], el: <Sekolah /> },
        { id: "p-bobot", label: "Bobot Penilaian", ikon: "⚖️", roles: ["admin", "waka", "guru"], el: <BobotPage /> },
        { id: "p-format", label: "Format Rapor", ikon: "📄", roles: ["admin"], el: <FormatPage /> },
        { id: "p-akses", label: "Hak Akses", ikon: "🔐", roles: ["admin"], el: <AksesPage /> },
        { id: "p-tahun", label: "Tahun Pelajaran", ikon: "📅", roles: ["admin"], el: <TahunPage /> },
        { id: "p-backup", label: "Backup dan Restore", ikon: "💾", roles: ["admin"], el: <BackupPage /> },
        { id: "p-app", label: "Pengaturan Aplikasi", ikon: "🛠️", roles: ["admin"], el: <AplikasiPage /> },
      ],
    },
    { id: "pan", label: "Panduan", ikon: "❓", items: [{ id: "panduan", label: "Panduan Penggunaan", ikon: "❓", el: <Panduan /> }] },
  ];
}

function Shell() {
  const { db, user, year, sem, setYear, setSem, page, go, simpan, mode, logout, params } = useApp();
  const [kecil, setKecil] = useState(false);
  const [buka, setBuka] = useState(false);
  const [terbuka, setTerbuka] = useState<Record<string, boolean>>({ master: true });
  const [q, setQ] = useState("");
  const [pin, setPin] = useState(false);
  const menu = useMemo(buatMenu, []);
  const boleh = (it: Item) => {
    if (it.roles && !it.roles.includes(user.role)) return false;
    if (it.id === "k-cp" && !db.pengaturan.modulCP) return false;
    if (it.id === "k-atp" && !db.pengaturan.modulATP) return false;
    return true;
  };
  const aktifItem = menu.flatMap((g) => g.items).find((i) => i.id === page);
  const grupAktif = menu.find((g) => g.items.some((i) => i.id === page));
  useEffect(() => { if (grupAktif) setTerbuka((p) => ({ ...p, [grupAktif.id]: true })); }, [grupAktif]);
  useEffect(() => { document.title = `E-Rapor ${db.sekolah.nama}`; }, [db.sekolah.nama]);

  const hasil = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (t.length < 2) return [];
    const r: { label: string; sub: string; page: string }[] = [];
    db.siswa.filter((s) => (s.nama + s.nis + s.nisn).toLowerCase().includes(t)).slice(0, 5).forEach((s) => r.push({ label: s.nama, sub: `Peserta didik · NIS ${s.nis}`, page: "m-siswa" }));
    db.guru.filter((g) => (g.nama + g.nip).toLowerCase().includes(t)).slice(0, 4).forEach((g) => r.push({ label: g.nama, sub: "Guru · " + g.nip, page: "m-guru" }));
    db.mapel.filter((m) => (m.nama + m.kode).toLowerCase().includes(t)).slice(0, 4).forEach((m) => r.push({ label: m.nama, sub: "Mata pelajaran", page: "m-mapel" }));
    return r;
  }, [q, db]);

  const sidebar = (
    <aside className={`no-print flex h-full shrink-0 flex-col bg-navy-900 text-slate-200 transition-all ${kecil ? "w-16" : "w-72"}`}>
      <div className="flex items-center gap-3 border-b border-white/10 p-3">
        {db.sekolah.logo ? <img src={db.sekolah.logo} alt="" className="h-10 w-10 shrink-0 rounded bg-white object-contain p-0.5" /> : <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gold text-xl">🎓</div>}
        {!kecil && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-extrabold text-white">E-RAPOR DIGITAL</div>
            <div className="truncate text-xs text-gold">{db.sekolah.nama}</div>
          </div>
        )}
      </div>
      <nav className="flex-1 overflow-y-auto p-2">
        {menu.map((g) => {
          const items = g.items.filter(boleh);
          if (!items.length) return null;
          if (g.items.length === 1) {
            const it = items[0];
            return <NavBtn key={g.id} ikon={g.ikon} label={g.label} aktif={page === it.id} kecil={kecil} onClick={() => { go(it.id); setBuka(false); }} />;
          }
          const o = terbuka[g.id] && !kecil;
          return (
            <div key={g.id} className="mb-0.5">
              <button onClick={() => (kecil ? (setKecil(false), setTerbuka((p) => ({ ...p, [g.id]: true }))) : setTerbuka((p) => ({ ...p, [g.id]: !p[g.id] })))} title={g.label}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-white/10 ${grupAktif?.id === g.id ? "text-gold" : ""}`}>
                <span className="text-lg">{g.ikon}</span>
                {!kecil && <><span className="flex-1">{g.label}</span><span className={`text-xs transition ${o ? "rotate-90" : ""}`}>▶</span></>}
              </button>
              {o && (
                <div className="ml-4 border-l border-white/10 pl-2">
                  {items.map((it) => <NavBtn key={it.id} ikon={it.ikon} label={it.label} aktif={page === it.id} kecil={false} sub onClick={() => { go(it.id); setBuka(false); }} />)}
                </div>
              )}
            </div>
          );
        })}
      </nav>
      <button onClick={() => setKecil(!kecil)} className="hidden border-t border-white/10 p-3 text-sm hover:bg-white/10 lg:block">{kecil ? "»" : "« Perkecil menu"}</button>
    </aside>
  );

  const ok = aktifItem && boleh(aktifItem);
  return (
    <div className="app-shell flex h-screen overflow-hidden" style={{ ["--mg" as string]: `${db.pengaturan.margin}mm` }}>
      <style>{`@page{size:A4 ${db.pengaturan.orientasi};margin:${db.pengaturan.margin}mm}`}</style>
      <div className="hidden lg:block">{sidebar}</div>
      {buka && (
        <div className="no-print fixed inset-0 z-40 flex lg:hidden">
          <div className="h-full">{sidebar}</div>
          <div className="flex-1 bg-black/50" onClick={() => setBuka(false)} />
        </div>
      )}
      <div className="print-root flex min-w-0 flex-1 flex-col overflow-y-auto">
        <header className="no-print sticky top-0 z-30 flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4 py-2.5 shadow-sm">
          <button className="rounded-lg border px-2.5 py-1.5 lg:hidden" onClick={() => setBuka(true)} aria-label="Menu">☰</button>
          <div className="hidden min-w-0 sm:block">
            <div className="truncate text-sm font-extrabold text-navy-900">{db.sekolah.nama}</div>
            <div className="text-xs text-slate-500">Kurikulum Merdeka</div>
          </div>
          <div className="relative min-w-40 flex-1 sm:max-w-sm">
            <input className="inp" placeholder="🔍 Pencarian global (siswa, guru, mapel)…" value={q} onChange={(e) => setQ(e.target.value)} />
            {q.trim().length >= 2 && (
              <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-lg border bg-white shadow-xl">
                {hasil.map((h, i) => (
                  <button key={i} className="block w-full border-b px-3 py-2 text-left text-sm last:border-0 hover:bg-navy-50" onClick={() => { go(h.page, { q }); setQ(""); }}>
                    <div className="font-medium">{h.label}</div><div className="text-xs text-slate-500">{h.sub}</div>
                  </button>
                ))}
                {!hasil.length && <div className="px-3 py-3 text-sm text-slate-400">Tidak ditemukan.</div>}
              </div>
            )}
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2 text-xs">
            <select value={year} onChange={(e) => setYear(e.target.value)} className="inp w-auto" title="Tahun pelajaran">
              {db.tahun.map((t) => <option key={t.id} value={t.id}>TP {t.nama}</option>)}
            </select>
            <select value={sem} onChange={(e) => setSem(e.target.value as Semester)} className="inp w-auto" title="Semester">
              {SEMESTERS.map((s) => <option key={s}>{s}</option>)}
            </select>
            {(year !== db.aktif.tahunId || sem !== db.aktif.semester) && <span className="rounded bg-amber-100 px-2 py-1 font-semibold text-amber-800">Bukan periode aktif</span>}
            <span title={`Penyimpanan: ${mode}`} className={`rounded px-2 py-1 font-medium ${simpan === "tersimpan" ? "bg-emerald-100 text-emerald-800" : simpan === "menyimpan" ? "bg-sky-100 text-sky-800" : "bg-red-100 text-red-700"}`}>
              {simpan === "tersimpan" ? "✔ Tersimpan" : simpan === "menyimpan" ? "… Menyimpan" : "⚠ Penyimpanan terbatas"}
            </span>
            <div className="rounded-lg bg-navy-50 px-3 py-1 text-right leading-tight">
              <div className="font-semibold text-navy-900">{user.nama}</div>
              <div className="text-[11px] text-slate-500">{NAMA_ROLE[user.role]}</div>
            </div>
            <button onClick={() => setPin(true)} className="rounded-lg border px-3 py-1.5 font-medium hover:bg-slate-50" title="Ganti PIN">🔑 PIN</button>
            <button onClick={logout} className="rounded-lg border px-3 py-1.5 font-medium hover:bg-slate-50">Keluar</button>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-6" key={page + JSON.stringify(params)}>
          {ok ? aktifItem!.el : (
            <div className="rounded-xl bg-white p-8 text-center text-slate-500">🔒 Menu ini tidak tersedia untuk peran {NAMA_ROLE[user.role]}.</div>
          )}
        </main>
      </div>
      {pin && <GantiPin onClose={() => setPin(false)} />}
    </div>
  );
}

function NavBtn({ ikon, label, aktif, kecil, onClick, sub }: { ikon: string; label: string; aktif: boolean; kecil: boolean; onClick: () => void; sub?: boolean }) {
  return (
    <button onClick={onClick} title={label} className={`mb-0.5 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition ${aktif ? "bg-gold font-bold text-navy-950" : "hover:bg-white/10"} ${sub ? "py-1.5 text-[13px]" : "font-semibold"}`}>
      <span className={sub ? "text-sm" : "text-lg"}>{ikon}</span>
      {!kecil && <span className="truncate">{label}</span>}
    </button>
  );
}

export default function App() {
  return (
    <Provider>
      <Shell />
    </Provider>
  );
}
