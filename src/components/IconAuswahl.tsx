import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";

// Auswahl eines Symbols für Konten und Positionen: Knopf mit dem aktuellen Symbol, darunter ein Feld
// mit Suche und Raster. Gleiche Liste für beide (src/lib/iconSchluessel.ts). Escape oder Klick
// daneben schließt; das Suchfeld nimmt den Fokus beim Öffnen.

interface Props {
  value: string;
  onChange: (key: string) => void;
  optionen: readonly { key: string; label: string; suche: string }[];
  getIcon: (key: unknown) => LucideIcon;
  /** Beschriftung für Vorleseprogramme, z. B. „Symbol für Girokonto“. */
  beschriftung: string;
  className?: string;
}

export default function IconAuswahl({ value, onChange, optionen, getIcon, beschriftung, className = "" }: Props) {
  const [offen, setOffen] = useState(false);
  const [suche, setSuche] = useState("");
  const huelle = useRef<HTMLDivElement>(null);
  const sucheFeld = useRef<HTMLInputElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!offen) return;
    sucheFeld.current?.focus();
    const ausserhalb = (e: MouseEvent) => {
      if (huelle.current && !huelle.current.contains(e.target as Node)) setOffen(false);
    };
    document.addEventListener("mousedown", ausserhalb);
    return () => document.removeEventListener("mousedown", ausserhalb);
  }, [offen]);

  const Aktuell = getIcon(value);
  const aktuellLabel = optionen.find((o) => o.key === value)?.label ?? "";
  const begriff = suche.trim().toLowerCase();
  const treffer = begriff
    ? optionen.filter((o) => `${o.label} ${o.suche}`.toLowerCase().includes(begriff))
    : optionen;

  const schliessen = () => { setOffen(false); setSuche(""); };

  return (
    <div
      className={`icon-auswahl ${className}`}
      ref={huelle}
      onKeyDown={(e) => { if (e.key === "Escape" && offen) { e.stopPropagation(); schliessen(); } }}
    >
      <button
        type="button"
        className="icon-auswahl-knopf"
        aria-label={`${beschriftung}: ${aktuellLabel}`}
        aria-expanded={offen}
        aria-controls={panelId}
        onClick={() => (offen ? schliessen() : setOffen(true))}
      >
        <Aktuell size={16} />
        <span className="icon-auswahl-name">{aktuellLabel}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {offen && (
        <div className="icon-auswahl-feld" id={panelId}>
          <label className="icon-auswahl-suche">
            <Search size={14} aria-hidden="true" />
            <input
              ref={sucheFeld}
              type="search"
              placeholder="Symbol suchen"
              aria-label="Symbol suchen"
              value={suche}
              onChange={(e) => setSuche(e.target.value)}
            />
          </label>
          {treffer.length === 0 ? (
            <div className="icon-auswahl-leer">Kein Symbol gefunden.</div>
          ) : (
            <div className="icon-auswahl-raster">
              {treffer.map((o) => {
                const Symbol = getIcon(o.key);
                return (
                  <button
                    key={o.key}
                    type="button"
                    className={`icon-auswahl-symbol${o.key === value ? " active" : ""}`}
                    title={o.label}
                    aria-label={o.label}
                    aria-pressed={o.key === value}
                    onClick={() => { onChange(o.key); schliessen(); }}
                  >
                    <Symbol size={18} />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
