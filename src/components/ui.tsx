import { ReactNode, useMemo, useState } from "react";
import { useApp } from "../store";
import { eksporCSV, Baris } from "../lib/io";

type Varian = "navy" | "gold" | "green" | "ghost" | "danger" | "soft";
const VAR: Record<Varian, string> = {
  navy: "bg-navy-800 text-white hover:bg-navy-900",
  gold: "bg-gold text-navy-950 hover:bg-gold-dark hover:text-white",
  green: "bg-emerald-600 text-white hover:bg-emerald-700",
  ghost: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50",
  danger: "bg-red-600 text-white hover:bg-red-700",
  soft: "bg-navy-100 text-navy-800 hover:bg-navy-100/70",
};
export function Btn({ v = "navy", sm, className = "", ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { v?: Varian; sm?: boolean }) {
  return (
    <button
      type="button"
      {...p}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 ${sm ? "px-2.5 py-1 text-xs" : "px-3.5 py-2 text-sm"} ${VAR[v]} ${className}`}
    />
  );
}

export function Modal({ judul, onClose, children, footer, lebar = "max-w-2xl" }: { judul: string; onClose: () => void; children: ReactNode; footer?: ReactNode; lebar?: string }) {
  return (
    <div className="no-print fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4" role="dialog">
      <div className={`my-6 w-full ${lebar} animate-[pop_.2s_ease-out] rounded-xl bg-white shadow-2xl`}>
        <div className="flex items-center justify-between rounded-t-xl bg-navy-900 px-5 py-3 text-white">
          <h3 className="font-semibold">{judul}</h3>
          <button onClick={onClose} aria-label="Tutup" className="rounded px-2 text-xl leading-none hover:bg-white/10">×</button>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 rounded-b-xl border-t bg-slate-50 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export const PageHead = ({ judul, desk, aksi }: { judul: string; desk?: string; aksi?: ReactNode }) => (
  <div className="no-print mb-5 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-xl font-extrabold text-navy-900 sm:text-2xl">{judul}</h1>
      {desk && <p className="mt-0.5 max-w-3xl text-sm text-slate-500">{desk}</p>}
    </div>
    <div className="flex flex-wrap gap-2">{aksi}</div>
  </div>
);
export const Card = ({ children, className = "", judul, aksi }: { children: ReactNode; className?: string; judul?: string; aksi?: ReactNode }) => (
  <div className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
    {(judul || aksi) && (
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-bold text-navy-900">{judul}</h2>{aksi}
      </div>
    )}
    {children}
  </div>
);
export const Stat = ({ ikon, label, nilai, sub, warna = "bg-navy-800" }: { ikon: string; label: string; nilai: ReactNode; sub?: string; warna?: string }) => (
  <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl text-white ${warna}`}>{ikon}</div>
    <div className="min-w-0">
      <div className="text-2xl font-extrabold text-navy-900">{nilai}</div>
      <div className="truncate text-sm text-slate-500">{label}</div>
      {sub && <div className="truncate text-xs text-slate-400">{sub}</div>}
    </div>
  </div>
);
const WARNA: Record<string, string> = {
  hijau: "bg-emerald-100 text-emerald-800", merah: "bg-red-100 text-red-700", kuning: "bg-amber-100 text-amber-800", biru: "bg-sky-100 text-sky-800", abu: "bg-slate-100 text-slate-600",
};
export const Badge = ({ w = "abu", children }: { w?: keyof typeof WARNA; children: ReactNode }) => (
  <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${WARNA[w]}`}>{children}</span>
);
export const Catatan = ({ children, w = "kuning" }: { children: ReactNode; w?: "kuning" | "biru" | "merah" }) => (
  <div className={`no-print mb-4 rounded-lg border p-3 text-sm ${w === "kuning" ? "border-amber-200 bg-amber-50 text-amber-900" : w === "merah" ? "border-red-200 bg-red-50 text-red-800" : "border-sky-200 bg-sky-50 text-sky-900"}`}>{children}</div>
);

export function Sel({ label, value, onChange, opsi, semua, className = "" }: { label?: string; value: string; onChange: (v: string) => void; opsi: { value: string; label: string }[]; semua?: string; className?: string }) {
  return (
    <label className={`block text-xs font-medium text-slate-500 ${className}`}>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} className="inp mt-0.5 min-w-32">
        {semua !== undefined && <option value="">{semua}</option>}
        {opsi.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
export const Tabs = ({ tabs, aktif, onChange }: { tabs: { id: string; label: string }[]; aktif: string; onChange: (id: string) => void }) => (
  <div className="no-print mb-4 flex flex-wrap gap-1 border-b border-slate-200">
    {tabs.map((t) => (
      <button key={t.id} onClick={() => onChange(t.id)} className={`-mb-px rounded-t-lg border border-b-0 px-4 py-2 text-sm font-medium ${aktif === t.id ? "border-slate-200 bg-white text-navy-900" : "border-transparent text-slate-500 hover:text-navy-800"}`}>{t.label}</button>
    ))}
  </div>
);

/* ---------- Formulir ---------- */
export interface Field {
  key: string; label: string; type?: "text" | "number" | "date" | "select" | "textarea" | "checkbox" | "multi" | "password" | "info";
  opsi?: { value: string; label: string }[]; wajib?: boolean; hint?: string; full?: boolean; readOnly?: boolean; min?: number; max?: number;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Vals = Record<string, any>;

export function FormFields({ fields, v, set }: { fields: Field[]; v: Vals; set: (k: string, val: unknown) => void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map((f) => {
        const t = f.type ?? "text";
        const cls = f.full || t === "textarea" || t === "multi" || t === "info" ? "sm:col-span-2" : "";
        return (
          <div key={f.key} className={cls}>
            <label className="mb-0.5 block text-sm font-medium text-slate-700">
              {f.label} {f.wajib && <span className="text-red-500">*</span>}
            </label>
            {t === "textarea" ? (
              <textarea rows={3} className="inp" value={v[f.key] ?? ""} disabled={f.readOnly} onChange={(e) => set(f.key, e.target.value)} />
            ) : t === "select" ? (
              <select className="inp" value={v[f.key] ?? ""} disabled={f.readOnly} onChange={(e) => set(f.key, e.target.value)}>
                <option value="">— pilih —</option>
                {f.opsi?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            ) : t === "checkbox" ? (
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!v[f.key]} onChange={(e) => set(f.key, e.target.checked)} /> Ya</label>
            ) : t === "multi" ? (
              <div className="flex max-h-32 flex-wrap gap-x-4 gap-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2">
                {f.opsi?.map((o) => {
                  const arr: string[] = v[f.key] ?? [];
                  return (
                    <label key={o.value} className="flex items-center gap-1.5 text-sm">
                      <input type="checkbox" checked={arr.includes(o.value)} onChange={(e) => set(f.key, e.target.checked ? [...arr, o.value] : arr.filter((x) => x !== o.value))} />
                      {o.label}
                    </label>
                  );
                })}
                {!f.opsi?.length && <span className="text-xs text-slate-400">Belum ada pilihan.</span>}
              </div>
            ) : t === "info" ? (
              <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">{String(v[f.key] ?? "-")}</div>
            ) : (
              <input type={t} className="inp" value={v[f.key] ?? ""} min={f.min} max={f.max} disabled={f.readOnly} onChange={(e) => set(f.key, t === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)} />
            )}
            {f.hint && <p className="mt-0.5 text-xs text-slate-400">{f.hint}</p>}
          </div>
        );
      })}
    </div>
  );
}

export function FormModal({ judul, fields, awal, onSave, onClose, lebar }: { judul: string; fields: Field[]; awal: Vals; onSave: (v: Vals) => string | boolean | void; onClose: () => void; lebar?: string }) {
  const [v, setV] = useState<Vals>(awal);
  const [err, setErr] = useState("");
  const submit = () => {
    for (const f of fields) {
      const val = v[f.key];
      if (f.wajib && (val === undefined || val === "" || (Array.isArray(val) && !val.length))) return setErr(`${f.label} wajib diisi.`);
      if (f.type === "number" && val !== "" && val !== undefined) {
        if (f.min !== undefined && val < f.min) return setErr(`${f.label} minimal ${f.min}.`);
        if (f.max !== undefined && val > f.max) return setErr(`${f.label} maksimal ${f.max}.`);
      }
    }
    const r = onSave(v);
    if (typeof r === "string") return setErr(r);
    if (r === false) return;
    onClose();
  };
  return (
    <Modal judul={judul} onClose={onClose} lebar={lebar} footer={<><Btn v="ghost" onClick={onClose}>Batal</Btn><Btn onClick={submit}>Simpan</Btn></>}>
      {err && <div className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{err}</div>}
      <FormFields fields={fields} v={v} set={(key, val) => { setV((p) => ({ ...p, [key]: val })); setErr(""); }} />
    </Modal>
  );
}

/* ---------- Tabel ---------- */
export interface Col<T> { key: string; label: string; render?: (r: T) => ReactNode; sort?: (r: T) => string | number; cls?: string }
export function Table<T extends { id?: string }>({ cols, rows, kosong = "Belum ada data.", ukuran = 25 }: { cols: Col<T>[]; rows: T[]; kosong?: string; ukuran?: number }) {
  const [urut, setUrut] = useState<{ k: string; asc: boolean } | null>(null);
  const [hal, setHal] = useState(0);
  const data = useMemo(() => {
    if (!urut) return rows;
    const c = cols.find((x) => x.key === urut.k);
    if (!c) return rows;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const val = (r: T) => (c.sort ? c.sort(r) : ((r as any)[c.key] ?? ""));
    return [...rows].sort((a, b) => {
      const x = val(a), y = val(b);
      const d = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "id", { numeric: true });
      return urut.asc ? d : -d;
    });
  }, [rows, urut, cols]);
  const maks = Math.max(0, Math.ceil(data.length / ukuran) - 1);
  const h = Math.min(hal, maks);
  const tampil = data.slice(h * ukuran, h * ukuran + ukuran);
  return (
    <div>
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="tbl">
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c.key} className={`cursor-pointer select-none ${c.cls ?? ""}`} onClick={() => setUrut((p) => ({ k: c.key, asc: p?.k === c.key ? !p.asc : true }))}>
                  {c.label} {urut?.k === c.key ? (urut.asc ? "▲" : "▼") : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tampil.map((r, i) => (
              <tr key={r.id ?? i}>{cols.map((c) => <td key={c.key} className={c.cls}>{c.render ? c.render(r) : // eslint-disable-next-line @typescript-eslint/no-explicit-any
                String((r as any)[c.key] ?? "")}</td>)}</tr>
            ))}
            {!tampil.length && <tr><td colSpan={cols.length} className="py-8 text-center text-slate-400">{kosong}</td></tr>}
          </tbody>
        </table>
      </div>
      {data.length > ukuran && (
        <div className="no-print mt-2 flex items-center justify-between text-sm text-slate-500">
          <span>{data.length} data · halaman {h + 1}/{maks + 1}</span>
          <div className="flex gap-1">
            <Btn v="ghost" sm disabled={h === 0} onClick={() => setHal(h - 1)}>‹ Sebelumnya</Btn>
            <Btn v="ghost" sm disabled={h >= maks} onClick={() => setHal(h + 1)}>Berikutnya ›</Btn>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Halaman CRUD generik ---------- */
export interface CrudProps<T extends { id: string }> {
  judul: string; desk?: string; rows: T[]; cols: Col<T>[]; fields: Field[]; baru: () => Vals;
  onSave: (v: Vals, baru: boolean) => string | boolean | void; onDelete?: (r: T) => void; boleh: boolean; teks: (r: T) => string;
  aksi?: ReactNode; aksiBaris?: (r: T) => ReactNode; ekspor?: (rows: T[]) => Baris[]; namaEkspor?: string; filter?: ReactNode; label?: string; lebar?: string;
  toFormVals?: (r: T) => Vals; catatan?: ReactNode; qAwal?: string;
}
export function CrudPage<T extends { id: string }>(p: CrudProps<T>) {
  const { konfirm } = useApp();
  const [q, setQ] = useState(p.qAwal ?? "");
  const [edit, setEdit] = useState<{ v: Vals; baru: boolean } | null>(null);
  const rows = useMemo(() => (q.trim() ? p.rows.filter((r) => p.teks(r).toLowerCase().includes(q.trim().toLowerCase())) : p.rows), [p.rows, q, p]);
  const cols: Col<T>[] = [
    ...p.cols,
    {
      key: "_aksi", label: "Aksi", cls: "no-print whitespace-nowrap", render: (r) => (
        <div className="flex gap-1">
          {p.aksiBaris?.(r)}
          {p.boleh && <Btn v="soft" sm onClick={() => setEdit({ v: p.toFormVals ? p.toFormVals(r) : { ...r }, baru: false })}>Ubah</Btn>}
          {p.boleh && p.onDelete && (
            <Btn v="danger" sm onClick={async () => { if (await konfirm(`Hapus ${p.label ?? "data"} "${p.teks(r)}"? Tindakan ini tidak dapat dibatalkan.`, { judul: "Hapus data", yaLabel: "Hapus", bahaya: true })) p.onDelete!(r); }}>Hapus</Btn>
          )}
        </div>
      ),
    },
  ];
  return (
    <div>
      <PageHead
        judul={p.judul} desk={p.desk}
        aksi={<>
          {p.ekspor && <Btn v="ghost" onClick={() => eksporCSV(p.namaEkspor ?? "data", p.ekspor!(rows))}>⬇ Ekspor CSV</Btn>}
          {p.aksi}
          {p.boleh && <Btn v="gold" onClick={() => setEdit({ v: p.baru(), baru: true })}>＋ Tambah</Btn>}
        </>}
      />
      {p.catatan}
      {!p.boleh && <Catatan w="biru">Anda hanya dapat melihat data ini (hak akses baca).</Catatan>}
      <div className="no-print mb-3 flex flex-wrap items-end gap-3">
        <input className="inp max-w-xs" placeholder="🔍 Cari…" value={q} onChange={(e) => setQ(e.target.value)} />
        {p.filter}
        <span className="text-xs text-slate-400">{rows.length} data</span>
      </div>
      <Table cols={cols} rows={rows} />
      {edit && (
        <FormModal judul={(edit.baru ? "Tambah " : "Ubah ") + (p.label ?? p.judul)} fields={p.fields} awal={edit.v} lebar={p.lebar} onClose={() => setEdit(null)} onSave={(v) => p.onSave(v, edit.baru)} />
      )}
    </div>
  );
}

export const opsi = <T,>(arr: T[], v: (x: T) => string, l: (x: T) => string) => arr.map((x) => ({ value: v(x), label: l(x) }));

export function BukaFile({ label, accept, onFile, v = "ghost", disabled }: { label: string; accept: string; onFile: (f: File) => void; v?: Varian; disabled?: boolean }) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition ${VAR[v]} ${disabled ? "pointer-events-none opacity-50" : ""}`}>
      {label}
      <input type="file" accept={accept} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
    </label>
  );
}
