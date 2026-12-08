import { useMemo, useState } from "react";
import { useApp } from "../store";
import { Badge, Btn, BukaFile, Card, Catatan, CrudPage, Modal, PageHead, Sel, Table, Tabs, opsi } from "../components/ui";
import { CP, Kelompok, Kokurikuler as KokT, Semester, SEMESTERS, TP, faseDari, k, uid } from "../types";
import { bacaTabel, eksporCSV } from "../lib/io";
import { buatStrukturMapelRombel, mapelDalamRombel, rombelNama, strukturMapelRombel, siswaAktifRombel } from "../lib/calc";

/* ============ Struktur Kurikulum ============ */
export function Struktur() {
  const { db, update, can, go, year, konfirm, simpanSekarang } = useApp();
  const [tab, setTab] = useState("struktur");
  const [rombelId, setRombelId] = useState(db.rombel[0]?.id ?? "");
  const [salinDari, setSalinDari] = useState("");
  const [seret, setSeret] = useState("");
  const [mp, setMp] = useState(db.mapel.find((m) => m.pilihan)?.id ?? "");
  const boleh = can("kurikulum");
  const pilihan = db.mapel.filter((m) => m.pilihan && db.rombel.some((r) => mapelDalamRombel(db, year, r.id).some((x) => x.id === m.id)));
  const mapelPil = db.mapel.find((m) => m.id === mp);

  return (
    <div>
      <PageHead judul="Struktur Kurikulum" desk="Struktur disusun berdasarkan KOSP sekolah. Seluruh kelompok dan mata pelajaran dapat diubah." />
      <Tabs aktif={tab} onChange={setTab} tabs={[{ id: "struktur", label: "Struktur per Kelas" }, { id: "fase", label: "Fase Pembelajaran" }, { id: "kelompok", label: "Kelompok Bawaan" }, { id: "mulok", label: "Muatan Lokal & Kekhasan" }, { id: "pilihan", label: "Mapel Pilihan" }]} />
      {tab === "struktur" && (
        <div>
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <Sel label="Rombongan belajar" value={rombelId} onChange={(v) => { setRombelId(v); setSalinDari(""); }} opsi={opsi(db.rombel, (r) => r.id, (r) => `${r.nama} · Kelas ${r.tingkat}`)} />
            <div className="min-w-56">
              <Sel label="Salin struktur dari rombel" value={salinDari} onChange={setSalinDari} semua="Pilih rombel sumber" opsi={opsi(db.rombel.filter((r) => r.id !== rombelId), (r) => r.id, (r) => r.nama)} />
            </div>
            <Btn v="ghost" disabled={!boleh || !rombelId || !salinDari} onClick={async () => {
              const sumber = strukturMapelRombel(db, year, salinDari);
              const mapelTujuan = new Set(db.mapel.filter((m) => m.aktif).map((m) => m.id));
              if (!(await konfirm(`Salin kelompok dan urutan dari ${rombelNama(db, salinDari)} ke ${rombelNama(db, rombelId)}? Mapel aktif dari struktur sumber akan disalin; sesuaikan kembali daftar mapel rombel tujuan.`))) return;
              update((d) => {
                const salinan = { id: `${year}|${rombelId}`, tahunId: year, rombelId, kelompok: sumber.kelompok.map((g) => ({ ...g, mapelIds: g.mapelIds.filter((id) => mapelTujuan.has(id)) })) };
                const i = d.strukturMapel.findIndex((x) => x.tahunId === year && x.rombelId === rombelId);
                if (i >= 0) d.strukturMapel[i] = salinan; else d.strukturMapel.push(salinan);
              }, { perm: "kurikulum", log: `Salin struktur mapel ${rombelNama(db, salinDari)} ke ${rombelNama(db, rombelId)}`, ok: "Struktur rombel berhasil disalin." });
            }}>Salin struktur</Btn>
          </div>
          {!rombelId ? <Catatan>Tambahkan rombel terlebih dahulu pada menu Data Master.</Catatan> : (() => {
            const st = strukturMapelRombel(db, year, rombelId);
            const mapelHistoris = new Set(st.kelompok.flatMap((g) => g.mapelIds));
            const daftarMapel = db.mapel.filter((m) => m.aktif || mapelHistoris.has(m.id));
            const mapelTerpasang = new Set(st.kelompok.flatMap((g) => g.mapelIds));
            const daftarTerpasang = daftarMapel.filter((m) => mapelTerpasang.has(m.id));
            const byId = new Map(daftarMapel.map((m) => [m.id, m]));
            const simpanStruktur = (aksi: (x: ReturnType<typeof strukturMapelRombel>) => void, log: string) => {
              const berhasil = update((d) => {
                let x = d.strukturMapel.find((z) => z.tahunId === year && z.rombelId === rombelId);
                if (!x) { x = buatStrukturMapelRombel(d, year, rombelId); d.strukturMapel.push(x); }
                aksi(x);
                x.kelompok.sort((a, b) => a.urutan - b.urutan).forEach((g, i) => { g.urutan = i + 1; g.mapelIds = [...new Set(g.mapelIds)].filter((id) => d.mapel.some((m) => m.id === id && m.aktif)); });
              }, { perm: "kurikulum", log: `${log} ? ${rombelNama(db, rombelId)}` });

              if (berhasil) {
                void simpanSekarang();
              }
            };
            const pindah = (mapelId: string, targetId: string, index?: number) => simpanStruktur((x) => {
              x.kelompok.forEach((g) => { g.mapelIds = g.mapelIds.filter((id) => id !== mapelId); });
              const target = x.kelompok.find((g) => g.id === targetId);
              if (target) target.mapelIds.splice(index ?? target.mapelIds.length, 0, mapelId);
            }, "Pindahkan mapel dalam struktur rombel");
            const keluarkan = (mapelId: string) => simpanStruktur((x) => {
              x.kelompok.forEach((g) => { g.mapelIds = g.mapelIds.filter((id) => id !== mapelId); });
            }, "Keluarkan mapel dari struktur rombel");
            return <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div><b className="text-navy-900">Struktur {rombelNama(db, rombelId)}</b><p className="text-xs text-slate-500">Tahun pelajaran {db.tahun.find((t) => t.id === year)?.nama ?? year} · {daftarTerpasang.length} mapel · {daftarTerpasang.filter((m) => !m.pilihan).reduce((n, m) => n + m.jam, 0)} JP wajib/minggu. Susunan ini tidak mengubah data penilaian.</p></div>
                <Btn disabled={!boleh} onClick={() => {
                  const nama = window.prompt("Nama kelompok mata pelajaran baru:");
                  if (!nama?.trim()) return;
                  simpanStruktur((x) => x.kelompok.push({ id: uid(), nama: nama.trim(), urutan: x.kelompok.length + 1, mapelIds: [] }), "Tambah kelompok mapel");
                }}>＋ Tambah kelompok</Btn>
              </div>
              {st.kelompok.map((g, gi) => {
                const items = g.mapelIds.map((id) => byId.get(id)).filter((m): m is NonNullable<typeof m> => !!m);
                return <Card key={g.id} className="mb-3" judul={`${gi + 1}. ${g.nama}`} aksi={<div className="flex flex-wrap gap-1">
                  <Btn v="ghost" sm disabled={!boleh || gi === 0} onClick={() => simpanStruktur((x) => { [x.kelompok[gi - 1], x.kelompok[gi]] = [x.kelompok[gi], x.kelompok[gi - 1]]; }, "Ubah urutan kelompok")} title="Naikkan kelompok">↑</Btn>
                  <Btn v="ghost" sm disabled={!boleh || gi === st.kelompok.length - 1} onClick={() => simpanStruktur((x) => { [x.kelompok[gi + 1], x.kelompok[gi]] = [x.kelompok[gi], x.kelompok[gi + 1]]; }, "Ubah urutan kelompok")} title="Turunkan kelompok">↓</Btn>
                  <Btn v="ghost" sm disabled={!boleh} onClick={() => { const nama = window.prompt("Ubah nama kelompok:", g.nama); if (nama?.trim()) simpanStruktur((x) => { const target = x.kelompok.find((z) => z.id === g.id); if (target) target.nama = nama.trim(); }, "Ubah nama kelompok"); }}>Ubah nama</Btn>
                  <Btn v="danger" sm disabled={!boleh || st.kelompok.length <= 1} onClick={async () => { if (!(await konfirm(`Hapus kelompok “${g.nama}”? Mapel di dalamnya akan dipindahkan ke kelompok pertama yang tersisa.` , { bahaya: true }))) return; simpanStruktur((x) => { const tujuan = x.kelompok.find((z) => z.id !== g.id); if (tujuan) tujuan.mapelIds.push(...g.mapelIds); x.kelompok = x.kelompok.filter((z) => z.id !== g.id); }, "Hapus kelompok mapel"); }}>Hapus</Btn>
                </div>}>
                  <div className="space-y-2 rounded-lg border border-dashed border-slate-300 p-2" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/mapel-id") || seret; if (id) { pindah(id, g.id); setSeret(""); } }}>
                    {items.length ? items.map((m, mi) => <div key={m.id} draggable={boleh} onDragStart={(e) => { setSeret(m.id); e.dataTransfer.setData("text/mapel-id", m.id); }} className="flex items-center justify-between gap-2 rounded-md bg-slate-50 px-3 py-2 text-sm" title="Seret ke kelompok lain untuk memindahkan">
                      <div className="min-w-0"><span className="mr-2 text-slate-400">⠿ {mi + 1}.</span><b>{m.nama}</b><span className="ml-2 text-xs text-slate-500">{m.kode} · {m.jam} JP</span></div>
                      <div className="flex shrink-0 gap-1"><Btn v="ghost" sm disabled={!boleh || mi === 0} onClick={() => simpanStruktur((x) => { const z = x.kelompok.find((q) => q.id === g.id)!; [z.mapelIds[mi - 1], z.mapelIds[mi]] = [z.mapelIds[mi], z.mapelIds[mi - 1]]; }, "Ubah urutan mapel dalam kelompok")}>↑</Btn><Btn v="ghost" sm disabled={!boleh || mi === items.length - 1} onClick={() => simpanStruktur((x) => { const z = x.kelompok.find((q) => q.id === g.id)!; [z.mapelIds[mi + 1], z.mapelIds[mi]] = [z.mapelIds[mi], z.mapelIds[mi + 1]]; }, "Ubah urutan mapel dalam kelompok")}>↓</Btn><Btn v="ghost" sm disabled={!boleh} onClick={() => keluarkan(m.id)}>Keluarkan</Btn></div>
                    </div>) : <p className="py-3 text-center text-xs text-slate-400">Seret mata pelajaran ke sini untuk menambahkannya ke kelompok ini.</p>}
                  </div>
                </Card>;
              })}
              <Card judul={`Mapel belum ditempatkan (${daftarMapel.filter((m) => !st.kelompok.some((g) => g.mapelIds.includes(m.id))).length})`}>
                <div className="flex flex-wrap gap-2">{daftarMapel.filter((m) => !st.kelompok.some((g) => g.mapelIds.includes(m.id))).map((m) => <span key={m.id} draggable={boleh} onDragStart={(e) => { setSeret(m.id); e.dataTransfer.setData("text/mapel-id", m.id); }} className="cursor-grab rounded-lg border bg-white px-3 py-2 text-sm">{m.nama} <span className="text-xs text-slate-400">{m.kode}</span></span>)}{!daftarMapel.some((m) => !st.kelompok.some((g) => g.mapelIds.includes(m.id))) && <p className="text-xs text-slate-400">Semua mapel sudah berada dalam kelompok.</p>}</div>
              </Card>
              {!boleh && <Catatan w="biru">Anda hanya dapat melihat struktur. Perubahan hanya dapat dilakukan Admin atau Waka Kurikulum.</Catatan>}
            </>;
          })()}
        </div>
      )}
      {tab === "fase" && (
        <Table rows={["E", "F"].map((f) => ({ id: f, fase: f }))} cols={[
          { key: "fase", label: "Fase", render: (r) => <b>Fase {r.fase}</b> },
          { key: "kelas", label: "Kelas", render: (r) => (r.fase === "E" ? "X" : "XI dan XII") },
          { key: "rombel", label: "Rombel", render: (r) => db.rombel.filter((x) => x.fase === r.fase).map((x) => x.nama).join(", ") || "-" },
          { key: "siswa", label: "Peserta didik aktif", render: (r) => db.siswa.filter((s) => s.status === "Aktif" && db.rombel.find((x) => x.id === s.rombelId)?.fase === r.fase).length },
          { key: "mapel", label: "Mata pelajaran", render: (r) => db.rombel.filter((rb) => rb.fase === r.fase).reduce((n, rb) => n + mapelDalamRombel(db, year, rb.id).length, 0) },
        ]} />
      )}
      {tab === "kelompok" && (
        <CrudPage<Kelompok>
          judul="Kelompok Mata Pelajaran" label="kelompok" rows={[...db.kelompok].sort((a, b) => a.urutan - b.urutan)} boleh={boleh} teks={(x) => x.nama}
          baru={() => ({ id: "", nama: "", urutan: db.kelompok.length + 1 })}
          fields={[{ key: "nama", label: "Nama kelompok", wajib: true }, { key: "urutan", label: "Urutan di rapor", type: "number", min: 1, wajib: true }]}
          cols={[{ key: "urutan", label: "Urutan" }, { key: "nama", label: "Kelompok" }, { key: "n", label: "Jumlah mapel", render: (x) => db.mapel.filter((m) => m.kelompok === x.id).length }]}
          onSave={(v, baru) => update((d) => { const x = { ...(v as Kelompok), urutan: Number(v.urutan) }; if (baru) d.kelompok.push({ ...x, id: uid() }); else d.kelompok = d.kelompok.map((y) => (y.id === x.id ? x : y)); }, { perm: "kurikulum", log: "Simpan kelompok mapel", ok: "Kelompok disimpan." })}
          onDelete={(x) => { if (db.mapel.some((m) => m.kelompok === x.id)) return update(() => "Kelompok masih dipakai mata pelajaran."); update((d) => { d.kelompok = d.kelompok.filter((y) => y.id !== x.id); }, { perm: "kurikulum", log: "Hapus kelompok", ok: "Kelompok dihapus." }); }}
        />
      )}
      {tab === "mulok" && (
        <div>
          <Catatan w="biru">Muatan lokal dan mata pelajaran kekhasan sekolah (mis. Tahfidz, Bahasa Arab) dikelola sebagai mata pelajaran pada kelompoknya masing-masing.</Catatan>
          <Table rows={db.mapel.filter((m) => /lokal|khas|islam/i.test(db.kelompok.find((x) => x.id === m.kelompok)?.nama ?? ""))} cols={[
            { key: "nama", label: "Mata pelajaran" }, { key: "kel", label: "Kelompok", render: (m) => db.kelompok.find((x) => x.id === m.kelompok)?.nama }, { key: "jam", label: "JP" },
            { key: "r", label: "Rombel", render: (m) => db.rombel.filter((r) => mapelDalamRombel(db, year, r.id).some((x) => x.id === m.id)).map((r) => r.nama).join(", ") },
          ]} kosong="Belum ada mata pelajaran muatan lokal/kekhasan." />
          <div className="mt-3"><Btn v="gold" onClick={() => go("m-mapel")}>Tambah/ubah di Data Mata Pelajaran →</Btn></div>
        </div>
      )}
      {tab === "pilihan" && (
        <div>
          {!pilihan.length ? <Catatan>Belum ada mata pelajaran bertanda “pilihan”. Tandai pada Data Mata Pelajaran.</Catatan> : (
            <>
              {!boleh && <Catatan w="biru">Hanya Admin dan Waka Kurikulum yang dapat mengatur peserta mata pelajaran pilihan.</Catatan>}
              <Sel label="Mata pelajaran pilihan" value={mp} onChange={setMp} opsi={opsi(pilihan, (m) => m.id, (m) => m.nama)} />
              {mapelPil && db.rombel.filter((r) => mapelDalamRombel(db, year, r.id).some((x) => x.id === mapelPil.id)).map((rb) => rb.id).map((rid) => (
                <Card key={rid} className="mt-3" judul={`Rombel ${rombelNama(db, rid)}`}>
                  <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                    {siswaAktifRombel(db, rid).map((s) => (
                      <label key={s.id} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" disabled={!boleh} checked={mapelPil.siswaIds.includes(s.id)} onChange={(e) => update((d) => { const m = d.mapel.find((x) => x.id === mapelPil.id)!; m.siswaIds = e.target.checked ? [...m.siswaIds, s.id] : m.siswaIds.filter((x) => x !== s.id); }, { perm: "kurikulum", log: `Peserta mapel pilihan ${mapelPil.nama}` })} /> {s.nama}
                      </label>
                    ))}
                  </div>
                </Card>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ============ CP / TP / ATP ============ */
export function CpTp({ mode }: { mode: "cp" | "tp" | "atp" }) {
  const { db, user, update, can, toast, konfirm, params } = useApp();
  const daftar = useMemo(() => db.mapel.filter((m) => user.role !== "guru" || Object.values(m.pengampu).includes(user.guruId ?? "-")), [db.mapel, user]);
  const [mid, setMid] = useState(daftar[0]?.id ?? "");
  const [fTingkat, setFT] = useState("");
  const [fSem, setFS] = useState("");
  const m = db.mapel.find((x) => x.id === mid);
  const boleh = !!m && can("tp", { mapelId: mid });
  const komps = db.komponen.filter((c) => c.mapelIds.length === 0 || c.mapelIds.includes(mid));
  const cps = db.cp.filter((c) => c.mapelId === mid);
  const tps = db.tp.filter((t) => t.mapelId === mid && (!fTingkat || t.tingkat === fTingkat) && (!fSem || t.semester === fSem));
  const [dup, setDup] = useState(false);

  const filterMapel = (
    <Sel label="Mata pelajaran" value={mid} onChange={setMid} opsi={opsi(daftar, (x) => x.id, (x) => x.nama)} className="min-w-64" />
  );
  if (!daftar.length) return <div><PageHead judul="CP / TP / ATP" /><Catatan>Anda belum menjadi pengampu mata pelajaran apa pun.</Catatan></div>;

  if (mode === "cp") {
    return (
      <CrudPage<CP>
        judul="Capaian Pembelajaran (CP)" desk="Masukkan CP sesuai dokumen kurikulum sekolah. Sistem tidak membuat CP otomatis." label="CP"
        rows={cps} boleh={boleh} teks={(c) => c.teks + c.elemen} filter={filterMapel} qAwal={params.q}
        baru={() => ({ id: "", mapelId: mid, fase: db.rombel.find((r) => mapelDalamRombel(db, db.aktif.tahunId, r.id).some((x) => x.id === mid))?.fase ?? "E", elemen: "", teks: "" })}
        fields={[
          { key: "fase", label: "Fase", type: "select", wajib: true, opsi: [{ value: "E", label: "Fase E (Kelas X)" }, { value: "F", label: "Fase F (Kelas XI–XII)" }] },
          { key: "elemen", label: "Elemen/Sub-elemen" }, { key: "teks", label: "Capaian Pembelajaran", type: "textarea", wajib: true },
        ]}
        cols={[{ key: "fase", label: "Fase" }, { key: "elemen", label: "Elemen" }, { key: "teks", label: "Capaian Pembelajaran" }]}
        onSave={(v, baru) => update((d) => { const x = { ...(v as CP), mapelId: mid }; if (baru) d.cp.push({ ...x, id: uid() }); else d.cp = d.cp.map((y) => (y.id === x.id ? x : y)); }, { perm: "tp", scope: { mapelId: mid }, log: "Simpan CP " + m?.nama, ok: "CP disimpan." })}
        onDelete={(c) => update((d) => { d.cp = d.cp.filter((y) => y.id !== c.id); d.tp.forEach((t) => { if (t.cpId === c.id) t.cpId = ""; }); }, { perm: "tp", scope: { mapelId: mid }, log: "Hapus CP", ok: "CP dihapus." })}
      />
    );
  }

  if (mode === "atp") {
    const kunci = (t: TP) => `${t.tingkat}-${t.semester}`;
    const grup = [...new Set(tps.map(kunci))].sort();
    const geser = (t: TP, dir: -1 | 1) => update((d) => {
      const list = d.tp.filter((x) => x.mapelId === mid && kunci(x) === kunci(t)).sort((a, b) => a.urutan - b.urutan);
      const i = list.findIndex((x) => x.id === t.id), j = i + dir;
      if (j < 0 || j >= list.length) return;
      [list[i], list[j]] = [list[j], list[i]];
      list.forEach((x, n) => { d.tp.find((y) => y.id === x.id)!.urutan = n + 1; });
    }, { perm: "tp", scope: { mapelId: mid }, log: "Ubah urutan ATP" });
    return (
      <div>
        <PageHead judul="Alur Tujuan Pembelajaran (ATP)" desk="Urutan TP per kelas dan semester. Gunakan tombol ▲▼ untuk mengatur alur pembelajaran." aksi={<Btn v="ghost" onClick={() => eksporCSV("atp-" + (m?.kode ?? ""), tps.sort((a, b) => a.urutan - b.urutan).map((t) => ({ Kelas: t.tingkat, Semester: t.semester, Urutan: t.urutan, Materi: t.materi, TP: t.teks, Alokasi: t.alokasi })))}>⬇ Ekspor ATP</Btn>} />
        <div className="mb-3 flex gap-3">{filterMapel}</div>
        {!boleh && <Catatan w="biru">Anda hanya dapat melihat ATP mata pelajaran ini.</Catatan>}
        {grup.map((g) => (
          <Card key={g} className="mb-3" judul={`Kelas ${g.split("-")[0]} · Semester ${g.split("-")[1]}`}>
            <Table ukuran={100} rows={tps.filter((t) => kunci(t) === g).sort((a, b) => a.urutan - b.urutan)} cols={[
              { key: "urutan", label: "Urutan" }, { key: "materi", label: "Materi" }, { key: "teks", label: "Tujuan Pembelajaran" }, { key: "alokasi", label: "Alokasi waktu" },
              { key: "a", label: "Atur", cls: "no-print", render: (t) => boleh && <div className="flex gap-1"><Btn v="ghost" sm onClick={() => geser(t, -1)}>▲</Btn><Btn v="ghost" sm onClick={() => geser(t, 1)}>▼</Btn></div> },
            ]} />
          </Card>
        ))}
        {!grup.length && <Catatan>Belum ada TP. Tambahkan pada menu Tujuan Pembelajaran (TP).</Catatan>}
      </div>
    );
  }

  const impor = async (f: File) => {
    try {
      const data = await bacaTabel(f);
      const baru: TP[] = [];
      let tolak = 0;
      data.forEach((r) => {
        const g = (x: string) => String(r[x] ?? "").trim();
        const tingkat = g("tingkat").toUpperCase(), sem = g("semester");
        const semOk = SEMESTERS.find((s) => s.toLowerCase() === sem.toLowerCase());
        if (!["X", "XI", "XII"].includes(tingkat) || !semOk || !g("tp")) { tolak++; return; }
        baru.push({ id: uid(), mapelId: mid, tingkat, fase: faseDari(tingkat), semester: semOk, cpId: "", materi: g("materi"), teks: g("tp"), indikator: g("indikator"), kompetensi: g("kompetensi"), urutan: 0, alokasi: g("alokasi"), komponenIds: [] });
      });
      if (!baru.length) return toast("Tidak ada baris valid. Kolom wajib: Tingkat, Semester, TP.", "err");
      if (await konfirm(`Impor ${baru.length} TP ke ${m?.nama}? (${tolak} baris ditolak)`))
        update((d) => { baru.forEach((t) => { t.urutan = d.tp.filter((x) => x.mapelId === mid && x.tingkat === t.tingkat && x.semester === t.semester).length + 1; d.tp.push(t); }); }, { perm: "tp", scope: { mapelId: mid }, log: `Impor ${baru.length} TP`, ok: `${baru.length} TP diimpor.` });
    } catch { toast("File tidak dapat dibaca.", "err"); }
  };

  return (
    <>
      <CrudPage<TP>
        judul="Tujuan Pembelajaran (TP)" desk="Masukkan beberapa TP per mata pelajaran. Kaitkan TP dengan komponen asesmen agar deskripsi rapor dapat dibuat dari nilai yang sebenarnya." label="TP"
        rows={tps.sort((a, b) => a.tingkat.localeCompare(b.tingkat) || a.semester.localeCompare(b.semester) || a.materi.localeCompare(b.materi) || a.urutan - b.urutan)}
        boleh={boleh} teks={(t) => t.teks + t.materi} qAwal={params.q} namaEkspor={"tp-" + (m?.kode ?? "")} lebar="max-w-3xl"
        ekspor={(rs) => rs.map((t) => ({ Tingkat: t.tingkat, Semester: t.semester, Materi: t.materi, TP: t.teks, Indikator: t.indikator, Kompetensi: t.kompetensi, Alokasi: t.alokasi, Asesmen: t.komponenIds.map((i) => db.komponen.find((c) => c.id === i)?.nama).join("; ") }))}
        filter={<>{filterMapel}<Sel label="Kelas" value={fTingkat} onChange={setFT} semua="Semua" opsi={["X", "XI", "XII"].map((x) => ({ value: x, label: x }))} /><Sel label="Semester" value={fSem} onChange={setFS} semua="Semua" opsi={SEMESTERS.map((x) => ({ value: x, label: x }))} /></>}
        baru={() => ({ id: "", mapelId: mid, tingkat: fTingkat || "X", fase: "", semester: (fSem || db.aktif.semester) as Semester, cpId: "", materi: "", teks: "", indikator: "", kompetensi: "", urutan: db.tp.filter((x) => x.mapelId === mid).length + 1, alokasi: "", komponenIds: [] })}
        fields={[
          { key: "tingkat", label: "Kelas", type: "select", wajib: true, opsi: ["X", "XI", "XII"].map((x) => ({ value: x, label: `Kelas ${x} (Fase ${faseDari(x)})` })) },
          { key: "semester", label: "Semester", type: "select", wajib: true, opsi: SEMESTERS.map((x) => ({ value: x, label: x })) },
          { key: "cpId", label: "Terkait CP", type: "select", opsi: opsi(cps, (c) => c.id, (c) => (c.elemen || "CP") + ": " + c.teks.slice(0, 60)) },
          { key: "materi", label: "Materi pembelajaran (pengelompokan TP)" },
          { key: "teks", label: "Tujuan Pembelajaran (mis. “menjelaskan konsep …”)", type: "textarea", wajib: true, hint: "Tulis dalam bentuk frasa kompetensi; kata “peserta didik mampu” akan dihilangkan otomatis pada deskripsi." },
          { key: "indikator", label: "Indikator ketercapaian", type: "textarea" }, { key: "kompetensi", label: "Kompetensi yang diharapkan", type: "textarea" },
          { key: "alokasi", label: "Alokasi waktu (mis. 8 JP)" }, { key: "urutan", label: "Urutan dalam ATP", type: "number", min: 1 },
          { key: "komponenIds", label: "Dikaitkan dengan asesmen (komponen penilaian)", type: "multi", opsi: opsi(komps, (c) => c.id, (c) => c.nama) },
        ]}
        cols={[
          { key: "tingkat", label: "Kelas" }, { key: "semester", label: "Smt" }, { key: "materi", label: "Materi" }, { key: "teks", label: "Tujuan Pembelajaran" },
          { key: "as", label: "Asesmen terkait", render: (t) => (t.komponenIds.length ? t.komponenIds.map((i) => db.komponen.find((c) => c.id === i)?.nama).filter(Boolean).join(", ") : <Badge w="kuning">Belum dikaitkan</Badge>) },
        ]}
        aksi={boleh && <>
          <BukaFile label="⬆ Impor TP" accept=".xlsx,.xls,.csv" onFile={impor} />
          <Btn v="ghost" onClick={() => eksporCSV("template-impor-tp", [{ Tingkat: "X", Semester: "Ganjil", Materi: "", TP: "", Indikator: "", Kompetensi: "", Alokasi: "8 JP" }])}>📄 Template</Btn>
          <Btn v="soft" onClick={() => setDup(true)}>⧉ Duplikasi semester</Btn>
        </>}
        onSave={(v, baru) => update((d) => { const x = { ...(v as TP), mapelId: mid, fase: faseDari(v.tingkat), urutan: Number(v.urutan) || 1 }; if (baru) d.tp.push({ ...x, id: uid() }); else d.tp = d.tp.map((y) => (y.id === x.id ? x : y)); }, { perm: "tp", scope: { mapelId: mid }, log: "Simpan TP " + m?.nama, ok: "TP disimpan." })}
        onDelete={(t) => update((d) => { d.tp = d.tp.filter((y) => y.id !== t.id); }, { perm: "tp", scope: { mapelId: mid }, log: "Hapus TP", ok: "TP dihapus." })}
      />
      {dup && <DuplikasiTP mid={mid} onClose={() => setDup(false)} />}
    </>
  );
}

function DuplikasiTP({ mid, onClose }: { mid: string; onClose: () => void }) {
  const { db, update, konfirm } = useApp();
  const [dari, setDari] = useState<Semester>("Ganjil");
  const [ke, setKe] = useState<Semester>("Genap");
  const [tk, setTk] = useState("");
  const src = db.tp.filter((t) => t.mapelId === mid && t.semester === dari && (!tk || t.tingkat === tk));
  return (
    <Modal judul="Duplikasi TP antarsemester" onClose={onClose} lebar="max-w-md" footer={<><Btn v="ghost" onClick={onClose}>Batal</Btn><Btn disabled={!src.length || dari === ke} onClick={async () => {
      if (!(await konfirm(`Salin ${src.length} TP dari semester ${dari} ke ${ke}? Kaitan asesmen tidak ikut disalin.`))) return;
      update((d) => { src.forEach((t) => d.tp.push({ ...t, id: uid(), semester: ke, komponenIds: [], urutan: d.tp.filter((x) => x.mapelId === mid && x.tingkat === t.tingkat && x.semester === ke).length + 1 })); }, { perm: "tp", scope: { mapelId: mid }, log: `Duplikasi TP ${dari}→${ke}`, ok: "TP berhasil diduplikasi." });
      onClose();
    }}>Duplikasi {src.length} TP</Btn></>}>
      <div className="flex flex-wrap gap-3">
        <Sel label="Dari semester" value={dari} onChange={(v) => setDari(v as Semester)} opsi={SEMESTERS.map((x) => ({ value: x, label: x }))} />
        <Sel label="Ke semester" value={ke} onChange={(v) => setKe(v as Semester)} opsi={SEMESTERS.map((x) => ({ value: x, label: x }))} />
        <Sel label="Kelas" value={tk} onChange={setTk} semua="Semua" opsi={["X", "XI", "XII"].map((x) => ({ value: x, label: x }))} />
      </div>
    </Modal>
  );
}

/* ============ Kokurikuler ============ */
const PRED_KOK = ["Perlu Bimbingan", "Berkembang", "Berkembang Sesuai Harapan", "Sangat Berkembang"];
export function Kokurikuler() {
  const { db, update, can, year, sem, params } = useApp();
  const [lihat, setLihat] = useState<KokT | null>(null);
  const boleh = can("kurikulum");
  return (
    <>
      <CrudPage<KokT>
        judul="Kegiatan Kokurikuler" desk="Format fleksibel mengikuti kebijakan kokurikuler sekolah. Data tersimpan per tahun pelajaran dan semester terpilih." label="kegiatan"
        rows={db.kokurikuler.filter((x) => x.tahunId === year && x.semester === sem)} boleh={boleh} teks={(x) => x.nama + x.tema} qAwal={params.q}
        baru={() => ({ id: "", nama: "", tema: "", tujuan: "", dimensi: "", deskripsi: "", pembimbing: "", rombelIds: [], tahunId: year, semester: sem })}
        fields={[
          { key: "nama", label: "Nama kegiatan", wajib: true }, { key: "tema", label: "Tema kegiatan" }, { key: "tujuan", label: "Tujuan kegiatan", type: "textarea" },
          { key: "dimensi", label: "Dimensi/karakter yang dikembangkan", hint: "Pisahkan dengan titik koma" }, { key: "pembimbing", label: "Guru/pembimbing" },
          { key: "deskripsi", label: "Deskripsi kegiatan", type: "textarea" }, { key: "rombelIds", label: "Rombel peserta", type: "multi", wajib: true, opsi: opsi(db.rombel, (r) => r.id, (r) => r.nama) },
        ]}
        cols={[{ key: "nama", label: "Kegiatan" }, { key: "tema", label: "Tema" }, { key: "dimensi", label: "Dimensi" }, { key: "pembimbing", label: "Pembimbing" }, { key: "r", label: "Rombel", render: (x) => x.rombelIds.map((r) => rombelNama(db, r)).join(", ") }]}
        aksiBaris={(x) => <Btn v="gold" sm onClick={() => setLihat(x)}>Perkembangan</Btn>}
        onSave={(v, baru) => update((d) => { const x = { ...(v as KokT), tahunId: year, semester: sem }; if (baru) d.kokurikuler.push({ ...x, id: uid() }); else d.kokurikuler = d.kokurikuler.map((y) => (y.id === x.id ? x : y)); }, { perm: "kurikulum", log: "Simpan kegiatan kokurikuler", ok: "Kegiatan disimpan." })}
        onDelete={(x) => update((d) => { d.kokurikuler = d.kokurikuler.filter((y) => y.id !== x.id); Object.keys(d.kokNilai).forEach((key) => key.startsWith(x.id + "|") && delete d.kokNilai[key]); }, { perm: "kurikulum", log: "Hapus kokurikuler", ok: "Kegiatan dihapus." })}
      />
      {lihat && (
        <Modal judul={`Perkembangan peserta didik — ${lihat.nama}`} onClose={() => setLihat(null)} lebar="max-w-4xl">
          <p className="mb-2 text-xs text-slate-500">Diisi oleh wali kelas rombel masing-masing (atau Admin). Predikat dan catatan tersimpan otomatis.</p>
          {lihat.rombelIds.map((rid) => (
            <div key={rid} className="mb-4">
              <h4 className="mb-1 font-semibold text-navy-900">{rombelNama(db, rid)}</h4>
              <Table ukuran={100} rows={siswaAktifRombel(db, rid)} cols={[
                { key: "nama", label: "Nama" },
                { key: "p", label: "Predikat", render: (s) => (
                  <select className="inp" value={db.kokNilai[k(lihat.id, s.id)]?.predikat ?? ""} onChange={(e) => update((d) => { d.kokNilai[k(lihat.id, s.id)] = { predikat: e.target.value, catatan: d.kokNilai[k(lihat.id, s.id)]?.catatan ?? "" }; }, { perm: "wali", scope: { rombelId: rid }, log: "Isi perkembangan kokurikuler" })}>
                    <option value="">—</option>{PRED_KOK.map((p) => <option key={p}>{p}</option>)}
                  </select>) },
                { key: "c", label: "Catatan guru/pembimbing", render: (s) => (
                  <input className="inp" defaultValue={db.kokNilai[k(lihat.id, s.id)]?.catatan ?? ""} onBlur={(e) => e.target.value !== (db.kokNilai[k(lihat.id, s.id)]?.catatan ?? "") && update((d) => { d.kokNilai[k(lihat.id, s.id)] = { predikat: d.kokNilai[k(lihat.id, s.id)]?.predikat ?? "", catatan: e.target.value }; }, { perm: "wali", scope: { rombelId: rid }, log: "Isi catatan kokurikuler" })} />) },
              ]} />
            </div>
          ))}
        </Modal>
      )}
    </>
  );
}
