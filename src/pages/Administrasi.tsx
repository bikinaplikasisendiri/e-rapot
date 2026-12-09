import { useState } from "react";
import { useApp } from "../store";
import { Badge, Btn, Card, Catatan, CrudPage, Modal, PageHead, Sel, Table, Tabs, opsi } from "../components/ui";
import { useRombel } from "../components/filters";
import { CatatanWali, Ekskul, EkskulPeserta, Prestasi, Siswa, k, uid } from "../types";
import { eksporXLSX } from "../lib/io";
import { siswaAktifRombel, rombelNama } from "../lib/calc";

const sudahTerbit = (db: { rapor: Record<string, { status: string }> }, y: string, s: string, id: string) => db.rapor[k(y, s, id)]?.status === "terbit";
const PRED = ["Sangat Baik", "Baik", "Cukup", "Perlu Peningkatan"];

/* ============ Kehadiran ============ */
function BarisHadir({ s, rid, efektifDef }: { s: Siswa; rid: string; efektifDef: number }) {
  const { db, update, year, sem, toast } = useApp();
  const rec = db.hadir[k(year, sem, s.id)];
  const [v, setV] = useState({ efektif: rec?.efektif?.toString() ?? "", sakit: rec?.sakit?.toString() ?? "", izin: rec?.izin?.toString() ?? "", alpa: rec?.alpa?.toString() ?? "" });
  const n = (x: string) => (x === "" ? 0 : Number(x));
  const efektif = v.efektif === "" ? efektifDef : Number(v.efektif);
  const total = n(v.sakit) + n(v.izin) + n(v.alpa);
  const simpan = (nv = v) => {
    if (!rec && Object.values(nv).every((x) => x === "")) return;
    const bad = [nv.efektif, nv.sakit, nv.izin, nv.alpa].some((x) => x !== "" && (!/^\d+$/.test(x)));
    if (bad) return toast("Isi dengan bilangan bulat ≥ 0.", "err");
    const ef = nv.efektif === "" ? efektifDef : Number(nv.efektif);
    if (n(nv.sakit) + n(nv.izin) + n(nv.alpa) > ef) return toast(`Total ketidakhadiran melebihi hari efektif (${ef}).`, "err");
    if (rec && rec.sakit === n(nv.sakit) && rec.izin === n(nv.izin) && rec.alpa === n(nv.alpa) && rec.efektif === (nv.efektif === "" ? undefined : Number(nv.efektif))) return;
    update((d) => {
      if (sudahTerbit(d, year, sem, s.id)) return "Rapor sudah terbit.";
      d.hadir[k(year, sem, s.id)] = { efektif: nv.efektif === "" ? undefined : Number(nv.efektif), sakit: n(nv.sakit), izin: n(nv.izin), alpa: n(nv.alpa) };
    }, { perm: "wali", scope: { rombelId: rid }, log: `Kehadiran ${s.nama}: S${n(nv.sakit)} I${n(nv.izin)} A${n(nv.alpa)}` });
  };
  const inp = (key: keyof typeof v, ph = "") => (
    <input className="inp w-20 text-center" inputMode="numeric" placeholder={ph} value={v[key]} onChange={(e) => setV({ ...v, [key]: e.target.value })} onBlur={() => simpan()} />
  );
  return (
    <tr>
      <td>{s.nama}</td><td>{inp("efektif", String(efektifDef))}</td><td>{inp("sakit")}</td><td>{inp("izin")}</td><td>{inp("alpa")}</td>
      <td>{rec ? total : "-"}</td><td>{rec ? `${efektif ? Math.round(((efektif - total) / efektif) * 100) : 0}%` : "-"}</td>
      <td>{rec ? <Badge w="hijau">Terisi</Badge> : <Badge w="kuning">Belum diisi</Badge>}</td>
    </tr>
  );
}

