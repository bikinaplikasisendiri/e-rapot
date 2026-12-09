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
  const [akunBuka, setAkunBuka] = useState(false);
  const menu = useMemo(buatMenu, []);

  const boleh = (it: Item) => {
    if (it.roles && !it.roles.includes(user.role)) return false;
    if (it.id === "k-cp" && !db.pengaturan.modulCP) return false;
    if (it.id === "k-atp" && !db.pengaturan.modulATP) return false;
    return true;
  };

  const aktifItem = menu.flatMap((g) => g.items).find((i) => i.id === page);
  const grupAktif = menu.find((g) => g.items.some((i) => i.id === page));

  useEffect(() => {
    if (grupAktif) setTerbuka((p) => ({ ...p, [grupAktif.id]: true }));
  }, [grupAktif]);

  useEffect(() => {
    document.title = `E-Rapor ${db.sekolah.nama}`;
  }, [db.sekolah.nama]);

  useEffect(() => {
    setBuka(false);
  }, [page]);

  const hasil = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (t.length < 2) return [];

    const r: { label: string; sub: string; page: string }[] = [];

    db.siswa
      .filter((s) => (s.nama + s.nis + s.nisn).toLowerCase().includes(t))
      .slice(0, 5)
      .forEach((s) => r.push({
        label: s.nama,
        sub: `Peserta didik · NIS ${s.nis}`,
        page: "m-siswa",
      }));

    db.guru
      .filter((g) => (g.nama + g.nip).toLowerCase().includes(t))
      .slice(0, 4)
      .forEach((g) => r.push({
        label: g.nama,
        sub: "Guru · " + g.nip,
        page: "m-guru",
      }));

    db.mapel
      .filter((m) => (m.nama + m.kode).toLowerCase().includes(t))
      .slice(0, 4)
      .forEach((m) => r.push({
        label: m.nama,
        sub: "Mata pelajaran",
        page: "m-mapel",
      }));

    return r;
  }, [q, db]);

  const sidebar = (
    <aside className={`no-print flex h-full shrink-0 flex-col overflow-hidden bg-navy-900 text-slate-200 shadow-xl transition-all duration-200 ${kecil ? "w-[min(18rem,85vw)] lg:w-[76px]" : "w-[min(18rem,85vw)] lg:w-[260px]"}`}>
      <div className={`flex min-h-[76px] items-center border-b border-white/10 py-3 ${kecil && !buka ? "justify-center px-2" : "gap-3 px-4"}`}>
        {db.sekolah.logo ? (
          <img src={db.sekolah.logo} alt="Logo sekolah" className="h-11 w-11 shrink-0 rounded-xl bg-white object-contain p-1" />
        ) : (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold text-2xl shadow-sm">🎓</div>
        )}

        {(!kecil || buka) && (
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm font-extrabold tracking-wide text-white">E-RAPOR DIGITAL</div>
            <div className="mt-1 truncate text-xs text-amber-300">{db.sekolah.nama}</div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setBuka(false)}
          className="rounded-lg px-2 py-1 text-xl text-slate-300 hover:bg-white/10 lg:hidden"
          aria-label="Tutup menu"
        >
          ×
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-4">
        {menu.map((g) => {
          const items = g.items.filter(boleh);
          if (!items.length) return null;

          if (g.items.length === 1) {
            const it = items[0];
            return (
              <NavBtn
                key={g.id}
                ikon={g.ikon}
                label={g.label}
                aktif={page === it.id}
                kecil={kecil && !buka}
                onClick={() => {
                  go(it.id);
                  setBuka(false);
                }}
              />
            );
          }

          const o = terbuka[g.id] && (!kecil || buka);

          return (
            <div key={g.id} className="mb-1">
              <button
                type="button"
                onClick={() => (
                  kecil && !buka
                    ? (setKecil(false), setTerbuka((p) => ({ ...p, [g.id]: true })))
                    : setTerbuka((p) => ({ ...p, [g.id]: !p[g.id] }))
                )}
                title={g.label}
                className={`flex min-h-10 w-full items-center rounded-xl py-2.5 text-left text-sm font-semibold transition-colors ${kecil && !buka ? "justify-center px-0" : "gap-3 px-3"} ${
                  grupAktif?.id === g.id
                    ? "bg-white/10 text-amber-300"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="w-6 shrink-0 text-center text-lg">{g.ikon}</span>
                {(!kecil || buka) && (
                  <>
                    <span className="min-w-0 flex-1 truncate">{g.label}</span>
                    <span className={`text-[10px] transition-transform ${o ? "rotate-90" : ""}`}>▶</span>
                  </>
                )}
              </button>

              {o && (
                <div className="ml-4 mt-1 space-y-0.5 border-l border-white/15 pl-2">
                  {items.map((it) => (
                    <NavBtn
                      key={it.id}
                      ikon={it.ikon}
                      label={it.label}
                      aktif={page === it.id}
                      kecil={false}
                      sub
                      onClick={() => {
                        go(it.id);
                        setBuka(false);
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={() => setKecil(!kecil)}
          className="hidden h-11 w-full items-center justify-center rounded-xl text-xl text-slate-300 transition hover:bg-white/10 hover:text-white lg:flex"
          title={kecil ? "Perbesar sidebar" : "Perkecil sidebar"}
          aria-label={kecil ? "Perbesar sidebar" : "Perkecil sidebar"}
        >
          <svg
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M9 4v16" />
            <path d={kecil ? "m14 8-3 4 3 4" : "m10 8 3 4-3 4"} />
          </svg>
        </button>
      </div>
    </aside>
  );

  const ok = aktifItem && boleh(aktifItem);

  return (
    <div
      className="app-shell flex h-screen overflow-hidden"
      style={{ ["--mg" as string]: `${db.pengaturan.margin}mm` }}
    >
      <style>{`@page{size:A4 ${db.pengaturan.orientasi};margin:${db.pengaturan.margin}mm}`}</style>

      <div className="hidden h-full shrink-0 lg:block">
        {sidebar}
      </div>

      {buka && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div className="h-full max-w-[85vw] shadow-2xl">
            {sidebar}
          </div>
          <button
            type="button"
            className="min-w-0 flex-1 cursor-default bg-slate-950/55 backdrop-blur-[2px]"
            onClick={() => setBuka(false)}
            aria-label="Tutup navigasi"
          />
        </div>
      )}

      <div className="print-root flex min-w-0 flex-1 flex-col overflow-y-auto">
        <header className="no-print sticky top-0 z-30 flex shrink-0 flex-wrap items-center gap-3 border-b border-slate-200/80 bg-white/95 px-3 py-3 shadow-sm backdrop-blur-md sm:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-lg text-navy-900 shadow-sm transition hover:bg-navy-50 lg:hidden"
              onClick={() => setBuka(true)}
              aria-label="Buka menu navigasi"
            >
              ☰
            </button>

            <div className="relative min-w-0 flex-1 sm:max-w-md">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
              <input
                className="inp !h-10 !rounded-xl !bg-slate-50 !pl-9"
                placeholder="Cari siswa, guru, mata pelajaran…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Pencarian global"
              />

              {q.trim().length >= 2 && (
                <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-72 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl">
                  {hasil.map((h, i) => (
                    <button
                      type="button"
                      key={i}
                      className="block w-full border-b border-slate-100 px-4 py-3 text-left text-sm last:border-0 hover:bg-navy-50"
                      onClick={() => {
                        go(h.page, { q });
                        setQ("");
                      }}
                    >
                      <div className="font-semibold text-slate-800">{h.label}</div>
                      <div className="mt-0.5 text-xs text-slate-500">{h.sub}</div>
                    </button>
                  ))}
                  {!hasil.length && (
                    <div className="px-4 py-4 text-sm text-slate-400">Tidak ditemukan.</div>
                  )}
                </div>
              )}
            </div>


          </div>

          <div className="flex flex-wrap items-center gap-2 sm:mt-0 sm:justify-end">
            <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 sm:flex sm:flex-none">
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="inp !h-9 !min-w-0 !rounded-lg !py-1 text-xs sm:!w-auto sm:!min-w-32"
                title="Tahun pelajaran"
                aria-label="Tahun pelajaran"
              >
                {db.tahun.map((t) => (
                  <option key={t.id} value={t.id}>TP {t.nama}</option>
                ))}
              </select>

              <select
                value={sem}
                onChange={(e) => setSem(e.target.value as Semester)}
                className="inp !h-9 !min-w-0 !rounded-lg !py-1 text-xs sm:!w-auto sm:!min-w-28"
                title="Semester"
                aria-label="Semester"
              >
                {SEMESTERS.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>

            {(year !== db.aktif.tahunId || sem !== db.aktif.semester) && (
              <span className="rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] font-semibold text-amber-800">
                Bukan periode aktif
              </span>
            )}

            <span
              title={`Penyimpanan: ${mode}`}
              className={`rounded-lg px-2.5 py-2 text-[11px] font-semibold ${
                simpan === "tersimpan"
                  ? "bg-emerald-50 text-emerald-700"
                  : simpan === "menyimpan"
                    ? "bg-sky-50 text-sky-700"
                    : "bg-red-50 text-red-700"
              }`}
            >
              {simpan === "tersimpan" ? "✓ Tersimpan" : simpan === "menyimpan" ? "… Menyimpan" : "⚠ Penyimpanan terbatas"}
            </span>

            <div className="relative">
              <button
                type="button"
                onClick={() => setAkunBuka(!akunBuka)}
                className={`flex h-10 w-10 items-center justify-center rounded-full border text-lg shadow-sm transition ${
                  akunBuka
                    ? "border-navy-300 bg-navy-50 text-navy-900"
                    : "border-slate-200 bg-white text-slate-600 hover:border-navy-200 hover:bg-navy-50"
                }`}
                title="Menu akun"
                aria-label="Menu akun pengguna"
                aria-expanded={akunBuka}
                aria-haspopup="menu"
              >
                👤
              </button>

              {akunBuka && (
                <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                  <div className="border-b border-slate-100 bg-navy-50 px-4 py-3">
                    <div className="truncate text-sm font-bold text-navy-900">{user.nama}</div>
                    <div className="mt-1 text-xs text-slate-500">{NAMA_ROLE[user.role]}</div>
                  </div>

                  <div className="p-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAkunBuka(false);
                        setPin(true);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 transition hover:bg-navy-50"
                    >
                      <span>🔑</span>
                      <span>Ganti PIN</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAkunBuka(false);
                        logout();
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
                    >
                      <span>↪</span>
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-3 sm:p-5 lg:p-6" key={page + JSON.stringify(params)}>
          {ok ? aktifItem!.el : (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-sm">
              🔒 Menu ini tidak tersedia untuk peran {NAMA_ROLE[user.role]}.
            </div>
          )}
        </main>
      </div>

      {pin && <GantiPin onClose={() => setPin(false)} />}
    </div>
  );
}

function NavBtn({
  ikon, label, aktif, kecil, onClick, sub,
}: {
  ikon: string;
  label: string;
  aktif: boolean;
  kecil: boolean;
  onClick: () => void;
  sub?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`mb-1 flex min-h-10 w-full items-center rounded-xl text-left transition-colors ${kecil ? "justify-center px-0" : "gap-3 px-3"} ${
        sub ? "py-2 text-[12px]" : "py-2.5 text-sm font-semibold"
      } ${
        aktif
          ? "bg-amber-300 font-bold text-navy-950 shadow-sm"
          : "text-slate-300 hover:bg-white/10 hover:text-white"
      }`}
    >
      <span className={`w-6 shrink-0 text-center ${sub ? "text-sm" : "text-lg"}`}>{ikon}</span>
      {!kecil && <span className="min-w-0 truncate">{label}</span>}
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
