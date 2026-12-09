import { useMemo, useState } from "react";
import { useApp } from "../store";
import { Btn, BukaFile, Card, Catatan, CrudPage, Field, FormFields, Modal, PageHead, Sel, Table, Badge, opsi } from "../components/ui";
import { DB, Siswa, Guru, Rombel, Mapel, SEMESTERS, Sem, faseDari, fmtWaktu, k, nowISO, uid } from "../types";
import { bacaDataURL, bacaTabel, eksporCSV, eksporXLSX, normTanggal, Baris } from "../lib/io";
import { buatStrukturMapelRombel, guruNama, mapelDalamRombel, rombelNama } from "../lib/calc";
import { cadangInternal } from "../lib/storage";

/* ============ Identitas Sekolah ============ */
export function Sekolah() {
  const { db, update, can, toast } = useApp();
  const [v, setV] = useState({ ...db.sekolah });
  const boleh = can("master");
  const fields: Field[] = [
    { key: "nama", label: "Nama sekolah", wajib: true }, { key: "npsn", label: "NPSN" }, { key: "nss", label: "NSS" },
    { key: "alamat", label: "Alamat sekolah", type: "textarea" }, { key: "kota", label: "Kota/Kabupaten (tempat penerbitan rapor)" },
    { key: "provinsi", label: "Provinsi" }, { key: "telepon", label: "Telepon" }, { key: "email", label: "Email" }, { key: "website", label: "Situs web" },
    { key: "motto", label: "Moto sekolah" }, { key: "kepsek", label: "Nama kepala sekolah" }, { key: "nipKepsek", label: "NIP/NIY kepala sekolah" },
    { key: "waka", label: "Nama Waka Kurikulum" }, { key: "nipWaka", label: "NIP/NIY Waka Kurikulum" },
  ];
  return (
    <div>
      <PageHead judul="Identitas Sekolah" desk="Semua data identitas dapat diubah. Data ini tampil pada header aplikasi dan rapor." />
      {!boleh && <Catatan w="biru">Hanya Admin yang dapat mengubah identitas sekolah.</Catatan>}
      <Card>
        <div className="mb-4 flex items-center gap-4">
          {v.logo ? <img src={v.logo} alt="Logo" className="h-20 w-20 rounded border object-contain p-1" /> : <div className="flex h-20 w-20 items-center justify-center rounded border bg-slate-50 text-3xl">🎓</div>}
          <div className="flex flex-wrap gap-2">
            <BukaFile label="📤 Ganti logo" accept="image/png,image/jpeg,image/svg+xml" disabled={!boleh} onFile={async (f) => {
              if (f.size > 1_500_000) return toast("Ukuran logo maksimal 1,5 MB.", "err");
              setV({ ...v, logo: await bacaDataURL(f) });
            }} />
            {v.logo && boleh && <Btn v="ghost" onClick={() => setV({ ...v, logo: "" })}>Hapus logo</Btn>}
          </div>
        </div>
        <FormFields fields={fields.map((f) => ({ ...f, readOnly: !boleh }))} v={v} set={(key, val) => setV({ ...v, [key]: val as string })} />
        {boleh && (
          <div className="mt-4 flex justify-end">
            <Btn onClick={() => { if (!v.nama.trim()) return toast("Nama sekolah wajib diisi.", "err"); update((d) => { d.sekolah = { ...v }; }, { perm: "master", log: "Ubah identitas sekolah", ok: "Identitas sekolah disimpan." }); }}>💾 Simpan identitas</Btn>
          </div>
        )}
      </Card>
    </div>
  );
}

/* ============ Guru ============ */
export function GuruPage() {
  const { db, update, can, params } = useApp();
  return (
    <CrudPage<Guru>
      judul="Data Guru" desk="Kelola data guru dan pegawai pendidik." label="guru" rows={db.guru} boleh={can("master")} qAwal={params.q}
      teks={(g) => g.nama + g.nip} namaEkspor="data-guru"
      ekspor={(rows) => rows.map((g) => ({ NIP: g.nip, Nama: g.nama, JK: g.jk, Telepon: g.telepon, Email: g.email, Bidang: g.bidang, Status: g.status }))}
      baru={() => ({ id: "", nip: "", nama: "", jk: "L", telepon: "", email: "", bidang: "", status: "Aktif" })}
      fields={[
        { key: "nip", label: "NIP/NIY/NUPTK", wajib: true }, { key: "nama", label: "Nama lengkap", wajib: true },
        { key: "jk", label: "Jenis kelamin", type: "select", opsi: [{ value: "L", label: "Laki-laki" }, { value: "P", label: "Perempuan" }] },
        { key: "telepon", label: "Telepon", type: "text" }, { key: "email", label: "Email" }, { key: "bidang", label: "Bidang/mata pelajaran" },
        { key: "status", label: "Status", type: "select", opsi: [{ value: "Aktif", label: "Aktif" }, { value: "Nonaktif", label: "Nonaktif" }] },
      ]}
      cols={[
        { key: "nip", label: "NIP/NIY" }, { key: "nama", label: "Nama" }, { key: "jk", label: "JK" }, { key: "bidang", label: "Bidang" },
        { key: "telepon", label: "Telepon" }, { key: "status", label: "Status", render: (g) => <Badge w={g.status === "Aktif" ? "hijau" : "abu"}>{g.status}</Badge> },
      ]}
      onSave={(v, baru) => {
        if (db.guru.some((g) => g.nip === v.nip && g.id !== v.id)) return "NIP sudah digunakan guru lain.";
        update((d) => {
          if (baru) d.guru.push({ ...(v as Guru), id: uid() });
          else d.guru = d.guru.map((g) => (g.id === v.id ? (v as Guru) : g));
        }, { perm: "master", log: (baru ? "Tambah" : "Ubah") + " guru " + v.nama, ok: "Data guru disimpan." });
      }}
      onDelete={(g) => {
        if (db.rombel.some((r) => r.waliId === g.id)) return update(() => "Guru masih menjadi wali kelas. Ganti wali kelas terlebih dahulu.");
        if (db.mapel.some((m) => Object.values(m.pengampu).includes(g.id))) return update(() => "Guru masih menjadi pengampu mata pelajaran. Ganti pengampu terlebih dahulu.");
        update((d) => { d.guru = d.guru.filter((x) => x.id !== g.id); d.users = d.users.filter((u) => u.guruId !== g.id); }, { perm: "master", log: "Hapus guru " + g.nama, ok: "Guru dihapus." });
      }}
    />
  );
}

