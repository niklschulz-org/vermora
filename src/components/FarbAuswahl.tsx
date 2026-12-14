import { ChevronDown } from "lucide-react";
import { FARB_OPTIONEN } from "../lib/farben.ts";
import PopupAuswahl from "./PopupAuswahl.tsx";
import AuswahlListe from "./AuswahlListe.tsx";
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
        <AuswahlListe
          gewaehlt={value}
          onWahl={(farbe) => { onChange(farbe); schliessen(); }}
          eintraege={FARB_OPTIONEN.map((f) => ({ wert: f.key, inhalt: f.label, vorne: <span className="farb-punkt" style={{ background: f.css }} /> }))}
        />
      )}
    </PopupAuswahl>
  );
}
