import type { ReactNode } from "react";

// Eingabefeld mit Einheit am rechten Rand (€, Stk.). Die Einheit steht innerhalb der Beschriftung des
// Felds, Vorleseprogramme nennen sie also mit.
export default function MitEinheit({ einheit, children }: { einheit: string; children: ReactNode }) {
  return (
    <span className="feld-mit-einheit">
      {children}
      <span className="feld-einheit">{einheit}</span>
    </span>
  );
}
