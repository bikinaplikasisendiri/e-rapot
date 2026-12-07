import { CSSProperties, Fragment } from "react";
import { Pengaturan, Snap, fmtTanggal } from "../types";

const NAMA_FASE: Record<string, string> = { E: "Fase E", F: "Fase F" };

export function RaporView({ s, p }: { s: Snap; p: Pengaturan }) {
  const L = p.orientasi === "landscape" ? "landscape" : "";
  const st: CSSProperties = { fontSize: `${p.fontPt}pt`, lineHeight: 1.35 };
  const sk = s.sekolah;
  const foot = (n: number) => p.nomorHalaman && (
    <div className="rapor-foot"><span>{s.siswa.nama} · NIS {s.siswa.nis} · {s.rombel}</span><span>Halaman {n} dari 4</span></div>
  );
  const tgl = s.tanggal ? fmtTanggal(s.tanggal) : "……………………";
  const cat = s.catatan;
  const catItems = cat ? ([["Sikap dan karakter", cat.sikap], ["Kedisiplinan", cat.disiplin], ["Tanggung jawab", cat.tanggungJawab], ["Kemandirian", cat.kemandirian], ["Partisipasi", cat.partisipasi], ["Perkembangan belajar", cat.belajar], ["Prestasi", cat.prestasi], ["Perlu ditingkatkan", cat.perlu], ["Saran pengembangan", cat.saran]] as [string, string][]).filter(([, v]) => v?.trim()) : [];
  return (
    <div>
      {/* HALAMAN 1 */}
      <section className={`rapor-page ${L}`} style={st}>
        <div className="text-center">
          {p.tampilLogo && (sk.logo ? <img src={sk.logo} alt="" style={{ height: "28mm", margin: "0 auto 4mm", objectFit: "contain" }} /> : <div style={{ fontSize: "40pt", margin: "0 0 4mm" }}>🎓</div>)}
          <div style={{ fontSize: "1.1em", fontWeight: 700 }}>PEMERINTAH REPUBLIK INDONESIA</div>
          <div style={{ fontSize: "1.5em", fontWeight: 700 }}>{sk.nama.toUpperCase()}</div>
          {sk.npsn && <div>NPSN: {sk.npsn}{sk.nss ? ` · NSS: ${sk.nss}` : ""}</div>}
          <div>{sk.alamat}{sk.kota ? `, ${sk.kota}` : ""}{sk.provinsi ? `, ${sk.provinsi}` : ""}</div>
          <div>{[sk.telepon && `Telp. ${sk.telepon}`, sk.email, sk.website].filter(Boolean).join(" · ")}</div>
          <hr style={{ border: "none", borderTop: "3px double #000", margin: "6mm 0" }} />
          <div style={{ fontSize: "1.9em", fontWeight: 700, margin: "12mm 0 4mm" }}>{p.judul}</div>
          <div style={{ fontSize: "1.2em" }}>Kurikulum Merdeka</div>
          <div style={{ fontSize: "1.2em" }}>Tahun Pelajaran {s.tahun} · Semester {s.semester}</div>
        </div>
        <table className="nb" style={{ margin: "14mm auto 0", width: "75%" }}>
          <tbody>
            {([["Nama Peserta Didik", s.siswa.nama], ["NIS", s.siswa.nis], ["NISN", s.siswa.nisn || "-"], ["Kelas", s.rombel], ["Fase", NAMA_FASE[s.fase] ?? s.fase], ["Semester", s.semester], ["Tahun Pelajaran", s.tahun], ["Wali Kelas", s.wali]] as [string, string][]).map(([a, b]) => (
              <tr key={a}><td style={{ width: "38%" }}>{a}</td><td style={{ width: "3%" }}>:</td><td style={{ fontWeight: 700 }}>{b}</td></tr>
            ))}
          </tbody>
        </table>
        {foot(1)}
      </section>

      {/* HALAMAN 2 */}
      <section className={`rapor-page ${L}`} style={st}>
        <div className="mb-2 text-center" style={{ fontWeight: 700, fontSize: "1.15em" }}>HASIL BELAJAR</div>
        <table className="nb mb-2"><tbody>
          <tr><td style={{ width: "18%" }}>Nama</td><td>: {s.siswa.nama}</td><td style={{ width: "18%" }}>Kelas / Fase</td><td>: {s.rombel} / {s.fase}</td></tr>
          <tr><td>NIS / NISN</td><td>: {s.siswa.nis} / {s.siswa.nisn || "-"}</td><td>Semester</td><td>: {s.semester} · {s.tahun}</td></tr>
        </tbody></table>
        <table>
          <thead><tr><th style={{ width: "6%" }}>No</th><th style={{ width: "30%" }}>Mata Pelajaran</th><th style={{ width: "10%" }}>Nilai Akhir</th>{p.kolomDeskripsi && <th>Capaian Pembelajaran</th>}</tr></thead>
          <tbody>
            {s.kelompok.map((g) => (
              <Fragment key={g.nama}>
                <tr><td colSpan={p.kolomDeskripsi ? 4 : 3} style={{ fontWeight: 700, background: "#f3f3f3" }}>{g.nama}</td></tr>
                {g.items.map((it) => (
                  <tr key={it.no}>
                    <td style={{ textAlign: "center" }}>{it.no}</td><td>{it.nama}</td>
                    <td style={{ textAlign: "center", fontWeight: 700 }}>{it.nilai === null ? "-" : it.nilai}</td>
                    {p.kolomDeskripsi && <td style={{ textAlign: "justify" }}>{it.deskripsi || "-"}</td>}
                  </tr>
                ))}
              </Fragment>
            ))}
            {!s.kelompok.length && <tr><td colSpan={4} style={{ textAlign: "center" }}>Belum ada mata pelajaran.</td></tr>}
          </tbody>
        </table>
        {foot(2)}
      </section>

      {/* HALAMAN 3 */}
      <section className={`rapor-page ${L}`} style={st}>
        <div className="mb-2 text-center" style={{ fontWeight: 700, fontSize: "1.15em" }}>KEGIATAN DAN PERKEMBANGAN PESERTA DIDIK</div>
        <div style={{ fontWeight: 700, margin: "6px 0 3px" }}>A. Kegiatan Kokurikuler</div>
        <table><thead><tr><th style={{ width: "6%" }}>No</th><th style={{ width: "30%" }}>Kegiatan</th><th style={{ width: "20%" }}>Predikat</th><th>Keterangan</th></tr></thead>
          <tbody>{s.kokurikuler.length ? s.kokurikuler.map((x, i) => <tr key={i}><td style={{ textAlign: "center" }}>{i + 1}</td><td>{x.nama}</td><td>{x.predikat}</td><td>{x.catatan}</td></tr>) : <tr><td colSpan={4} style={{ textAlign: "center" }}>-</td></tr>}</tbody></table>
        <div style={{ fontWeight: 700, margin: "10px 0 3px" }}>B. Ekstrakurikuler</div>
        <table><thead><tr><th style={{ width: "6%" }}>No</th><th style={{ width: "30%" }}>Kegiatan</th><th style={{ width: "20%" }}>Predikat</th><th>Keterangan</th></tr></thead>
          <tbody>{s.ekskul.length ? s.ekskul.map((x, i) => <tr key={i}><td style={{ textAlign: "center" }}>{i + 1}</td><td>{x.nama}</td><td>{x.predikat}</td><td>{x.catatan}</td></tr>) : <tr><td colSpan={4} style={{ textAlign: "center" }}>-</td></tr>}</tbody></table>
        {s.karakter.length > 0 && (<>
          <div style={{ fontWeight: 700, margin: "10px 0 3px" }}>C. Perkembangan Karakter</div>
          <table><tbody>{s.karakter.map((x) => <tr key={x.dimensi}><td style={{ width: "50%" }}>{x.dimensi}</td><td>{x.nilai}</td></tr>)}</tbody></table>
        </>)}
        <div style={{ fontWeight: 700, margin: "10px 0 3px" }}>{s.karakter.length ? "D" : "C"}. Ketidakhadiran</div>
        <table style={{ width: "55%" }}><tbody>
          {s.hadir ? (<>
            <tr><td>Hari efektif</td><td>{s.hadir.efektif} hari</td></tr><tr><td>Sakit</td><td>{s.hadir.sakit} hari</td></tr>
            <tr><td>Izin</td><td>{s.hadir.izin} hari</td></tr><tr><td>Tanpa keterangan (alpa)</td><td>{s.hadir.alpa} hari</td></tr>
          </>) : <tr><td colSpan={2}>Data kehadiran belum diisi</td></tr>}
        </tbody></table>
        <div style={{ fontWeight: 700, margin: "10px 0 3px" }}>{s.karakter.length ? "E" : "D"}. Catatan Wali Kelas</div>
        <table><tbody>{catItems.length ? catItems.map(([a, b]) => <tr key={a}><td style={{ width: "28%" }}>{a}</td><td>{b}</td></tr>) : <tr><td>-</td></tr>}</tbody></table>
        {s.prestasi.length > 0 && (<>
          <div style={{ fontWeight: 700, margin: "10px 0 3px" }}>{s.karakter.length ? "F" : "E"}. Prestasi</div>
          <table><tbody>{s.prestasi.map((x, i) => <tr key={i}><td style={{ width: "6%", textAlign: "center" }}>{i + 1}</td><td>{x}</td></tr>)}</tbody></table>
        </>)}
        {s.keputusan && (
          <div style={{ border: "1px solid #000", padding: "6px 8px", marginTop: 12 }}><b>Keputusan:</b> Berdasarkan hasil yang dicapai pada semester {s.semester}, peserta didik dinyatakan <b>{s.keputusan}</b>.</div>
        )}
        {foot(3)}
      </section>

      {/* HALAMAN 4 */}
      <section className={`rapor-page ${L}`} style={st}>
        <div className="mb-8 text-center" style={{ fontWeight: 700, fontSize: "1.15em" }}>PENGESAHAN</div>
        <p style={{ textAlign: "justify" }}>Rapor ini merupakan laporan hasil belajar peserta didik atas nama <b>{s.siswa.nama}</b> (NIS {s.siswa.nis}) kelas {s.rombel} {NAMA_FASE[s.fase] ?? s.fase} pada Semester {s.semester} Tahun Pelajaran {s.tahun}.</p>
        <div style={{ textAlign: "right", margin: "14mm 0 6mm" }}>{s.tempat ? s.tempat + ", " : ""}{tgl}</div>
        <table className="nb" style={{ textAlign: "center" }}>
          <tbody>
            <tr>
              {p.ttdOrtu && <td style={{ width: "33%" }}>Orang Tua/Wali<br /><div style={{ height: "24mm" }} /><b>(………………………)</b></td>}
              <td style={{ width: p.ttdOrtu ? "33%" : "50%" }}>Wali Kelas<br /><div style={{ height: "24mm" }} /><b><u>{s.wali}</u></b><br />{s.nipWali && <>NIP/NIY. {s.nipWali}</>}</td>
              <td>Kepala Sekolah<br /><div style={{ height: "24mm" }} /><b><u>{s.sekolah.kepsek}</u></b><br />{s.sekolah.nipKepsek && <>NIP/NIY. {s.sekolah.nipKepsek}</>}</td>
            </tr>
          </tbody>
        </table>
        {foot(4)}
      </section>
    </div>
  );
}
