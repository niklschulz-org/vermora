import type { LucideIcon } from "lucide-react";
import { SYMBOL } from "../lib/symbolGroessen.ts";

// Symbol im farbig hinterlegten Kästchen, für Konten und Positionen (Karten, Einstellungen, Werkzeuge).
export default function Avatar({ Symbol, farbe }: { Symbol: LucideIcon; farbe: string }) {
  return (
    <span
      className="asset-avatar"
      style={{ background: `color-mix(in srgb, ${farbe} 16%, transparent)`, color: farbe }}
      aria-hidden="true"
    >
      <Symbol size={SYMBOL.normal} />
    </span>
  );
}

/** Kästchen mit Namen daneben, Schrift wie in den Karten der Übersicht. */
export function SymbolName({ Symbol, farbe, name }: { Symbol: LucideIcon; farbe: string; name: string }) {
  return (
    <span className="symbol-name">
      <Avatar Symbol={Symbol} farbe={farbe} />
      {name}
    </span>
  );
}
