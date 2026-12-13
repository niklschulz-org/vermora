import { useEffect, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Upload, AlertTriangle } from "lucide-react";
import { dekodiereCsv, parseCsvMitFormat } from "../lib/csvFormat.ts";
import { bisherigerKontostand } from "../lib/kontenKennzahlen.ts";
import { fmtEURFull } from "../lib/format.ts";
import { MONAT_NAMEN } from "../lib/monat.ts";
import type { Eintrag, Konto } from "../lib/typen.ts";
import { SYMBOL } from "../lib/symbolGroessen.ts";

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
  const [dragActive, setDragActive] = useState(false);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setErgebnis(null);
  }, [monatName, jahrKurz]);

  const zielMonat = `${monatName} ${jahrKurz}`;
  const monatIndex = MONAT_NAMEN.findIndex((n) => n === monatName);
  const jahrVoll = 2000 + Number(jahrKurz);

  const verarbeiteDatei = async (file: File | undefined) => {
    if (!file) return;
    const format = konto.csvFormat;
    if (!format) {
      setErgebnis({ art: "fehler", fehler: "Für dieses Konto ist noch kein CSV-Format eingerichtet. Richte es unter „Einstellungen“ beim Konto ein." });
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    let inhalt: string | null;
    try {
      inhalt = dekodiereCsv(new Uint8Array(await file.arrayBuffer()));
    } catch {
      setErgebnis({ art: "fehler", fehler: "Datei konnte nicht gelesen werden." });
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    const res = parseCsvMitFormat(inhalt, format, monatIndex, jahrVoll);
    inhalt = null; // Dateiinhalt diente nur der Berechnung, wird nicht weiter gehalten.

    if (res.fehler) {
      setErgebnis({ art: "fehler", fehler: `${res.fehler} Prüfe das CSV-Format unter „Einstellungen“ beim Konto.` });
    } else if (res.anzahl === 0) {
      setErgebnis({ art: "leer" });
    } else {
      const basis = bisherigerKontostand(entries, kontoId, zielMonat);
      if (basis === null) {
        // Ohne bekannten Vormonatsstand wäre „alt + Umsätze“ geraten – lieber nicht rechnen.
        setErgebnis({
          art: "fehler",
          fehler: `${res.anzahl} Buchung${res.anzahl === 1 ? "" : "en"} gefunden (${res.saldo >= 0 ? "+ " : ""}${fmtEURFull(res.saldo)}), aber im letzten früheren Monat ist für dieses Konto kein Kontostand eingetragen. Bitte trage den neuen Kontostand selbst ein.`,
        });
      } else {
        const neu = basis + res.saldo;
        setErgebnis({ art: "ok", anzahl: res.anzahl, saldo: res.saldo });
        onErgebnis(neu.toFixed(2).replace(".", ","));
      }
    }

    if (inputRef.current) inputRef.current.value = "";
  };

  // Die ganze Zeile nimmt die Datei an: Knapp daneben losgelassen, würde der Browser sie sonst
  // öffnen und die Eingaben wären weg.
  const ziehen = mitImport
    ? {
        onDragOver: (e: DragEvent) => { e.preventDefault(); setDragActive(true); },
        onDragLeave: (e: DragEvent<HTMLDivElement>) => {
          if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setDragActive(false);
        },
        onDrop: (e: DragEvent) => {
          e.preventDefault();
          setDragActive(false);
          verarbeiteDatei(e.dataTransfer.files?.[0]);
        },
      }
    : {};

  return (
    <div className="csv-zeile" {...ziehen}>
      <div className="field zeilen-feld">
        {name}
        {mitImport && (
          <button
            type="button"
            className={`csv-ablage${dragActive ? " active" : ""}`}
            aria-label={`CSV-Datei für ${konto.name} wählen oder hierher ziehen`}
            onClick={() => inputRef.current?.click()}
          >
            <Upload size={SYMBOL.klein} />
            <span>{dragActive ? "Loslassen" : "CSV"}</span>
          </button>
        )}
        {feld}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept=".csv"
        hidden
        onChange={(e) => verarbeiteDatei(e.target.files?.[0])}
      />

      {ergebnis?.art === "ok" && (
        <div className="csv-summe" role="status">
          {ergebnis.anzahl} Buchung{ergebnis.anzahl === 1 ? "" : "en"} ·{" "}
          <span className={ergebnis.saldo >= 0 ? "csv-saldo-positiv" : "csv-saldo-negativ"}>
            {ergebnis.saldo >= 0 ? "+ " : ""}{fmtEURFull(ergebnis.saldo)}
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
