import { Check, ChevronDown } from "lucide-react";
import { FARB_OPTIONEN } from "../lib/farben.ts";
import PopupAuswahl from "./PopupAuswahl.tsx";
import { SYMBOL } from "../lib/symbolGroessen.ts";

// Auswahl der Farbe eines Kontos, einer Position oder des Depots: Knopf mit Farbpunkt und Name, darunter ein
// überlagerndes Feld mit allen Farben samt Namen (nie nur Farbe allein, auch für Vorleseprogramme).

interface Props {
  value: string;
  onChange: (farbe: string) => void;
}

export default function FarbAuswahl({ value, onChange }: Props) {
  const aktuell = FARB_OPTIONEN.find((f) => f.key === value) ?? FARB_OPTIONEN[0];
  if (!aktuell) return null;
  return (
    <PopupAuswahl
      beschriftung={`Farbe: ${aktuell.label}`}
      breite={220}
      knopf={<><span className="farb-punkt" style={{ background: aktuell.css }} /><span className="popup-knopf-text">{aktuell.label}</span><ChevronDown size={SYMBOL.text} aria-hidden="true" /></>}
    >
      {(schliessen) => (
        <div className="auswahl-liste">
          {FARB_OPTIONEN.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`auswahl-eintrag${f.key === value ? " active" : ""}`}
              aria-pressed={f.key === value}
              onClick={() => { onChange(f.key); schliessen(); }}
            >
              <span className="farb-punkt" style={{ background: f.css }} />
              <span className="auswahl-eintrag-name">{f.label}</span>
              {f.key === value && <Check size={SYMBOL.text} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </PopupAuswahl>
  );
}
