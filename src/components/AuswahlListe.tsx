import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { SYMBOL } from "../lib/symbolGroessen.ts";

// Liste in einer aufklappenden Auswahl (PopupAuswahl): ein Knopf je Eintrag, der gewählte mit Haken.

interface Eintrag<W extends string> {
  wert: W;
  inhalt: ReactNode;
  /** Steht vor dem Inhalt, z. B. ein Farbpunkt. */
  vorne?: ReactNode;
}

interface Props<W extends string> {
  eintraege: readonly Eintrag<W>[];
  gewaehlt: string;
  onWahl: (wert: W) => void;
}

export default function AuswahlListe<W extends string>({ eintraege, gewaehlt, onWahl }: Props<W>) {
  return (
    <div className="auswahl-liste">
      {eintraege.map((e) => (
        <button
          key={e.wert}
          type="button"
          className={`auswahl-eintrag${e.wert === gewaehlt ? " active" : ""}`}
          aria-pressed={e.wert === gewaehlt}
          onClick={() => onWahl(e.wert)}
        >
          {e.vorne}
          <span className="auswahl-eintrag-name">{e.inhalt}</span>
          {e.wert === gewaehlt && <Check size={SYMBOL.text} aria-hidden="true" />}
        </button>
      ))}
    </div>
  );
}
