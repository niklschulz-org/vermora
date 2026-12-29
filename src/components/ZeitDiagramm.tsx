import { useCallback, useRef, useState, type TouchEvent } from "react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import CustomTooltip from "./CustomTooltip.tsx";
import useIstIPhone from "./useIstIPhone.ts";
import { berechneAchsenTicks, berechneWertTicks, type ChartZeile } from "../lib/uebersicht.ts";
import { fmtAchse } from "../lib/format.ts";

// Flächendiagramm über die Monate, für beide Diagramme der Übersicht.

export interface Serie {
  /** Feld in den Diagrammdaten. */
  key: string;
  /** Name im Tooltip. */
  name: string;
  farbe: string;
  /** Deckkraft des Farbverlaufs oben und unten. */
  oben: number;
  unten: number;
}

interface Props {
  daten: ChartZeile[];
  serien: Serie[];
  /** Eindeutig je Diagramm, für die Namen der Farbverläufe. */
  kennung: string;
  gestapelt?: boolean;
  mitSumme?: boolean;
  /** Füllt auch die Zeile der Kennzahlen (Karte ohne Kennzahlen). */
  hoch?: boolean;
}

// Achsenbeschriftung der Diagramme. Recharts setzt sie als SVG-Attribut, dort wirkt keine
// CSS-Variable – Wert entspricht --schrift-klein (src/styles/tokens.css).
const DIAGRAMM_SCHRIFT = 12;
const DIAGRAMM_SCHRIFTART = "IBM Plex Sans";
// Breite der Wertachse.
const Y_ACHSE_BREITE = 34;
// Wertachse beider Diagramme: Lage und Text der Hilfslinien kommen aus src/lib/.
const WERT_ACHSE = {
  tick: { fontSize: DIAGRAMM_SCHRIFT, fill: "var(--ink-soft)", fontFamily: DIAGRAMM_SCHRIFTART },
  axisLine: false,
  tickLine: false,
  tickFormatter: fmtAchse,
  width: Y_ACHSE_BREITE,
};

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
// belegt die Y-Achse ihren Platz, rechts bleiben 8 px Rand. Erste und letzte Beschriftung stehen an den
// Rändern des Zeichenbereichs, dazwischen liegen so viele, wie mit diesem Abstand hineinpassen.
const BESCHRIFTUNG_ABSTAND = 80;
const RAND_RECHTS = 8;
const maxBeschriftungen = (breite: number) =>
  Math.max(2, Math.floor((breite - Y_ACHSE_BREITE - RAND_RECHTS) / BESCHRIFTUNG_ABSTAND) + 1);

// Am iPhone erscheint das Kästchen nur beim seitlichen Wischen: Die ersten Pixel der Bewegung
// entscheiden, ob gewischt oder gescrollt wird. Antippen und Scrollen zeigen nichts.
const WISCH_SCHWELLE = 8;
function useSeitlichesWischen() {
  const [wischt, setWischt] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const ende = () => { start.current = null; setWischt(false); };
  const beruehrung = {
    onTouchStart: (e: TouchEvent) => {
      const finger = e.touches[0];
      start.current = finger ? { x: finger.clientX, y: finger.clientY } : null;
      setWischt(false);
    },
    onTouchMove: (e: TouchEvent) => {
      const finger = e.touches[0];
      if (!finger || !start.current) return;
      const x = Math.abs(finger.clientX - start.current.x);
      const y = Math.abs(finger.clientY - start.current.y);
      if (Math.max(x, y) < WISCH_SCHWELLE) return;
      // Einmal entschieden, gilt die Richtung, bis der Finger weg ist.
      start.current = null;
      setWischt(x > y);
    },
    onTouchEnd: ende,
    onTouchCancel: ende,
  };
  return { wischt, beruehrung };
}

// Die Diagrammhöhe (mindestens 260 px) und die gemeinsame Achsenhöhe regelt das CSS (.diagramm-flaeche).
export default function ZeitDiagramm({ daten, serien, kennung, gestapelt, mitSumme = false, hoch }: Props) {
  const [ref, breite] = useBreite();
  const iphone = useIstIPhone();
  const { wischt, beruehrung } = useSeitlichesWischen();
  const verborgen = iphone && !wischt;
  const monate = daten.map((d) => d.monat);
  // Nur die Beschriftung der X-Achse wird reduziert — die Datenpunkte selbst bleiben alle erhalten,
  // damit die Linien nicht verfälscht werden.
  const ticks = new Set(berechneAchsenTicks(monate, maxBeschriftungen(breite)));
  const wertTicks = berechneWertTicks(daten, serien.map((s) => s.key), gestapelt);
  const wertBereich: [number, number] = [wertTicks[0] ?? 0, wertTicks.at(-1) ?? 0];
  return (
    <div className={hoch ? "diagramm-flaeche diagramm-flaeche-hoch" : "diagramm-flaeche"}><div className="diagramm-innen" ref={ref} {...beruehrung}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={daten} margin={{ top: 6, right: RAND_RECHTS, left: 0, bottom: 0 }} accessibilityLayer={false}>
          <defs>
            {serien.map((s) => (
              <linearGradient key={s.key} id={`${kennung}-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.farbe} stopOpacity={s.oben} />
                <stop offset="100%" stopColor={s.farbe} stopOpacity={s.unten} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke="var(--paper-line)" />
          <XAxis dataKey="monat" tick={<AchsenTick sichtbareTicks={ticks} monate={monate} />}
            axisLine={{ stroke: "var(--paper-line)" }} tickLine={false} interval={0} />
          <YAxis {...WERT_ACHSE} ticks={wertTicks} domain={wertBereich} interval={0} />
          {/* Am iPhone ohne Gleiten: Das Kästchen hinkt sonst dem Finger hinterher. */}
          <Tooltip content={<CustomTooltip mitSumme={mitSumme} />} {...(iphone ? { isAnimationActive: false } : {})} {...(verborgen ? { active: false } : {})} />
          {serien.map((s) => (
            <Area key={s.key} type="linear" dataKey={s.key} name={s.name} {...(gestapelt ? { stackId: "1" } : {})}
              stroke={s.farbe} strokeWidth={1.5} fill={`url(#${kennung}-${s.key})`} connectNulls={false} isAnimationActive={false}
              {...(verborgen ? { activeDot: false } : {})} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div></div>
  );
}