export function Kehadiran() {
  const { db, update, can, year, sem } = useApp();
  const r = useRombel();
  const [tab, setTab] = useState("input");
  const [ef, setEf] = useState<string | null>(null);
  const sm = db.sem.find((x) => x.tahunId === year && x.nama === sem);
  const efDef = sm?.hariEfektif ?? 0;
  const siswa = siswaAktifRombel(db, r.rid);
  const boleh = can("wali", { rombelId: r.rid });
  const rekap = (sid: string, s: string) => db.hadir[k(year, s, sid)];
  const ringkas = (sid: string, s: string) => { const h = rekap(sid, s); return h ? `S${h.sakit} I${h.izin} A${h.alpa}` : "-"; };
  return (
    <div>
      <PageHead judul="Data Kehadiran" desk="Rekap kehadiran tersimpan terpisah per tahun pelajaran dan semester. Kolom hari efektif kosong = mengikuti hari efektif semester."
        aksi={<Btn v="ghost" onClick={() => eksporXLSX(`kehadiran-${r.rombel?.nama}-${sem}`, { Kehadiran: siswa.map((s) => { const h = rekap(s.id, sem); return { NIS: s.nis, Nama: s.nama, "Hari efektif": h ? h.efektif ?? efDef : "", Sakit: h?.sakit ?? "", Izin: h?.izin ?? "", Alpa: h?.alpa ?? "" }; }) })}>⬇ Ekspor</Btn>} />
      <div className="mb-3 flex flex-wrap items-end gap-3">{r.ui}<span className="pb-2 text-sm text-slate-500">Hari efektif semester {sem}: <b>{efDef}</b></span></div>
      <Tabs aktif={tab} onChange={setTab} tabs={[{ id: "input", label: "Input per Siswa / Kelas" }, { id: "kelas", label: "Rekap per Kelas" }, { id: "semester", label: "Rekap per Semester" }]} />
      {tab === "input" && (
        <>
          {!boleh && <Catatan w="biru">Hanya wali kelas rombel ini (atau Admin) yang dapat mengubah kehadiran.</Catatan>}
          {boleh && (
            <div className="no-print mb-3 flex flex-wrap gap-2">
              <Btn v="soft" onClick={() => setEf("")}>📅 Atur hari efektif kelas</Btn>
              <Btn v="soft" onClick={() => update((d) => { siswa.forEach((s) => { if (!d.hadir[k(year, sem, s.id)] && !sudahTerbit(d, year, sem, s.id)) d.hadir[k(year, sem, s.id)] = { sakit: 0, izin: 0, alpa: 0 }; }); }, { perm: "wali", scope: { rombelId: r.rid }, log: "Tandai hadir penuh siswa tanpa data", ok: "Siswa yang belum memiliki data ditandai tanpa ketidakhadiran (0)." })}>✔ Tandai semua yang belum diisi hadir penuh</Btn>
            </div>
          )}
          <div className={`overflow-x-auto rounded-lg border bg-white ${boleh ? "" : "pointer-events-none opacity-70"}`}>
            <table className="tbl"><thead><tr><th>Nama</th><th>Hari efektif</th><th>Sakit</th><th>Izin</th><th>Alpa</th><th>Total tidak hadir</th><th>Kehadiran</th><th>Status</th></tr></thead>
              <tbody>{siswa.map((s) => <BarisHadir key={s.id + year + sem} s={s} rid={r.rid} efektifDef={efDef} />)}
                {!siswa.length && <tr><td colSpan={8} className="py-6 text-center text-slate-400">Tidak ada peserta didik aktif.</td></tr>}</tbody></table>
          </div>
        </>
      )}
      {tab === "kelas" && (
        <Table ukuran={50} rows={db.rombel} cols={[
          { key: "nama", label: "Rombel" }, { key: "n", label: "Peserta didik", render: (x) => siswaAktifRombel(db, x.id).length },
          { key: "isi", label: "Sudah diisi", render: (x) => siswaAktifRombel(db, x.id).filter((s) => rekap(s.id, sem)).length },
          ...(["sakit", "izin", "alpa"] as const).map((f) => ({ key: f, label: f[0].toUpperCase() + f.slice(1), render: (x: typeof db.rombel[0]) => siswaAktifRombel(db, x.id).reduce((a, s) => a + (rekap(s.id, sem)?.[f] ?? 0), 0) })),
        ]} />
      )}
      {tab === "semester" && (
        <Table ukuran={100} rows={siswa} cols={[{ key: "nama", label: "Nama" }, { key: "g", label: "Ganjil (S/I/A)", render: (s) => ringkas(s.id, "Ganjil") }, { key: "e", label: "Genap (S/I/A)", render: (s) => ringkas(s.id, "Genap") },
          { key: "t", label: "Total setahun", render: (s) => { const a = rekap(s.id, "Ganjil"), b = rekap(s.id, "Genap"); return (a?.sakit ?? 0) + (b?.sakit ?? 0) + "/" + ((a?.izin ?? 0) + (b?.izin ?? 0)) + "/" + ((a?.alpa ?? 0) + (b?.alpa ?? 0)); } }]} />
      )}
      {ef !== null && (
        <Modal judul="Atur hari efektif kelas" onClose={() => setEf(null)} lebar="max-w-sm" footer={<><Btn v="ghost" onClick={() => setEf(null)}>Batal</Btn><Btn onClick={() => {
          if (!/^\d+$/.test(ef)) return;
          const e = Number(ef);
          if (update((d) => { for (const s of siswa) { const h = d.hadir[k(year, sem, s.id)] ?? { sakit: 0, izin: 0, alpa: 0 }; if (sudahTerbit(d, year, sem, s.id)) continue; if (h.sakit + h.izin + h.alpa > e) return `Hari efektif lebih kecil dari ketidakhadiran ${s.nama}.`; d.hadir[k(year, sem, s.id)] = { ...h, efektif: e }; } }, { perm: "wali", scope: { rombelId: r.rid }, log: `Atur hari efektif ${r.rombel?.nama}: ${e}`, ok: "Hari efektif kelas diatur." })) setEf(null);
        }}>Terapkan</Btn></>}>
          <label className="mb-1 block text-sm">Hari efektif untuk seluruh peserta didik {r.rombel?.nama}</label>
          <input className="inp" value={ef} onChange={(e) => setEf(e.target.value)} inputMode="numeric" />
        </Modal>
      )}
    </div>
  );
}

