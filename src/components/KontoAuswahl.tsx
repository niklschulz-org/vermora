import { Check, ChevronDown } from "lucide-react";
import { farbeFuerKonto } from "../lib/berechnungen.ts";
import { getKontoIcon } from "../lib/kontoIcons.ts";
import type { Konto } from "../lib/typen.ts";
import { SymbolName } from "./Avatar.tsx";
import PopupAuswahl from "./PopupAuswahl.tsx";
import { SYMBOL } from "../lib/symbolGroessen.ts";

// Auswahl eines Kontos im selben Stil wie Symbol und Farbe: Knopf mit Kontosymbol und Name,
// darunter ein überlagerndes Feld mit allen Konten.

interface Props {
  /** Wofür gewählt wird, z. B. „Konto für CSV-Import“. */
  titel: string;
  konten: Konto[];
  value: string;
  onChange: (kontoId: string) => void;
}

export default function KontoAuswahl({ titel, konten, value, onChange }: Props) {
  const aktuell = konten.find((k) => k.id === value) ?? konten[0];
  if (!aktuell) return null;
  const Symbol = getKontoIcon(aktuell.icon);
  return (
    <PopupAuswahl
      beschriftung={`${titel}: ${aktuell.name}`}
      knopf={<><Symbol size={SYMBOL.normal} color={farbeFuerKonto(aktuell)} aria-hidden="true" /><span className="popup-knopf-text">{aktuell.name}</span><ChevronDown size={SYMBOL.text} aria-hidden="true" /></>}
    >
      {(schliessen) => (
        <div className="auswahl-liste">
          {konten.map((k) => (
            <button
              key={k.id}
              type="button"
              className={`auswahl-eintrag${k.id === aktuell.id ? " active" : ""}`}
              aria-pressed={k.id === aktuell.id}
              onClick={() => { onChange(k.id); schliessen(); }}
            >
              <span className="auswahl-eintrag-name">
                <SymbolName Symbol={getKontoIcon(k.icon)} farbe={farbeFuerKonto(k)} name={k.name} />
              </span>
              {k.id === aktuell.id && <Check size={SYMBOL.text} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </PopupAuswahl>
  );
}
