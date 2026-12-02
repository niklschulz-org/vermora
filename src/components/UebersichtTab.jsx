import { useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid,
} from "recharts";
import { TrendingUp, ArrowUpRight, ArrowDownRight } from "lucide-react";
import CustomTooltip from "./CustomTooltip.jsx";
import { fmtEURFull, fmtPct } from "../lib/format.js";
import { round, depotWert, kontenGesamt, gesamtWert, jahrVon, farbeFuerKonto, depotFarbe, hatEchtenDepotBestand } from "../lib/berechnungen.js";
import { getKontoIcon } from "../lib/kontoIcons.js";
import Geldbetrag from "./Geldbetrag.jsx";
import MonatsTabelle from "./MonatsTabelle.jsx";

const ZEITRAUM_OPTIONEN = [
  { key: "1J", label: "1J" },
  { key: "YTD", label: "YTD" },
  { key: "MAX", label: "MAX" },
];

// Wählt aus den vorhandenen Monaten eine gleichmäßig verteilte Teilmenge für die X-Achsen-Beschriftung
// aus (fester Schritt statt Recharts' Breiten-Heuristik, die ungleiche Lücken erzeugen kann). Die Position
// des letzten gezeigten Monats ergibt sich frei aus dem Schrittabstand. Der chronologisch letzte Monat
// bekommt nie eine eigene Beschriftung — dort ist am rechten Rand (schmaler Rand für ein breites Diagramm)
// nicht genug Platz, um sie vollständig darzustellen, sie würde also abgeschnitten.
function berechneAchsenTicks(monate, maxTicks = 12) {
  const ohneLetzten = monate.slice(0, -1);
  if (ohneLetzten.length <= maxTicks) return ohneLetzten;
  const step = Math.ceil(ohneLetzten.length / maxTicks);
  const ticks = [];
  for (let i = 0; i < ohneLetzten.length; i += step) ticks.push(ohneLetzten[i]);
  return ticks;
}

// Eigener Tick-Renderer statt XAxis' `interval`/`ticks`-Props: Recharts leitet aus diesen Props
// leider auch die Positionierung der Datenpunkte selbst ab (nicht nur die Beschriftung), was bei
// reduzierten Ticks mehrere Monate auf dieselbe X-Position quetschen würde. Der eigene Renderer
// blendet einzelne Labels rein optisch aus, ohne die zugrunde liegende Skala zu beeinflussen.
function AchsenTick({ x, y, payload, sichtbareTicks }) {
  const text = sichtbareTicks.has(payload.value) ? payload.value : "";
  return (
    <text x={x} y={y + 4} dy={8} textAnchor="middle" fontSize={11} fill="var(--ink-soft)" fontFamily="IBM Plex Sans">
      {text}
    </text>
  );
}