/* ============ Peserta Didik ============ */
const JK = [{ value: "L", label: "Laki-laki" }, { value: "P", label: "Perempuan" }];
const STATUS = ["Aktif", "Pindah", "Lulus", "Keluar", "Arsip"];

export function hapusDataSiswa(d: DB, id: string) {
  const bersih = <T,>(o: Record<string, T>) => { for (const key of Object.keys(o)) if (key.split("|").includes(id)) delete o[key]; };
  [d.nilai, d.manual, d.deskripsi, d.hadir, d.catatan, d.karakter, d.kokNilai, d.keputusan, d.rapor].forEach((o) => bersih(o as Record<string, unknown>));
  d.ekskulPeserta = d.ekskulPeserta.filter((x) => x.siswaId !== id);
  d.prestasi = d.prestasi.filter((x) => x.siswaId !== id);
  d.riwayatSiswa = d.riwayatSiswa.filter((x) => x.siswaId !== id);
  d.riwayatRapor = d.riwayatRapor.filter((x) => x.siswaId !== id);
  d.mapel.forEach((m) => (m.siswaIds = m.siswaIds.filter((x) => x !== id)));
}

export function SiswaPage() {
  const { db, update, can, params, toast, konfirm, year, sem } = useApp();
  const [fr, setFr] = useState("");
  const [fs, setFs] = useState("Aktif");
  const [riw, setRiw] = useState<Siswa | null>(null);
  const [pindah, setPindah] = useState<Siswa | null>(null);
  const [massal, setMassal] = useState<"naik" | "lulus" | null>(null);
  const [imp, setImp] = useState<{ ok: Siswa[]; gagal: string[] } | null>(null);
  const boleh = can("master");
  const rows = db.siswa.filter((s) => (!fr || s.rombelId === fr) && (!fs || s.status === fs));
  const rb = db.rombel;
  const tanya = (d: DB, id: string, aksi: string, dari: string, ke: string) => d.riwayatSiswa.push({ id: uid(), siswaId: id, waktu: nowISO(), aksi, dari, ke });

  const ekspor = (rs: Siswa[]): Baris[] => rs.map((s) => ({
    NIS: s.nis, NISN: s.nisn, Nama: s.nama, JK: s.jk, "Tempat Lahir": s.tempatLahir, "Tanggal Lahir": s.tglLahir, Agama: s.agama, Alamat: s.alamat,
    Ayah: s.ayah, Ibu: s.ibu, Wali: s.wali, Telepon: s.telpOrtu, Rombel: rombelNama(db, s.rombelId), Fase: db.rombel.find((r) => r.id === s.rombelId)?.fase ?? "", Status: s.status,
  }));

  const proses = async (f: File) => {
    try {
      const data = await bacaTabel(f);
      const ok: Siswa[] = [], gagal: string[] = [];
      const nisSet = new Set(db.siswa.map((s) => s.nis)), nisnSet = new Set(db.siswa.map((s) => s.nisn).filter(Boolean));
      data.forEach((r, i) => {
        const g = (key: string) => String(r[key] ?? "").trim();
        const baris = i + 2;
        const nis = g("nis"), nisn = g("nisn"), nama = g("nama");
        if (!nis || !nama) return gagal.push(`Baris ${baris}: NIS dan Nama wajib diisi.`);
        if (nisSet.has(nis)) return gagal.push(`Baris ${baris}: NIS ${nis} sudah ada/duplikat.`);
        if (nisn && nisnSet.has(nisn)) return gagal.push(`Baris ${baris}: NISN ${nisn} sudah ada/duplikat.`);
        const rr = db.rombel.find((x) => x.nama.toLowerCase() === g("rombel").toLowerCase());
        if (!rr) return gagal.push(`Baris ${baris}: rombel "${g("rombel")}" tidak ditemukan.`);
        const jkRaw = g("jk").toLowerCase();
        nisSet.add(nis); if (nisn) nisnSet.add(nisn);
        ok.push({
          id: uid(), nis, nisn, nama, jk: jkRaw.startsWith("p") ? "P" : "L", tempatLahir: g("tempat lahir"), tglLahir: normTanggal(g("tanggal lahir")), agama: g("agama") || "Islam",
          alamat: g("alamat"), ayah: g("ayah"), ibu: g("ibu"), wali: g("wali"), telpOrtu: g("telepon"), rombelId: rr.id, tahunMasuk: year, status: "Aktif",
        });
      });
      setImp({ ok, gagal });
    } catch { toast("File tidak dapat dibaca. Gunakan format .xlsx atau .csv.", "err"); }
  };

  return (
    <>
      <CrudPage<Siswa>
        judul="Data Peserta Didik" desk="Kelola peserta didik kelas X (Fase E), XI dan XII (Fase F). NIS dan NISN tidak boleh duplikat." label="peserta didik"
        rows={rows} boleh={boleh} qAwal={params.q} teks={(s) => s.nama + s.nis + s.nisn} lebar="max-w-3xl"
        baru={() => ({ id: "", nis: "", nisn: "", nama: "", jk: "L", tempatLahir: "", tglLahir: "", agama: "Islam", alamat: "", ayah: "", ibu: "", wali: "", telpOrtu: "", rombelId: fr || rb[0]?.id || "", tahunMasuk: year, status: "Aktif" })}
        fields={[
          { key: "nis", label: "NIS", wajib: true }, { key: "nisn", label: "NISN", hint: "10 digit (boleh dikosongkan sementara)" },
          { key: "nama", label: "Nama lengkap", wajib: true, full: true }, { key: "jk", label: "Jenis kelamin", type: "select", opsi: JK, wajib: true },
          { key: "agama", label: "Agama" }, { key: "tempatLahir", label: "Tempat lahir" }, { key: "tglLahir", label: "Tanggal lahir", type: "date" },
          { key: "alamat", label: "Alamat", type: "textarea" }, { key: "ayah", label: "Nama ayah" }, { key: "ibu", label: "Nama ibu" },
          { key: "wali", label: "Nama wali" }, { key: "telpOrtu", label: "Telepon orang tua/wali" },
          { key: "rombelId", label: "Kelas / rombel (Fase mengikuti kelas)", type: "select", wajib: true, opsi: opsi(rb, (r) => r.id, (r) => `${r.nama} (Fase ${r.fase})`) },
          { key: "tahunMasuk", label: "Tahun pelajaran masuk", type: "select", opsi: opsi(db.tahun, (t) => t.id, (t) => t.nama) },
          { key: "status", label: "Status", type: "select", opsi: STATUS.map((x) => ({ value: x, label: x })) },
        ]}
        cols={[
          { key: "nis", label: "NIS" }, { key: "nisn", label: "NISN" }, { key: "nama", label: "Nama" }, { key: "jk", label: "JK" },
          { key: "rombelId", label: "Kelas", sort: (s) => rombelNama(db, s.rombelId), render: (s) => rombelNama(db, s.rombelId) },
          { key: "fase", label: "Fase", render: (s) => db.rombel.find((r) => r.id === s.rombelId)?.fase ?? "-" },
          { key: "status", label: "Status", render: (s) => <Badge w={s.status === "Aktif" ? "hijau" : s.status === "Lulus" ? "biru" : "abu"}>{s.status}</Badge> },
        ]}
        filter={<>
          <Sel value={fr} onChange={setFr} opsi={opsi(rb, (r) => r.id, (r) => r.nama)} semua="Semua kelas" />
          <Sel value={fs} onChange={setFs} opsi={STATUS.map((x) => ({ value: x, label: x }))} semua="Semua status" />
        </>}
        namaEkspor="data-peserta-didik" ekspor={ekspor}
        aksi={<>
          <Btn v="ghost" onClick={() => eksporXLSX("data-peserta-didik", { "Peserta Didik": ekspor(rows) })}>⬇ Excel</Btn>
          {boleh && <>
            <BukaFile label="⬆ Impor Excel/CSV" accept=".xlsx,.xls,.csv" onFile={proses} />
            <Btn v="ghost" onClick={() => eksporCSV("template-impor-peserta-didik", [{ NIS: "", NISN: "", Nama: "", JK: "L", "Tempat Lahir": "", "Tanggal Lahir": "2010-01-31", Agama: "Islam", Alamat: "", Ayah: "", Ibu: "", Wali: "", Telepon: "", Rombel: rb[0]?.nama ?? "X-A" }])}>📄 Template</Btn>
            <Btn v="green" onClick={() => setMassal("naik")}>⬆ Kenaikan kelas</Btn>
            <Btn v="soft" onClick={() => setMassal("lulus")}>🎓 Kelulusan</Btn>
          </>}
        </>}
        aksiBaris={(s) => <>
          <Btn v="ghost" sm onClick={() => setRiw(s)}>Riwayat</Btn>
          {boleh && <Btn v="ghost" sm onClick={() => setPindah(s)}>Pindah</Btn>}
          {boleh && s.status !== "Arsip" && <Btn v="ghost" sm onClick={async () => {
            if (await konfirm(`Arsipkan ${s.nama}? Peserta didik tidak muncul pada daftar aktif tetapi datanya tetap tersimpan.`)) update((d) => { const x = d.siswa.find((y) => y.id === s.id)!; tanya(d, s.id, "Diarsipkan", x.status, "Arsip"); x.status = "Arsip"; }, { perm: "master", log: "Arsip siswa " + s.nama, ok: "Peserta didik diarsipkan." });
          }}>Arsip</Btn>}
        </>}
        onSave={(v, baru) => {
          if (db.siswa.some((s) => s.nis === v.nis && s.id !== v.id)) return `NIS ${v.nis} sudah digunakan peserta didik lain.`;
          if (v.nisn && db.siswa.some((s) => s.nisn === v.nisn && s.id !== v.id)) return `NISN ${v.nisn} sudah digunakan peserta didik lain.`;
          update((d) => {
            if (baru) { const id = uid(); d.siswa.push({ ...(v as Siswa), id }); tanya(d, id, "Terdaftar", "-", rombelNama(d, v.rombelId)); }
            else {
              const lama = d.siswa.find((s) => s.id === v.id)!;
              if (lama.rombelId !== v.rombelId) tanya(d, v.id, "Pindah rombel", rombelNama(d, lama.rombelId), rombelNama(d, v.rombelId));
              if (lama.status !== v.status) tanya(d, v.id, "Ubah status", lama.status, v.status);
              d.siswa = d.siswa.map((s) => (s.id === v.id ? (v as Siswa) : s));
            }
          }, { perm: "master", log: (baru ? "Tambah" : "Ubah") + " siswa " + v.nama, ok: "Data peserta didik disimpan." });
        }}
        onDelete={(s) => {
          if (Object.entries(db.rapor).some(([key, r]) => key.endsWith("|" + s.id) && r.status === "terbit")) return update(() => "Peserta didik sudah memiliki rapor terbit. Gunakan fitur Arsip.");
          update((d) => { cadangInternal(d, "sebelum hapus siswa"); d.siswa = d.siswa.filter((x) => x.id !== s.id); hapusDataSiswa(d, s.id); }, { perm: "master", log: "Hapus siswa " + s.nama, ok: "Peserta didik dan data terkait dihapus." });
        }}
      />
      {riw && (
        <Modal judul={`Riwayat kelas — ${riw.nama}`} onClose={() => setRiw(null)}>
          <Table cols={[{ key: "waktu", label: "Waktu", render: (r) => fmtWaktu(r.waktu) }, { key: "aksi", label: "Aksi" }, { key: "dari", label: "Dari" }, { key: "ke", label: "Ke" }]}
            rows={db.riwayatSiswa.filter((x) => x.siswaId === riw.id).sort((a, b) => b.waktu.localeCompare(a.waktu))} kosong="Belum ada riwayat." />
        </Modal>
      )}
      {pindah && (
        <PindahModal s={pindah} onClose={() => setPindah(null)} onOk={(to) => {
          update((d) => { const x = d.siswa.find((y) => y.id === pindah.id)!; tanya(d, x.id, "Pindah rombel", rombelNama(d, x.rombelId), rombelNama(d, to)); x.rombelId = to; }, { perm: "master", log: `Pindah rombel ${pindah.nama}`, ok: "Peserta didik dipindahkan." });
          setPindah(null);
        }} />
      )}
      {massal && <MassalModal mode={massal} onClose={() => setMassal(null)} sem={sem} />}
      {imp && (
        <Modal judul="Pratinjau impor peserta didik" onClose={() => setImp(null)} footer={<><Btn v="ghost" onClick={() => setImp(null)}>Batal</Btn><Btn disabled={!imp.ok.length} onClick={() => {
          update((d) => { imp.ok.forEach((s) => { d.siswa.push(s); tanya(d, s.id, "Terdaftar (impor)", "-", rombelNama(d, s.rombelId)); }); }, { perm: "master", log: `Impor ${imp.ok.length} siswa`, ok: `${imp.ok.length} peserta didik berhasil diimpor.` });
          setImp(null);
        }}>Impor {imp.ok.length} data</Btn></>}>
          <p className="mb-2 text-sm"><b className="text-emerald-700">{imp.ok.length}</b> baris valid · <b className="text-red-600">{imp.gagal.length}</b> baris ditolak.</p>
          {imp.gagal.length > 0 && <ul className="max-h-48 list-disc overflow-y-auto rounded bg-red-50 p-3 pl-6 text-sm text-red-700">{imp.gagal.map((g, i) => <li key={i}>{g}</li>)}</ul>}
          <p className="mt-2 text-xs text-slate-500">Kolom yang dikenali: NIS, NISN, Nama, JK, Tempat Lahir, Tanggal Lahir, Agama, Alamat, Ayah, Ibu, Wali, Telepon, Rombel (nama rombel harus sudah ada).</p>
        </Modal>
      )}
    </>
  );
}

