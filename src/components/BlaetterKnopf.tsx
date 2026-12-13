import { ChevronLeft, ChevronRight } from "lucide-react";
import { SYMBOL } from "../lib/symbolGroessen.ts";

// Pfeil zum Blättern (Jahr in der Monatsübersicht, Monat in den Werkzeugen).

interface Props {
  richtung: "zurueck" | "vor";
  /** Beschriftung für Vorleseprogramme. */
  label: string;
  disabled: boolean;
  onClick: () => void;
}

export default function BlaetterKnopf({ richtung, label, disabled, onClick }: Props) {
  const Pfeil = richtung === "zurueck" ? ChevronLeft : ChevronRight;
  return (
    <button type="button" className="icon-btn blaettern" onClick={onClick} disabled={disabled} aria-label={label}>
      <Pfeil size={SYMBOL.gross} />
    </button>
  );
}
