import type { LucideIcon } from "lucide-react";
import { fmtEURFull } from "../lib/format.ts";
import { istUnveraendert } from "../lib/vergleich.ts";
import Avatar from "./Avatar.tsx";
import Geldbetrag from "./Geldbetrag.tsx";

// Karte für ein Konto (bzw. das Depot in der Übersicht): Name mit Symbol, Wert und Veränderung zum
// Vormonat (Plan 7.4). Gemeinsamer Baustein für Übersicht und Konten.

interface Props {
  label: string;
  Symbol: LucideIcon;
  farbe: string;
  wert: number;
  vormonat: number;
}

export default function KontoKarte({ label, Symbol, farbe, wert, vormonat }: Props) {
  const d = wert - vormonat;
  const gleich = istUnveraendert(d);
  return (
    <div className="account-card">
      <div className="account-head">
        <Avatar Symbol={Symbol} farbe={farbe} />
        {label}
      </div>
      <div className="account-value num"><Geldbetrag value={wert} /></div>
      <div className="num" style={{ fontSize: "var(--schrift-klein)", color: gleich ? "var(--ink-soft)" : d > 0 ? "var(--tanne)" : "var(--rose)" }}>
        {!gleich && d > 0 ? "+" : ""}{fmtEURFull(gleich ? 0 : d)} ggü. Vormonat
      </div>
    </div>
  );
}