function PindahModal({ s, onClose, onOk }: { s: Siswa; onClose: () => void; onOk: (to: string) => void }) {
  const { db } = useApp();
  const [to, setTo] = useState(s.rombelId);
  return (
    <Modal judul={`Pindah rombel — ${s.nama}`} onClose={onClose} lebar="max-w-md" footer={<><Btn v="ghost" onClick={onClose}>Batal</Btn><Btn disabled={to === s.rombelId} onClick={() => onOk(to)}>Pindahkan</Btn></>}>
      <p className="mb-2 text-sm text-slate-600">Rombel saat ini: <b>{rombelNama(db, s.rombelId)}</b>. Nilai yang sudah diinput tetap tersimpan per tahun pelajaran dan semester.</p>
      <Sel label="Rombel tujuan" value={to} onChange={setTo} opsi={opsi(db.rombel, (r) => r.id, (r) => r.nama)} />
    </Modal>
  );
}

function MassalModal({ mode, onClose, sem }: { mode: "naik" | "lulus"; onClose: () => void; sem: string }) {
  const { db, update, konfirm, year } = useApp();
  const asal = mode === "lulus" ? db.rombel.filter((r) => r.tingkat === "XII") : db.rombel;
  const [dari, setDari] = useState(asal[0]?.id ?? "");
  const [ke, setKe] = useState("");
  const daftar = db.siswa.filter((s) => s.rombelId === dari && s.status === "Aktif");
  const [pilih, setPilih] = useState<string[] | null>(null);
  const sel = pilih ?? daftar.map((s) => s.id);
  const belumTerbit = daftar.filter((s) => db.rapor[k(year, "Genap", s.id)]?.status !== "terbit").length;
  const go = async () => {
    if (!sel.length) return;
    if (mode === "naik" && !ke) return update(() => "Pilih rombel tujuan.");
    const pesan = mode === "naik"
      ? `Naikkan ${sel.length} peserta didik dari ${rombelNama(db, dari)} ke ${rombelNama(db, ke)}?${belumTerbit ? `\n\n⚠ ${belumTerbit} peserta didik belum memiliki rapor Semester Genap yang terbit. Pastikan rapor sudah diterbitkan dan diarsipkan.` : ""}\n\nCadangan internal akan dibuat otomatis.`
      : `Luluskan ${sel.length} peserta didik dari ${rombelNama(db, dari)}? Status menjadi "Lulus".`;
    if (!(await konfirm(pesan, { judul: mode === "naik" ? "Kenaikan kelas" : "Kelulusan" }))) return;
    update((d) => {
      cadangInternal(d, mode === "naik" ? "sebelum kenaikan kelas" : "sebelum kelulusan");
      for (const id of sel) {
        const x = d.siswa.find((y) => y.id === id)!;
        if (mode === "naik") { d.riwayatSiswa.push({ id: uid(), siswaId: id, waktu: nowISO(), aksi: `Kenaikan kelas (${year} ${sem})`, dari: rombelNama(d, x.rombelId), ke: rombelNama(d, ke) }); x.rombelId = ke; }
        else { d.riwayatSiswa.push({ id: uid(), siswaId: id, waktu: nowISO(), aksi: "Kelulusan", dari: rombelNama(d, x.rombelId), ke: "Lulus" }); x.status = "Lulus"; }
      }
    }, { perm: "master", log: `${mode === "naik" ? "Kenaikan kelas" : "Kelulusan"} ${sel.length} siswa`, ok: "Proses selesai." });
    onClose();
  };
  return (
    <Modal judul={mode === "naik" ? "Kenaikan Kelas" : "Kelulusan"} onClose={onClose} footer={<><Btn v="ghost" onClick={onClose}>Batal</Btn><Btn v="green" disabled={!sel.length} onClick={go}>Proses {sel.length} peserta didik</Btn></>}>
      <div className="mb-3 flex flex-wrap gap-3">
        <Sel label="Dari rombel" value={dari} onChange={(v) => { setDari(v); setPilih(null); }} opsi={opsi(asal, (r) => r.id, (r) => r.nama)} />
        {mode === "naik" && <Sel label="Ke rombel" value={ke} onChange={setKe} opsi={opsi(db.rombel.filter((r) => r.id !== dari), (r) => r.id, (r) => r.nama)} semua="— pilih —" />}
      </div>
      <div className="max-h-64 overflow-y-auto rounded border p-2">
        <label className="mb-1 flex items-center gap-2 border-b pb-1 text-sm font-semibold"><input type="checkbox" checked={sel.length === daftar.length && daftar.length > 0} onChange={(e) => setPilih(e.target.checked ? daftar.map((s) => s.id) : [])} /> Pilih semua ({daftar.length})</label>
        {daftar.map((s) => (
          <label key={s.id} className="flex items-center gap-2 py-0.5 text-sm"><input type="checkbox" checked={sel.includes(s.id)} onChange={(e) => setPilih(e.target.checked ? [...sel, s.id] : sel.filter((x) => x !== s.id))} /> {s.nama} <span className="text-slate-400">({s.nis})</span></label>
        ))}
        {!daftar.length && <p className="text-sm text-slate-400">Tidak ada peserta didik aktif.</p>}
      </div>
    </Modal>
  );
}