/* ============ Ekstrakurikuler ============ */
export function EkskulPage() {
  const { db, update, can, year, sem } = useApp();
  const [tab, setTab] = useState("peserta");
  const r = useRombel();
  const boleh = can("wali", { rombelId: r.rid });
  const siswa = siswaAktifRombel(db, r.rid);
  const ids = new Set(siswa.map((s) => s.id));
  return (
    <div>
      <Tabs aktif={tab} onChange={setTab} tabs={[{ id: "peserta", label: "Keikutsertaan Peserta Didik" }, { id: "daftar", label: "Daftar Kegiatan & Pembina" }]} />
      {tab === "daftar" ? (
        <CrudPage<Ekskul>
          judul="Kegiatan Ekstrakurikuler" label="ekstrakurikuler" rows={db.ekskul} boleh={can("master")} teks={(e) => e.nama + e.pembina}
          baru={() => ({ id: "", nama: "", pembina: "", deskripsi: "" })}
          fields={[{ key: "nama", label: "Nama kegiatan", wajib: true }, { key: "pembina", label: "Nama pembina" }, { key: "deskripsi", label: "Deskripsi kegiatan", type: "textarea" }]}
          cols={[{ key: "nama", label: "Kegiatan" }, { key: "pembina", label: "Pembina" }, { key: "deskripsi", label: "Deskripsi" }, { key: "n", label: "Peserta (periode ini)", render: (e) => db.ekskulPeserta.filter((p) => p.ekskulId === e.id && p.tahunId === year && p.semester === sem && p.status === "Aktif").length }]}
          onSave={(v, baru) => { if (db.ekskul.some((e) => e.nama.toLowerCase() === String(v.nama).toLowerCase() && e.id !== v.id)) return "Nama kegiatan sudah ada."; return update((d) => { if (baru) d.ekskul.push({ ...(v as Ekskul), id: uid() }); else d.ekskul = d.ekskul.map((e) => (e.id === v.id ? (v as Ekskul) : e)); }, { perm: "master", log: "Simpan ekskul " + v.nama, ok: "Kegiatan disimpan." }); }}
          onDelete={(e) => { if (db.ekskulPeserta.some((p) => p.ekskulId === e.id)) return update(() => "Kegiatan sudah memiliki data peserta."); update((d) => { d.ekskul = d.ekskul.filter((x) => x.id !== e.id); }, { perm: "master", log: "Hapus ekskul", ok: "Kegiatan dihapus." }); }}
        />
      ) : (
        <CrudPage<EkskulPeserta>
          judul="Keikutsertaan Ekstrakurikuler" desk="Satu peserta didik dapat mengikuti lebih dari satu kegiatan." label="keikutsertaan"
          rows={db.ekskulPeserta.filter((p) => p.tahunId === year && p.semester === sem && ids.has(p.siswaId))} boleh={boleh}
          teks={(p) => (db.siswa.find((s) => s.id === p.siswaId)?.nama ?? "") + (db.ekskul.find((e) => e.id === p.ekskulId)?.nama ?? "")}
          filter={r.ui}
          baru={() => ({ id: "", siswaId: "", ekskulId: "", tahunId: year, semester: sem, predikat: "Baik", catatan: "", status: "Aktif" })}
          fields={[
            { key: "siswaId", label: "Peserta didik", type: "select", wajib: true, opsi: opsi(siswa, (s) => s.id, (s) => s.nama) },
            { key: "ekskulId", label: "Kegiatan", type: "select", wajib: true, opsi: opsi(db.ekskul, (e) => e.id, (e) => e.nama) },
            { key: "predikat", label: "Nilai/predikat", type: "select", opsi: PRED.map((x) => ({ value: x, label: x })) },
            { key: "status", label: "Status keikutsertaan", type: "select", opsi: [{ value: "Aktif", label: "Aktif" }, { value: "Tidak aktif", label: "Tidak aktif" }] },
            { key: "catatan", label: "Catatan pembina", type: "textarea" },
          ]}
          cols={[
            { key: "s", label: "Peserta didik", sort: (p) => db.siswa.find((s) => s.id === p.siswaId)?.nama ?? "", render: (p) => db.siswa.find((s) => s.id === p.siswaId)?.nama },
            { key: "e", label: "Kegiatan", render: (p) => db.ekskul.find((e) => e.id === p.ekskulId)?.nama }, { key: "predikat", label: "Predikat" },
            { key: "status", label: "Status", render: (p) => <Badge w={p.status === "Aktif" ? "hijau" : "abu"}>{p.status}</Badge> }, { key: "catatan", label: "Catatan" },
          ]}
          onSave={(v, baru) => {
            if (db.ekskulPeserta.some((p) => p.siswaId === v.siswaId && p.ekskulId === v.ekskulId && p.tahunId === year && p.semester === sem && p.id !== v.id)) return "Peserta didik sudah terdaftar pada kegiatan ini.";
            return update((d) => {
              if (sudahTerbit(d, year, sem, v.siswaId)) return "Rapor peserta didik sudah terbit.";
              const x = { ...(v as EkskulPeserta), tahunId: year, semester: sem };
              if (baru) d.ekskulPeserta.push({ ...x, id: uid() }); else d.ekskulPeserta = d.ekskulPeserta.map((p) => (p.id === x.id ? x : p));
            }, { perm: "wali", scope: { rombelId: r.rid }, log: "Simpan keikutsertaan ekskul", ok: "Data ekstrakurikuler disimpan." });
          }}
          onDelete={(p) => update((d) => { d.ekskulPeserta = d.ekskulPeserta.filter((x) => x.id !== p.id); }, { perm: "wali", scope: { rombelId: r.rid }, log: "Hapus keikutsertaan ekskul", ok: "Data dihapus." })}
        />
      )}
    </div>
  );
}

