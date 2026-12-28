import type { FormEvent, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import Dialog from "./Dialog.tsx";
import useIstIPhone from "./useIstIPhone.ts";
import { SymbolName } from "./Avatar.tsx";
import { MONAT_NAMEN } from "../lib/monat.ts";
import { jahreOptionen } from "../lib/eingabeHelpers.ts";
import BlaetterKnopf from "./BlaetterKnopf.tsx";

// Gemeinsamer Rahmen für „Neuer Bestand“, „Neue Investition“ und den Rebalancing-Rechner
// (ADR 0010): Eingabe, Knöpfe unten; der Rechner zeigt zusätzlich rechts laufend das Ergebnis.

interface Props {
  titel: string;
  /** Monatswahl in der Kopfzeile. */
  monat?: ReactNode;
  onClose: () => void;
  onSubmit?: ((e: FormEvent<HTMLFormElement>) => void) | undefined;
  aktionen: ReactNode;
  /** Ergebnis-Spalte rechts; ohne sie steht die Eingabe über die volle Breite. */
  ergebnis?: ReactNode;
  /** Warnungen und Fehler; bleiben über den Knöpfen sichtbar. */
  hinweise?: ReactNode;
  children: ReactNode;
}

export default function Arbeitsfenster({ titel, monat, onClose, onSubmit, aktionen, ergebnis, hinweise, children }: Props) {
  return (
    <Dialog
      titel={<span className="arbeit-titel"><span>{titel}</span>{monat}</span>}
      onClose={onClose}
      onSubmit={onSubmit}
      aktionen={aktionen}
      arbeitsfenster
    >
      {ergebnis === undefined ? (
        <>
          {children}
          <div className="arbeit-hinweise">{hinweise}</div>
        </>
      ) : (
        <div className="arbeit-raster">
          <div className="arbeit-eingabe">{children}</div>
          <div className="arbeit-ergebnis">{ergebnis}</div>
        </div>
      )}
    </Dialog>
  );
}

/** Knöpfe unter den Erfassungsmasken. `trotzdem`: Es steht noch eine Warnung an. */
export function SpeichernAktionen({ onClose, saving, trotzdem }: { onClose: () => void; saving: boolean; trotzdem: boolean }) {
  const iphone = useIstIPhone();
  return (
    <>
      {/* Am iPhone genügt das ✕ oben. */}
      {!iphone && <button type="button" className="btn-secondary" onClick={onClose}>Abbrechen</button>}
      <button type="submit" className="btn-primary" disabled={saving}>
        {trotzdem ? "Trotzdem speichern" : "Speichern"}
      </button>
    </>
  );
}

interface MonatsWahlProps {
  monatName: string;
  jahr: string;
  /** Fest vorgegebener Monat: ohne Pfeile. */
  gesperrt: boolean;
  onChange: (monatName: string, jahr: string) => void;
}

export function MonatsWahl({ monatName, jahr, gesperrt, onChange }: MonatsWahlProps) {
  const jahre = jahreOptionen();
  const index = MONAT_NAMEN.findIndex((m) => m === monatName);
  // Position in der Reihe aller wählbaren Monate.
  const stelle = jahre.indexOf(jahr) * 12 + index;
  const gehe = (schritt: number) => {
    const neu = stelle + schritt;
    const neuerMonat = MONAT_NAMEN[neu % 12];
    const neuesJahr = jahre[Math.floor(neu / 12)];
    if (neu >= 0 && neuerMonat && neuesJahr) onChange(neuerMonat, neuesJahr);
  };
  return (
    <span className="monats-wahl">
      {!gesperrt && (
        <BlaetterKnopf richtung="zurueck" label="Monat zurück" disabled={stelle <= 0} onClick={() => gehe(-1)} />
      )}
      <span className="monats-wahl-text" aria-live="polite">{monatName} 20{jahr}</span>
      {!gesperrt && (
        <BlaetterKnopf richtung="vor" label="Monat vor" disabled={stelle >= jahre.length * 12 - 1} onClick={() => gehe(1)} />
      )}
    </span>
  );
}

interface PostenProps {
  Symbol: LucideIcon;
  farbe: string;
  name: string;
  /** Kerninformation, groß. */
  wert: ReactNode;
  /** Ergänzung rechts daneben. */
  zusatz?: ReactNode;
  /** Gesetzt: Der Wert zählt und steht kräftig statt grau. */
  betont: boolean;
  children?: ReactNode;
}

/** Ergebnis je Konto oder Position. */
export function ErgebnisPosten({ Symbol, farbe, name, wert, zusatz, betont, children }: PostenProps) {
  return (
    <div className={`posten${betont ? " betont" : ""}`}>
      <div className="posten-name"><SymbolName Symbol={Symbol} farbe={farbe} name={name} /></div>
      <div className="posten-werte">
        <strong className="num">{wert}</strong>
        {zusatz !== undefined && <span className="num">{zusatz}</span>}
      </div>
      {children}
    </div>
  );
}

export function ErgebnisZeile({ label, wert, zusatz }: { label: ReactNode; wert: ReactNode; zusatz?: ReactNode }) {
  return (
    <div className="ergebnis-zeile">
      <span>{label}</span>
      <span className="num">{wert}{zusatz !== undefined && <span className="ergebnis-zusatz">{zusatz}</span>}</span>
    </div>
  );
}