export default function UebersichtTab({ entries, konten }) {
  const [zeitraum, setZeitraum] = useState("MAX");

  const kontoIdsUsed = konten.filter((k) => entries.some((e) => e.konten[k.id] !== undefined)).map((k) => k.id);
  const kontoNameById = Object.fromEntries(konten.map((k) => [k.id, k.name]));
  const kontoById = Object.fromEntries(konten.map((k) => [k.id, k]));
  const farbeFuerId = (id) => farbeFuerKonto(kontoById[id]);

  // Ein Monat ohne Konten-Daten UND ohne echten Depot-Bestand (z. B. nur eine Investition ohne
  // Anteile/Kurs) ist kein verlässlicher Chart-Datenpunkt — er würde Depot/Gesamt fälschlich auf 0
  // einbrechen lassen. Solche Monate bleiben in der Monatsübersicht sichtbar (die nutzt `entries`
  // direkt, nicht chartEntries), fließen aber nicht in Charts/Kennzahlen hier ein.
  const chartEntries = entries.filter((e) => Object.keys(e.konten || {}).length > 0 || hatEchtenDepotBestand(e));

  const fullData = chartEntries.map((e) => {
    const row = {
      monat: e.monat,
      Depot: round(depotWert(e), 2),
      Konten: round(kontenGesamt(e), 2),
      Gesamt: round(gesamtWert(e), 2),
    };
    kontoIdsUsed.forEach((id) => { row[id] = e.konten[id] ?? 0; });
    return row;
  });

  // Eine Serie soll im Chart nur dort als Linie/Fläche erscheinen, wo es tatsächlich einen Wert
  // ungleich 0 gibt — nicht davor (z. B. bevor ein Konto eröffnet wurde), nicht danach (z. B.
  // geschlossenes Konto) und nicht in längeren zwischenzeitlichen Nullphasen. Ein einzelner Nullmonat
  // direkt angrenzend an eine aktive Phase bleibt aber als echter Punkt erhalten (Linie „berührt" 0 und
  // setzt danach fort), statt als Lücke zu verschwinden — nur Nullmonate ohne Nachbarwert ungleich 0
  // werden zur Lücke (null).
  function nulleIsolierteNullphasen(id) {
    const werte = fullData.map((row) => row[id]);
    fullData.forEach((row, i) => {
      if (werte[i] !== 0) return;
      const vorNichtNull = i > 0 && werte[i - 1] !== 0;
      const nachNichtNull = i < werte.length - 1 && werte[i + 1] !== 0;
      if (!vorNichtNull && !nachNichtNull) row[id] = null;
    });
  }
  kontoIdsUsed.forEach(nulleIsolierteNullphasen);
  nulleIsolierteNullphasen("Depot");
  nulleIsolierteNullphasen("Konten");

  if (entries.length === 0) {
    return (
      <div className="headline-label" style={{ marginTop: 20 }}>
        Noch keine Einträge vorhanden. Trage deinen ersten Monat über den „+“-Button ein.
      </div>
    );
  }

  // Das Gesamtvermögen bezieht sich bewusst nur auf den letzten Monat mit Konten-Daten, nicht
  // auf den chronologisch letzten sichtbaren Monat: Wird z. B. Anfang des Monats schon ein
  // ETF-Kauf als Investition erfasst, bevor die eigentliche Abrechnung (inkl. Konten-Salden)
  // gemacht wurde, entsteht dafür schon ein Eintrag — der aber noch keinen verlässlichen
  // Gesamtstand darstellt. Ohne diesen Filter würde die Kopfzahl fälschlich auf diesen
  // unfertigen Zwischenstand springen (im Extremfall auf 0 €, wenn noch keine anderen Werte
  // für den Monat erfasst sind).
  const vollstaendigeFullData = fullData.filter((_, i) => Object.keys(chartEntries[i].konten || {}).length > 0);

  if (vollstaendigeFullData.length === 0) {
    return (
      <div className="headline-label" style={{ marginTop: 20 }}>
        Noch kein vollständiger Monat vorhanden — trage zuerst Konten-Werte ein, damit ein
        Gesamtvermögen berechnet werden kann.
      </div>
    );
  }

  const last = vollstaendigeFullData[vollstaendigeFullData.length - 1];
  const prev = vollstaendigeFullData[vollstaendigeFullData.length - 2] || last;
  const neuesterMonat = entries[entries.length - 1].monat;
  const unfertigerMonatVorhanden = neuesterMonat !== last.monat;
  const delta = last.Gesamt - prev.Gesamt;
  const deltaPct = prev.Gesamt ? (delta / prev.Gesamt) * 100 : 0;
  const isUp = delta >= 0;

  const chartData = (() => {
    if (zeitraum === "1J") return fullData.slice(-12);
    if (zeitraum === "YTD") return fullData.filter((d) => jahrVon(d.monat) === jahrVon(last.monat));
    return fullData;
  })();
  // Nur die Beschriftung der X-Achse wird reduziert (per tickFormatter) — die Datenpunkte selbst
  // bleiben alle erhalten, damit die Linien nicht verfälscht werden.
  const sichtbareAchsenTicks = new Set(berechneAchsenTicks(chartData.map((d) => d.monat)));

  const accounts = [
    { key: "Depot", label: "Depot", icon: TrendingUp, color: depotFarbe(), val: last.Depot, prevVal: prev.Depot },
    ...konten.filter((k) => k.aktiv).map((k) => ({
      key: k.id,
      label: k.name,
      icon: getKontoIcon(k.icon),
      color: farbeFuerId(k.id),
      val: last[k.id] ?? 0,
      prevVal: prev[k.id] ?? 0,
    })),
  ];

  const tabellenSpalten = [
    { id: "Depot", label: "Depot", wert: (e) => depotWert(e) },
    ...kontoIdsUsed.map((id) => ({ id, label: kontoNameById[id], wert: (e) => e.konten[id] })),
  ];

  return (
    <>
      <div className="headline">
        <div className="headline-value num"><Geldbetrag value={last.Gesamt} /></div>
        <div className={`delta-pill ${isUp ? "delta-up" : "delta-down"}`}>
          {isUp ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
          {fmtEURFull(Math.abs(delta))} ({deltaPct.toFixed(1).replace(".", ",")}%) ggü. Vormonat
        </div>
      </div>
      <div className="headline-label">Gesamtvermögen über Depot und Konten</div>
      {unfertigerMonatVorhanden && (
        <div className="headline-hinweis">
          {neuesterMonat} ist schon teilweise erfasst, aber noch in Bearbeitung (Konten-Werte fehlen
          noch) — Gesamtvermögen zeigt weiterhin den Stand {last.monat}.
        </div>
      )}

      <div className="accounts-row">
        {accounts.map((a) => {
          const Icon = a.icon;
          const d = a.val - a.prevVal;
          return (
            <div key={a.key} className="account-card">
              <div className="account-head">
                <Icon size={14} color={a.color} />
                {a.label}
              </div>
              <div className="account-value num"><Geldbetrag value={a.val} /></div>
              <div className="num" style={{ fontSize: 11, color: d >= 0 ? "var(--tanne)" : "var(--rose)" }}>
                {d >= 0 ? "+" : ""}{fmtEURFull(d)} ggü. Vormonat
              </div>
            </div>
          );
        })}
      </div>

      <div className="section-title">Entwicklung</div>
      <div className="range-row">
        {ZEITRAUM_OPTIONEN.map((o) => (
          <button key={o.key} className={`tab-btn small ${zeitraum === o.key ? "active" : ""}`}
            onClick={() => setZeitraum(o.key)}>
            {o.label}
          </button>
        ))}
      </div>
      <ResponsiveContainer width="100%" height={230}>
        <AreaChart data={chartData} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="g-Depot" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={depotFarbe()} stopOpacity={0.55} />
              <stop offset="100%" stopColor={depotFarbe()} stopOpacity={0.05} />
            </linearGradient>
            {kontoIdsUsed.map((id, i) => (
              <linearGradient key={id} id={`g-${id}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={farbeFuerId(id)} stopOpacity={0.45} />
                <stop offset="100%" stopColor={farbeFuerId(id)} stopOpacity={0.04} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke="var(--paper-line)" />
          <XAxis dataKey="monat" tick={<AchsenTick sichtbareTicks={sichtbareAchsenTicks} />}
            axisLine={{ stroke: "var(--paper-line)" }} tickLine={false} interval={0} />
          <YAxis tick={{ fontSize: 11, fill: "var(--ink-soft)", fontFamily: "IBM Plex Sans" }}
            axisLine={false} tickLine={false} tickFormatter={(v) => (v === 0 ? "" : `${Math.round(v / 1000)}T`)} width={34} />
          <Tooltip content={<CustomTooltip mitSumme />} />
          <Area type="linear" dataKey="Depot" stackId="1" stroke={depotFarbe()} strokeWidth={1.5} fill="url(#g-Depot)" isAnimationActive={false} />
          {kontoIdsUsed.map((id, i) => (
            <Area key={id} type="linear" dataKey={id} name={kontoNameById[id]} stackId="1"
              stroke={farbeFuerId(id)} strokeWidth={1.5} fill={`url(#g-${id})`} connectNulls={false} isAnimationActive={false} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
      <div className="legend-row">
        <span className="legend-item"><span className="legend-dot" style={{ background: depotFarbe() }} />Depot</span>
        {kontoIdsUsed.map((id, i) => (
          <span key={id} className="legend-item"><span className="legend-dot" style={{ background: farbeFuerId(id) }} />{kontoNameById[id]}</span>
        ))}
      </div>

      <div className="section-title">Liquidität</div>
      <div className="liquiditaet-row">
        <div className="liquiditaet-block">
          <div className="liquiditaet-value">{fmtPct(last.Gesamt ? (last.Konten / last.Gesamt) * 100 : 0)}</div>
          <div className="liquiditaet-label">Liquiditätsquote</div>
        </div>
        <div className="liquiditaet-block">
          <div className="liquiditaet-value">{fmtPct(last.Gesamt ? (last.Depot / last.Gesamt) * 100 : 0)}</div>
          <div className="liquiditaet-label">Investitionsquote</div>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={230}>
        <AreaChart data={chartData} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="g-vgl-konten" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--blau)" stopOpacity={0.35} />
              <stop offset="100%" stopColor="var(--blau)" stopOpacity={0.03} />
            </linearGradient>
            <linearGradient id="g-vgl-depot" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={depotFarbe()} stopOpacity={0.4} />
              <stop offset="100%" stopColor={depotFarbe()} stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--paper-line)" />
          <XAxis dataKey="monat" tick={<AchsenTick sichtbareTicks={sichtbareAchsenTicks} />}
            axisLine={{ stroke: "var(--paper-line)" }} tickLine={false} interval={0} />
          <YAxis tick={{ fontSize: 11, fill: "var(--ink-soft)", fontFamily: "IBM Plex Sans" }}
            axisLine={false} tickLine={false} tickFormatter={(v) => (v === 0 ? "" : `${Math.round(v / 1000)}T`)} width={34} />
          <Tooltip content={<CustomTooltip />} />
          <Area type="linear" dataKey="Konten" stroke="var(--blau)" strokeWidth={1.5} fill="url(#g-vgl-konten)" connectNulls={false} isAnimationActive={false} />
          <Area type="linear" dataKey="Depot" stroke={depotFarbe()} strokeWidth={1.5} fill="url(#g-vgl-depot)" connectNulls={false} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
      <div className="legend-row">
        <span className="legend-item"><span className="legend-dot" style={{ background: "var(--blau)" }} />Konten gesamt</span>
        <span className="legend-item"><span className="legend-dot" style={{ background: depotFarbe() }} />Depot</span>
      </div>

      <div className="section-title">Monatsübersicht</div>
      <MonatsTabelle
        entries={entries}
        spalten={tabellenSpalten}
        gesamtFn={gesamtWert}
        editable={false}
      />
    </>
  );
}