/* ============ Rombel ============ */
export function RombelPage() {
  const { db, update, can } = useApp();
  return (
    <CrudPage<Rombel>
      judul="Rombongan Belajar" desk="Kelas X = Fase E; kelas XI dan XII = Fase F. Nama rombel bebas dan jumlahnya dapat disesuaikan." label="rombel"
      rows={db.rombel} boleh={can("master")} teks={(r) => r.nama} namaEkspor="rombel"
      ekspor={(rs) => rs.map((r) => ({ Rombel: r.nama, Tingkat: r.tingkat, Fase: r.fase, "Wali Kelas": guruNama(db, r.waliId), Ruang: r.ruang }))}
      baru={() => ({ id: "", nama: "", tingkat: "X", fase: "E", waliId: "", ruang: "" })}
      fields={[
        { key: "nama", label: "Nama rombel (mis. X-A)", wajib: true }, { key: "tingkat", label: "Tingkat kelas (X = Fase E, XI/XII = Fase F)", type: "select", wajib: true, opsi: ["X", "XI", "XII"].map((x) => ({ value: x, label: "Kelas " + x })) },
        { key: "waliId", label: "Wali kelas", type: "select", opsi: opsi(db.guru, (g) => g.id, (g) => g.nama) }, { key: "ruang", label: "Ruang kelas" },
      ]}
      cols={[
        { key: "nama", label: "Rombel" }, { key: "tingkat", label: "Tingkat" }, { key: "fase", label: "Fase" },
        { key: "waliId", label: "Wali kelas", sort: (r) => guruNama(db, r.waliId), render: (r) => guruNama(db, r.waliId) },
        { key: "jml", label: "Peserta didik aktif", sort: (r) => db.siswa.filter((s) => s.rombelId === r.id && s.status === "Aktif").length, render: (r) => db.siswa.filter((s) => s.rombelId === r.id && s.status === "Aktif").length },
      ]}
      onSave={(v, baru) => {
        if (db.rombel.some((r) => r.nama.toLowerCase() === String(v.nama).trim().toLowerCase() && r.id !== v.id)) return "Nama rombel sudah ada.";
        const r = { ...(v as Rombel), nama: String(v.nama).trim(), fase: faseDari(v.tingkat) };
        update((d) => { if (baru) d.rombel.push({ ...r, id: uid() }); else d.rombel = d.rombel.map((x) => (x.id === r.id ? r : x)); }, { perm: "master", log: (baru ? "Tambah" : "Ubah") + " rombel " + r.nama, ok: "Rombel disimpan." });
      }}
      onDelete={(r) => {
        if (db.siswa.some((s) => s.rombelId === r.id)) return update(() => "Rombel masih memiliki peserta didik. Pindahkan terlebih dahulu.");
        update((d) => { d.rombel = d.rombel.filter((x) => x.id !== r.id); d.strukturMapel = d.strukturMapel.filter((x) => x.rombelId !== r.id); d.mapel.forEach((m) => { m.rombelIds = m.rombelIds.filter((x) => x !== r.id); delete m.pengampu[r.id]; }); }, { perm: "master", log: "Hapus rombel " + r.nama, ok: "Rombel dihapus." });
      }}
    />
  );
}

