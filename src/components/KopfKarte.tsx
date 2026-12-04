import type { ReactNode } from "react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { fmtEURFull } from "../lib/format.ts";
import Geldbetrag from "./Geldbetrag.tsx";

// Kopfkarte einer Seite (Plan 7.4): großer Betrag, Veränderung zum Vormonat, Beschriftung und
// optional ein Hinweis darunter. Gemeinsamer Baustein für Übersicht, Konten und Depot.

interface Props {
  betrag: number;
  delta: number;
  deltaPct: number;
  isUp: boolean;
  label: string;
  children?: ReactNode;
}

export default function KopfKarte({ betrag, delta, deltaPct, isUp, label, children }: Props) {
  return (
    <section className="panel-card karte">
      <div className="headline">
        <div className="headline-value num"><Geldbetrag value={betrag} /></div>
        <div className={`delta-pill ${isUp ? "delta-up" : "delta-down"}`}>
          {isUp ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
          {fmtEURFull(Math.abs(delta))} ({deltaPct.toFixed(1).replace(".", ",")}%) ggü. Vormonat
        </div>
      </div>
      <div className="headline-label">{label}</div>
      {children}
    </section>
  );
}
