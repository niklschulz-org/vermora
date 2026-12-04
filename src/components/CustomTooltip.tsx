import { fmtEUR } from "../lib/format.ts";

// mitSumme zeigt zusätzlich die Gesamtsumme des Monats an (aus den Rohdaten des Datenpunkts,
// nicht aus den gerenderten Chart-Serien — "Gesamt" ist selbst keine eigene Fläche/Linie im Chart).
// Recharts reicht active, payload und label beim Zeichnen selbst herein; daher alles optional.
interface TooltipEintrag {
  dataKey?: string | number;
  name?: string | number;
  color?: string;
  /** `null` bei Lücken im Diagramm. */
  value?: number | null;
  payload?: { Gesamt?: number };
}

interface Props {
  active?: boolean;
  payload?: readonly TooltipEintrag[];
  label?: string | number;
  mitSumme?: boolean;
}

export default function CustomTooltip({ active, payload, label, mitSumme }: Props) {
  if (!active || !payload || !payload.length) return null;
  const gesamt = mitSumme ? payload[0]?.payload?.Gesamt : undefined;
  return (
    <div className="tooltip-box">
      <div className="tooltip-month">{label}</div>
      {payload.slice().reverse().map((p) => (
        <div key={p.dataKey} className="tooltip-row">
          <span className="tooltip-dot" style={{ background: p.color }} />
          <span className="tooltip-label">{p.name || p.dataKey}</span>
          {/* Number(): wie bisher wird eine Lücke (null) als 0 € gezeigt. */}
          <span className="tooltip-value">{fmtEUR(Number(p.value))}</span>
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