/* ============ Mata Pelajaran ============ */
export function MapelPage() {
  const { db, update, can, params, year } = useApp();
  const [peng, setPeng] = useState<Mapel | null>(null);
  const boleh = can("kurikulum");
  const rombelPengampu = peng ? db.rombel.filter((r) => mapelDalamRombel(db, year, r.id).some((m) => m.id === peng.id)) : [];
  const kel = (id: string) => db.kelompok.find((x) => x.id === id);
  const urut = useMemo(() => [...db.mapel].sort((a, b) => (kel(a.kelompok)?.urutan ?? 99) - (kel(b.kelompok)?.urutan ?? 99) || a.urutan - b.urutan), [db.mapel, db.kelompok]); // eslint-disable-line react-hooks/exhaustive-deps
  const geser = (m: Mapel, dir: -1 | 1) => update((d) => {
    const list = [...d.mapel].sort((a, b) => (d.kelompok.find((x) => x.id === a.kelompok)?.urutan ?? 99) - (d.kelompok.find((x) => x.id === b.kelompok)?.urutan ?? 99) || a.urutan - b.urutan);
    const i = list.findIndex((x) => x.id === m.id), j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    list.forEach((x, n) => { d.mapel.find((y) => y.id === x.id)!.urutan = n + 1; });
  }, { perm: "kurikulum", log: "Ubah urutan mapel rapor" });
  return (
    <>
      <CrudPage<Mapel>
        judul="Data Mata Pelajaran" desk="Struktur mata pelajaran bebas diatur sesuai KOSP. Urutan menentukan urutan pada rapor." label="mata pelajaran"
        rows={urut} boleh={boleh} qAwal={params.q} teks={(m) => m.nama + m.kode} namaEkspor="mata-pelajaran"
        ekspor={(rs) => rs.map((m) => ({ Kode: m.kode, Mapel: m.nama, Kelompok: kel(m.kelompok)?.nama ?? "", Urutan: m.urutan, JP: m.jam, Pilihan: m.pilihan ? "Ya" : "Tidak", "Rombel tahun aktif": db.rombel.filter((r) => mapelDalamRombel(db, year, r.id).some((x) => x.id === m.id)).map((r) => r.nama).join("; ") }))}
        baru={() => ({ id: "", kode: "", nama: "", kelompok: db.kelompok[0]?.id ?? "", urutan: db.mapel.length + 1, jam: 2, aktif: true, rombelIds: [], pengampu: {}, pilihan: false, siswaIds: [] })}
        fields={[
          { key: "kode", label: "Kode", wajib: true }, { key: "nama", label: "Nama mata pelajaran", wajib: true },
          { key: "kelompok", label: "Kelompok bawaan (untuk mapel baru/migrasi)", type: "select", wajib: true, opsi: opsi(db.kelompok, (x) => x.id, (x) => x.nama) },
          { key: "urutan", label: "Urutan di rapor", type: "number", min: 1 }, { key: "jam", label: "Alokasi jam pelajaran/minggu", type: "number", min: 0 },
          { key: "aktif", label: "Aktif", type: "checkbox" }, { key: "pilihan", label: "Mata pelajaran pilihan (peserta ditentukan per peserta didik)", type: "checkbox" },
        ]}
        cols={[
          { key: "urutan", label: "No" }, { key: "kode", label: "Kode" }, { key: "nama", label: "Mata pelajaran" },
          { key: "kelompok", label: "Kelompok bawaan", sort: (m) => kel(m.kelompok)?.urutan ?? 99, render: (m) => kel(m.kelompok)?.nama ?? "-" },
          { key: "jam", label: "JP" },
          { key: "rombelIds", label: "Rombel (tahun aktif)", render: (m) => db.rombel.filter((r) => mapelDalamRombel(db, year, r.id).some((x) => x.id === m.id)).map((r) => r.nama).join(", ") || "Belum ditempatkan" },
          { key: "guru", label: "Pengampu", render: (m) => [...new Set(Object.values(m.pengampu))].map((g) => guruNama(db, g)).join(", ") || <Badge w="merah">Belum diatur</Badge> },
          { key: "aktif", label: "Status", render: (m) => <Badge w={m.aktif ? "hijau" : "abu"}>{m.aktif ? "Aktif" : "Nonaktif"}</Badge> },
        ]}
        aksiBaris={(m) => boleh ? <>
          <Btn v="ghost" sm onClick={() => geser(m, -1)} title="Naikkan urutan">▲</Btn>
          <Btn v="ghost" sm onClick={() => geser(m, 1)} title="Turunkan urutan">▼</Btn>
          <Btn v="ghost" sm onClick={() => setPeng(m)}>Pengampu</Btn>
        </> : null}
        onSave={(v, baru) => {
          if (db.mapel.some((m) => m.kode.toLowerCase() === String(v.kode).toLowerCase() && m.id !== v.id)) return "Kode mata pelajaran sudah digunakan.";
          update((d) => {
            const m = { ...(v as Mapel), urutan: Number(v.urutan) || 1, jam: Number(v.jam) || 0 };
            const sebelumnya = d.mapel.find((x) => x.id === m.id);
            m.pengampu = { ...(sebelumnya?.pengampu ?? {}), ...(m.pengampu ?? {}) };
            for (const rid of m.rombelIds) {
              if ((v.pengampu ?? {})[rid]) m.pengampu[rid] = (v.pengampu ?? {})[rid];
            }
            if (baru) { m.id = uid(); d.mapel.push({ ...m }); } else d.mapel = d.mapel.map((x) => (x.id === m.id ? m : x));
            // rombelIds dipertahankan sebagai data kompatibilitas; keanggotaan tahun aktif
            // dikelola melalui Struktur Kurikulum dan tidak dihapus dari sana saat form master disimpan.
            for (const rid of m.rombelIds) {
              let st = d.strukturMapel.find((x) => x.tahunId === year && x.rombelId === rid);
              if (!st) {
                st = buatStrukturMapelRombel(d, year, rid);
                d.strukturMapel.push(st);
              }
              if (!st.kelompok.some((g) => g.mapelIds.includes(m.id))) {
                let tujuan = st.kelompok.find((g) => g.id === m.kelompok) ?? st.kelompok[0];
                if (!tujuan) {
                  tujuan = { id: m.kelompok || uid(), nama: d.kelompok.find((g) => g.id === m.kelompok)?.nama ?? "Mata Pelajaran", urutan: 1, mapelIds: [] };
                  st.kelompok.push(tujuan);
                }
                tujuan.mapelIds.push(m.id);
              }
            }
          }, { perm: "kurikulum", log: (baru ? "Tambah" : "Ubah") + " mapel " + v.nama, ok: "Mata pelajaran disimpan." });
        }}
        onDelete={(m) => {
          if (Object.keys(db.nilai).some((key) => key.split("|")[2] === m.id)) return update(() => "Mata pelajaran sudah memiliki nilai. Nonaktifkan saja agar data nilai tetap aman.");
          update((d) => { d.mapel = d.mapel.filter((x) => x.id !== m.id); d.strukturMapel.forEach((st) => st.kelompok.forEach((g) => { g.mapelIds = g.mapelIds.filter((id) => id !== m.id); })); d.cp = d.cp.filter((x) => x.mapelId !== m.id); d.tp = d.tp.filter((x) => x.mapelId !== m.id); d.komponen.forEach((c) => (c.mapelIds = c.mapelIds.filter((x) => x !== m.id))); }, { perm: "kurikulum", log: "Hapus mapel " + m.nama, ok: "Mata pelajaran dihapus." });
        }}
      />
      {peng && (
        <Modal judul={`Guru pengampu — ${peng.nama}`} onClose={() => setPeng(null)} lebar="max-w-lg">
          {rombelPengampu.length === 0 && <p className="text-sm text-slate-500">Tambahkan mata pelajaran ke struktur rombel pada menu Struktur Kurikulum terlebih dahulu.</p>}
          {rombelPengampu.map((rb) => {
            const r = rb.id;
            return (
            <div key={r} className="mb-2 flex items-center gap-3">
              <span className="w-24 text-sm font-medium">{rombelNama(db, r)}</span>
              <select className="inp" value={db.mapel.find((m) => m.id === peng.id)?.pengampu[r] ?? ""} onChange={(e) => update((d) => { const m = d.mapel.find((x) => x.id === peng.id)!; if (e.target.value) m.pengampu[r] = e.target.value; else delete m.pengampu[r]; }, { perm: "kurikulum", log: `Atur pengampu ${peng.nama}`, ok: "Pengampu disimpan." })}>
                <option value="">— belum diatur —</option>
                {db.guru.filter((g) => g.status === "Aktif").map((g) => <option key={g.id} value={g.id}>{g.nama}</option>)}
              </select>
            </div>
            );
          })}
        </Modal>
      )}
    </>
  );
}

