import { DB, Komponen, Mapel, Semester, Siswa, Snap, StrukturMapelRombel, TP, k, faseDari, uid } from "../types";

// Hash PIN sederhana (cyrb53) + garam. Untuk aplikasi offline satu perangkat.
export function hashPin(pin: string): string {
  const s = "alghifari-2026:" + pin;
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return "h" + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

export const kunciNilai = (y: string, s: string, mapelId: string, rombelId: string) => k(y, s, mapelId, rombelId);
export const kunciNilaiKey = (y: string, s: string, mapelId: string, siswaId: string, kid: string) => k(y, s, mapelId, siswaId, kid);

export function bulat(n: number, desimal: number) {
  const f = Math.pow(10, desimal);
  return Math.round(n * f) / f;
}
export const tampilNilai = (n: number | null | undefined, desimal = 0) =>
  n === null || n === undefined ? "-" : n.toLocaleString("id-ID", { minimumFractionDigits: desimal, maximumFractionDigits: desimal });

export function komponenEfektif(db: DB, mapelId: string): Komponen[] {
  const aktifKat = new Set(db.kategori.filter((c) => c.aktif).map((c) => c.id));
  return db.komponen.filter((c) => c.aktif && aktifKat.has(c.kategoriId) && (c.mapelIds.length === 0 || c.mapelIds.includes(mapelId)));
}

export interface HasilNilai {
  akhir: number | null; hitung: number | null; status: "lengkap" | "sebagian" | "kosong"; kurang: string[]; manual: boolean;
}
export function hitungNilai(db: DB, y: string, s: string, mapelId: string, siswaId: string): HasilNilai {
  const komps = komponenEfektif(db, mapelId);
  const des = db.pengaturan.desimal;
  const manual = db.manual[k(y, s, mapelId, siswaId)];
  const nil = (c: Komponen) => db.nilai[k(y, s, mapelId, siswaId, c.id)];
  const terisi = komps.filter((c) => nil(c) !== undefined);
  const kurang = komps.filter((c) => c.wajib && nil(c) === undefined).map((c) => c.nama);
  let hitung: number | null = null;
  if (terisi.length > 0 && kurang.length === 0) {
    let tot = 0, bobot = 0;
    for (const kat of db.kategori.filter((c) => c.aktif)) {
      const v = terisi.filter((c) => c.kategoriId === kat.id).map((c) => nil(c));
      if (!v.length) continue;
      tot += (v.reduce((a, b) => a + b, 0) / v.length) * kat.bobot;
      bobot += kat.bobot;
    }
    if (bobot > 0) hitung = bulat(tot / bobot, des);
  }
  const status = terisi.length === 0 ? "kosong" : kurang.length === 0 ? "lengkap" : "sebagian";
  return { akhir: manual ? manual.nilai : hitung, hitung, status, kurang, manual: !!manual };
}

export function predikatDari(db: DB, n: number | null) {
  if (n === null) return { huruf: "-", ket: "" };
  const p = [...db.pengaturan.predikat].sort((a, b) => b.min - a.min).find((x) => n >= x.min);
  return p ? { huruf: p.huruf, ket: p.ket } : { huruf: "-", ket: "" };
}

export function buatStrukturMapelRombel(db: DB, tahunId: string, rombelId: string): StrukturMapelRombel {
  const kelompok = [...db.kelompok].sort((a, b) => a.urutan - b.urutan).map((kg) => ({
    id: kg.id, nama: kg.nama, urutan: kg.urutan,
    mapelIds: db.mapel.filter((m) => m.aktif && m.rombelIds.includes(rombelId) && m.kelompok === kg.id).sort((a, b) => a.urutan - b.urutan).map((m) => m.id),
  }));
  const tanpaKelompok = db.mapel.filter((m) => m.aktif && m.rombelIds.includes(rombelId) && !kelompok.some((kg) => kg.mapelIds.includes(m.id)));
  if (tanpaKelompok.length) {
    if (!kelompok.length) kelompok.push({ id: uid(), nama: "Mata Pelajaran", urutan: 1, mapelIds: [] });
    kelompok[0].mapelIds.push(...tanpaKelompok.sort((a, b) => a.urutan - b.urutan).map((m) => m.id));
  }
  return { id: `${tahunId}|${rombelId}`, tahunId, rombelId, kelompok };
}

export function strukturMapelRombel(db: DB, tahunId: string, rombelId: string): StrukturMapelRombel {
  const tersimpan = db.strukturMapel?.find((x) => x.tahunId === tahunId && x.rombelId === rombelId);
  const struktur = tersimpan ? structuredClone(tersimpan) : buatStrukturMapelRombel(db, tahunId, rombelId);

  // Pertahankan susunan historis yang tersimpan, tetapi bersihkan referensi mapel
  // yang sudah tidak aktif dan cegah satu mapel muncul di lebih dari satu kelompok.
  const mapelAktif = new Set(db.mapel.filter((m) => m.aktif).map((m) => m.id));
  const sudah = new Set<string>();
  struktur.kelompok = (Array.isArray(struktur.kelompok) ? struktur.kelompok : [])
    .sort((a, b) => a.urutan - b.urutan)
    .map((kelompok, index) => {
      const mapelIds = (Array.isArray(kelompok.mapelIds) ? kelompok.mapelIds : [])
        .filter((id) => mapelAktif.has(id) && !sudah.has(id));
      mapelIds.forEach((id) => sudah.add(id));
      return { ...kelompok, urutan: index + 1, mapelIds };
    });

  // Mapel baru/baru ditugaskan ke rombel tetap dimasukkan ke struktur.
  // Untuk struktur tahun sebelumnya, mapel yang sudah tersimpan tetap dipertahankan
  // meskipun penugasan rombel saat ini telah berubah.
  // Struktur yang sudah tersimpan menjadi sumber kebenaran untuk tahun/rombel tersebut.
  // Daftar rombel lama hanya dipakai untuk membentuk struktur awal saat belum ada struktur tersimpan.
  const tambahan = tersimpan ? [] : db.mapel
    .filter((m) => m.aktif && m.rombelIds.includes(rombelId) && !sudah.has(m.id))
    .sort((a, b) => a.urutan - b.urutan);
  if (tambahan.length) {
    let tujuan = struktur.kelompok.find((x) => x.id === tambahan[0].kelompok) ?? struktur.kelompok[0];
    if (!tujuan) {
      tujuan = { id: uid(), nama: "Mata Pelajaran", urutan: 1, mapelIds: [] };
      struktur.kelompok.push(tujuan);
    }
    tujuan.mapelIds.push(...tambahan.map((m) => m.id));
  }
  return struktur;
}

export function mapelDalamRombel(db: DB, tahunId: string, rombelId: string): Mapel[] {
  const ids = new Set(strukturMapelRombel(db, tahunId, rombelId).kelompok.flatMap((g) => g.mapelIds));
  return db.mapel.filter((m) => m.aktif && ids.has(m.id)).sort((a, b) => a.urutan - b.urutan);
}

export function mapelSiswa(db: DB, siswa: Siswa, tahunId = db.aktif.tahunId): Mapel[] {
  const struktur = strukturMapelRombel(db, tahunId, siswa.rombelId);
  const posisi = new Map<string, [number, number]>();
  struktur.kelompok.forEach((kg, i) => kg.mapelIds.forEach((id, j) => posisi.set(id, [i, j])));
  return db.mapel
    .filter((m) => m.aktif && posisi.has(m.id) && (!m.pilihan || m.siswaIds.includes(siswa.id)))
    .sort((a, b) => {
      const pa = posisi.get(a.id) ?? [999, a.urutan], pb = posisi.get(b.id) ?? [999, b.urutan];
      return pa[0] - pb[0] || pa[1] - pb[1] || a.urutan - b.urutan;
    });
}
export const siswaAktifRombel = (db: DB, rombelId: string) =>
  db.siswa.filter((s) => s.rombelId === rombelId && s.status === "Aktif").sort((a, b) => a.nama.localeCompare(b.nama));
export const siswaMapelRombel = (db: DB, mapel: Mapel, rombelId: string) =>
  siswaAktifRombel(db, rombelId).filter((s) => !mapel.pilihan || mapel.siswaIds.includes(s.id));

export const guruNama = (db: DB, id?: string) => db.guru.find((g) => g.id === id)?.nama ?? "-";
export const rombelNama = (db: DB, id?: string) => db.rombel.find((r) => r.id === id)?.nama ?? "-";
export const tahunNama = (db: DB, id?: string) => db.tahun.find((t) => t.id === id)?.nama ?? "-";

export function skorTP(db: DB, y: string, s: string, mapelId: string, siswaId: string, tp: TP): number | null {
  const v = tp.komponenIds.map((id) => db.nilai[k(y, s, mapelId, siswaId, id)]).filter((x) => x !== undefined);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

const mutu = (n: number, kkm: number) => (n >= 90 ? "sangat baik" : n >= 80 ? "baik" : n >= kkm ? "cukup baik" : "belum optimal");
const bersih = (t: string) => {
  const x = t.trim().replace(/^(peserta didik\s+)?(mampu|dapat)\s+/i, "").replace(/[.\s]+$/, "");
  return x.charAt(0).toLowerCase() + x.slice(1);
};
const gabung = (a: string[]) => (a.length <= 1 ? a[0] ?? "" : a.slice(0, -1).join(", ") + " dan " + a[a.length - 1]);

// Deskripsi hanya dari TP/CP yang benar-benar dinilai. Tidak ada acak, tidak ada kesimpulan untuk yang belum dinilai.
export function buatDeskripsi(db: DB, y: string, s: Semester, mapel: Mapel, siswa: Siswa): { teks: string; catatan: string } {
  const kkm = db.pengaturan.kkm;
  const rb = db.rombel.find((r) => r.id === siswa.rombelId);
  const tps = db.tp.filter((t) => t.mapelId === mapel.id && t.tingkat === rb?.tingkat && t.semester === s);
  const dinilai = tps
    .map((t) => ({ t, v: skorTP(db, y, s, mapel.id, siswa.id, t) }))
    .filter((x): x is { t: TP; v: number } => x.v !== null);
  if (dinilai.length > 0) {
    const kuat = dinilai.filter((x) => x.v >= kkm).sort((a, b) => b.v - a.v).slice(0, 2);
    const lemah = dinilai.filter((x) => x.v < kkm).sort((a, b) => a.v - b.v).slice(0, 2);
    const out: string[] = [];
    if (kuat.length) {
      const rata = kuat.reduce((a, b) => a + b.v, 0) / kuat.length;
      out.push(`Menunjukkan penguasaan ${mutu(rata, kkm)} dalam ${gabung(kuat.map((x) => bersih(x.t.teks)))}.`);
    }
    if (lemah.length) {
      out.push(
        kuat.length
          ? `Perlu meningkatkan pemahaman dalam ${gabung(lemah.map((x) => bersih(x.t.teks)))}.`
          : `Masih memerlukan bimbingan dalam ${gabung(lemah.map((x) => bersih(x.t.teks)))}.`
      );
    } else out.push("Perlu mempertahankan dan mengembangkan capaian pada seluruh tujuan pembelajaran yang telah dinilai.");
    const belum = tps.length - dinilai.length;
    return { teks: out.join(" "), catatan: `Berdasarkan ${dinilai.length} TP yang telah dinilai${belum ? `; ${belum} TP belum memiliki nilai sehingga tidak disimpulkan` : ""}.` };
  }
  const cp = db.cp.find((c) => c.mapelId === mapel.id && c.fase === faseDari(rb?.tingkat ?? "X"));
  const nilai = hitungNilai(db, y, s, mapel.id, siswa.id).akhir;
  if (cp && nilai !== null) {
    return { teks: `Menunjukkan capaian ${mutu(nilai, kkm)} dalam ${bersih(cp.teks)}.`, catatan: "Berdasarkan CP dan nilai akhir (belum ada TP yang terhubung dengan asesmen)." };
  }
  return { teks: "", catatan: "Belum dapat dibuat: belum ada TP yang terhubung dengan asesmen yang sudah dinilai, dan belum ada CP serta nilai akhir." };
}

export const kunciMapel = (db: DB, y: string, s: string, mapelId: string, rombelId: string) => !!db.kunci[k(y, s, mapelId, rombelId)];

export function progresMapel(db: DB, y: string, s: string, mapel: Mapel, rombelId: string) {
  const sis = siswaMapelRombel(db, mapel, rombelId);
  const lengkap = sis.filter((x) => hitungNilai(db, y, s, mapel.id, x.id).akhir !== null).length;
  return { total: sis.length, lengkap, persen: sis.length ? Math.round((lengkap / sis.length) * 100) : 0 };
}

// Kelengkapan yang wajib sebelum rapor divalidasi/diterbitkan
export function cekKelengkapan(db: DB, y: string, s: Semester, siswa: Siswa): string[] {
  const out: string[] = [];
  if (siswa.status !== "Aktif") out.push("Status peserta didik tidak aktif");
  const ms = mapelSiswa(db, siswa, y);
  if (!ms.length) out.push("Belum ada mata pelajaran untuk rombel ini");
  for (const m of ms) {
    const h = hitungNilai(db, y, s, m.id, siswa.id);
    if (h.akhir === null) out.push(`Nilai akhir ${m.nama} belum lengkap${h.kurang.length ? " (" + h.kurang.join(", ") + ")" : ""}`);
    if (!kunciMapel(db, y, s, m.id, siswa.rombelId)) out.push(`Nilai ${m.nama} belum dikunci`);
  }
  if (!db.hadir[k(y, s, siswa.id)]) out.push("Data kehadiran belum diisi");
  const c = db.catatan[k(y, s, siswa.id)];
  if (!c || !Object.values(c).some((v) => v && v.trim())) out.push("Catatan wali kelas belum diisi");
  const rb = db.rombel.find((r) => r.id === siswa.rombelId);
  if (!rb?.waliId) out.push("Wali kelas rombel belum ditetapkan");
  return out;
}

export function bangunRapor(db: DB, y: string, s: Semester, siswaId: string): Snap | null {
  const siswa = db.siswa.find((x) => x.id === siswaId);
  if (!siswa) return null;
  const rb = db.rombel.find((r) => r.id === siswa.rombelId);
  const wali = db.guru.find((g) => g.id === rb?.waliId);
  const struktur = strukturMapelRombel(db, y, siswa.rombelId);
  let no = 0;
  const ms = mapelSiswa(db, siswa, y);
  const kelompok = struktur.kelompok
    .map((kg) => ({
      nama: kg.nama,
      items: kg.mapelIds.map((id) => ms.find((m) => m.id === id)).filter((m): m is Mapel => !!m).map((m) => {
        const n = hitungNilai(db, y, s, m.id, siswa.id).akhir;
        const desk = db.deskripsi[k(y, s, m.id, siswa.id)] ?? buatDeskripsi(db, y, s, m, siswa).teks;
        no += 1;
        return { no, nama: m.nama, nilai: n, predikat: predikatDari(db, n).huruf, deskripsi: desk };
      }),
    }))
    .filter((g) => g.items.length);
  const sm = db.sem.find((x) => x.tahunId === y && x.nama === s);
  const tgl = db.rapor[k(y, s, siswa.id)]?.snapshot?.tanggal ?? sm?.tanggalRapor ?? "";
  const ct = db.catatan[k(y, s, siswa.id)];
  const h = db.hadir[k(y, s, siswa.id)];
  return {
    sekolah: db.sekolah, siswa, rombel: rb?.nama ?? "-", tingkat: rb?.tingkat ?? "", fase: rb?.fase ?? "", wali: wali?.nama ?? "-", nipWali: wali?.nip ?? "",
    tahun: tahunNama(db, y), semester: s, tanggal: tgl, tempat: db.pengaturan.tempat || db.sekolah.kota,
    kelompok,
    kokurikuler: db.kokurikuler.filter((x) => x.tahunId === y && x.semester === s && x.rombelIds.includes(siswa.rombelId)).map((x) => {
      const n = db.kokNilai[k(x.id, siswa.id)];
      return { nama: x.nama, predikat: n?.predikat ?? "-", catatan: n?.catatan || x.deskripsi };
    }),
    ekskul: db.ekskulPeserta.filter((e) => e.siswaId === siswa.id && e.tahunId === y && e.semester === s && e.status === "Aktif").map((e) => ({
      nama: db.ekskul.find((x) => x.id === e.ekskulId)?.nama ?? "-", predikat: e.predikat || "-", catatan: e.catatan,
    })),
    karakter: Object.entries(db.karakter[k(y, s, siswa.id)] ?? {}).filter(([, v]) => v).map(([dimensi, nilai]) => ({ dimensi, nilai })),
    hadir: h ? { efektif: h.efektif ?? sm?.hariEfektif ?? 0, sakit: h.sakit, izin: h.izin, alpa: h.alpa } : null,
    catatan: ct ?? null,
    prestasi: db.prestasi.filter((p) => p.siswaId === siswa.id && p.tahunId === y && p.semester === s).map((p) => `${p.nama}${p.tingkat ? " (" + p.tingkat + ")" : ""}`),
    keputusan: db.keputusan[k(y, s, siswa.id)] ?? "",
  };
}

export const hurufKe = (d: Date) => d.toISOString().slice(0, 10);
