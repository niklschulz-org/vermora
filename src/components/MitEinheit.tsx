import type { ReactNode } from "react";

// Eingabefeld mit Einheit am rechten Rand (€, Stk., %). In den Werkzeugen steht die Einheit innerhalb der
// Beschriftung des Felds, Vorleseprogramme nennen sie dort also mit.
export default function MitEinheit({ einheit, children }: { einheit: string; children: ReactNode }) {
  return (
    <span className="feld-mit-einheit">
      {children}
      <span className="feld-einheit">{einheit}</span>
    </span>
  );
}
