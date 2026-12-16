import { useEffect, useState, type ReactNode } from "react";
import { Upload, AlertTriangle } from "lucide-react";
import { parseCsvMitFormat } from "../lib/csvFormat.ts";
import { bisherigerKontostand, kontostandNachUmsaetzen } from "../lib/kontenKennzahlen.ts";
import { fmtEURFull, fmtVeraenderung } from "../lib/format.ts";
import { alsEingabe } from "../lib/eingabeHelpers.ts";
import { tonKlasse } from "../lib/vergleich.ts";
import { MONAT_NAMEN } from "../lib/monat.ts";
import type { Eintrag, Konto } from "../lib/typen.ts";
import { SYMBOL } from "../lib/symbolGroessen.ts";
import { useDateiAblage, leseCsvDatei } from "./useDateiAblage.ts";

type Ergebnis =
  | { art: "fehler"; fehler: string }
  | { art: "leer" }
  | { art: "ok"; anzahl: number; saldo: number };

interface Props {
  konto: Konto;
  entries: Eintrag[];
  monatName: string;
  jahrKurz: string;
  /** Neuer Kontostand als Eingabetext, z. B. "1234,50". */
  onErgebnis: (wert: string) => void;
  /** Ohne Import (Bearbeiten) bleibt nur die Zeile. */
  mitImport: boolean;
  /** Name und Eingabefeld der Kontozeile; die Ablagefläche steht dazwischen. */
  name: ReactNode;
  feld: ReactNode;
}

// Lädt die CSV nur clientseitig (File API) und wertet sie direkt im Speicher aus — kein
// Server-Upload, kein localStorage/sessionStorage. Nach der Berechnung wird weder der Datei-
// inhalt noch das File-Objekt weiter referenziert; der <input>-Wert wird zurückgesetzt.
export default function CsvImportKonto({ konto, entries, monatName, jahrKurz, onErgebnis, mitImport, name, feld }: Props) {
  const kontoId = konto.id;
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);

  useEffect(() => {
    setErgebnis(null);
  }, [monatName, jahrKurz]);

  const zielMonat = `${monatName} ${jahrKurz}`;
  const monatIndex = MONAT_NAMEN.findIndex((n) => n === monatName);
  const jahrVoll = 2000 + Number(jahrKurz);

  const verarbeiteDatei = async (file: File) => {
    const format = konto.csvFormat;
    if (!format) {
      setErgebnis({ art: "fehler", fehler: "Für dieses Konto ist noch kein CSV-Format eingerichtet. Richte es unter „Einstellungen“ beim Konto ein." });
      return;
    }
    let inhalt: string | null;
    try {
      inhalt = await leseCsvDatei(file);
    } catch {
      setErgebnis({ art: "fehler", fehler: "Datei konnte nicht gelesen werden." });
      return;
    }

    const res = parseCsvMitFormat(inhalt, format, monatIndex, jahrVoll);
    inhalt = null; // Dateiinhalt diente nur der Berechnung, wird nicht weiter gehalten.

    if (res.fehler) {
      setErgebnis({ art: "fehler", fehler: `${res.fehler} Prüfe das CSV-Format unter „Einstellungen“ beim Konto.` });
    } else if (res.anzahl === 0) {
      setErgebnis({ art: "leer" });
    } else {
      const neu = kontostandNachUmsaetzen(bisherigerKontostand(entries, kontoId, zielMonat), res.saldo);
      if (neu === null) {
        // Ohne bekannten Vormonatsstand wäre „alt + Umsätze“ geraten – lieber nicht rechnen.
        setErgebnis({
          art: "fehler",
          fehler: `${res.anzahl} Buchung${res.anzahl === 1 ? "" : "en"} gefunden (${fmtVeraenderung(res.saldo)}), aber im letzten früheren Monat ist für dieses Konto kein Kontostand eingetragen. Bitte trage den neuen Kontostand selbst ein.`,
        });
      } else {
        setErgebnis({ art: "ok", anzahl: res.anzahl, saldo: res.saldo });
        onErgebnis(alsEingabe(neu.toFixed(2)));
      }
    }
  };
  const ablage = useDateiAblage(verarbeiteDatei);

  // Die ganze Zeile nimmt die Datei an: Knapp daneben losgelassen, würde der Browser sie sonst
  // öffnen und die Eingaben wären weg.
  const ziehen = mitImport ? ablage.ziehen : {};

  return (
    <div className="csv-zeile" {...ziehen}>
      <div className="field zeilen-feld">
        {name}
        {mitImport && (
          <button
            type="button"
            className={`csv-ablage${ablage.zieht ? " active" : ""}`}
            aria-label={`CSV-Datei für ${konto.name} wählen oder hierher ziehen`}
            onClick={ablage.oeffnen}
          >
            <Upload size={SYMBOL.klein} />
            <span>{ablage.zieht ? "Loslassen" : "CSV"}</span>
          </button>
        )}
        {feld}
      </div>
      <input {...ablage.feld} accept=".csv" />

      {ergebnis?.art === "ok" && (
        <div className="csv-summe" role="status">
          {ergebnis.anzahl} Buchung{ergebnis.anzahl === 1 ? "" : "en"} ·{" "}
          <span className={`csv-saldo ${tonKlasse(ergebnis.saldo)}`}>
            {fmtVeraenderung(ergebnis.saldo)}
          </span>
        </div>
      )}
      {ergebnis && ergebnis.art !== "ok" && (
        <div className={`csv-ergebnis${ergebnis.art === "fehler" ? " fehler" : " hinweis"}`} role="status">
          <AlertTriangle size={SYMBOL.klein} />
          <span>{ergebnis.art === "fehler" ? ergebnis.fehler : `Keine Umsätze für ${zielMonat} gefunden.`}</span>
        </div>
      )}
    </div>
  );
}
