import { DB, Mapel, Rombel, Siswa, TP, Komponen, k, uid, nowISO } from "../types";
import { hashPin, komponenEfektif, siswaMapelRombel } from "./calc";

export function dbKosong(): DB {
  return {
    versi: 1,
    sekolah: {
      nama: "SMA IT AL GHIFARI", npsn: "", nss: "", alamat: "Alamat sekolah (ubah di menu Pengaturan)", kota: "", provinsi: "",
      telepon: "", email: "", website: "", motto: "", kepsek: "Kepala Sekolah (DEMO)", nipKepsek: "", waka: "Waka Kurikulum (DEMO)", nipWaka: "", logo: "",
    },
    tahun: [{ id: "ta2627", nama: "2026/2027" }],
    sem: [
      { id: "s1", tahunId: "ta2627", nama: "Ganjil", mulai: "2026-07-13", selesai: "2026-12-19", hariEfektif: 90, tanggalRapor: "2026-12-19" },
      { id: "s2", tahunId: "ta2627", nama: "Genap", mulai: "2027-01-04", selesai: "2027-06-19", hariEfektif: 95, tanggalRapor: "2027-06-19" },
    ],
    aktif: { tahunId: "ta2627", semester: "Ganjil" },
    guru: [], users: [{ id: "u-admin", username: "admin", nama: "Admin Operator", role: "admin", pin: hashPin("1234") }],
    rombel: [], siswa: [], riwayatSiswa: [],
    kelompok: [
      { id: "kl1", nama: "Kelompok Mata Pelajaran Umum", urutan: 1 },
      { id: "kl2", nama: "Kelompok Mata Pelajaran Pilihan", urutan: 2 },
      { id: "kl3", nama: "Muatan Lokal", urutan: 3 },
      { id: "kl4", nama: "Kekhasan Sekolah / Pendidikan Keislaman", urutan: 4 },
    ],
    strukturMapel: [], mapel: [], cp: [], tp: [],
    kategori: [
      { id: "formatif", nama: "Formatif", bobot: 30, aktif: true },
      { id: "sumatif", nama: "Sumatif", bobot: 70, aktif: true },
      { id: "praktik", nama: "Praktik", bobot: 0, aktif: false },
      { id: "proyek", nama: "Proyek", bobot: 0, aktif: false },
      { id: "portofolio", nama: "Portofolio", bobot: 0, aktif: false },
    ],
    komponen: [
      { id: "kf1", nama: "Formatif 1", kategoriId: "formatif", aktif: true, wajib: true, mapelIds: [] },
      { id: "kf2", nama: "Formatif 2", kategoriId: "formatif", aktif: true, wajib: false, mapelIds: [] },
      { id: "ks1", nama: "Sumatif Lingkup Materi", kategoriId: "sumatif", aktif: true, wajib: true, mapelIds: [] },
      { id: "ks2", nama: "Sumatif Akhir Semester", kategoriId: "sumatif", aktif: true, wajib: true, mapelIds: [] },
      { id: "kp1", nama: "Praktik 1", kategoriId: "praktik", aktif: true, wajib: false, mapelIds: [] },
      { id: "kj1", nama: "Proyek 1", kategoriId: "proyek", aktif: true, wajib: false, mapelIds: [] },
      { id: "kpo1", nama: "Portofolio 1", kategoriId: "portofolio", aktif: true, wajib: false, mapelIds: [] },
    ],
    nilai: {}, kunci: {}, manual: {}, deskripsi: {}, hadir: {}, ekskul: [], ekskulPeserta: [], catatan: {}, karakter: {},
    prestasi: [], kokurikuler: [], kokNilai: {}, keputusan: {}, rapor: {}, riwayatRapor: [], audit: [],
    pengaturan: {
      skalaMin: 0, skalaMax: 100, kkm: 75, desimal: 0,
      predikat: [{ min: 90, huruf: "A", ket: "Sangat Baik" }, { min: 80, huruf: "B", ket: "Baik" }, { min: 70, huruf: "C", ket: "Cukup" }, { min: 0, huruf: "D", ket: "Perlu Bimbingan" }],
      dimensiKarakter: ["Akhlak mulia", "Disiplin", "Tanggung jawab", "Kemandirian", "Gotong royong", "Kepedulian"],
      tempat: "", margin: 15, ukuranKertas: "A4", orientasi: "portrait", nomorHalaman: true, fontPt: 10, tampilLogo: true,
      judul: "RAPOR PESERTA DIDIK", kolomDeskripsi: true, ttdOrtu: true, autoBackup: true, demoDimuat: false,
      modulCP: true, modulATP: true,
    },
  };
}

