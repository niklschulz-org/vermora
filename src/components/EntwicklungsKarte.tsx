import { useState } from "react";
import ZeitDiagramm, { type Serie } from "./ZeitDiagramm.tsx";
import ZeitraumSchalter from "./ZeitraumSchalter.tsx";
import Legende from "./Legende.tsx";
import { zeitraumDaten, type ChartZeile } from "../lib/uebersicht.ts";

/** Karte „Entwicklung“: gestapeltes Diagramm mit Zeitraum-Schalter und Legende (Übersicht, Konten, Depot). */
export default function EntwicklungsKarte({ daten, serien, kennung }: { daten: ChartZeile[]; serien: Serie[]; kennung: string }) {
  const [zeitraum, setZeitraum] = useState("MAX");
  const last = daten[daten.length - 1];
  if (!last) return null;
  return (
    <section className="panel-card karte diagramm-karte">
      <div className="karten-kopf">
        <h2 className="karten-titel">Entwicklung</h2>
        <ZeitraumSchalter name="Entwicklung" wert={zeitraum} onWahl={setZeitraum} />
      </div>
      <ZeitDiagramm kennung={kennung} daten={zeitraumDaten(daten, zeitraum, last)} serien={serien} gestapelt mitSumme hoch />
      <Legende eintraege={serien.map((s) => ({ id: s.key, name: s.name, farbe: s.farbe }))} />
    </section>
  );
}