/* ============ Catatan Wali Kelas ============ */
const FIELD_CATATAN: { key: keyof CatatanWali; label: string }[] = [
  { key: "sikap", label: "Sikap dan karakter" }, { key: "disiplin", label: "Kedisiplinan" }, { key: "tanggungJawab", label: "Tanggung jawab" },
  { key: "kemandirian", label: "Kemandirian" }, { key: "partisipasi", label: "Partisipasi" }, { key: "belajar", label: "Perkembangan belajar" },
  { key: "prestasi", label: "Prestasi" }, { key: "perlu", label: "Hal yang perlu ditingkatkan" }, { key: "saran", label: "Saran pengembangan" }, { key: "tanggapanOrtu", label: "Tanggapan Orang Tua/Wali" },
];
const KOSONG: CatatanWali = { sikap: "", disiplin: "", tanggungJawab: "", kemandirian: "", partisipasi: "", belajar: "", prestasi: "", perlu: "", saran: "", tanggapanOrtu: "" };

export function CatatanPage() {
  const { db, year, sem } = useApp();
  const r = useRombel();
  const [ed, setEd] = useState<Siswa | null>(null);
  const siswa = siswaAktifRombel(db, r.rid);
  return (
    <div>
      <PageHead judul="Catatan Wali Kelas" desk="Catatan perkembangan individual setiap peserta didik. Dapat diedit sebelum rapor diterbitkan." />
      <div className="mb-3 flex gap-3">{r.ui}</div>
      <Table ukuran={100} rows={siswa} cols={[
        { key: "nama", label: "Nama" },
        { key: "c", label: "Ringkasan catatan", render: (s) => { const c = db.catatan[k(year, sem, s.id)]; const t = c ? Object.values(c).filter(Boolean).join(" · ") : ""; return t ? <span className="text-slate-600">{t.slice(0, 110)}{t.length > 110 ? "…" : ""}</span> : <Badge w="kuning">Belum diisi</Badge>; } },
        { key: "kp", label: "Keputusan", render: (s) => db.keputusan[k(year, sem, s.id)] || "-" },
        { key: "a", label: "", cls: "no-print", render: (s) => <Btn v="soft" sm onClick={() => setEd(s)}>Isi / ubah</Btn> },
      ]} />
      {ed && <CatatanModal s={ed} rid={r.rid} onClose={() => setEd(null)} />}
    </div>
  );
}

