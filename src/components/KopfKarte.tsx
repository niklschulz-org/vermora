import type { ReactNode } from "react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { fmtEURFull, fmtPct } from "../lib/format.ts";
import { istUnveraendert } from "../lib/vergleich.ts";
import Geldbetrag from "./Geldbetrag.tsx";
import { SYMBOL } from "../lib/symbolGroessen.ts";

// Kopfkarte einer Seite (Plan 7.4): großer Betrag mit Beschriftung darunter, Veränderung zum Vormonat
// und optional ein Hinweis darunter. Gemeinsamer Baustein für Übersicht, Konten und Depot.

interface Props {
  betrag: number;
  delta: number;
  deltaPct: number;
  isUp: boolean;
  label: string;
  children?: ReactNode;
}

export default function KopfKarte({ betrag, delta, deltaPct, isUp, label, children }: Props) {
  const gleich = istUnveraendert(delta);
  return (
    <section className="panel-card karte">
      <div className="headline">
        <div>
          <div className="headline-value num"><Geldbetrag value={betrag} /></div>
          <div className="headline-label">{label}</div>
        </div>
        <div className={`delta-pill ${gleich ? "delta-gleich" : isUp ? "delta-up" : "delta-down"}`}>
          {!gleich && (isUp ? <ArrowUpRight size={SYMBOL.klein} /> : <ArrowDownRight size={SYMBOL.klein} />)}
          {fmtEURFull(gleich ? 0 : Math.abs(delta))} ({fmtPct(gleich ? 0 : deltaPct)}) ggü. Vormonat
        </div>
      </div>
      {children}
    </section>
  );
}
