import { ReactNode } from "react";
import { Card, PageHead } from "../components/ui";

const Bagian = ({ judul, children, buka }: { judul: string; children: ReactNode; buka?: boolean }) => (
  <details open={buka} className="mb-3 rounded-xl border border-slate-200 bg-white shadow-sm">
    <summary className="cursor-pointer select-none px-4 py-3 font-bold text-navy-900">{judul}</summary>
    <div className="space-y-2 border-t px-5 py-4 text-sm leading-relaxed text-slate-700 [&_li]:ml-5 [&_li]:list-disc [&_ol>li]:list-decimal">{children}</div>
  </details>
);

export function Panduan() {
  return (
    <div>
      <PageHead judul="Panduan Penggunaan" desk="Panduan ringkas penggunaan E-Rapor Digital. Seluruh panduan tersedia offline di dalam aplikasi." />
      <Bagian judul="1. Panduan Penggunaan Aplikasi" buka>
        <ul>
          <li>Buka <code>index.html</code> di browser (Chrome/Edge/Firefox terbaru). Tidak perlu internet, server, atau instalasi.</li>
          <li>Masuk menggunakan akun dan PIN yang diberikan oleh Administrator sekolah.</li>
          <li>Pilih <b>Tahun Pelajaran</b> dan <b>Semester</b> di header. Seluruh data nilai, kehadiran, dan rapor terpisah per periode.</li>
          <li>Sidebar dapat diperkecil. Pencarian global di header mencari peserta didik, guru, dan mata pelajaran.</li>
          <li>Indikator “Tersimpan” di header menunjukkan data sudah masuk ke penyimpanan lokal (IndexedDB).</li>
          <li><b>Peran:</b> Admin (semua data), Kepala Sekolah (melihat & menerbitkan rapor), Waka Kurikulum (struktur kurikulum, validasi, buka kunci nilai), Guru (input nilai mapel yang diampu; bila wali kelas: kehadiran, ekskul, catatan, karakter, prestasi, dan rapor kelasnya).</li>
        </ul>
        <p className="rounded bg-amber-50 p-2">Bila aplikasi dibuka langsung dari berkas (file://) dan browser membatasi IndexedDB, aplikasi otomatis beralih ke LocalStorage. Cara paling aman tanpa hosting: jalankan <code>python3 -m http.server</code> di folder aplikasi lalu buka <code>http://localhost:8000</code>, atau tetap buka berkas langsung dan lakukan backup rutin.</p>
      </Bagian>
      <Bagian judul="2. Panduan Pengelolaan Data (Master)">
        <ol>
          <li><b>Pengaturan › Identitas Sekolah</b>: isi nama, alamat, kota (untuk tempat penerbitan), kepala sekolah, Waka, dan unggah logo.</li>
          <li><b>Data Guru</b>: tambahkan guru. NIP tidak boleh sama.</li>
          <li><b>Rombongan Belajar</b>: kelas X = Fase E, XI/XII = Fase F. Nama bebas (X-A, XI-IPA-1, dst.). Tetapkan wali kelas di <b>Wali Kelas</b>.</li>
          <li><b>Mata Pelajaran</b>: tetapkan kelompok, urutan rapor (▲▼), JP, rombel peserta, dan <b>Pengampu</b> per rombel. Tandai “pilihan” untuk mapel peminatan lalu pilih pesertanya di Kurikulum › Struktur › Mapel Pilihan.</li>
          <li><b>Data Peserta Didik</b>: tambah manual atau <b>Impor Excel/CSV</b> (unduh Template). NIS/NISN duplikat ditolak. Fitur: pindah rombel, arsip, riwayat, <b>Kenaikan kelas</b>, dan <b>Kelulusan</b> (cadangan internal otomatis dibuat sebelumnya).</li>
          <li><b>Tahun Pelajaran & Semester</b>: atur periode aktif, hari efektif, dan tanggal rapor.</li>
          <li><b>Kurikulum › CP/TP/ATP</b>: masukkan CP dan TP sesuai KOSP. Kaitkan setiap TP dengan komponen asesmen. Impor/ekspor/duplikasi TP tersedia. Aplikasi tidak membuat CP/TP sendiri.</li>
        </ol>
      </Bagian>
      <Bagian judul="3. Panduan Input dan Pengolahan Nilai">
        <ol>
          <li><b>Pengaturan › Bobot Penilaian</b>: tentukan kategori dan bobot (mis. Formatif 30%, Sumatif 70%; total aktif harus 100%), rentang nilai (bawaan 0–100), KKM, dan predikat. Tambahkan komponen (Formatif 1, Sumatif Lingkup Materi, Praktik, dst.) dan tandai yang <b>wajib</b>.</li>
          <li><b>Input Nilai</b>: pilih rombel dan mapel. Ketik di tabel (Enter = turun), tempel dari Excel, <b>Impor</b> Excel/CSV (kolom NIS + nama komponen), <b>Isi massal</b>, atau <b>Per siswa</b>. Sel kosong <u>bukan nol</u>.</li>
          <li><b>Rumus</b>: nilai kategori = rata-rata komponen yang terisi; Nilai Akhir = Σ(nilai kategori × bobot) ÷ Σ bobot. Bila ada komponen wajib kosong, nilai akhir <u>tidak dihitung</u> (status “Belum lengkap”).</li>
          <li><b>Pengolahan Nilai Akhir</b>: lihat hasil hitung per kategori. Admin/Waka dapat <b>Sesuaikan</b> nilai akhir dengan alasan wajib; perubahan dicatat di riwayat.</li>
          <li><b>Kunci nilai</b> setelah selesai (butuh nilai akhir lengkap untuk semua peserta didik). Hanya Admin/Waka yang dapat <b>membuka kunci</b>.</li>
          <li><b>Deskripsi Capaian</b>: dibuat dari TP yang dinilai (nilai ≥ KKM = capaian menonjol; &lt; KKM = perlu ditingkatkan). TP tanpa nilai tidak disimpulkan. Guru dapat menyunting, melihat dasar penyusunan, lalu menyimpan.</li>
          <li><b>Rekapitulasi</b>: matriks siswa × mapel dan statistik per mapel; ekspor Excel.</li>
        </ol>
      </Bagian>
      <Bagian judul="4. Panduan Cetak Rapor">
        <ol>
          <li>Wali kelas mengisi <b>Kehadiran</b>, <b>Ekstrakurikuler</b>, <b>Catatan Wali Kelas</b> (termasuk keputusan kenaikan kelas untuk Semester Genap), <b>Karakter</b>, dan <b>Prestasi</b>. Admin mengisi kokurikuler pada Kurikulum › Kegiatan Kokurikuler.</li>
          <li>Buka <b>Status Validasi Rapor</b>: periksa daftar kelengkapan, lalu <b>Validasi</b> (wali kelas/Waka). Kepala Sekolah/Admin menekan <b>Terbitkan</b> → rapor dikunci dan salinan arsip dibuat.</li>
          <li><b>Pratinjau & Cetak Rapor</b>: pilih peserta didik, periksa pratinjau rapor. Sampul dicetak tersendiri, sedangkan isi dan pengesahan mengalir otomatis sesuai panjang data dan dapat terdiri atas beberapa halaman. Ukuran kertas dapat dipilih (A4, F4, Legal, atau Letter), lalu <b>Cetak / Simpan PDF</b>. Pada dialog cetak pilih “Simpan sebagai PDF”; matikan opsi “Header dan footer” agar bersih.</li>
          <li><b>Cetak Rapor Massal</b>: satu rombel atau semua rombel sekaligus.</li>
          <li><b>Arsip Rapor</b>: lihat dan cetak ulang rapor terbit per tahun/semester; unduh arsip JSON. Margin, orientasi, huruf, dan nomor halaman diatur di <b>Pengaturan › Format Rapor</b>.</li>
          <li>Membuka kembali rapor terbit hanya oleh Kepala Sekolah/Admin dan tercatat di Riwayat.</li>
        </ol>
      </Bagian>
      <Bagian judul="5. Panduan Backup dan Restore">
        <ol>
          <li><b>Pengaturan › Backup dan Restore › Unduh backup</b>: menghasilkan file JSON seluruh database. Lakukan setelah selesai input, sebelum kenaikan kelas, dan minimal mingguan. Simpan salinan di flashdisk/penyimpanan lain.</li>
          <li><b>Restore</b>: pilih file backup. File divalidasi, isinya ditampilkan, lalu Anda harus mengonfirmasi. Sebelum data diganti, aplikasi membuat cadangan internal dan mengunduh file <code>pra-restore-…json</code>.</li>
          <li>Cadangan internal otomatis (3 slot bergilir) dan cadangan “sebelum perubahan besar” dapat dipulihkan dari halaman yang sama bila terjadi kesalahan.</li>
          <li>Ekspor terpisah tersedia: peserta didik, guru, nilai, dan kehadiran (Excel/CSV).</li>
          <li>Memindahkan data ke komputer lain: backup di komputer lama → buka aplikasi di komputer baru → restore.</li>
        </ol>
      </Bagian>
      <Card className="mt-4"><p className="text-sm text-slate-600">Catatan: jumlah halaman rapor menyesuaikan panjang isi, tabel, dan catatan. Tabel panjang dapat berlanjut ke halaman berikutnya. Pengesahan mengikuti akhir isi rapor dan dapat berpindah ke halaman berikutnya bila ruang tidak mencukupi. Atur ukuran kertas, orientasi, margin, dan huruf pada Pengaturan › Format Rapor.</p></Card>
    </div>
  );
}
