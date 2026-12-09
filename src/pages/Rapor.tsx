import { useMemo, useState } from "react";
import { useApp } from "../store";
import { Badge, Btn, Card, Catatan, PageHead, Sel, Table, Tabs, opsi } from "../components/ui";
import { RaporView } from "../components/RaporView";
import { useRombel } from "../components/filters";
import { DB, Rapor, Siswa, Snap, User, fmtWaktu, k, nowISO, uid } from "../types";
import { bangunRapor, cekKelengkapan, rombelNama, siswaAktifRombel } from "../lib/calc";
import { unduh } from "../lib/io";

const NAMA_STATUS = { draft: "Draf", divalidasi: "Divalidasi", terbit: "Terbit" } as const;
const WARNA_STATUS = { draft: "abu", divalidasi: "biru", terbit: "hijau" } as const;
export const statusRapor = (db: DB, y: string, s: string, id: string): Rapor["status"] => db.rapor[k(y, s, id)]?.status ?? "draft";

function catatRiwayat(d: DB, user: User, siswaId: string, y: string, s: "Ganjil" | "Genap", aksi: string) {
  d.riwayatRapor.unshift({ id: uid(), waktu: nowISO(), siswaId, tahunId: y, semester: s, aksi, oleh: user.nama });
}

// Tindakan status rapor (dipakai halaman Pratinjau & Status)
function useAksiRapor() {
  const { db, user, update, konfirm, year, sem } = useApp();
  const validasi = (sis: Siswa[], rid: string) => {
    let ok = 0, gagal = 0;
    update((d) => {
      for (const s of sis) {
        const isu = cekKelengkapan(d, year, sem, s);
        const cur = d.rapor[k(year, sem, s.id)];
        if (isu.length || cur?.status === "terbit") { gagal++; continue; }
        d.rapor[k(year, sem, s.id)] = { status: "divalidasi", oleh: user.nama, waktu: nowISO(), cetak: cur?.cetak ?? 0 };
        catatRiwayat(d, user, s.id, year, sem, "Validasi"); ok++;
      }
    }, { perm: "raporValidasi", scope: { rombelId: rid }, log: `Validasi rapor (${sis.length} diproses)` });
    return { ok, gagal };
  };
  const terbitkan = async (sis: Siswa[], rid: string) => {
    if (!(await konfirm(`Terbitkan ${sis.length} rapor? Rapor yang diterbitkan dikunci, nilai dan data terkait tidak dapat diubah, dan salinan arsip dibuat.`, { judul: "Terbitkan rapor", yaLabel: "Terbitkan" }))) return null;
    let ok = 0, gagal = 0;
    update((d) => {
      for (const s of sis) {
        const cur = d.rapor[k(year, sem, s.id)];
        if (cur?.status !== "divalidasi" || cekKelengkapan(d, year, sem, s).length) { gagal++; continue; }
        const snap = bangunRapor(d, year, sem, s.id)!;
        if (!snap.tanggal) snap.tanggal = nowISO().slice(0, 10);
        d.rapor[k(year, sem, s.id)] = { status: "terbit", oleh: user.nama, waktu: nowISO(), cetak: cur.cetak, snapshot: snap };
        catatRiwayat(d, user, s.id, year, sem, "Terbit"); ok++;
      }
    }, { perm: "raporTerbit", scope: { rombelId: rid }, log: `Terbitkan rapor (${sis.length} diproses)`, ok: "Proses penerbitan selesai." });
    return { ok, gagal };
  };
  const buka = async (s: Siswa) => {
    if (!(await konfirm(`Buka kembali rapor ${s.nama}? Arsip terbit akan dihapus dan status kembali menjadi Draf. Tindakan dicatat.`, { bahaya: true, yaLabel: "Buka rapor" }))) return;
    update((d) => { const cur = d.rapor[k(year, sem, s.id)]; d.rapor[k(year, sem, s.id)] = { status: "draft", oleh: user.nama, waktu: nowISO(), cetak: cur?.cetak ?? 0 }; catatRiwayat(d, user, s.id, year, sem, "Buka kembali"); }, { perm: "raporTerbit", log: `Buka rapor ${s.nama}`, ok: "Rapor dibuka kembali." });
  };
  const kembaliDraf = (s: Siswa, rid: string) => update((d) => { const cur = d.rapor[k(year, sem, s.id)]; if (cur?.status === "divalidasi") { d.rapor[k(year, sem, s.id)] = { ...cur, status: "draft" }; catatRiwayat(d, user, s.id, year, sem, "Batal validasi"); } }, { perm: "raporValidasi", scope: { rombelId: rid }, log: `Batal validasi ${s.nama}`, ok: "Validasi dibatalkan." });
  return { db, validasi, terbitkan, buka, kembaliDraf };
}