function CatatanModal({ s, rid, onClose }: { s: Siswa; rid: string; onClose: () => void }) {
  const { db, update, can, year, sem } = useApp();
  const boleh = can("wali", { rombelId: rid });
  const [v, setV] = useState<CatatanWali>({ ...KOSONG, ...(db.catatan[k(year, sem, s.id)] ?? {}) });
  const [kp, setKp] = useState(db.keputusan[k(year, sem, s.id)] ?? "");
  return (
    <Modal judul={`Catatan wali kelas — ${s.nama}`} onClose={onClose} lebar="max-w-3xl" footer={boleh ? <><Btn v="ghost" onClick={onClose}>Batal</Btn><Btn onClick={() => {
      if (update((d) => {
        if (sudahTerbit(d, year, sem, s.id)) return "Rapor sudah terbit. Buka status terbit untuk mengubah.";
        d.catatan[k(year, sem, s.id)] = v;
        if (kp) d.keputusan[k(year, sem, s.id)] = kp; else delete d.keputusan[k(year, sem, s.id)];
      }, { perm: "wali", scope: { rombelId: rid }, log: `Catatan wali kelas ${s.nama}`, ok: "Catatan disimpan." })) onClose();
    }}>Simpan</Btn></> : <Btn v="ghost" onClick={onClose}>Tutup</Btn>}>
      {!boleh && <Catatan w="biru">Hanya wali kelas rombel ini (atau Admin) yang dapat mengubah catatan.</Catatan>}
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELD_CATATAN.map((f) => (
          <label key={f.key} className="block text-sm font-medium text-slate-700">{f.label}
            <textarea rows={2} className="inp mt-0.5 font-normal" disabled={!boleh} value={v[f.key]} onChange={(e) => setV({ ...v, [f.key]: e.target.value })} />
          </label>
        ))}
        <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Keputusan kenaikan kelas / kelulusan (umumnya Semester Genap)
          <select className="inp mt-0.5 font-normal" disabled={!boleh} value={kp} onChange={(e) => setKp(e.target.value)}>
            <option value="">— tidak dicantumkan —</option>
            {["Naik ke kelas berikutnya", "Tinggal di kelas yang sama", "Lulus", "Tidak lulus"].map((x) => <option key={x}>{x}</option>)}
          </select>
        </label>
      </div>
    </Modal>
  );
}