/* ============ Wali Kelas ============ */
export function WaliPage() {
  const { db, update, can } = useApp();
  const boleh = can("master");
  return (
    <div>
      <PageHead judul="Data Wali Kelas" desk="Tetapkan wali kelas untuk setiap rombongan belajar. Wali kelas mengelola kehadiran, ekstrakurikuler, catatan, dan rapor kelasnya." />
      {!boleh && <Catatan w="biru">Hanya Admin yang dapat mengubah wali kelas.</Catatan>}
      <Table rows={db.rombel} cols={[
        { key: "nama", label: "Rombel" }, { key: "fase", label: "Fase" },
        { key: "jml", label: "Peserta didik", render: (r) => db.siswa.filter((s) => s.rombelId === r.id && s.status === "Aktif").length },
        { key: "wali", label: "Wali kelas", render: (r) => (
          <select className="inp" disabled={!boleh} value={r.waliId} onChange={(e) => update((d) => { d.rombel.find((x) => x.id === r.id)!.waliId = e.target.value; }, { perm: "master", log: `Ubah wali kelas ${r.nama}`, ok: "Wali kelas disimpan." })}>
            <option value="">— belum ditetapkan —</option>
            {db.guru.map((g) => <option key={g.id} value={g.id}>{g.nama} ({g.nip})</option>)}
          </select>
        ) },
      ]} />
    </div>
  );
}

