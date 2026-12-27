const ZEITRAUM_OPTIONEN = [
  { key: "1J", label: "1J" },
  { key: "YTD", label: "YTD" },
  { key: "MAX", label: "MAX" },
];

/** Zeitraum-Schalter 1J / YTD / MAX; jedes Diagramm hat seinen eigenen (Entscheidung 04.12.2026). */
export default function ZeitraumSchalter({ wert, onWahl, name }: { wert: string; onWahl: (k: string) => void; name: string }) {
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