// Data master DEMO (tanpa nilai). Tidak memakai data peserta didik asli.
export function dbDemo(): DB {
  const d = dbKosong();
  d.pengaturan.demoDimuat = true;
  d.sekolah.kepsek = "Kepala Sekolah (DEMO)";
  d.guru = Array.from({ length: 8 }, (_, i) => ({
    id: "g" + (i + 1), nip: "DEMO-" + String(i + 1).padStart(3, "0"), nama: `Guru Demo ${i + 1}`, jk: i % 2 ? "P" : "L",
    telepon: "", email: "", bidang: "", status: "Aktif",
  }));
  d.users.push(
    { id: "u-kepsek", username: "kepsek", nama: "Kepala Sekolah (DEMO)", role: "kepsek", pin: hashPin("1234") },
    { id: "u-waka", username: "waka", nama: "Waka Kurikulum (DEMO)", role: "waka", pin: hashPin("1234") },
    ...d.guru.map((g, i) => ({ id: "u-g" + (i + 1), username: "guru" + (i + 1), nama: g.nama, role: "guru" as const, pin: hashPin("1234"), guruId: g.id }))
  );
  const rb: [string, "X" | "XI" | "XII", string][] = [["r1", "X", "X-A"], ["r2", "X", "X-B"], ["r3", "XI", "XI-A"], ["r4", "XII", "XII-A"]];
  d.rombel = rb.map(([id, tingkat, nama], i) => ({ id, nama, tingkat, fase: tingkat === "X" ? "E" : "F", waliId: "g" + (i + 1), ruang: "" } as Rombel));
  const jumlah: Record<string, number> = { r1: 8, r2: 6, r3: 6, r4: 6 };
  let n = 0;
  d.siswa = d.rombel.flatMap((r) =>
    Array.from({ length: jumlah[r.id] }, () => {
      n += 1;
      return {
        id: "s" + n, nis: "D" + (1000 + n), nisn: "99000000" + String(n).padStart(2, "0"), nama: `Siswa Demo ${String(n).padStart(2, "0")}`,
        jk: n % 2 ? "L" : "P", tempatLahir: "", tglLahir: "", agama: "Islam", alamat: "", ayah: "", ibu: "", wali: "", telpOrtu: "",
        rombelId: r.id, tahunMasuk: "ta2627", status: "Aktif",
      } as Siswa;
    })
  );
  const all = ["r1", "r2", "r3", "r4"], x = ["r1", "r2"], xixii = ["r3", "r4"];
  const mk = (id: string, kode: string, nama: string, kelompok: string, urutan: number, jam: number, rombelIds: string[], guru: string, pilihan = false): Mapel => ({
    id, kode, nama, kelompok, urutan, jam, aktif: true, rombelIds, pengampu: Object.fromEntries(rombelIds.map((r) => [r, guru])), pilihan, siswaIds: [],
  });
  d.mapel = [
    mk("m1", "PAI", "Pendidikan Agama Islam dan Budi Pekerti", "kl1", 1, 3, all, "g1"),
    mk("m2", "PP", "Pendidikan Pancasila", "kl1", 2, 2, all, "g2"),
    mk("m3", "BIN", "Bahasa Indonesia", "kl1", 3, 4, all, "g3"),
    mk("m4", "MTK", "Matematika", "kl1", 4, 4, all, "g4"),
    mk("m5", "BIG", "Bahasa Inggris", "kl1", 5, 3, all, "g5"),
    mk("m6", "PJOK", "Pendidikan Jasmani, Olahraga, dan Kesehatan", "kl1", 6, 3, all, "g6"),
    mk("m7", "SEJ", "Sejarah", "kl1", 7, 2, all, "g2"),
    mk("m8", "SBK", "Seni dan Budaya", "kl1", 8, 2, all, "g7"),
    mk("m9", "INF", "Informatika", "kl1", 9, 3, all, "g8"),
    mk("m10", "IPAS", "Ilmu Pengetahuan Alam dan Sosial", "kl1", 10, 5, x, "g4"),
    mk("m11", "FIS", "Fisika", "kl2", 11, 4, xixii, "g4", true),
    mk("m12", "KIM", "Kimia", "kl2", 12, 4, xixii, "g8", true),
    mk("m13", "BIO", "Biologi", "kl2", 13, 4, xixii, "g6", true),
    mk("m14", "EKO", "Ekonomi", "kl2", 14, 4, xixii, "g2", true),
    mk("m15", "MUL", "Muatan Lokal (Bahasa Daerah)", "kl3", 15, 2, all, "g7"),
    mk("m16", "TAH", "Tahfidz Al-Qur'an", "kl4", 16, 3, all, "g1"),
    mk("m17", "ARB", "Bahasa Arab", "kl4", 17, 2, all, "g5"),
  ];
  const sXI = d.siswa.filter((s) => xixii.includes(s.rombelId));
  sXI.forEach((s, i) => {
    // contoh peminatan: sebagian IPA, sebagian ekonomi
    if (i % 2 === 0) { d.mapel[10].siswaIds.push(s.id); d.mapel[11].siswaIds.push(s.id); d.mapel[12].siswaIds.push(s.id); } else d.mapel[13].siswaIds.push(s.id);
  });
  d.cp = [{ id: "cp1", mapelId: "m4", fase: "E", elemen: "Bilangan", teks: "[DEMO] Peserta didik mampu menyelesaikan masalah yang berkaitan dengan bilangan dan operasinya." }];
  const tp = (id: string, urutan: number, teks: string, materi: string, komp: string[]): TP => ({
    id, mapelId: "m4", tingkat: "X", fase: "E", semester: "Ganjil", cpId: "cp1", materi: "DEMO - " + materi, teks, indikator: "DEMO", kompetensi: "", urutan, alokasi: "8 JP", komponenIds: komp,
  });
  d.tp = [
    tp("tp1", 1, "menjelaskan konsep bilangan berpangkat", "Eksponen", ["kf1"]),
    tp("tp2", 2, "menyederhanakan bentuk akar", "Eksponen", ["kf2"]),
    tp("tp3", 3, "menyelesaikan masalah kontekstual dengan bilangan berpangkat", "Eksponen", ["ks1"]),
  ];
  d.ekskul = [
    { id: "e1", nama: "Pramuka", pembina: "Guru Demo 6", deskripsi: "DEMO" },
    { id: "e2", nama: "Rohis", pembina: "Guru Demo 1", deskripsi: "DEMO" },
    { id: "e3", nama: "Futsal", pembina: "Guru Demo 6", deskripsi: "DEMO" },
  ];
  d.kokurikuler = [{
    id: "kk1", nama: "Kegiatan Kokurikuler DEMO", tema: "Gaya Hidup Berkelanjutan", tujuan: "Menumbuhkan kepedulian lingkungan",
    dimensi: "Kepedulian; Gotong royong", deskripsi: "Peserta didik terlibat dalam kegiatan kebersihan dan pengelolaan sampah sekolah.", pembimbing: "Guru Demo 2",
    rombelIds: ["r1", "r2"], tahunId: "ta2627", semester: "Ganjil",
  }];
  return d;
}

