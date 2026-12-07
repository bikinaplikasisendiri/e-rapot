import * as XLSX from "xlsx";

export function unduh(nama: string, isi: BlobPart, tipe: string) {
  const blob = new Blob([isi], { type: tipe });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = nama;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export type Baris = Record<string, string | number>;

export function eksporCSV(nama: string, rows: Baris[]) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = "\uFEFF" + XLSX.utils.sheet_to_csv(ws);
  unduh(nama.endsWith(".csv") ? nama : nama + ".csv", csv, "text/csv;charset=utf-8");
}
export function eksporXLSX(nama: string, sheets: Record<string, Baris[]>) {
  const wb = XLSX.utils.book_new();
  for (const [n, rows] of Object.entries(sheets)) XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.length ? rows : [{}]), n.slice(0, 31));
  const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  unduh(nama.endsWith(".xlsx") ? nama : nama + ".xlsx", out, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}

export async function bacaTabel(file: File): Promise<Baris[]> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array", raw: false, cellDates: false });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: "", raw: false });
  return rows.map((r) => {
    const o: Baris = {};
    for (const [key, v] of Object.entries(r)) o[key.trim().toLowerCase()] = typeof v === "number" ? v : String(v ?? "").trim();
    return o;
  });
}

export const bacaTeks = (f: File) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result));
  r.onerror = () => rej(r.error);
  r.readAsText(f);
});
export const bacaDataURL = (f: File) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result));
  r.onerror = () => rej(r.error);
  r.readAsDataURL(f);
});

// Normalisasi tanggal dari berbagai format (yyyy-mm-dd, dd/mm/yyyy, dd-mm-yyyy)
export function normTanggal(v: string | number | undefined): string {
  const s = String(v ?? "").trim();
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  const m2 = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2})$/);
  if (m2) return `20${m2[3]}-${m2[1].padStart(2, "0")}-${m2[2].padStart(2, "0")}`;
  return s;
}
