import { useEffect, useMemo, useState } from "react";
import { useApp } from "../store";
import { Sel, opsi } from "./ui";
import { Mapel, Rombel } from "../types";

// Pilihan rombel; bawaan: rombel yang diwalikan/diajar oleh guru yang masuk.
export function useRombel() {
  const { db, user } = useApp();
  const [rid, setRid] = useState(() => {
    if (user.role === "guru") {
      const w = db.rombel.find((r) => r.waliId === user.guruId);
      if (w) return w.id;
      const a = db.rombel.find((r) => db.mapel.some((m) => m.pengampu[r.id] === user.guruId));
      if (a) return a.id;
    }
    return db.rombel[0]?.id ?? "";
  });
  const rombel: Rombel | undefined = db.rombel.find((r) => r.id === rid);
  const ui = <Sel label="Rombel" value={rid} onChange={setRid} opsi={opsi(db.rombel, (r) => r.id, (r) => r.nama)} />;
  return { rid, setRid, rombel, ui };
}

export function useRM() {
  const { db, user } = useApp();
  const r = useRombel();
  const daftar: Mapel[] = useMemo(
    () => db.mapel.filter((m) => m.aktif && m.rombelIds.includes(r.rid)).sort((a, b) => a.urutan - b.urutan),
    [db.mapel, r.rid]
  );
  const [mid, setMid] = useState("");
  useEffect(() => {
    if (daftar.some((m) => m.id === mid)) return;
    const own = user.role === "guru" ? daftar.find((m) => m.pengampu[r.rid] === user.guruId) : undefined;
    setMid((own ?? daftar[0])?.id ?? "");
  }, [daftar, mid, r.rid, user]);
  const mapel = daftar.find((m) => m.id === mid);
  const ui = (
    <>
      {r.ui}
      <Sel label="Mata pelajaran" value={mid} onChange={setMid} className="min-w-64" opsi={opsi(daftar, (m) => m.id, (m) => m.nama)} />
    </>
  );
  return { ...r, mid, mapel, daftar, ui };
}
