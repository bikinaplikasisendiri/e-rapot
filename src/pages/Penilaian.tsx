import { useState } from "react";
import { useApp } from "../store";
import { Badge, Btn, BukaFile, Card, Catatan, Modal, PageHead, Sel, Table, Tabs } from "../components/ui";
import { useRM, useRombel } from "../components/filters";
import { DB, fmtWaktu, k } from "../types";
import { bacaTabel, eksporCSV, eksporXLSX, Baris } from "../lib/io";
import { buatDeskripsi, hitungNilai, kunciMapel, mapelSiswa, predikatDari, siswaAktifRombel, siswaMapelRombel, tampilNilai } from "../lib/calc";

const terbit = (d: DB, y: string, s: string, siswaId: string) => d.rapor[k(y, s, siswaId)]?.status === "terbit";

function parseNilai(t: string, min: number, max: number): number | null | "err" {
  const x = t.trim().replace(",", ".");
  if (x === "") return null;
  const n = Number(x);
  if (!isFinite(n) || n < min || n > max) return "err";
  return Math.round(n * 100) / 100;
}

/* ---- Bar penguncian ---- */
function KunciBar({ mid, rid }: { mid: string; rid: string }) {
  const { db, user, update, can, konfirm, year, sem } = useApp();
  const kk = k(year, sem, mid, rid);
  const kunci = db.kunci[kk];
  const mapel = db.mapel.find((m) => m.id === mid);
  if (!mapel) return null;
  return (
    <div className={`no-print mb-3 flex flex-wrap items-center gap-3 rounded-lg border px-4 py-2 text-sm ${kunci ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-white"}`}>
      {kunci ? <span>🔒 Nilai <b>dikunci</b> oleh {kunci.oleh} · {fmtWaktu(kunci.waktu)}. Input dinonaktifkan.</span> : <span>🔓 Nilai belum dikunci. Kunci setelah seluruh nilai selesai dan divalidasi.</span>}
      <span className="ml-auto flex gap-2">
        {!kunci && can("kunci", { mapelId: mid, rombelId: rid }) && (
          <Btn v="gold" sm onClick={async () => {
            if (!(await konfirm(`Kunci nilai ${mapel.nama} untuk ${year ? "periode terpilih" : ""}? Nilai tidak dapat diubah sampai dibuka kembali oleh Admin/Waka Kurikulum.`))) return;
            update((d) => {
              const kurang = siswaMapelRombel(d, d.mapel.find((m) => m.id === mid)!, rid).filter((s) => hitungNilai(d, year, sem, mid, s.id).akhir === null);
              if (kurang.length) return `Tidak dapat mengunci: ${kurang.length} peserta didik belum memiliki nilai akhir lengkap (${kurang.slice(0, 3).map((s) => s.nama).join(", ")}${kurang.length > 3 ? ", …" : ""}).`;
              d.kunci[kk] = { oleh: user.nama, waktu: new Date().toISOString() };
            }, { perm: "kunci", scope: { mapelId: mid, rombelId: rid }, log: `Kunci nilai ${mapel.nama}`, ok: "Nilai dikunci." });
          }}>🔒 Kunci nilai</Btn>
        )}
        {kunci && can("bukaKunci") && (
          <Btn v="danger" sm onClick={async () => {
            if (!(await konfirm(`Buka kembali kunci nilai ${mapel.nama}? Tindakan ini dicatat dalam riwayat perubahan.`, { bahaya: true, yaLabel: "Buka kunci" }))) return;
            update((d) => {
              const ada = siswaAktifRombel(d, rid).filter((s) => terbit(d, year, sem, s.id));
              if (ada.length) return `Ada ${ada.length} rapor yang sudah terbit. Buka kunci rapor terlebih dahulu pada Status Validasi Rapor.`;
              delete d.kunci[kk];
            }, { perm: "bukaKunci", log: `Buka kunci nilai ${mapel.nama}`, ok: "Kunci nilai dibuka." });
          }}>🔓 Buka kunci</Btn>
        )}
      </span>
    </div>
  );
}