/* ============ Tahun Pelajaran & Semester ============ */
export function TahunPage() {
  const { db, update, can, konfirm, toast } = useApp();
  const boleh = can("master");
  const [nama, setNama] = useState("");
  const tambah = () => {
    if (!/^\d{4}\/\d{4}$/.test(nama.trim())) return toast("Format tahun pelajaran: 2027/2028", "err");
    if (db.tahun.some((t) => t.nama === nama.trim())) return toast("Tahun pelajaran sudah ada.", "err");
    const id = "ta" + uid();
    const [a, b] = nama.trim().split("/");
    update((d) => {
      d.tahun.push({ id, nama: nama.trim() });
      d.sem.push({ id: uid(), tahunId: id, nama: "Ganjil", mulai: `${a}-07-13`, selesai: `${a}-12-19`, hariEfektif: 90, tanggalRapor: `${a}-12-19` });
      d.sem.push({ id: uid(), tahunId: id, nama: "Genap", mulai: `${b}-01-04`, selesai: `${b}-06-19`, hariEfektif: 95, tanggalRapor: `${b}-06-19` });
    }, { perm: "master", log: "Tambah tahun pelajaran " + nama, ok: "Tahun pelajaran ditambahkan beserta 2 semester." });
    setNama("");
  };
  const ubahSem = (s: Sem, patch: Partial<Sem>) => update((d) => { Object.assign(d.sem.find((x) => x.id === s.id)!, patch); }, { perm: "master", log: "Ubah data semester" });
  return (
    <div>
      <PageHead judul="Tahun Pelajaran & Semester" desk="Data setiap tahun pelajaran dan semester tersimpan terpisah. Periode aktif menjadi bawaan pada seluruh halaman." />
      {!boleh && <Catatan w="biru">Hanya Admin yang dapat mengubah tahun pelajaran dan semester.</Catatan>}
      <Card className="mb-4" judul="Periode aktif">
        <div className="flex flex-wrap items-end gap-3">
          <Sel label="Tahun pelajaran aktif" value={db.aktif.tahunId} onChange={(v) => update((d) => { d.aktif.tahunId = v; }, { perm: "master", log: "Ubah tahun aktif", ok: "Tahun pelajaran aktif diubah." })} opsi={opsi(db.tahun, (t) => t.id, (t) => t.nama)} />
          <Sel label="Semester aktif" value={db.aktif.semester} onChange={(v) => update((d) => { d.aktif.semester = v as typeof d.aktif.semester; }, { perm: "master", log: "Ubah semester aktif", ok: "Semester aktif diubah." })} opsi={SEMESTERS.map((x) => ({ value: x, label: x }))} />
        </div>
      </Card>
      {db.tahun.map((t) => (
        <Card key={t.id} className="mb-4" judul={`Tahun Pelajaran ${t.nama}${t.id === db.aktif.tahunId ? " (aktif)" : ""}`} aksi={boleh && (
          <Btn v="danger" sm onClick={async () => {
            if (t.id === db.aktif.tahunId) return toast("Tahun pelajaran aktif tidak dapat dihapus.", "err");
            const adaDataTahun = [db.nilai, db.kunci, db.manual, db.deskripsi, db.hadir, db.catatan, db.karakter, db.keputusan, db.rapor].some((obj) => Object.keys(obj).some((key) => key.startsWith(t.id + "|"))) || db.riwayatRapor.some((x) => x.tahunId === t.id) || db.strukturMapel.some((x) => x.tahunId === t.id) || db.kokurikuler.some((x) => x.tahunId === t.id) || db.ekskulPeserta.some((x) => x.tahunId === t.id) || db.prestasi.some((x) => x.tahunId === t.id);
            if (adaDataTahun) return toast("Tahun pelajaran ini masih memiliki data atau arsip historis sehingga tidak dapat dihapus.", "err");
            if (await konfirm(`Hapus tahun pelajaran ${t.nama}?`, { bahaya: true, yaLabel: "Hapus" })) update((d) => { d.tahun = d.tahun.filter((x) => x.id !== t.id); d.sem = d.sem.filter((x) => x.tahunId !== t.id); }, { perm: "master", log: "Hapus tahun " + t.nama, ok: "Tahun pelajaran dihapus." });
          }}>Hapus</Btn>
        )}>
          <Table rows={db.sem.filter((s) => s.tahunId === t.id)} cols={[
            { key: "nama", label: "Semester" },
            { key: "mulai", label: "Mulai", render: (s) => <input type="date" className="inp" disabled={!boleh} defaultValue={s.mulai} onBlur={(e) => e.target.value !== s.mulai && ubahSem(s, { mulai: e.target.value })} /> },
            { key: "selesai", label: "Selesai", render: (s) => <input type="date" className="inp" disabled={!boleh} defaultValue={s.selesai} onBlur={(e) => e.target.value !== s.selesai && ubahSem(s, { selesai: e.target.value })} /> },
            { key: "hariEfektif", label: "Hari efektif", render: (s) => <input type="number" min={0} className="inp w-24" disabled={!boleh} defaultValue={s.hariEfektif} onBlur={(e) => Number(e.target.value) !== s.hariEfektif && ubahSem(s, { hariEfektif: Math.max(0, Number(e.target.value)) })} /> },
            { key: "tanggalRapor", label: "Tanggal rapor", render: (s) => <input type="date" className="inp" disabled={!boleh} defaultValue={s.tanggalRapor} onBlur={(e) => e.target.value !== s.tanggalRapor && ubahSem(s, { tanggalRapor: e.target.value })} /> },
          ]} />
        </Card>
      ))}
      {boleh && (
        <Card judul="Tambah tahun pelajaran">
          <div className="flex gap-2"><input className="inp max-w-48" placeholder="2027/2028" value={nama} onChange={(e) => setNama(e.target.value)} /><Btn v="gold" onClick={tambah}>＋ Tambah</Btn></div>
        </Card>
      )}
    </div>
  );
}
