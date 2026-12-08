# Pembaruan Struktur Mata Pelajaran per Rombel

## Fitur pada pembaruan ini

- Susunan kelompok mata pelajaran disimpan per rombel dan per tahun pelajaran.
- Admin/Waka dapat menambah kelompok, mengubah nama, menghapus kelompok, serta mengubah urutan kelompok.
- Mata pelajaran dapat dipindahkan ke kelompok lain dengan drag-and-drop.
- Urutan mata pelajaran dalam kelompok dapat diubah dengan tombol naik/turun.
- Struktur dapat disalin dari rombel lain. Mapel yang tidak diikuti rombel tujuan tidak ikut disalin.
- Struktur rapor draf/pratinjau dan cetak massal mengikuti susunan rombel pada tahun pelajaran yang dipilih.
- Rapor yang sudah diterbitkan tetap menggunakan snapshot saat diterbitkan.
- Data lama dimigrasikan dari kelompok global menjadi susunan awal per rombel. Nilai dan penugasan guru tidak dihapus.

## Cara menjalankan di VS Code (Windows)

1. Buat salinan/backup folder aplikasi lama terlebih dahulu.
2. Ekstrak arsip pembaruan ini ke folder baru, misalnya `ERAPORT-STRUKTUR-ROMBEL`.
3. Buka folder tersebut melalui VS Code: **File → Open Folder**.
4. Buka Terminal → New Terminal.
5. Jalankan:

   ```powershell
   npm install
   ```

6. Setelah instalasi selesai, jalankan pemeriksaan:

   ```powershell
   npx tsc --noEmit
   npm run build
   ```

7. Jalankan aplikasi:

   ```powershell
   npm run dev
   ```

8. Buka alamat lokal yang ditampilkan Vite di terminal.

## Cara mengatur struktur

1. Login sebagai Admin atau Waka Kurikulum.
2. Buka **Struktur Kurikulum → Struktur per Rombel**.
3. Pilih tahun pelajaran aktif melalui pemilih tahun aplikasi, lalu pilih rombel.
4. Tambahkan kelompok, ubah nama, hapus, atau atur urutan kelompok.
5. Seret mata pelajaran ke kartu kelompok yang dituju.
6. Gunakan tombol naik/turun pada mata pelajaran untuk mengatur urutan dalam kelompok.
7. Untuk menyalin susunan, pilih rombel sumber lalu klik **Salin struktur**.
8. Buka pratinjau rapor dan cetak massal untuk memeriksa hasilnya.

## Catatan penting

- Jangan menghapus folder aplikasi lama sampai aplikasi pembaruan berhasil diuji.
- Jangan menghapus data penyimpanan browser/Cloudflare D1.
- Uji terlebih dahulu dengan akun/data DEMO atau salinan database sebelum dipakai untuk penerbitan rapor sebenarnya.
- Build pada lingkungan pembuat arsip tidak dapat dijalankan karena paket native Rollup untuk Linux tidak tersedia di lingkungan tersebut. Pemeriksaan TypeScript berhasil. Jalankan `npm install` dan `npm run build` di komputer Windows Anda untuk validasi build akhir.