// Contoh nilai DEMO — hanya dibuat atas permintaan eksplisit pengguna dan diberi tanda pada log audit.
export function isiNilaiDemo(d: DB) {
  const y = d.aktif.tahunId, s = d.aktif.semester;
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (const m of d.mapel) {
    for (const r of m.rombelIds) {
      for (const sis of siswaMapelRombel(d, m, r)) {
        for (const c of komponenEfektif(d, m.id) as Komponen[]) {
          if (!c.wajib && rnd() < 0.5) continue;
          const key = k(y, s, m.id, sis.id, c.id);
          const v = Math.round(62 + rnd() * 36);
          if (d.nilai[key] === undefined) d.nilai[key] = v;
        }
      }
    }
  }
  for (const sis of d.siswa) {
    if (!d.hadir[k(y, s, sis.id)]) d.hadir[k(y, s, sis.id)] = { sakit: Math.floor(rnd() * 4), izin: Math.floor(rnd() * 3), alpa: Math.floor(rnd() * 2) };
    if (!d.catatan[k(y, s, sis.id)]) d.catatan[k(y, s, sis.id)] = {
      sikap: "DEMO: bersikap santun dan menghormati guru serta teman.", disiplin: "", tanggungJawab: "", kemandirian: "", partisipasi: "",
      belajar: "DEMO: perlu terus menjaga semangat belajar.", prestasi: "", perlu: "", saran: "", tanggapanOrtu: "",
    };
    if (!d.karakter[k(y, s, sis.id)]) d.karakter[k(y, s, sis.id)] = Object.fromEntries(d.pengaturan.dimensiKarakter.map((x) => [x, ["Baik", "Sangat Baik", "Cukup"][Math.floor(rnd() * 3)]]));
    if (rnd() < 0.5 && !d.ekskulPeserta.some((e) => e.siswaId === sis.id && e.tahunId === y && e.semester === s)) d.ekskulPeserta.push({ id: uid(), siswaId: sis.id, ekskulId: d.ekskul[Math.floor(rnd() * d.ekskul.length)]?.id ?? "", tahunId: y, semester: s, predikat: "Baik", catatan: "", status: "Aktif" });
  }
  for (const kk of d.kokurikuler) for (const sis of d.siswa) if (kk.rombelIds.includes(sis.rombelId) && !d.kokNilai[k(kk.id, sis.id)]) d.kokNilai[k(kk.id, sis.id)] = { predikat: "Berkembang Sesuai Harapan", catatan: "" };
  d.audit.unshift({ id: uid(), waktu: nowISO(), user: "sistem", aksi: "Muat nilai contoh DEMO", detail: `${y} ${s}` });
}
