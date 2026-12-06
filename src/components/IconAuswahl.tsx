import { useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import PopupAuswahl from "./PopupAuswahl.tsx";

// Auswahl eines Symbols für Konten und Positionen: Knopf mit dem aktuellen Symbol, darunter ein
// überlagerndes Feld mit Suche und Raster. Gleiche Liste für beide (src/lib/iconSchluessel.ts).

interface Props {
  value: string;
  onChange: (key: string) => void;
  optionen: readonly { key: string; label: string; suche: string }[];
  getIcon: (key: unknown) => LucideIcon;
}

function Raster({ value, onChange, optionen, getIcon, schliessen }: Props & { schliessen: () => void }) {
  const [suche, setSuche] = useState("");
  const begriff = suche.trim().toLowerCase();
  const treffer = begriff
    ? optionen.filter((o) => `${o.label} ${o.suche}`.toLowerCase().includes(begriff))
    : optionen;
  return (
    <>
      <label className="icon-auswahl-suche">
        <Search size={14} aria-hidden="true" />
        <input
          type="search"
          placeholder="Symbol suchen"
          aria-label="Symbol suchen"
          autoFocus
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
    </>
  );
}

export default function IconAuswahl(props: Props) {
  const { value, optionen, getIcon } = props;
  const Aktuell = getIcon(value);
  const label = optionen.find((o) => o.key === value)?.label ?? "";
  return (
    <PopupAuswahl
      beschriftung={`Symbol: ${label}`}
      breite={340}
      knopf={<><Aktuell size={16} /><span className="popup-knopf-text">{label}</span><ChevronDown size={14} aria-hidden="true" /></>}
    >
      {(schliessen) => <Raster {...props} schliessen={schliessen} />}
    </PopupAuswahl>
  );
}
