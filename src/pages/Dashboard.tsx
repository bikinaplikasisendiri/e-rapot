import { useMemo } from "react";
import { useApp, NAMA_ROLE } from "../store";
import { Badge, Card, Stat, Table } from "../components/ui";
import { k } from "../types";
import { hitungNilai, mapelSiswa, progresMapel, siswaAktifRombel, siswaMapelRombel } from "../lib/calc";
import { statusRapor } from "./Rapor";

function Bars({ data, warna = "bg-navy-700", maks, sufiks = "" }: { data: { label: string; v: number }[]; warna?: string; maks?: number; sufiks?: string }) {
  const m = maks ?? Math.max(1, ...data.map((d) => d.v));
  return (
    <div className="space-y-2">
      {data.map((d) => (
        <div key={d.label}>
          <div className="mb-0.5 flex justify-between text-xs"><span className="truncate pr-2">{d.label}</span><b>{d.v}{sufiks}</b></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${warna} transition-all`} style={{ width: `${Math.min(100, (d.v / m) * 100)}%` }} /></div>
        </div>
      ))}
      {!data.length && <p className="text-sm text-slate-400">Belum ada data.</p>}
    </div>
  );
}

export function Dashboard() {
  const { db, user, year, sem, go } = useApp();
  const D = useMemo(() => {
    const aktif = db.siswa.filter((s) => s.status === "Aktif");
    const tingkat = (t: string) => aktif.filter((s) => db.rombel.find((r) => r.id === s.rombelId)?.tingkat === t).length;
    // progres nilai: setiap pasangan (mapel, rombel)
    const pairs = db.mapel.filter((m) => m.aktif).flatMap((m) => m.rombelIds.filter((r) => db.rombel.some((x) => x.id === r)).map((r) => ({ m, r, ...progresMapel(db, year, sem, m, r) }))).filter((x) => x.total > 0);
    const slot = pairs.reduce((a, x) => a + x.total, 0), isi = pairs.reduce((a, x) => a + x.lengkap, 0);
    const perRombel = db.rombel.map((r) => { const p = pairs.filter((x) => x.r === r.id); const t = p.reduce((a, x) => a + x.total, 0); const l = p.reduce((a, x) => a + x.lengkap, 0); return { label: r.nama, v: t ? Math.round((l / t) * 100) : 0 }; });
    const rapor = { draft: 0, divalidasi: 0, terbit: 0 }; let dicetak = 0;
    aktif.forEach((s) => { rapor[statusRapor(db, year, sem, s.id)]++; if ((db.rapor[k(year, sem, s.id)]?.cetak ?? 0) > 0) dicetak++; });
    const guruBelum = db.guru.map((g) => {
      const tugas = pairs.filter((x) => x.m.pengampu[x.r] === g.id && x.lengkap < x.total);
      return { id: g.id, nama: g.nama, tugas };
    }).filter((x) => x.tugas.length);
    const rataMapel = db.mapel.filter((m) => m.aktif).map((m) => {
      const v = m.rombelIds.flatMap((r) => siswaMapelRombel(db, m, r)).map((s) => hitungNilai(db, year, sem, m.id, s.id).akhir).filter((x): x is number => x !== null);
      return { label: m.kode, v: v.length ? Math.round((v.reduce((a, b) => a + b, 0) / v.length) * 10) / 10 : 0, n: v.length };
    }).filter((x) => x.n > 0);
    const slotSiswa = aktif.reduce((a, s) => a + mapelSiswa(db, s, year).length, 0);
    return { aktif, tingkat, slot, isi, perRombel, rapor, dicetak, guruBelum, rataMapel, slotSiswa, pairs };
  }, [db, year, sem]);
  const persen = D.slot ? Math.round((D.isi / D.slot) * 100) : 0;
  const total = D.rapor.draft + D.rapor.divalidasi + D.rapor.terbit;
  const milik = user.role === "guru" ? D.pairs.filter((x) => x.m.pengampu[x.r] === user.guruId) : [];
  return (
    <div>
      <div className="mb-5 rounded-2xl bg-gradient-to-r from-navy-900 to-navy-700 p-5 text-white shadow">
        <div className="text-sm text-gold">Selamat datang, {user.nama}</div>
        <h1 className="text-xl font-extrabold sm:text-2xl">Dashboard E-Rapor {db.sekolah.nama}</h1>
        <p className="text-sm text-slate-200">{NAMA_ROLE[user.role]} · Tahun Pelajaran {db.tahun.find((t) => t.id === year)?.nama} · Semester {sem}{db.pengaturan.demoDimuat && " · ⚠ Data DEMO"}</p>
      </div>
      {db.pengaturan.demoDimuat && <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Aplikasi berisi <b>data contoh DEMO</b>. Setelah mencoba, kosongkan di Pengaturan › Pengaturan Aplikasi lalu isi data sekolah Anda. Lakukan Backup berkala.</div>}
      <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat ikon="🧑‍🎓" label="Peserta didik aktif" nilai={D.aktif.length} sub={`X: ${D.tingkat("X")} · XI: ${D.tingkat("XI")} · XII: ${D.tingkat("XII")}`} />
        <Stat ikon="👨‍🏫" label="Guru" nilai={db.guru.length} warna="bg-emerald-600" />
        <Stat ikon="👥" label="Rombongan belajar" nilai={db.rombel.length} warna="bg-sky-600" />
        <Stat ikon="📚" label="Mata pelajaran aktif" nilai={db.mapel.filter((m) => m.aktif).length} warna="bg-gold" />
        <Stat ikon="✏️" label="Progres pengisian nilai" nilai={`${persen}%`} sub={`${D.isi} dari ${D.slot} nilai akhir lengkap`} warna="bg-indigo-600" />
        <Stat ikon="✅" label="Rapor selesai (validasi/terbit)" nilai={D.rapor.divalidasi + D.rapor.terbit} sub={`dari ${total} peserta didik`} warna="bg-emerald-700" />
        <Stat ikon="🖨️" label="Rapor sudah dicetak" nilai={D.dicetak} warna="bg-navy-700" />
        <Stat ikon="⏳" label="Rapor belum selesai" nilai={D.rapor.draft} warna="bg-red-500" />
      </div>

      {user.role === "guru" && (
        <Card className="mb-5" judul="Tugas penilaian Anda">
          <Table rows={milik.map((x) => ({ id: x.m.id + x.r, ...x }))} kosong="Anda belum menjadi pengampu mata pelajaran." cols={[
            { key: "m", label: "Mata pelajaran", render: (x) => x.m.nama }, { key: "r", label: "Rombel", render: (x) => db.rombel.find((r) => r.id === x.r)?.nama },
            { key: "p", label: "Progres", render: (x) => <Badge w={x.persen === 100 ? "hijau" : "kuning"}>{x.lengkap}/{x.total} ({x.persen}%)</Badge> },
            { key: "a", label: "", render: () => <button className="text-sm text-navy-700 underline" onClick={() => go("n-input")}>Input nilai →</button> },
          ]} />
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card judul="Jumlah peserta didik per kelas"><Bars data={db.rombel.map((r) => ({ label: r.nama, v: siswaAktifRombel(db, r.id).length }))} /></Card>
        <Card judul="Progres pengisian nilai per rombel"><Bars data={D.perRombel} warna="bg-emerald-600" maks={100} sufiks="%" /></Card>
        <Card judul="Status penyelesaian rapor">
          <div className="mb-3 flex h-6 overflow-hidden rounded-full bg-slate-100">
            {total > 0 && <>
              <div className="bg-emerald-600" style={{ width: `${(D.rapor.terbit / total) * 100}%` }} title="Terbit" />
              <div className="bg-sky-500" style={{ width: `${(D.rapor.divalidasi / total) * 100}%` }} title="Divalidasi" />
              <div className="bg-slate-300" style={{ width: `${(D.rapor.draft / total) * 100}%` }} title="Draf" />
            </>}
          </div>
          <div className="flex flex-wrap gap-3 text-sm"><Badge w="hijau">Terbit {D.rapor.terbit}</Badge><Badge w="biru">Divalidasi {D.rapor.divalidasi}</Badge><Badge w="abu">Draf {D.rapor.draft}</Badge></div>
        </Card>
        <Card judul="Rata-rata nilai akhir per mata pelajaran"><Bars data={D.rataMapel} warna="bg-gold" maks={100} /></Card>
      </div>

      <Card className="mt-4" judul="Guru yang belum menyelesaikan input nilai">
        <Table ukuran={10} rows={D.guruBelum} kosong="🎉 Semua guru telah menyelesaikan input nilai." cols={[
          { key: "nama", label: "Guru" }, { key: "n", label: "Jumlah tugas belum selesai", render: (x) => x.tugas.length },
          { key: "t", label: "Rincian", render: (x) => <span className="text-xs text-slate-600">{x.tugas.slice(0, 4).map((t) => `${t.m.kode} ${db.rombel.find((r) => r.id === t.r)?.nama} (${t.lengkap}/${t.total})`).join(" · ")}{x.tugas.length > 4 ? " …" : ""}</span> },
        ]} />
      </Card>
      <p className="mt-3 text-xs text-slate-400">Total {D.slotSiswa} baris mata pelajaran–peserta didik pada periode ini.</p>
    </div>
  );
}
