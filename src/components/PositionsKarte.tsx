import { fmtEURFull, fmtAnteileGanz, fmtPct } from "../lib/format.ts";
import type { PositionMitAnteil } from "../lib/depotKennzahlen.ts";
import Avatar from "./Avatar.tsx";
import Geldbetrag from "./Geldbetrag.tsx";

// Karte für eine Depot-Position (Plan 7.5): Wert, Anteile, Kurs und Anteil am Depot mit Zielmarke.
// Das Ziel steht zusätzlich als Text unter dem Balken, nicht nur beim Darüberfahren (ADR 0009).

export default function PositionsKarte({ p }: { p: PositionMitAnteil }) {
  const Symbol = p.icon;
  return (
    <div className="account-card">
      <div className="account-head">
        <Avatar Symbol={Symbol} farbe={p.color} />
        {p.name}
      </div>
      <div className="account-value num"><Geldbetrag value={p.wert} /></div>
      {/* Fehlende Anteile oder Kurse erscheinen wie bisher als 0. */}
      <div className="pos-details num">
        <span>{fmtAnteileGanz(p.anteile ?? 0)} Anteile</span>
        <span>Kurs {fmtEURFull(p.kurs ?? 0)}</span>
      </div>
      <div className="alloc-track">
        <div className="alloc-fill" style={{ width: `${p.anteilAmDepot}%`, background: p.color }} />
        {p.zielAnteil !== null && (
          <div className="alloc-ziel" style={{ left: `${p.zielAnteil}%` }} title={`Ziel: ${fmtPct(p.zielAnteil)}`} />
        )}
      </div>
      <div className="num" style={{ fontSize: "var(--schrift-klein)", color: "var(--ink-soft)", marginTop: "var(--abstand-1)" }}>
        {fmtPct(p.anteilAmDepot)} des Depots
        {p.zielAnteil !== null && ` · Ziel ${fmtPct(p.zielAnteil)}`}
      </div>
    </div>
  );
}