/* ============ Input Nilai ============ */
export function InputNilai({ kategori }: { kategori: string }) {
  const { db, update, can, year, sem, toast, konfirm } = useApp();
  const f = useRM();
  const [kat, setKat] = useState(kategori);
  const [massal, setMassal] = useState(false);
  const [per, setPer] = useState<string | null>(null);
  const { mid, rid, mapel } = f;
  const { skalaMin: mn, skalaMax: mx } = db.pengaturan;
  const kategoriObj = db.kategori.find((c) => c.id === kat);
  const comps = db.komponen.filter((c) => c.aktif && (c.mapelIds.length === 0 || c.mapelIds.includes(mid)) && (!kat || c.kategoriId === kat));
  const siswa = mapel ? siswaMapelRombel(db, mapel, rid) : [];
  const locked = kunciMapel(db, year, sem, mid, rid);
  const boleh = !!mapel && can("nilai", { mapelId: mid, rombelId: rid });
  const val = (sid: string, cid: string) => db.nilai[k(year, sem, mid, sid, cid)];

  const tulis = (ch: { sid: string; cid: string; v: number | null }[], log: string, ok?: string) =>
    update((d) => {
      if (d.kunci[k(year, sem, mid, rid)]) return "Nilai sudah dikunci. Minta Admin/Waka Kurikulum membuka kunci.";
      for (const c of ch) {
        if (terbit(d, year, sem, c.sid)) return "Rapor peserta didik ini sudah terbit. Buka status terbit terlebih dahulu.";
        const key = k(year, sem, mid, c.sid, c.cid);
        if (c.v === null) delete d.nilai[key]; else d.nilai[key] = c.v;
      }
    }, { perm: "nilai", scope: { mapelId: mid, rombelId: rid }, log, ok });

  const commit = (sid: string, cid: string, teks: string, el: HTMLInputElement) => {
    const lama = val(sid, cid);
    const p = parseNilai(teks, mn, mx);
    if (p === "err") { toast(`Nilai harus angka ${mn}–${mx}.`, "err"); el.value = lama === undefined ? "" : String(lama); return; }
    if ((p ?? undefined) === lama) return;
    const nm = db.siswa.find((s) => s.id === sid)?.nama, kn = db.komponen.find((c) => c.id === cid)?.nama;
    if (!tulis([{ sid, cid, v: p }], `Nilai ${mapel?.nama} • ${nm} • ${kn}: ${lama ?? "kosong"} → ${p ?? "kosong"}`)) el.value = lama === undefined ? "" : String(lama);
  };

  const tempel = (ri: number, ci: number, text: string) => {
    const baris = text.replace(/\r/g, "").split("\n");
    if (baris.length > 1 && baris[baris.length - 1] === "") baris.pop();
    const ch: { sid: string; cid: string; v: number | null }[] = [];
    for (let i = 0; i < baris.length; i++) {
      const cells = baris[i].split("\t");
      for (let j = 0; j < cells.length; j++) {
        const s = siswa[ri + i], c = comps[ci + j];
        if (!s || !c) continue;
        const p = parseNilai(cells[j], mn, mx);
        if (p === "err") return toast(`Penempelan dibatalkan: "${cells[j]}" bukan nilai ${mn}–${mx}.`, "err");
        ch.push({ sid: s.id, cid: c.id, v: p });
      }
    }
    if (ch.length) tulis(ch, `Tempel ${ch.length} nilai ${mapel?.nama}`, `${ch.length} sel nilai ditempel.`);
  };

  const ekspor = (): Baris[] => siswa.map((s) => {
    const r: Baris = { NIS: s.nis, Nama: s.nama };
    comps.forEach((c) => { const v = val(s.id, c.id); r[c.nama] = v === undefined ? "" : v; });
    return r;
  });

  const impor = async (file: File) => {
    try {
      const data = await bacaTabel(file);
      const ch: { sid: string; cid: string; v: number | null }[] = [];
      const abaikan: string[] = [];
      data.forEach((r, i) => {
        const s = siswa.find((x) => x.nis === String(r["nis"] ?? "").trim());
        if (!s) return abaikan.push(`Baris ${i + 2}: NIS tidak ada pada rombel/mapel ini`);
        for (const c of comps) {
          const raw = r[c.nama.toLowerCase()];
          if (raw === undefined || String(raw).trim() === "") continue; // kosong ≠ 0
          const p = parseNilai(String(raw), mn, mx);
          if (p === "err" || p === null) { abaikan.push(`Baris ${i + 2}: nilai ${c.nama} tidak valid (${raw})`); continue; }
          ch.push({ sid: s.id, cid: c.id, v: p });
        }
      });
      if (!ch.length) return toast("Tidak ada nilai valid. Pastikan kolom NIS dan nama komponen sesuai template.", "err");
      if (await konfirm(`Impor ${ch.length} nilai ke ${mapel?.nama} (${f.rombel?.nama})?\nNilai yang sudah ada pada sel terkait akan diganti. ${abaikan.length} baris/sel diabaikan.${abaikan.length ? "\n\n" + abaikan.slice(0, 5).join("\n") : ""}`))
        tulis(ch, `Impor ${ch.length} nilai ${mapel?.nama}`, `${ch.length} nilai berhasil diimpor.`);
    } catch { toast("File tidak dapat dibaca.", "err"); }
  };

  return (
    <div>
      <PageHead judul={kategoriObj ? `Penilaian ${kategoriObj.nama}` : "Input Nilai"} desk={`Input seperti spreadsheet: Enter pindah ke bawah, dan Anda dapat menempel data dari Excel. Rentang nilai ${mn}–${mx}. Sel kosong tidak dianggap nol.`}
        aksi={mapel && <>
          <Btn v="ghost" onClick={() => eksporXLSX(`nilai-${mapel.kode}-${f.rombel?.nama}`, { Nilai: ekspor() })}>⬇ Excel</Btn>
          {boleh && !locked && <>
            <BukaFile label="⬆ Impor" accept=".xlsx,.xls,.csv" onFile={impor} />
            <Btn v="ghost" onClick={() => eksporCSV(`template-nilai-${mapel.kode}`, ekspor())}>📄 Template</Btn>
            <Btn v="soft" onClick={() => setMassal(true)}>⚡ Isi massal</Btn>
          </>}
        </>} />
      <div className="no-print mb-3 flex flex-wrap items-end gap-3">
        {f.ui}
        {kategori === "" && <Sel label="Kategori" value={kat} onChange={setKat} semua="Semua kategori" opsi={db.kategori.map((c) => ({ value: c.id, label: c.nama }))} />}
      </div>
      {!mapel ? <Catatan>Belum ada mata pelajaran untuk rombel ini.</Catatan> : (
        <>
          {!boleh && <Catatan w="biru">Anda hanya dapat melihat nilai. Input hanya untuk guru pengampu mata pelajaran ini (atau Admin).</Catatan>}
          {kategoriObj && !kategoriObj.aktif && <Catatan>Kategori {kategoriObj.nama} sedang <b>nonaktif</b> (tidak ikut nilai akhir). Aktifkan dan beri bobot di Pengaturan › Bobot Penilaian.</Catatan>}
          <KunciBar mid={mid} rid={rid} />
          {!comps.length ? <Catatan>Belum ada komponen penilaian{kat ? " pada kategori ini" : ""}. Tambahkan di Pengaturan › Bobot Penilaian.</Catatan> : (
            <Table ukuran={100} rows={siswa} kosong="Belum ada peserta didik pada rombel/mapel ini." cols={[
              { key: "no", label: "No", render: (s) => siswa.indexOf(s) + 1 },
              { key: "nama", label: "Nama peserta didik", render: (s) => <span className="whitespace-nowrap font-medium">{s.nama}</span> },
              ...comps.map((c, ci) => ({
                key: c.id, label: `${c.nama}${c.wajib ? " *" : ""}`, sort: (s: typeof siswa[0]) => val(s.id, c.id) ?? -1,
                render: (s: typeof siswa[0]) => {
                  const ri = siswa.indexOf(s), v = val(s.id, c.id);
                  return (
                    <input key={String(v) + locked} data-r={ri} data-c={ci} defaultValue={v ?? ""} disabled={locked || !boleh} inputMode="decimal"
                      className={`inp w-20 text-center ${v === undefined && c.wajib ? "border-amber-400 bg-amber-50" : ""}`}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); (document.querySelector(`input[data-r="${ri + 1}"][data-c="${ci}"]`) as HTMLInputElement | null)?.focus(); } }}
                      onBlur={(e) => commit(s.id, c.id, e.target.value, e.target)}
                      onPaste={(e) => { e.preventDefault(); tempel(ri, ci, e.clipboardData.getData("text")); }} />
                  );
                },
              })),
              { key: "akhir", label: "Nilai akhir", render: (s) => { const h = hitungNilai(db, year, sem, mid, s.id); return <b>{tampilNilai(h.akhir, db.pengaturan.desimal)}</b>; } },
              { key: "st", label: "Status", render: (s) => { const h = hitungNilai(db, year, sem, mid, s.id); return h.status === "lengkap" ? <Badge w="hijau">Lengkap</Badge> : h.status === "kosong" ? <Badge w="abu">Belum diisi</Badge> : <Badge w="kuning">Belum lengkap</Badge>; } },
              { key: "ps", label: "", cls: "no-print", render: (s) => boleh && !locked && <Btn v="ghost" sm onClick={() => setPer(s.id)}>Per siswa</Btn> },
            ]} />
          )}
          <p className="mt-2 text-xs text-slate-500">* komponen wajib: nilai akhir hanya dihitung bila seluruh komponen wajib sudah terisi.</p>
        </>
      )}
      {massal && mapel && <MassalNilai comps={comps} onClose={() => setMassal(false)} siswaIds={siswa.map((s) => s.id)} val={val} tulis={tulis} mn={mn} mx={mx} />}
      {per && mapel && <PerSiswa sid={per} comps={comps} val={val} tulis={tulis} mn={mn} mx={mx} onClose={() => setPer(null)} />}
    </div>
  );
}

