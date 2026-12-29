import { fmtEURFull, fmtAnteileGanz, fmtPct } from "../lib/format.ts";
import type { ReactNode } from "react";
import type { PositionMitAnteil } from "../lib/depotKennzahlen.ts";
import Avatar from "./Avatar.tsx";
import Geldbetrag from "./Geldbetrag.tsx";

// Karte für eine Depot-Position (Plan 7.5): Wert, Anteile, Kurs und Anteil am Depot mit Zielmarke.
// Das Ziel steht zusätzlich als Text unter dem Balken, nicht nur beim Darüberfahren (ADR 0009).

export default function PositionsKarte({ p, children }: { p: PositionMitAnteil; children?: ReactNode }) {
  const Symbol = p.icon;
  // Ohne Anteile oder Kurs hat die Position keinen Wert: Dann bleiben wie bei einem Konto ohne Wert
  // nur Symbol und Name, alle weiteren Angaben entfallen.
  if (p.anteile === null || p.kurs === null) {
    return (
      <div className="account-card ohne-wert">
        <div className="account-head">
          <Avatar Symbol={Symbol} farbe={p.color} />
          {p.name}
        </div>
      </div>
    );
  }
  return (
    <div className="account-card">
      <div className="account-head">
        <Avatar Symbol={Symbol} farbe={p.color} />
        {p.name}
      </div>
      <div className="account-value num"><Geldbetrag value={p.wert} /></div>
      <div className="pos-details num">
        <span>{fmtAnteileGanz(p.anteile)} Anteile</span>
        <span>Kurs {fmtEURFull(p.kurs)}</span>
      </div>
      <div className="alloc-track">
        <div className="alloc-fill" style={{ width: `${p.anteilAmDepot}%`, background: p.color }} />
        {p.zielAnteil !== null && (
          <div className="alloc-ziel" style={{ left: `${p.zielAnteil}%` }} title={`Ziel: ${fmtPct(p.zielAnteil)}`} />
        )}
      </div>
      <div className="num pos-anteil">
        {fmtPct(p.anteilAmDepot)} des Depots
        {p.zielAnteil !== null && ` · Ziel ${fmtPct(p.zielAnteil)}`}
      </div>
      {children}
    </div>
  );
}
