export type Role = "admin" | "kepsek" | "waka" | "guru";
export type Semester = "Ganjil" | "Genap";

export interface Sekolah {
  nama: string; npsn: string; nss: string; alamat: string; kota: string; provinsi: string;
  telepon: string; email: string; website: string; motto: string;
  kepsek: string; nipKepsek: string; waka: string; nipWaka: string; logo: string;
}
export interface Tahun { id: string; nama: string }
export interface Sem { id: string; tahunId: string; nama: Semester; mulai: string; selesai: string; hariEfektif: number; tanggalRapor: string }
export interface Guru { id: string; nip: string; nama: string; jk: string; telepon: string; email: string; bidang: string; status: string }
export interface User { id: string; username: string; nama: string; role: Role; pin: string; guruId?: string }
export interface Rombel { id: string; nama: string; tingkat: "X" | "XI" | "XII"; fase: string; waliId: string; ruang: string }
export interface Siswa {
  id: string; nis: string; nisn: string; nama: string; jk: string; tempatLahir: string; tglLahir: string; agama: string;
  alamat: string; ayah: string; ibu: string; wali: string; telpOrtu: string; rombelId: string; tahunMasuk: string; status: string;
}
export interface RiwayatSiswa { id: string; siswaId: string; waktu: string; aksi: string; dari: string; ke: string }
export interface Kelompok { id: string; nama: string; urutan: number }
export interface KelompokRombel { id: string; nama: string; urutan: number; mapelIds: string[] }
export interface StrukturMapelRombel { id: string; tahunId: string; rombelId: string; kelompok: KelompokRombel[] }
export interface Mapel {
  id: string; kode: string; nama: string; kelompok: string; urutan: number; jam: number; aktif: boolean;
  rombelIds: string[]; pengampu: Record<string, string>; pilihan: boolean; siswaIds: string[];
}
export interface CP { id: string; mapelId: string; fase: string; elemen: string; teks: string }
export interface TP {
  id: string; mapelId: string; tingkat: string; fase: string; semester: Semester; cpId: string; materi: string;
  teks: string; indikator: string; kompetensi: string; urutan: number; alokasi: string; komponenIds: string[];
}
export interface Kategori { id: string; nama: string; bobot: number; aktif: boolean }
export interface Komponen { id: string; nama: string; kategoriId: string; aktif: boolean; wajib: boolean; mapelIds: string[] }
export interface Manual { nilai: number; alasan: string; oleh: string; waktu: string }
export interface Hadir { efektif?: number; sakit: number; izin: number; alpa: number }
export interface Ekskul { id: string; nama: string; pembina: string; deskripsi: string }
export interface EkskulPeserta { id: string; siswaId: string; ekskulId: string; tahunId: string; semester: Semester; predikat: string; catatan: string; status: string }
export interface CatatanWali {
  sikap: string; disiplin: string; tanggungJawab: string; kemandirian: string; partisipasi: string;
  belajar: string; prestasi: string; perlu: string; saran: string; tanggapanOrtu: string;
}
export interface Prestasi { id: string; siswaId: string; tahunId: string; semester: Semester; nama: string; tingkat: string; keterangan: string }
export interface Kokurikuler { id: string; nama: string; tema: string; tujuan: string; dimensi: string; deskripsi: string; pembimbing: string; rombelIds: string[]; tahunId: string; semester: Semester }
export interface Snap {
  sekolah: Sekolah; siswa: Siswa; rombel: string; tingkat: string; fase: string; wali: string; nipWali: string;
  tahun: string; semester: Semester; tanggal: string; tempat: string;
  kelompok: { nama: string; items: { no: number; nama: string; nilai: number | null; predikat: string; deskripsi: string }[] }[];
  kokurikuler: { nama: string; predikat: string; catatan: string }[];
  ekskul: { nama: string; predikat: string; catatan: string }[];
  karakter: { dimensi: string; nilai: string }[];
  hadir: { efektif: number; sakit: number; izin: number; alpa: number } | null;
  catatan: CatatanWali | null; prestasi: string[]; keputusan: string;
}
export interface Rapor { status: "draft" | "divalidasi" | "terbit"; oleh: string; waktu: string; cetak: number; snapshot?: Snap }
export interface RiwayatRapor { id: string; waktu: string; siswaId: string; tahunId: string; semester: Semester; aksi: string; oleh: string }
export interface Audit { id: string; waktu: string; user: string; aksi: string; detail: string }
export interface Predikat { min: number; huruf: string; ket: string }
export interface Pengaturan {
  skalaMin: number; skalaMax: number; kkm: number; desimal: number; predikat: Predikat[]; dimensiKarakter: string[];
  tempat: string; margin: number; ukuranKertas: "A4" | "F4" | "Legal" | "Letter"; orientasi: "portrait" | "landscape"; nomorHalaman: boolean; fontPt: number;
  tampilLogo: boolean; judul: string; kolomDeskripsi: boolean; ttdOrtu: boolean; autoBackup: boolean; demoDimuat: boolean;
  modulCP: boolean; modulATP: boolean;
}
export interface DB {
  versi: number; sekolah: Sekolah; tahun: Tahun[]; sem: Sem[]; aktif: { tahunId: string; semester: Semester };
  guru: Guru[]; users: User[]; rombel: Rombel[]; siswa: Siswa[]; riwayatSiswa: RiwayatSiswa[];
  kelompok: Kelompok[]; strukturMapel: StrukturMapelRombel[]; mapel: Mapel[]; cp: CP[]; tp: TP[]; kategori: Kategori[]; komponen: Komponen[];
  nilai: Record<string, number>; kunci: Record<string, { oleh: string; waktu: string }>;
  manual: Record<string, Manual>; deskripsi: Record<string, string>;
  hadir: Record<string, Hadir>; ekskul: Ekskul[]; ekskulPeserta: EkskulPeserta[];
  catatan: Record<string, CatatanWali>; karakter: Record<string, Record<string, string>>;
  prestasi: Prestasi[]; kokurikuler: Kokurikuler[]; kokNilai: Record<string, { predikat: string; catatan: string }>;
  keputusan: Record<string, string>; rapor: Record<string, Rapor>; riwayatRapor: RiwayatRapor[];
  audit: Audit[]; pengaturan: Pengaturan;
}

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
export const k = (...p: (string | number)[]) => p.join("|");
export const nowISO = () => new Date().toISOString();
export const fmtWaktu = (iso: string) => {
  if (!iso) return "-";
  const d = new Date(iso);
  return isNaN(+d) ? iso : d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
};
export const fmtTanggal = (iso: string) => {
  if (!iso) return "-";
  const d = new Date(iso.length === 10 ? iso + "T00:00:00" : iso);
  return isNaN(+d) ? iso : d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
};
export const SEMESTERS: Semester[] = ["Ganjil", "Genap"];
export const faseDari = (t: string) => (t === "X" ? "E" : "F");