type TulisFn = (ch: { sid: string; cid: string; v: number | null }[], log: string, ok?: string) => boolean;
function MassalNilai({ comps, onClose, siswaIds, val, tulis, mn, mx }: { comps: { id: string; nama: string }[]; onClose: () => void; siswaIds: string[]; val: (s: string, c: string) => number | undefined; tulis: TulisFn; mn: number; mx: number }) {
  const [cid, setCid] = useState(comps[0]?.id ?? "");
  const [v, setV] = useState("");
  const [kosongSaja, setKS] = useState(true);
  const { toast } = useApp();
  return (
    <Modal judul="Isi nilai massal" onClose={onClose} lebar="max-w-md" footer={<><Btn v="ghost" onClick={onClose}>Batal</Btn><Btn onClick={() => {
      const p = parseNilai(v, mn, mx);
      if (p === "err" || p === null) return toast(`Masukkan nilai ${mn}–${mx}.`, "err");
      const target = siswaIds.filter((s) => !kosongSaja || val(s, cid) === undefined);
      if (!target.length) return toast("Tidak ada sel kosong untuk diisi.", "info");
      if (tulis(target.map((s) => ({ sid: s, cid, v: p })), `Isi massal ${target.length} nilai`, `${target.length} nilai diisi.`)) onClose();
    }}>Terapkan</Btn></>}>
      <p className="mb-3 text-sm text-slate-600">Isi satu komponen untuk seluruh peserta didik pada rombel ini dengan nilai yang sama.</p>
      <div className="space-y-3">
        <Sel label="Komponen" value={cid} onChange={setCid} opsi={comps.map((c) => ({ value: c.id, label: c.nama }))} />
        <label className="block text-xs font-medium text-slate-500">Nilai<input className="inp mt-0.5" value={v} onChange={(e) => setV(e.target.value)} inputMode="decimal" /></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={kosongSaja} onChange={(e) => setKS(e.target.checked)} /> Hanya isi sel yang masih kosong</label>
      </div>
    </Modal>
  );
}