/* ============ Karakter ============ */
const LEVEL = ["Perlu Bimbingan", "Cukup", "Baik", "Sangat Baik"];
export function KarakterPage() {
  const { db, update, can, year, sem } = useApp();
  const r = useRombel();
  const boleh = can("wali", { rombelId: r.rid });
  const dims = db.pengaturan.dimensiKarakter;
  return (
    <div>
      <PageHead judul="Perkembangan Karakter" desk="Penilaian perkembangan karakter dan akhlak peserta didik. Dimensi dapat diubah di Pengaturan › Format Rapor." />
      <div className="mb-3 flex gap-3">{r.ui}</div>
      {!boleh && <Catatan w="biru">Hanya wali kelas rombel ini (atau Admin) yang dapat mengubah penilaian karakter.</Catatan>}
      {!dims.length ? <Catatan>Belum ada dimensi karakter. Tambahkan di Pengaturan › Format Rapor.</Catatan> : (
        <Table ukuran={100} rows={siswaAktifRombel(db, r.rid)} cols={[
          { key: "nama", label: "Nama", render: (s) => <span className="whitespace-nowrap">{s.nama}</span> },
          ...dims.map((dm) => ({ key: dm, label: dm, render: (s: Siswa) => (
            <select className="inp min-w-32" disabled={!boleh} value={db.karakter[k(year, sem, s.id)]?.[dm] ?? ""}
              onChange={(e) => update((d) => { if (sudahTerbit(d, year, sem, s.id)) return "Rapor sudah terbit."; const o = d.karakter[k(year, sem, s.id)] ?? {}; if (e.target.value) o[dm] = e.target.value; else delete o[dm]; d.karakter[k(year, sem, s.id)] = o; }, { perm: "wali", scope: { rombelId: r.rid }, log: `Karakter ${s.nama} • ${dm}` })}>
              <option value="">—</option>{LEVEL.map((l) => <option key={l}>{l}</option>)}
            </select>) })),
        ]} />
      )}
    </div>
  );
}

/* ============ Prestasi ============ */
export function PrestasiPage() {
  const { db, update, can, year, sem } = useApp();
  const r = useRombel();
  const siswa = siswaAktifRombel(db, r.rid);
  const ids = new Set(siswa.map((s) => s.id));
  return (
    <CrudPage<Prestasi>
      judul="Prestasi Peserta Didik" desk="Prestasi yang dicantumkan pada halaman kegiatan dan perkembangan rapor." label="prestasi"
      rows={db.prestasi.filter((p) => p.tahunId === year && p.semester === sem && ids.has(p.siswaId))} boleh={can("wali", { rombelId: r.rid })}
      filter={r.ui} teks={(p) => p.nama + (db.siswa.find((s) => s.id === p.siswaId)?.nama ?? "")}
      baru={() => ({ id: "", siswaId: "", tahunId: year, semester: sem, nama: "", tingkat: "Sekolah", keterangan: "" })}
      fields={[
        { key: "siswaId", label: "Peserta didik", type: "select", wajib: true, opsi: opsi(siswa, (s) => s.id, (s) => s.nama) },
        { key: "nama", label: "Nama prestasi", wajib: true, full: true },
        { key: "tingkat", label: "Tingkat", type: "select", opsi: ["Sekolah", "Kecamatan", "Kabupaten/Kota", "Provinsi", "Nasional", "Internasional"].map((x) => ({ value: x, label: x })) },
        { key: "keterangan", label: "Keterangan", type: "textarea" },
      ]}
      cols={[{ key: "s", label: "Peserta didik", render: (p) => db.siswa.find((s) => s.id === p.siswaId)?.nama }, { key: "nama", label: "Prestasi" }, { key: "tingkat", label: "Tingkat" }, { key: "keterangan", label: "Keterangan" }, { key: "r", label: "Rombel", render: () => rombelNama(db, r.rid) }]}
      onSave={(v, baru) => update((d) => { if (sudahTerbit(d, year, sem, v.siswaId)) return "Rapor sudah terbit."; const x = { ...(v as Prestasi), tahunId: year, semester: sem }; if (baru) d.prestasi.push({ ...x, id: uid() }); else d.prestasi = d.prestasi.map((p) => (p.id === x.id ? x : p)); }, { perm: "wali", scope: { rombelId: r.rid }, log: "Simpan prestasi", ok: "Prestasi disimpan." })}
      onDelete={(p) => update((d) => { d.prestasi = d.prestasi.filter((x) => x.id !== p.id); }, { perm: "wali", scope: { rombelId: r.rid }, log: "Hapus prestasi", ok: "Prestasi dihapus." })}
    />
  );
}

export { Sel, Card };
