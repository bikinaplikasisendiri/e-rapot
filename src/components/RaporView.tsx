import { CSSProperties, Fragment } from "react";
import { Pengaturan, Snap, fmtTanggal } from "../types";

const NAMA_FASE: Record<string, string> = { E: "Fase E", F: "Fase F" };

export function RaporView({ s, p }: { s: Snap; p: Pengaturan }) {
  const kertas = p.ukuranKertas ?? "A4";
  const landscape = p.orientasi === "landscape";
  const dimensiKertas = {
    A4: [210, 297],
    F4: [210, 330],
    Legal: [216, 356],
    Letter: [216, 279],
  } as const;
  const [lebarKertas, tinggiKertas] = dimensiKertas[kertas];
  const namaHalaman = `rapor-${kertas.toLowerCase()}-${landscape ? "landscape" : "portrait"}`;
  const L = landscape ? "landscape" : "";
  const st: CSSProperties = {
    fontSize: `${p.fontPt}pt`,
    lineHeight: 1.35,
    fontFamily: "Arial, Helvetica, sans-serif",
    ["--mg" as string]: `${p.margin}mm`,
    ["--paper-width" as string]: `${landscape ? tinggiKertas : lebarKertas}mm`,
    ["--paper-height" as string]: `${landscape ? lebarKertas : tinggiKertas}mm`,
    ["page" as string]: namaHalaman,
  };
  const sk = s.sekolah;
  const tgl = s.tanggal ? fmtTanggal(s.tanggal) : "……………………";
  const tglHijriah = (() => {
    if (!s.tanggal) return "";
    try {
      return new Intl.DateTimeFormat("id-ID-u-ca-islamic-umalqura", {
        day: "numeric", month: "long", year: "numeric",
      }).format(new Date(`${s.tanggal}T12:00:00`));
    } catch {
      return new Intl.DateTimeFormat("id-ID-u-ca-islamic", {
        day: "numeric", month: "long", year: "numeric",
      }).format(new Date(`${s.tanggal}T12:00:00`));
    }
  })();
  const namaOrtu = s.siswa.wali?.trim() ||
    [s.siswa.ayah?.trim(), s.siswa.ibu?.trim()].filter(Boolean).join(" / ");
  const cat = s.catatan;
  const catItems = cat ? ([
    ["Sikap dan karakter", cat.sikap],
    ["Kedisiplinan", cat.disiplin],
    ["Tanggung jawab", cat.tanggungJawab],
    ["Kemandirian", cat.kemandirian],
    ["Partisipasi", cat.partisipasi],
    ["Perkembangan belajar", cat.belajar],
    ["Prestasi", cat.prestasi],
    ["Perlu ditingkatkan", cat.perlu],
    ["Saran pengembangan", cat.saran],

  ] as [string, string][]).filter(([label, v]) => label === "Tanggapan Orang Tua/Wali" || v?.trim()) : [];

  return (
    <article className={`rapor-document ${L}`} style={st}>
      <section className="rapor-cover">
        <div style={{ textAlign: "center", paddingTop: "12mm" }}>
          <div style={{ fontSize: "2em", fontWeight: 800, marginBottom: "3mm" }}>
            LAPORAN
          </div>
          <div style={{ fontSize: "1.45em", fontWeight: 800, lineHeight: 1.4 }}>
            HASIL PENCAPAIAN KOMPETENSI PESERTA DIDIK
          </div>
          <div style={{ fontSize: "1.45em", fontWeight: 800, lineHeight: 1.4 }}>
            SEKOLAH MENENGAH ATAS
          </div>
          <div style={{ fontSize: "1.45em", fontWeight: 800 }}>
            (SMA)
          </div>

          <div style={{ margin: "22mm auto 18mm", display: "flex", justifyContent: "center", alignItems: "center" }}>
            {sk.logo && (
              <img
                src={sk.logo}
                alt="Logo Sekolah"
                style={{ height: "35mm", maxWidth: "45mm", objectFit: "contain" }}
              />
            )}
          </div>

          <div style={{ fontSize: "1.15em", fontWeight: 700, marginBottom: "3mm" }}>
            Nama Peserta Didik
          </div>
          <div style={{
            border: "3px solid #000",
            width: "82%",
            margin: "0 auto 12mm",
            padding: "5mm 3mm",
            fontSize: "1.35em",
            fontWeight: 800,
            boxSizing: "border-box"
          }}>
            {s.siswa.nama}
          </div>

          <div style={{ fontSize: "1.15em", fontWeight: 700, marginBottom: "3mm" }}>
            No. Induk/NISN
          </div>
          <div style={{
            border: "3px solid #000",
            width: "82%",
            margin: "0 auto",
            padding: "5mm 3mm",
            fontSize: "1.35em",
            fontWeight: 800,
            boxSizing: "border-box"
          }}>
            {s.siswa.nis}/{s.siswa.nisn || "-"}
          </div>
        </div>
      </section>

      <section className="rapor-content">
        <div className="mb-2 text-center" style={{ fontWeight: 700, fontSize: "1.15em" }}>LAPORAN HASIL BELAJAR</div>
        <table className="nb mb-2">
          <tbody>
            <tr>
              <td style={{ width: "18%" }}>Nama</td>
              <td>: {s.siswa.nama}</td>
              <td style={{ width: "18%" }}>Kelas / Fase</td>
              <td>: {s.rombel} / {s.fase}</td>
            </tr>
            <tr>
              <td>NIS / NISN</td>
              <td>: {s.siswa.nis} / {s.siswa.nisn || "-"}</td>
              <td>Semester</td>
              <td>: {s.semester} · {s.tahun}</td>
            </tr>
          </tbody>
        </table>

        <table>
          <thead>
            <tr>
              <th style={{ width: "6%" }}>No</th>
              <th style={{ width: "30%" }}>Mata Pelajaran</th>
              <th style={{ width: "10%" }}>Nilai Akhir</th>
              {p.kolomDeskripsi && <th>Capaian Pembelajaran</th>}
            </tr>
          </thead>
          <tbody>
            {s.kelompok.map((g) => (
              <Fragment key={g.nama}>
                <tr>
                  <td colSpan={p.kolomDeskripsi ? 4 : 3} style={{ fontWeight: 700, background: "#f3f3f3" }}>{g.nama}</td>
                </tr>
                {g.items.map((it) => (
                  <tr key={it.no}>
                    <td style={{ textAlign: "center" }}>{it.no}</td>
                    <td>{it.nama}</td>
                    <td style={{ textAlign: "center", fontWeight: 700 }}>{it.nilai === null ? "-" : it.nilai}</td>
                    {p.kolomDeskripsi && <td style={{ textAlign: "justify" }}>{it.deskripsi || "-"}</td>}
                  </tr>
                ))}
              </Fragment>
            ))}
            {!s.kelompok.length && <tr><td colSpan={4} style={{ textAlign: "center" }}>Belum ada mata pelajaran.</td></tr>}
          </tbody>
        </table>

        <div style={{ fontWeight: 700, margin: "10px 0 3px" }}>A. Kegiatan Kokurikuler</div>
        <table>
          <thead><tr><th style={{ width: "6%" }}>No</th><th style={{ width: "30%" }}>Kegiatan</th><th style={{ width: "20%" }}>Predikat</th><th>Keterangan</th></tr></thead>
          <tbody>
            {s.kokurikuler.length
              ? s.kokurikuler.map((x, i) => <tr key={i}><td style={{ textAlign: "center" }}>{i + 1}</td><td>{x.nama}</td><td>{x.predikat}</td><td>{x.catatan}</td></tr>)
              : <tr><td colSpan={4} style={{ textAlign: "center" }}>-</td></tr>}
          </tbody>
        </table>

        <div style={{ fontWeight: 700, margin: "10px 0 3px" }}>B. Ekstrakurikuler</div>
        <table>
          <thead><tr><th style={{ width: "6%" }}>No</th><th style={{ width: "30%" }}>Kegiatan</th><th style={{ width: "20%" }}>Predikat</th><th>Keterangan</th></tr></thead>
          <tbody>
            {s.ekskul.length
              ? s.ekskul.map((x, i) => <tr key={i}><td style={{ textAlign: "center" }}>{i + 1}</td><td>{x.nama}</td><td>{x.predikat}</td><td>{x.catatan}</td></tr>)
              : <tr><td colSpan={4} style={{ textAlign: "center" }}>-</td></tr>}
          </tbody>
        </table>

        {s.karakter.length > 0 && (
          <>
            <div style={{ fontWeight: 700, margin: "10px 0 3px" }}>C. Perkembangan Karakter</div>
            <table><tbody>{s.karakter.map((x) => <tr key={x.dimensi}><td style={{ width: "50%" }}>{x.dimensi}</td><td>{x.nilai}</td></tr>)}</tbody></table>
          </>
        )}

        <div style={{ fontWeight: 700, margin: "10px 0 3px" }}>{s.karakter.length ? "D" : "C"}. Ketidakhadiran</div>
        <table style={{ width: "55%" }}>
          <tbody>
            {s.hadir ? (
              <>
                <tr><td>Hari efektif</td><td>{s.hadir.efektif} hari</td></tr>
                <tr><td>Sakit</td><td>{s.hadir.sakit} hari</td></tr>
                <tr><td>Izin</td><td>{s.hadir.izin} hari</td></tr>
                <tr><td>Tanpa keterangan (alpa)</td><td>{s.hadir.alpa} hari</td></tr>
              </>
            ) : <tr><td colSpan={2}>Data kehadiran belum diisi</td></tr>}
          </tbody>
        </table>

        <div style={{ fontWeight: 700, margin: "10px 0 3px" }}>{s.karakter.length ? "E" : "D"}. Catatan Wali Kelas</div>
        <table>
          <tbody>
            {catItems.length
              ? catItems.map(([a, b]) => <tr key={a}><td style={{ width: "28%" }}>{a}</td><td>{b}</td></tr>)
              : <tr><td>-</td></tr>}
          </tbody>
        </table>

        <div style={{ fontWeight: 700, margin: "10px 0 3px" }}>
          Tanggapan Orang Tua/Wali
        </div>
        <div
          style={{
            border: "1px solid #000",
            minHeight: "28mm",
            padding: "6px 8px",
            boxSizing: "border-box",
          }}
        />

        {s.prestasi.length > 0 && (
          <>
            <div style={{ fontWeight: 700, margin: "10px 0 3px" }}>{s.karakter.length ? "F" : "E"}. Prestasi</div>
            <table><tbody>{s.prestasi.map((x, i) => <tr key={i}><td style={{ width: "6%", textAlign: "center" }}>{i + 1}</td><td>{x}</td></tr>)}</tbody></table>
          </>
        )}

        {s.keputusan && (
          <div style={{ border: "1px solid #000", padding: "6px 8px", marginTop: 12 }}>
            <b>Keputusan:</b> Berdasarkan hasil yang dicapai pada semester {s.semester}, peserta didik dinyatakan <b>{s.keputusan}</b>.
          </div>
        )}
      </section>

      <section className="rapor-signature" style={{ marginTop: "12mm" }}>
        <div className="mb-8 text-center" style={{ fontWeight: 700, fontSize: "1.15em" }}>PENGESAHAN</div>
        <p style={{ textAlign: "justify" }}>
          Rapor ini merupakan laporan hasil belajar peserta didik atas nama <b>{s.siswa.nama}</b> (NIS {s.siswa.nis}) kelas {s.rombel} {NAMA_FASE[s.fase] ?? s.fase} pada Semester {s.semester} Tahun Pelajaran {s.tahun}.
        </p>
        <div style={{ textAlign: "right", margin: "14mm 0 6mm" }}>
          {s.tempat ? s.tempat + ", " : ""}{tgl}
          {tglHijriah && <div style={{ fontSize: "0.9em", marginTop: "2px" }}>{tglHijriah} H</div>}
        </div>
        <table className="nb rapor-signature-table" style={{ textAlign: "center", width: "100%" }}>
          <tbody>
            <tr>
              {p.ttdOrtu && (
                <td style={{ width: "50%" }}>
                  Orang Tua/Wali<br />
                  <div style={{ height: "24mm" }} />
                  {namaOrtu ? <b><u>{namaOrtu}</u></b> : <b>(………………………)</b>}
                </td>
              )}
              <td colSpan={p.ttdOrtu ? 1 : 2} style={{ width: p.ttdOrtu ? "50%" : "100%" }}>
                Wali Kelas<br />
                <div style={{ height: "24mm" }} />
                <b><u>{s.wali}</u></b>
              </td>
            </tr>
            <tr>
              <td colSpan={2} style={{ paddingTop: "8mm", textAlign: "center" }}>
                Kepala Sekolah<br />
                <div style={{ height: "24mm" }} />
                <b><u>{s.sekolah.kepsek}</u></b>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </article>
  );
}