function PerSiswa({ sid, comps, val, tulis, mn, mx, onClose }: { sid: string; comps: { id: string; nama: string }[]; val: (s: string, c: string) => number | undefined; tulis: TulisFn; mn: number; mx: number; onClose: () => void }) {
  const { db, toast } = useApp();
  const s = db.siswa.find((x) => x.id === sid)!;
  const [v, setV] = useState<Record<string, string>>(Object.fromEntries(comps.map((c) => [c.id, val(sid, c.id)?.toString() ?? ""])));
  return (
    <Modal judul={`Input nilai — ${s.nama}`} onClose={onClose} lebar="max-w-md" footer={<><Btn v="ghost" onClick={onClose}>Batal</Btn><Btn onClick={() => {
      const ch: { sid: string; cid: string; v: number | null }[] = [];
      for (const c of comps) {
        const p = parseNilai(v[c.id] ?? "", mn, mx);
        if (p === "err") return toast(`Nilai ${c.nama} harus ${mn}–${mx}.`, "err");
        ch.push({ sid, cid: c.id, v: p });
      }
      if (tulis(ch, `Input nilai per siswa: ${s.nama}`, "Nilai disimpan.")) onClose();
    }}>Simpan</Btn></>}>
      <div className="space-y-2">
        {comps.map((c) => (
          <label key={c.id} className="flex items-center justify-between gap-3 text-sm">{c.nama}
            <input className="inp w-28 text-center" value={v[c.id]} inputMode="decimal" onChange={(e) => setV({ ...v, [c.id]: e.target.value })} />
          </label>
        ))}
      </div>
    </Modal>
  );
}

