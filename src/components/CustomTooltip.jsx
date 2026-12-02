import { fmtEUR } from "../lib/format.js";

// mitSumme zeigt zusätzlich die Gesamtsumme des Monats an (aus den Rohdaten des Datenpunkts,
// nicht aus den gerenderten Chart-Serien — "Gesamt" ist selbst keine eigene Fläche/Linie im Chart).
export default function CustomTooltip({ active, payload, label, mitSumme }) {
  if (!active || !payload || !payload.length) return null;
  const gesamt = mitSumme ? payload[0]?.payload?.Gesamt : undefined;
  return (
    <div className="tooltip-box">
      <div className="tooltip-month">{label}</div>
      {payload.slice().reverse().map((p) => (
        <div key={p.dataKey} className="tooltip-row">
          <span className="tooltip-dot" style={{ background: p.color }} />
          <span className="tooltip-label">{p.name || p.dataKey}</span>
          <span className="tooltip-value">{fmtEUR(p.value)}</span>
        </div>
      ))}
      {gesamt !== undefined && (
        <div className="tooltip-row tooltip-summe">
          <span className="tooltip-label">Summe</span>
          <span className="tooltip-value">{fmtEUR(gesamt)}</span>
        </div>
      )}
    </div>
  );
}
