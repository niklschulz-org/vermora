import type { LucideIcon } from "lucide-react";
import { fmtVeraenderung } from "../lib/format.ts";
import { tonKlasse } from "../lib/vergleich.ts";
import Avatar from "./Avatar.tsx";
import Geldbetrag from "./Geldbetrag.tsx";

// Karte für ein Konto (bzw. das Depot in der Übersicht): Name mit Symbol, Wert und Veränderung zum
// Vormonat (Plan 7.4). Gemeinsamer Baustein für Übersicht und Konten.

interface Props {
  label: string;
  Symbol: LucideIcon;
  farbe: string;
  /** `null`: kein Wert eingetragen – angezeigt wird ein Strich, keine 0. */
  wert: number | null;
  vormonat: number | null;
}

export default function KontoKarte({ label, Symbol, farbe, wert, vormonat }: Props) {
  const d = wert === null || vormonat === null ? null : wert - vormonat;
  return (
    <div className="account-card">
      <div className="account-head">
        <Avatar Symbol={Symbol} farbe={farbe} />
        {label}
      </div>
      <div className="account-value num">{wert === null ? "–" : <Geldbetrag value={wert} />}</div>
      {/* Ohne Wert in einem der beiden Monate gibt es nichts zu vergleichen. */}
      {d !== null && (
        <div className={`num konto-veraenderung ${tonKlasse(d)}`}>
          {fmtVeraenderung(d)} ggü. Vormonat
        </div>
      )}
    </div>
  );
}