function useCetak() {
  const { update, user, year, sem, can } = useApp();
  return (sis: { id: string; rombelId: string }[], ulang = false) => {
    const rid = sis[0]?.rombelId ?? "";
    if (!can("raporCetak", { rombelId: rid })) return update(() => undefined, { perm: "raporCetak", scope: { rombelId: rid } });
    update((d) => {
      for (const s of sis) {
        const cur = d.rapor[k(year, sem, s.id)] ?? { status: "draft" as const, oleh: "", waktu: "", cetak: 0 };
        d.rapor[k(year, sem, s.id)] = { ...cur, cetak: cur.cetak + 1 };
        catatRiwayat(d, user, s.id, year, sem, ulang ? "Cetak ulang" : "Cetak");
      }
    }, { log: `Cetak ${sis.length} rapor` });
    setTimeout(() => window.print(), 150);
  };
}

/* ============ Pratinjau & Cetak ============ */
export function Pratinjau() {
  const { db, year, sem, can, toast } = useApp();
  const r = useRombel();
  const siswa = siswaAktifRombel(db, r.rid);
  const [sid, setSid] = useState("");
  const aktif = siswa.find((s) => s.id === sid) ?? siswa[0];
  const A = useAksiRapor();
  const cetak = useCetak();
  const status = aktif ? statusRapor(db, year, sem, aktif.id) : "draft";
  const snap: Snap | null = useMemo(() => {
    if (!aktif) return null;
    const arsip = db.rapor[k(year, sem, aktif.id)]?.snapshot;
    return arsip && status === "terbit" ? arsip : bangunRapor(db, year, sem, aktif.id);
  }, [db, aktif, year, sem, status]);
  const isu = aktif ? cekKelengkapan(db, year, sem, aktif) : [];
  const scope = { rombelId: r.rid };
  return (
    <div>
      <PageHead judul="Pratinjau & Cetak Rapor" desk="Pratinjau rapor dengan jumlah halaman otomatis mengikuti isi. Sampul dicetak tersendiri. Gunakan “Cetak / Simpan PDF” lalu pilih “Simpan sebagai PDF”. Ukuran kertas, margin, dan orientasi diatur di Pengaturan › Format Rapor." />
      <div className="no-print mb-3 flex flex-wrap items-end gap-3">
        {r.ui}
        <Sel label="Peserta didik" value={aktif?.id ?? ""} onChange={setSid} opsi={opsi(siswa, (s) => s.id, (s) => s.nama)} className="min-w-64" />
        {aktif && <Badge w={WARNA_STATUS[status]}>Status: {NAMA_STATUS[status]}</Badge>}
      </div>
      {aktif && (
        <div className="no-print mb-4 grid gap-3 lg:grid-cols-[1fr_auto]">
          <Card judul={isu.length ? `Kelengkapan: ${isu.length} hal belum terpenuhi` : "✅ Kelengkapan rapor terpenuhi"}>
            {isu.length ? <ul className="max-h-32 list-disc overflow-y-auto pl-5 text-sm text-amber-800">{isu.map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="text-sm text-slate-600">Seluruh nilai lengkap dan terkunci, kehadiran dan catatan wali kelas sudah terisi.</p>}
          </Card>
          <div className="flex flex-wrap content-start gap-2">
            {status === "draft" && can("raporValidasi", scope) && <Btn v="green" disabled={isu.length > 0} onClick={() => { const x = A.validasi([aktif], r.rid); if (x.ok) toast("Rapor divalidasi."); }}>✔ Validasi</Btn>}
            {status === "divalidasi" && can("raporValidasi", scope) && <Btn v="ghost" onClick={() => A.kembaliDraf(aktif, r.rid)}>↩ Batal validasi</Btn>}
            {status === "divalidasi" && can("raporTerbit") && <Btn v="gold" onClick={() => A.terbitkan([aktif], r.rid)}>📢 Terbitkan</Btn>}
            {status === "terbit" && can("raporTerbit") && <Btn v="danger" onClick={() => A.buka(aktif)}>🔓 Buka status terbit</Btn>}
            {can("raporCetak", scope) && <Btn onClick={() => cetak([aktif], status === "terbit")}>🖨 Cetak / Simpan PDF</Btn>}
          </div>
        </div>
      )}
      {!aktif ? <Catatan>Tidak ada peserta didik aktif pada rombel ini.</Catatan> : snap && (
        <>
          {status !== "terbit" && <Catatan>Ini pratinjau dari data terkini (belum terbit). Deskripsi yang belum disimpan guru tampil sebagai draf otomatis.</Catatan>}
          {status === "terbit" && <Catatan w="biru">Menampilkan arsip rapor yang telah terbit — isi tidak berubah walau data lain diubah.</Catatan>}
          <div className="overflow-x-auto"><RaporView s={snap} p={db.pengaturan} /></div>
        </>
      )}
    </div>
  );
}

/* ============ Cetak Massal ============ */
export function CetakMassal() {
  const { db, year, sem, can } = useApp();
  const r = useRombel();
  const [semua, setSemua] = useState(false);
  const [lengkapSaja, setLS] = useState(true);
  const [siap, setSiap] = useState(false);
  const cetak = useCetak();
  const daftar = (semua ? db.rombel.flatMap((x) => siswaAktifRombel(db, x.id)) : siswaAktifRombel(db, r.rid));
  const layak = daftar.filter((s) => !lengkapSaja || cekKelengkapan(db, year, sem, s).length === 0);
  const snaps = siap ? layak.map((s) => { const a = db.rapor[k(year, sem, s.id)]; return a?.status === "terbit" && a.snapshot ? a.snapshot : bangunRapor(db, year, sem, s.id)!; }) : [];
  return (
    <div>
      <PageHead judul="Cetak Rapor Massal" desk="Cetak seluruh rapor satu rombel (atau seluruh rombel) pada semester terpilih. Setiap rapor dimulai pada halaman baru." />
      <div className="no-print mb-3 flex flex-wrap items-end gap-3">
        {!semua && r.ui}
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={semua} onChange={(e) => { setSemua(e.target.checked); setSiap(false); }} /> Semua rombel (per semester)</label>
        <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={lengkapSaja} onChange={(e) => { setLS(e.target.checked); setSiap(false); }} /> Hanya rapor yang kelengkapannya terpenuhi</label>
      </div>
      <Card className="no-print mb-4">
        <p className="mb-3 text-sm">Terpilih <b>{daftar.length}</b> peserta didik · siap cetak <b>{layak.length}</b>{daftar.length - layak.length > 0 && <span className="text-amber-700"> · {daftar.length - layak.length} dilewati karena belum lengkap</span>}.</p>
        <div className="flex gap-2">
          <Btn v="ghost" disabled={!layak.length} onClick={() => setSiap(true)}>👁 Tampilkan pratinjau semua</Btn>
          <Btn disabled={!siap || !snaps.length || !(can("raporCetak", { rombelId: layak[0]?.rombelId }) || semua && can("raporCetak"))} onClick={() => cetak(layak)}>🖨 Cetak / Simpan PDF ({layak.length})</Btn>
        </div>
      </Card>
      {siap && snaps.map((s) => <RaporView key={s.siswa.id} s={s} p={db.pengaturan} />)}
    </div>
  );
}

/* ============ Status Validasi ============ */
export function StatusRapor() {
  const { db, year, sem, can, toast } = useApp();
  const r = useRombel();
  const A = useAksiRapor();
  const siswa = siswaAktifRombel(db, r.rid);
  const hit = { draft: 0, divalidasi: 0, terbit: 0 };
  siswa.forEach((s) => hit[statusRapor(db, year, sem, s.id)]++);
  const scope = { rombelId: r.rid };
  return (
    <div>
      <PageHead judul="Status Validasi Rapor" desk="Alur: Draf → Divalidasi (wali kelas/Waka Kurikulum) → Terbit (Kepala Sekolah/Admin). Validasi mensyaratkan nilai lengkap dan terkunci, kehadiran, dan catatan wali kelas."
        aksi={<>
          {can("raporValidasi", scope) && <Btn v="green" onClick={() => { const x = A.validasi(siswa.filter((s) => statusRapor(db, year, sem, s.id) === "draft"), r.rid); toast(`${x.ok} rapor divalidasi, ${x.gagal} belum memenuhi kelengkapan.`, x.ok ? "ok" : "info"); }}>✔ Validasi semua yang lengkap</Btn>}
          {can("raporTerbit") && <Btn v="gold" onClick={async () => { const x = await A.terbitkan(siswa.filter((s) => statusRapor(db, year, sem, s.id) === "divalidasi"), r.rid); if (x) toast(`${x.ok} rapor terbit, ${x.gagal} dilewati.`); }}>📢 Terbitkan semua yang divalidasi</Btn>}
        </>} />
      <div className="no-print mb-3 flex flex-wrap items-end gap-3">{r.ui}<Badge w="abu">Draf {hit.draft}</Badge><Badge w="biru">Divalidasi {hit.divalidasi}</Badge><Badge w="hijau">Terbit {hit.terbit}</Badge></div>
      <Table ukuran={100} rows={siswa} cols={[
        { key: "nama", label: "Nama" },
        { key: "st", label: "Status", sort: (s) => statusRapor(db, year, sem, s.id), render: (s) => { const st = statusRapor(db, year, sem, s.id); return <Badge w={WARNA_STATUS[st]}>{NAMA_STATUS[st]}</Badge>; } },
        { key: "isu", label: "Kelengkapan", render: (s) => { const i = cekKelengkapan(db, year, sem, s); return i.length ? <details><summary className="cursor-pointer text-amber-700">{i.length} hal belum terpenuhi</summary><ul className="list-disc pl-4 text-xs">{i.map((x, n) => <li key={n}>{x}</li>)}</ul></details> : <Badge w="hijau">Lengkap</Badge>; } },
        { key: "cetak", label: "Dicetak", render: (s) => `${db.rapor[k(year, sem, s.id)]?.cetak ?? 0}×` },
        { key: "a", label: "Aksi", cls: "no-print whitespace-nowrap", render: (s) => { const st = statusRapor(db, year, sem, s.id); return (
          <div className="flex gap-1">
            {st === "draft" && can("raporValidasi", scope) && <Btn v="green" sm disabled={cekKelengkapan(db, year, sem, s).length > 0} onClick={() => A.validasi([s], r.rid)}>Validasi</Btn>}
            {st === "divalidasi" && can("raporValidasi", scope) && <Btn v="ghost" sm onClick={() => A.kembaliDraf(s, r.rid)}>Batal</Btn>}
            {st === "divalidasi" && can("raporTerbit") && <Btn v="gold" sm onClick={() => A.terbitkan([s], r.rid)}>Terbitkan</Btn>}
            {st === "terbit" && can("raporTerbit") && <Btn v="danger" sm onClick={() => A.buka(s)}>Buka</Btn>}
          </div>); } },
      ]} />
    </div>
  );
}

/* ============ Arsip ============ */
export function Arsip() {
  const { db, can } = useApp();
  const [ft, setFt] = useState("");
  const [fs, setFs] = useState("");
  const [fr, setFr] = useState("");
  const [lihat, setLihat] = useState<{ id: string; snaps: Snap[] } | null>(null);
  const cetak = useCetak();
  const items = Object.entries(db.rapor).filter(([, v]) => v.status === "terbit" && v.snapshot).map(([key, v]) => {
    const [y, s, id] = key.split("|");
    return { id: key, y, s, sid: id, snap: v.snapshot!, rapor: v };
  }).filter((x) => (!ft || x.y === ft) && (!fs || x.s === fs) && (!fr || x.snap.rombel === fr));
  if (lihat) {
    return (
      <div>
        <div className="no-print mb-3 flex gap-2">
          <Btn v="ghost" onClick={() => setLihat(null)}>← Kembali ke arsip</Btn>
          <Btn onClick={() => {
            const sis = lihat.snaps.map((x) => ({ id: x.siswa.id, rombelId: db.siswa.find((s) => s.id === x.siswa.id)?.rombelId ?? "" }));
            cetak(sis, true);
          }}>🖨 Cetak ulang / Simpan PDF ({lihat.snaps.length})</Btn>
        </div>
        {lihat.snaps.map((s) => <RaporView key={s.siswa.id + s.semester + s.tahun} s={s} p={db.pengaturan} />)}
      </div>
    );
  }
  return (
    <div>
      <PageHead judul="Arsip Rapor" desk="Salinan rapor yang telah terbit, tersimpan per tahun pelajaran dan semester. Isi arsip tidak berubah walau data peserta didik berubah."
        aksi={<Btn v="ghost" disabled={!items.length} onClick={() => unduh(`arsip-rapor-${ft || "semua"}-${fs || "semua"}.json`, JSON.stringify(items.map((x) => ({ tahun: x.snap.tahun, semester: x.s, rapor: x.snap })), null, 1), "application/json")}>⬇ Unduh arsip (JSON)</Btn>} />
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <Sel label="Tahun pelajaran" value={ft} onChange={setFt} semua="Semua" opsi={opsi(db.tahun, (t) => t.id, (t) => t.nama)} />
        <Sel label="Semester" value={fs} onChange={setFs} semua="Semua" opsi={["Ganjil", "Genap"].map((x) => ({ value: x, label: x }))} />
        <Sel label="Rombel" value={fr} onChange={setFr} semua="Semua" opsi={[...new Set(items.map((x) => x.snap.rombel))].map((x) => ({ value: x, label: x }))} />
        <Btn v="soft" disabled={!items.length || !can("raporCetak")} onClick={() => setLihat({ id: "all", snaps: items.map((x) => x.snap) })}>📑 Tampilkan semua ({items.length}) untuk cetak</Btn>
      </div>
      <Table rows={items} kosong="Belum ada rapor terbit pada arsip." cols={[
        { key: "n", label: "Nama", sort: (x) => x.snap.siswa.nama, render: (x) => x.snap.siswa.nama }, { key: "r", label: "Rombel", render: (x) => x.snap.rombel },
        { key: "t", label: "Tahun/Semester", render: (x) => `${x.snap.tahun} · ${x.s}` }, { key: "w", label: "Diterbitkan", render: (x) => fmtWaktu(x.rapor.waktu) },
        { key: "c", label: "Dicetak", render: (x) => `${x.rapor.cetak}×` },
        { key: "a", label: "", cls: "no-print", render: (x) => <Btn v="soft" sm onClick={() => setLihat({ id: x.id, snaps: [x.snap] })}>Lihat / cetak ulang</Btn> },
      ]} />
    </div>
  );
}

/* ============ Riwayat ============ */
export function RiwayatRaporPage() {
  const { db } = useApp();
  const [tab, setTab] = useState("rapor");
  return (
    <div>
      <PageHead judul="Riwayat" desk="Jejak penerbitan rapor serta seluruh perubahan data penting (nilai, kunci, penyesuaian, hapus, backup)." />
      <Tabs aktif={tab} onChange={setTab} tabs={[{ id: "rapor", label: "Riwayat Penerbitan Rapor" }, { id: "audit", label: "Riwayat Perubahan Data" }]} />
      {tab === "rapor" ? (
        <Table ukuran={30} rows={db.riwayatRapor} kosong="Belum ada riwayat." cols={[
          { key: "waktu", label: "Waktu", render: (x) => fmtWaktu(x.waktu) }, { key: "s", label: "Peserta didik", render: (x) => `${db.siswa.find((s) => s.id === x.siswaId)?.nama ?? "(dihapus)"} (${rombelNama(db, db.siswa.find((s) => s.id === x.siswaId)?.rombelId)})` },
          { key: "p", label: "Periode", render: (x) => `${db.tahun.find((t) => t.id === x.tahunId)?.nama} · ${x.semester}` }, { key: "aksi", label: "Aksi" }, { key: "oleh", label: "Oleh" },
        ]} />
      ) : (
        <Table ukuran={30} rows={db.audit} kosong="Belum ada riwayat." cols={[
          { key: "waktu", label: "Waktu", render: (x) => fmtWaktu(x.waktu) }, { key: "user", label: "Pengguna" }, { key: "aksi", label: "Perubahan" },
        ]} />
      )}
    </div>
  );
}