/* ============ Pengolahan Nilai Akhir ============ */
export function Olah() {
  const { db, user, update, can, year, sem, konfirm } = useApp();
  const f = useRM();
  const { mid, rid, mapel } = f;
  const [ed, setEd] = useState<string | null>(null);
  const siswa = mapel ? siswaMapelRombel(db, mapel, rid) : [];
  const kats = db.kategori.filter((c) => c.aktif);
  const des = db.pengaturan.desimal;
  const kkm = db.pengaturan.kkm;
  const sumBobot = kats.reduce((a, c) => a + c.bobot, 0);
  const rumus = kats.map((c) => `(${c.nama} × ${c.bobot}%)`).join(" + ");
  const catKat = (sid: string, katId: string) => {
    const v = db.komponen.filter((c) => c.kategoriId === katId && c.aktif && (c.mapelIds.length === 0 || c.mapelIds.includes(mid))).map((c) => db.nilai[k(year, sem, mid, sid, c.id)]).filter((x) => x !== undefined);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  return (
    <div>
      <PageHead judul="Pengolahan Nilai Akhir" desk="Nilai akhir dihitung otomatis dari bobot kategori penilaian. Nilai kosong tidak dianggap nol; nilai akhir tidak dihitung bila komponen wajib belum lengkap."
        aksi={can("kunci") && !["guru"].includes(user.role) && (
          <Btn v="gold" onClick={async () => {
            if (!(await konfirm(`Kunci nilai SEMUA mata pelajaran yang sudah lengkap pada rombel ${f.rombel?.nama}?`))) return;
            let n = 0, lewat = 0;
            update((d) => {
              for (const m of d.mapel.filter((x) => x.aktif && x.rombelIds.includes(rid))) {
                const kk = k(year, sem, m.id, rid);
                if (d.kunci[kk]) continue;
                const sis = siswaMapelRombel(d, m, rid);
                if (sis.length && sis.every((s) => hitungNilai(d, year, sem, m.id, s.id).akhir !== null)) { d.kunci[kk] = { oleh: user.nama, waktu: new Date().toISOString() }; n++; } else lewat++;
              }
            }, { perm: "kunci", log: `Kunci massal rombel ${f.rombel?.nama}`, ok: "Proses penguncian selesai." });
            if (lewat) update(() => undefined, { ok: `${n} mapel dikunci, ${lewat} mapel dilewati (belum lengkap).` });
          }}>🔒 Kunci semua mapel rombel</Btn>
        )} />
      <Card className="mb-3 text-sm">
        <b>Rumus:</b> Nilai Akhir = {rumus || "—"}{" "}
        {sumBobot !== 100 && <Badge w="merah">Total bobot {sumBobot}% — harus 100%</Badge>}
        <div className="mt-1 text-xs text-slate-500">Nilai tiap kategori = rata-rata komponen yang terisi. Bobot diatur di Pengaturan › Bobot Penilaian. KKM TP: {kkm}.</div>
      </Card>
      <div className="no-print mb-3 flex flex-wrap items-end gap-3">{f.ui}</div>
      {mapel && <KunciBar mid={mid} rid={rid} />}
      <Table ukuran={100} rows={siswa} cols={[
        { key: "no", label: "No", render: (s) => siswa.indexOf(s) + 1 }, { key: "nama", label: "Nama" },
        ...kats.map((c) => ({ key: c.id, label: `${c.nama} (${c.bobot}%)`, render: (s: typeof siswa[0]) => tampilNilai(catKat(s.id, c.id), 1) })),
        { key: "hitung", label: "Hasil hitung", render: (s) => tampilNilai(hitungNilai(db, year, sem, mid, s.id).hitung, des) },
        { key: "akhir", label: "Nilai akhir", render: (s) => { const h = hitungNilai(db, year, sem, mid, s.id); return <span className={h.akhir !== null && h.akhir < kkm ? "font-bold text-red-600" : "font-bold"}>{tampilNilai(h.akhir, des)} {h.manual && <Badge w="kuning">disesuaikan</Badge>}</span>; } },
        { key: "pred", label: "Predikat", render: (s) => predikatDari(db, hitungNilai(db, year, sem, mid, s.id).akhir).huruf },
        { key: "st", label: "Status", render: (s) => { const h = hitungNilai(db, year, sem, mid, s.id); return h.status === "lengkap" ? <Badge w="hijau">Lengkap</Badge> : h.status === "kosong" ? <Badge w="abu">Belum diisi</Badge> : <Badge w="kuning" >Kurang: {h.kurang.join(", ")}</Badge>; } },
        { key: "a", label: "", cls: "no-print", render: (s) => can("manual") && <Btn v="ghost" sm onClick={() => setEd(s.id)}>Sesuaikan</Btn> },
      ]} />
      {ed && <ManualModal sid={ed} mid={mid} rid={rid} onClose={() => setEd(null)} />}
    </div>
  );
}

function ManualModal({ sid, mid, rid, onClose }: { sid: string; mid: string; rid: string; onClose: () => void }) {
  const { db, update, year, sem, user } = useApp();
  const s = db.siswa.find((x) => x.id === sid)!;
  const kk = k(year, sem, mid, sid);
  const h = hitungNilai(db, year, sem, mid, sid);
  const [n, setN] = useState(db.manual[kk]?.nilai?.toString() ?? "");
  const [alasan, setAlasan] = useState(db.manual[kk]?.alasan ?? "");
  const [err, setErr] = useState("");
  const simpan = () => {
    const p = parseNilai(n, db.pengaturan.skalaMin, db.pengaturan.skalaMax);
    if (p === "err" || p === null) return setErr(`Nilai harus ${db.pengaturan.skalaMin}–${db.pengaturan.skalaMax}.`);
    if (!alasan.trim()) return setErr("Alasan perubahan wajib diisi.");
    if (update((d) => {
      if (d.kunci[k(year, sem, mid, rid)]) return "Nilai sudah dikunci. Buka kunci terlebih dahulu.";
      if (terbit(d, year, sem, sid)) return "Rapor sudah terbit.";
      d.manual[kk] = { nilai: p, alasan: alasan.trim(), oleh: user.nama, waktu: new Date().toISOString() };
    }, { perm: "manual", log: `Ubah nilai akhir manual ${s.nama}: ${h.hitung ?? "kosong"} → ${p} (${alasan.trim()})`, ok: "Nilai akhir disesuaikan dan dicatat." })) onClose();
  };
  return (
    <Modal judul={`Sesuaikan nilai akhir — ${s.nama}`} onClose={onClose} lebar="max-w-md" footer={<>
      {db.manual[kk] && <Btn v="danger" onClick={() => { if (update((d) => { if (d.kunci[k(year, sem, mid, rid)]) return "Nilai sudah dikunci."; delete d.manual[kk]; }, { perm: "manual", log: `Hapus penyesuaian nilai akhir ${s.nama}`, ok: "Penyesuaian dihapus; nilai kembali ke hasil hitung." })) onClose(); }}>Hapus penyesuaian</Btn>}
      <Btn v="ghost" onClick={onClose}>Batal</Btn><Btn onClick={simpan}>Simpan</Btn></>}>
      <p className="mb-3 text-sm text-slate-600">Hasil hitung otomatis: <b>{tampilNilai(h.hitung, db.pengaturan.desimal)}</b>. Perubahan manual hanya oleh pengguna berwenang dan dicatat.</p>
      {err && <div className="mb-2 rounded bg-red-50 p-2 text-sm text-red-700">{err}</div>}
      <label className="mb-1 block text-sm font-medium">Nilai akhir</label><input className="inp mb-3" value={n} onChange={(e) => setN(e.target.value)} inputMode="decimal" />
      <label className="mb-1 block text-sm font-medium">Alasan perubahan *</label><textarea className="inp" rows={2} value={alasan} onChange={(e) => setAlasan(e.target.value)} />
    </Modal>
  );
}

/* ============ Deskripsi Capaian ============ */
export function Deskripsi() {
  const { db, update, can, year, sem, konfirm } = useApp();
  const f = useRM();
  const { mid, rid, mapel } = f;
  const [ed, setEd] = useState<string | null>(null);
  const siswa = mapel ? siswaMapelRombel(db, mapel, rid) : [];
  const boleh = !!mapel && can("deskripsi", { mapelId: mid, rombelId: rid });
  const simpanSemua = async () => {
    if (!mapel) return;
    const target = siswa.filter((s) => !db.deskripsi[k(year, sem, mid, s.id)] && buatDeskripsi(db, year, sem, mapel, s).teks);
    if (!target.length) return update(() => "Tidak ada deskripsi baru yang dapat dibuat (belum ada data penilaian yang terhubung dengan TP/CP).");
    if (!(await konfirm(`Buat dan simpan deskripsi otomatis untuk ${target.length} peserta didik yang belum memiliki deskripsi tersimpan? Deskripsi yang sudah tersimpan tidak ditimpa.`))) return;
    update((d) => {
      for (const s of target) { if (terbit(d, year, sem, s.id)) continue; d.deskripsi[k(year, sem, mid, s.id)] = buatDeskripsi(d, year, sem, d.mapel.find((m) => m.id === mid)!, s).teks; }
    }, { perm: "deskripsi", scope: { mapelId: mid, rombelId: rid }, log: `Buat deskripsi otomatis ${mapel.nama} (${target.length})`, ok: "Deskripsi otomatis disimpan." });
  };
  return (
    <div>
      <PageHead judul="Deskripsi Capaian Pembelajaran" desk="Deskripsi dibuat dari TP yang dinilai (dan CP bila perlu). TP yang belum dinilai tidak disimpulkan. Guru dapat menyunting sebelum disimpan."
        aksi={boleh && <Btn v="gold" onClick={simpanSemua}>✨ Buat otomatis semua</Btn>} />
      <div className="no-print mb-3 flex flex-wrap items-end gap-3">{f.ui}</div>
      {!boleh && mapel && <Catatan w="biru">Anda hanya dapat melihat deskripsi. Penyuntingan hanya untuk guru pengampu (atau Admin).</Catatan>}
      <Table ukuran={100} rows={siswa} cols={[
        { key: "nama", label: "Nama", render: (s) => <span className="whitespace-nowrap font-medium">{s.nama}</span> },
        { key: "n", label: "Nilai", render: (s) => tampilNilai(hitungNilai(db, year, sem, mid, s.id).akhir, db.pengaturan.desimal) },
        { key: "d", label: "Deskripsi (tersimpan / draf otomatis)", render: (s) => {
          const tersimpan = db.deskripsi[k(year, sem, mid, s.id)];
          const draf = mapel ? buatDeskripsi(db, year, sem, mapel, s).teks : "";
          return tersimpan ? <span>{tersimpan} <Badge w="hijau">tersimpan</Badge></span> : draf ? <span className="italic text-slate-500">{draf} <Badge w="kuning">draf</Badge></span> : <Badge w="abu">belum dapat dibuat</Badge>;
        } },
        { key: "a", label: "", cls: "no-print", render: (s) => <Btn v="soft" sm onClick={() => setEd(s.id)}>{boleh ? "Ubah / pratinjau" : "Lihat"}</Btn> },
      ]} />
      {ed && mapel && <DeskModal sid={ed} mid={mid} rid={rid} boleh={boleh} onClose={() => setEd(null)} />}
    </div>
  );
}

function DeskModal({ sid, mid, rid, boleh, onClose }: { sid: string; mid: string; rid: string; boleh: boolean; onClose: () => void }) {
  const { db, update, year, sem } = useApp();
  const s = db.siswa.find((x) => x.id === sid)!, m = db.mapel.find((x) => x.id === mid)!;
  const kk = k(year, sem, mid, sid);
  const g = buatDeskripsi(db, year, sem, m, s);
  const [t, setT] = useState(db.deskripsi[kk] ?? g.teks);
  const tps = db.tp.filter((x) => x.mapelId === mid && x.semester === sem && x.tingkat === db.rombel.find((r) => r.id === s.rombelId)?.tingkat);
  return (
    <Modal judul={`Deskripsi ${m.nama} — ${s.nama}`} onClose={onClose} lebar="max-w-2xl" footer={boleh ? <>
      {db.deskripsi[kk] && <Btn v="danger" onClick={() => { if (update((d) => { delete d.deskripsi[kk]; }, { perm: "deskripsi", scope: { mapelId: mid, rombelId: rid }, log: "Hapus deskripsi", ok: "Deskripsi tersimpan dihapus (kembali ke draf otomatis)." })) onClose(); }}>Hapus tersimpan</Btn>}
      <Btn v="ghost" onClick={() => setT(g.teks)} disabled={!g.teks}>Gunakan draf otomatis</Btn>
      <Btn onClick={() => { if (!t.trim()) return; if (update((d) => { if (terbit(d, year, sem, sid)) return "Rapor sudah terbit."; d.deskripsi[kk] = t.trim(); }, { perm: "deskripsi", scope: { mapelId: mid, rombelId: rid }, log: `Simpan deskripsi ${m.nama} ${s.nama}`, ok: "Deskripsi disimpan." })) onClose(); }}>Simpan</Btn>
    </> : <Btn v="ghost" onClick={onClose}>Tutup</Btn>}>
      <div className="mb-3 rounded-lg bg-slate-50 p-3 text-sm">
        <b>Dasar penyusunan:</b> {g.catatan}
        {tps.length > 0 && (
          <ul className="mt-2 space-y-0.5 text-xs">
            {tps.map((tp) => { const v = db.tp.length ? (tp.komponenIds.map((c) => db.nilai[k(year, sem, mid, sid, c)]).filter((x) => x !== undefined)) : []; return <li key={tp.id}>• {tp.teks} — {v.length ? <b>{(v.reduce((a, b) => a + b, 0) / v.length).toFixed(0)}</b> : <i>belum dinilai</i>}</li>; })}
          </ul>
        )}
      </div>
      <label className="mb-1 block text-sm font-medium">Teks deskripsi pada rapor</label>
      <textarea className="inp" rows={5} value={t} disabled={!boleh} onChange={(e) => setT(e.target.value)} placeholder="Belum ada deskripsi. Ketik manual atau hubungkan TP dengan asesmen." />
    </Modal>
  );
}

/* ============ Rekapitulasi ============ */
export function Rekap() {
  const { db, year, sem } = useApp();
  const [tab, setTab] = useState("rombel");
  const r = useRombel();
  const kkm = db.pengaturan.kkm, des = db.pengaturan.desimal;
  const siswa = siswaAktifRombel(db, r.rid);
  const mapels = db.mapel.filter((m) => m.aktif && m.rombelIds.includes(r.rid)).sort((a, b) => a.urutan - b.urutan);
  const matriks = () => siswa.map((s) => {
    const row: Baris = { NIS: s.nis, Nama: s.nama };
    let tot = 0, n = 0;
    mapels.forEach((m) => {
      if (!mapelSiswa(db, s, year).some((x) => x.id === m.id)) { row[m.kode] = ""; return; }
      const v = hitungNilai(db, year, sem, m.id, s.id).akhir;
      row[m.kode] = v ?? "";
      if (v !== null) { tot += v; n++; }
    });
    row["Rata-rata"] = n ? Math.round((tot / n) * 100) / 100 : "";
    return row;
  });
  const stat = mapels.map((m) => {
    const v = siswaMapelRombel(db, m, r.rid).map((s) => hitungNilai(db, year, sem, m.id, s.id).akhir).filter((x): x is number => x !== null);
    const total = siswaMapelRombel(db, m, r.rid).length;
    return { id: m.id, nama: m.nama, total, terisi: v.length, rata: v.length ? v.reduce((a, b) => a + b, 0) / v.length : null, min: v.length ? Math.min(...v) : null, maks: v.length ? Math.max(...v) : null, tuntas: v.filter((x) => x >= kkm).length };
  });
  return (
    <div>
      <PageHead judul="Rekapitulasi Nilai" desk={`Rekap nilai akhir per rombel dan per mata pelajaran — ${db.tahun.find((t) => t.id === year)?.nama} semester ${sem}.`}
        aksi={<Btn v="ghost" onClick={() => eksporXLSX(`rekap-${r.rombel?.nama}-${sem}`, { "Rekap Siswa": matriks(), "Statistik Mapel": stat.map((x) => ({ Mapel: x.nama, "Peserta didik": x.total, "Nilai terisi": x.terisi, "Rata-rata": x.rata === null ? "" : Math.round(x.rata * 100) / 100, Min: x.min ?? "", Maks: x.maks ?? "", [`Tuntas (≥${kkm})`]: x.tuntas })) })}>⬇ Ekspor Excel</Btn>} />
      <div className="mb-3 flex gap-3">{r.ui}</div>
      <Tabs aktif={tab} onChange={setTab} tabs={[{ id: "rombel", label: "Per Peserta Didik" }, { id: "mapel", label: "Per Mata Pelajaran" }]} />
      {tab === "rombel" ? (
        <Table ukuran={100} rows={siswa} cols={[
          { key: "nama", label: "Nama", render: (s) => <span className="whitespace-nowrap">{s.nama}</span> },
          ...mapels.map((m) => ({ key: m.id, label: m.kode, render: (s: typeof siswa[0]) => {
            if (!mapelSiswa(db, s, year).some((x) => x.id === m.id)) return <span className="text-slate-300">·</span>;
            const v = hitungNilai(db, year, sem, m.id, s.id).akhir; return <span className={v !== null && v < kkm ? "font-bold text-red-600" : ""}>{tampilNilai(v, des)}</span>;
          } })),
          { key: "avg", label: "Rata-rata", render: (s) => { const vs = mapelSiswa(db, s, year).map((m) => hitungNilai(db, year, sem, m.id, s.id).akhir).filter((x): x is number => x !== null); return <b>{vs.length ? tampilNilai(vs.reduce((a, b) => a + b, 0) / vs.length, 1) : "-"}</b>; } },
        ]} />
      ) : (
        <Table ukuran={100} rows={stat} cols={[
          { key: "nama", label: "Mata pelajaran" }, { key: "terisi", label: "Terisi", render: (x) => `${x.terisi}/${x.total}` },
          { key: "rata", label: "Rata-rata", render: (x) => tampilNilai(x.rata, 1) }, { key: "min", label: "Terendah", render: (x) => tampilNilai(x.min, des) }, { key: "maks", label: "Tertinggi", render: (x) => tampilNilai(x.maks, des) },
          { key: "t", label: `Tuntas (≥${kkm})`, render: (x) => (x.terisi ? `${x.tuntas} (${Math.round((x.tuntas / x.terisi) * 100)}%)` : "-") },
        ]} />
      )}
    </div>
  );
}
