import type { LucideIcon } from "lucide-react";

// Symbol im farbig hinterlegten Kästchen, für Konten und Positionen (Einstellungen, Rechner).
export default function Avatar({ Symbol, farbe, gross = false }: { Symbol: LucideIcon; farbe: string; gross?: boolean }) {
  return (
    <span
      className={`asset-avatar${gross ? " gross" : ""}`}
      style={{ background: `color-mix(in srgb, ${farbe} 16%, transparent)`, color: farbe }}
      aria-hidden="true"
    >
      <Symbol size={gross ? 22 : 16} />
    </span>
  );
}

/** Kästchen mit fettem Namen daneben, wie in den Einstellungen. */
export function SymbolName({ Symbol, farbe, name }: { Symbol: LucideIcon; farbe: string; name: string }) {
  return (
    <span className="symbol-name">
      <Avatar Symbol={Symbol} farbe={farbe} gross />
      {name}
    </span>
  );
}
