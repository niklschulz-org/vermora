import type { ReactNode } from "react";

// Karte mit Überschrift: der Grundbaustein aller Seiten (docs/design-system.md).

export default function Karte({ titel, className, children }: { titel: string; className?: string; children: ReactNode }) {
  return (
    <section className={className ? `panel-card karte ${className}` : "panel-card karte"}>
      <h2 className="karten-titel">{titel}</h2>
      {children}
    </section>
  );
}
