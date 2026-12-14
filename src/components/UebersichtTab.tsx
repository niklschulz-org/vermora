import { useCallback, useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from "recharts";
import { TrendingUp } from "lucide-react";
import CustomTooltip from "./CustomTooltip.tsx";
import { fmtPct } from "../lib/format.ts";
import { depotWert, gesamtWert, farbeFuerKonto, depotFarbe } from "../lib/berechnungen.ts";
import { uebersichtsDaten, kopfzahlMonate, zeitraumDaten, berechneAchsenTicks, anteilAmGesamt } from "../lib/uebersicht.ts";
import { vergleichMitVormonat } from "../lib/vergleich.ts";
import { getKontoIcon } from "../lib/kontoIcons.ts";
import KopfKarte from "./KopfKarte.tsx";
import KontoKarte from "./KontoKarte.tsx";
import MonatsTabelle, { type Spalte } from "./MonatsTabelle.tsx";
import type { ChartZeile } from "../lib/uebersicht.ts";
import type { Eintrag, Konto } from "../lib/typen.ts";
import Karte from "./Karte.tsx";
import LeerHinweis from "./LeerHinweis.tsx";
import Legende from "./Legende.tsx";
import Kennzahl from "./Kennzahl.tsx";

// Wert eines Kontos in einer Diagrammzeile; Lücken (null) zählen wie bisher als 0.
// Achsenbeschriftung der Diagramme. Recharts setzt sie als SVG-Attribut, dort wirkt keine
// CSS-Variable – Wert entspricht --schrift-klein (src/styles/tokens.css).
const DIAGRAMM_SCHRIFT = 12;
const DIAGRAMM_SCHRIFTART = "IBM Plex Sans";
// Wertachse beider Diagramme: Tausender als „T“, die Null bleibt leer.
const WERT_ACHSE = {
  tick: { fontSize: DIAGRAMM_SCHRIFT, fill: "var(--ink-soft)", fontFamily: DIAGRAMM_SCHRIFTART },
  axisLine: false,
  tickLine: false,
  tickFormatter: (v: number) => (v === 0 ? "" : `${Math.round(v / 1000)}T`),
  width: 34,
};

const kontoWert = (zeile: ChartZeile, id: string): number => {
  const wert = zeile[id];
  return typeof wert === "number" ? wert : 0;
};

const ZEITRAUM_OPTIONEN = [
  { key: "1J", label: "1J" },
  { key: "YTD", label: "YTD" },
  { key: "MAX", label: "MAX" },
];

// Eigener Tick-Renderer statt XAxis' `interval`/`ticks`-Props: Recharts leitet aus diesen Props
// leider auch die Positionierung der Datenpunkte selbst ab (nicht nur die Beschriftung), was bei
// reduzierten Ticks mehrere Monate auf dieselbe X-Position quetschen würde. Der eigene Renderer
// blendet einzelne Labels rein optisch aus, ohne die zugrunde liegende Skala zu beeinflussen.
// x, y und payload reicht Recharts beim Zeichnen herein.
interface AchsenTickProps {
  x?: number;
  y?: number;
  payload?: { value: string };
  sichtbareTicks: Set<string>;
  /** Alle Monate der Achse in Reihenfolge, um die Lage eines Monats (0 = links, 1 = rechts) zu kennen. */
  monate: string[];
}

// Ungefähre Breite einer Beschriftung („Feb 26“ bei 12 px). Der erste Monat beginnt am linken, der
// letzte endet am rechten Rand des Zeichenbereichs; dazwischen wandert der Textmittelpunkt
// gleichmäßig. So sind die Lücken zwischen den Beschriftungen gleich groß.
const BESCHRIFTUNG_BREITE = 38;

function AchsenTick({ x = 0, y = 0, payload, sichtbareTicks, monate }: AchsenTickProps) {
  const text = payload && sichtbareTicks.has(payload.value) ? payload.value : "";
  const lage = payload && monate.length > 1 ? monate.indexOf(payload.value) / (monate.length - 1) : 0;
  const mitte = x + BESCHRIFTUNG_BREITE * (0.5 - lage);
  return (
    <text x={mitte} y={y + 4} dy={8} textAnchor="middle" fontSize={DIAGRAMM_SCHRIFT} fill="var(--ink-soft)" fontFamily={DIAGRAMM_SCHRIFTART}>
      {text}
    </text>
  );
}

// Breite eines Elements in Pixel, nachgeführt bei Größenänderung des Fensters. Daraus ergibt sich,
// wie viele Monatsbeschriftungen unter der X-Achse Platz haben, ohne sich zu überlagern.
function useBreite(): [(el: HTMLElement | null) => void, number] {
  const [breite, setBreite] = useState(0);
  const [beobachter] = useState(() => new ResizeObserver((eintraege) => {
    for (const e of eintraege) setBreite(e.contentRect.width);
  }));
  const ref = useCallback((el: HTMLElement | null) => {
    beobachter.disconnect();
    if (el) beobachter.observe(el);
  }, [beobachter]);
  return [ref, breite];
}

// Abstand von Beschriftung zu Beschriftung („Feb 26“ bei 12 px ≈ 45 px breit, dazu Luft); links
// belegt die Y-Achse 34 px, rechts bleiben 8 px Rand. Erste und letzte Beschriftung stehen an den
// Rändern des Zeichenbereichs, dazwischen liegen so viele, wie mit diesem Abstand hineinpassen.
const BESCHRIFTUNG_ABSTAND = 80;
const Y_ACHSE_BREITE = 34;
const RAND_RECHTS = 8;
const maxBeschriftungen = (breite: number) =>
  Math.max(2, Math.floor((breite - Y_ACHSE_BREITE - RAND_RECHTS) / BESCHRIFTUNG_ABSTAND) + 1);

// Die Diagrammhöhe (mindestens 260 px) und die gemeinsame Achsenhöhe regelt das CSS (.diagramm-flaeche).

// Zeitraum-Schalter 1J / YTD / MAX; jedes Diagramm hat seinen eigenen (Entscheidung 04.12.2026).
function ZeitraumSchalter({ wert, onWahl, name }: { wert: string; onWahl: (k: string) => void; name: string }) {
  return (
    <div className="range-row" role="group" aria-label={`Zeitraum ${name}`}>
      {ZEITRAUM_OPTIONEN.map((o) => (
        <button key={o.key} type="button" className={`tab-btn small ${wert === o.key ? "active" : ""}`}
          aria-pressed={wert === o.key} onClick={() => onWahl(o.key)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function UebersichtTab({ entries, konten, depotFarbe: depotFarbeKey }: { entries: Eintrag[]; konten: Konto[]; depotFarbe: string }) {
  const farbeDepot = depotFarbe(depotFarbeKey);
  const [zeitraumEntwicklung, setZeitraumEntwicklung] = useState("MAX");
  const [zeitraumAufteilung, setZeitraumAufteilung] = useState("MAX");
  const [refEntwicklung, breiteEntwicklung] = useBreite();
  const [refAufteilung, breiteAufteilung] = useBreite();

  const { kontoIdsUsed, chartEntries, fullData } = uebersichtsDaten(entries, konten);
  const kontoNameById = Object.fromEntries(konten.map((k) => [k.id, k.name]));
  const kontoById = Object.fromEntries(konten.map((k) => [k.id, k]));
  const farbeFuerId = (id: string) => farbeFuerKonto(kontoById[id]);

  if (entries.length === 0) {
    return (
      <LeerHinweis>
        Noch keine Einträge vorhanden. Trage deinen ersten Monat über „Neuer Eintrag“ ein.
      </LeerHinweis>
    );
  }

  const kopf = kopfzahlMonate(entries, chartEntries, fullData);

  if (kopf === null) {
    return (
      <LeerHinweis>
        Noch kein vollständiger Monat vorhanden — trage zuerst Konten-Werte ein, damit ein
        Gesamtvermögen berechnet werden kann.
      </LeerHinweis>
    );
  }

  const { last, prev, neuesterMonat, unfertigerMonatVorhanden } = kopf;
  const { delta, deltaPct, isUp } = vergleichMitVormonat(last.Gesamt, prev.Gesamt);

  const datenEntwicklung = zeitraumDaten(fullData, zeitraumEntwicklung, last);
  const datenAufteilung = zeitraumDaten(fullData, zeitraumAufteilung, last);
  // Nur die Beschriftung der X-Achse wird reduziert (per tickFormatter) — die Datenpunkte selbst
  // bleiben alle erhalten, damit die Linien nicht verfälscht werden.
  const ticksEntwicklung = new Set(berechneAchsenTicks(datenEntwicklung.map((d) => d.monat), maxBeschriftungen(breiteEntwicklung)));
  const ticksAufteilung = new Set(berechneAchsenTicks(datenAufteilung.map((d) => d.monat), maxBeschriftungen(breiteAufteilung)));

  const accounts = [
    { key: "Depot", label: "Depot", icon: TrendingUp, color: farbeDepot, val: last.Depot ?? 0, prevVal: prev.Depot ?? 0 },
    ...konten.filter((k) => k.aktiv).map((k) => ({
      key: k.id,
      label: k.name,
      icon: getKontoIcon(k.icon),
      color: farbeFuerId(k.id),
      val: kontoWert(last, k.id),
      prevVal: kontoWert(prev, k.id),
    })),
  ];

  const tabellenSpalten: Spalte[] = [
    { id: "Depot", label: "Depot", wert: (e) => depotWert(e) },
    ...kontoIdsUsed.map((id) => ({ id, label: kontoNameById[id], wert: (e: Eintrag) => e.konten[id] })),
  ];

  // Übersicht als Karten-Raster (Plan 7.3): Kopfkarte, Kontokarten, zwei Diagrammkarten
  // (nebeneinander, sobald der Platz reicht), Monatsübersicht. Am iPhone später untereinander.
  return (
    <div className="seiten-raster">
      <KopfKarte betrag={last.Gesamt} delta={delta} deltaPct={deltaPct} isUp={isUp} label="Gesamtvermögen">
      {unfertigerMonatVorhanden && (
        <div className="headline-hinweis">
          {neuesterMonat} ist schon teilweise erfasst, aber noch in Bearbeitung (Konten-Werte fehlen
          noch) — Gesamtvermögen zeigt weiterhin den Stand {last.monat}.
        </div>
      )}
      </KopfKarte>

      <div className="accounts-row">
        {accounts.map((a) => (
          <KontoKarte key={a.key} label={a.label} Symbol={a.icon} farbe={a.color} wert={a.val} vormonat={a.prevVal} />
        ))}
      </div>

      <div className="diagramm-raster">
      <section className="panel-card karte diagramm-karte">
      <div className="karten-kopf">
        <h2 className="karten-titel">Entwicklung</h2>
        <ZeitraumSchalter name="Entwicklung" wert={zeitraumEntwicklung} onWahl={setZeitraumEntwicklung} />
      </div>
      <div className="diagramm-flaeche diagramm-flaeche-hoch"><div className="diagramm-innen" ref={refEntwicklung}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={datenEntwicklung} margin={{ top: 6, right: 8, left: 0, bottom: 0 }} accessibilityLayer={false}>
          <defs>
            <linearGradient id="g-Depot" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={farbeDepot} stopOpacity={0.55} />
              <stop offset="100%" stopColor={farbeDepot} stopOpacity={0.05} />
            </linearGradient>
            {kontoIdsUsed.map((id, i) => (
              <linearGradient key={id} id={`g-${id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={farbeFuerId(id)} stopOpacity={0.45} />
                <stop offset="100%" stopColor={farbeFuerId(id)} stopOpacity={0.04} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke="var(--paper-line)" />
          <XAxis dataKey="monat" tick={<AchsenTick sichtbareTicks={ticksEntwicklung} monate={datenEntwicklung.map((d) => d.monat)} />}
            axisLine={{ stroke: "var(--paper-line)" }} tickLine={false} interval={0} />
          <YAxis {...WERT_ACHSE} />
          <Tooltip content={<CustomTooltip mitSumme />} />
          <Area type="linear" dataKey="Depot" stackId="1" stroke={farbeDepot} strokeWidth={1.5} fill="url(#g-Depot)" isAnimationActive={false} />
          {kontoIdsUsed.map((id, i) => (
            <Area key={id} type="linear" dataKey={id} name={kontoNameById[id] ?? id} stackId="1"
              stroke={farbeFuerId(id)} strokeWidth={1.5} fill={`url(#g-${id})`} connectNulls={false} isAnimationActive={false} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
      </div></div>
      <Legende eintraege={[
        { id: "Depot", name: "Depot", farbe: farbeDepot },
        ...kontoIdsUsed.map((id) => ({ id, name: kontoNameById[id], farbe: farbeFuerId(id) })),
      ]} />
      </section>

      <section className="panel-card karte diagramm-karte">
      <div className="karten-kopf">
        <h2 className="karten-titel">Kapitalbindung</h2>
        <ZeitraumSchalter name="Kapitalbindung" wert={zeitraumAufteilung} onWahl={setZeitraumAufteilung} />
      </div>
      <div className="kennzahl-reihe">
        <Kennzahl wert={fmtPct(anteilAmGesamt(last.Konten ?? 0, last.Gesamt))} label="Liquiditätsquote" />
        <Kennzahl wert={fmtPct(anteilAmGesamt(last.Depot ?? 0, last.Gesamt))} label="Investitionsquote" />
      </div>
      <div className="diagramm-flaeche"><div className="diagramm-innen" ref={refAufteilung}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={datenAufteilung} margin={{ top: 6, right: 8, left: 0, bottom: 0 }} accessibilityLayer={false}>
          <defs>
            <linearGradient id="g-vgl-konten" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--blau)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--blau)" stopOpacity={0.03} />
            </linearGradient>
            <linearGradient id="g-vgl-depot" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={farbeDepot} stopOpacity={0.4} />
              <stop offset="100%" stopColor={farbeDepot} stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--paper-line)" />
          <XAxis dataKey="monat" tick={<AchsenTick sichtbareTicks={ticksAufteilung} monate={datenAufteilung.map((d) => d.monat)} />}
            axisLine={{ stroke: "var(--paper-line)" }} tickLine={false} interval={0} />
          <YAxis {...WERT_ACHSE} />
          <Tooltip content={<CustomTooltip />} />
          <Area type="linear" dataKey="Konten" stroke="var(--blau)" strokeWidth={1.5} fill="url(#g-vgl-konten)" connectNulls={false} isAnimationActive={false} />
          <Area type="linear" dataKey="Depot" stroke={farbeDepot} strokeWidth={1.5} fill="url(#g-vgl-depot)" connectNulls={false} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
      </div></div>
      <Legende eintraege={[
        { id: "Konten", name: "Konten gesamt", farbe: "var(--blau)" },
        { id: "Depot", name: "Depot", farbe: farbeDepot },
      ]} />
      </section>
      </div>

      <Karte titel="Monatsübersicht">
      <MonatsTabelle
        entries={entries}
        spalten={tabellenSpalten}
        gesamtFn={gesamtWert}
        editable={false}
      />
      </Karte>
    </div>
  );
}
