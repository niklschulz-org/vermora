import { useEffect, useRef, useState } from "react";
import { Upload, CheckCircle2, AlertTriangle } from "lucide-react";
import { dekodiereCsv, werteCsvAus } from "../lib/csvFormat.ts";
import { bisherigerKontostand } from "../lib/kontenKennzahlen.ts";
import { fmtEURFull } from "../lib/format.ts";
import { MONAT_NAMEN } from "../lib/monat.ts";
import type { Eintrag, Konto } from "../lib/typen.ts";
import KontoAuswahl from "./KontoAuswahl.tsx";
import { SYMBOL } from "../lib/symbolGroessen.ts";

type Ergebnis =
  | { art: "fehler"; fehler: string }
  | { art: "leer" }
  | { art: "ok"; anzahl: number; saldo: number; neuerKontostand: number };

interface Props {
  konten: Konto[];
  entries: Eintrag[];
  monatName: string;
  jahrKurz: string;
  /** Neuer Kontostand als Eingabetext, z. B. "1234,50". */
  onErgebnis: (kontoId: string, wert: string) => void;
}

// Lädt die CSV nur clientseitig (File API) und wertet sie direkt im Speicher aus — kein
// Server-Upload, kein localStorage/sessionStorage. Nach der Berechnung wird weder der Datei-
// inhalt noch das File-Objekt weiter referenziert; der <input>-Wert wird zurückgesetzt.
export default function CsvImportKonto({ konten, entries, monatName, jahrKurz, onErgebnis }: Props) {
  const [kontoId, setKontoId] = useState(konten[0]?.id ?? "");
  const [dragActive, setDragActive] = useState(false);
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setErgebnis(null);
  }, [monatName, jahrKurz, kontoId]);

  if (konten.length === 0) return null;

  const zielMonat = `${monatName} ${jahrKurz}`;
  const monatIndex = MONAT_NAMEN.findIndex((n) => n === monatName);
  const jahrVoll = 2000 + Number(jahrKurz);

  const verarbeiteDatei = async (file: File | undefined) => {
    if (!file) return;
    let inhalt: string | null;
    try {
      inhalt = dekodiereCsv(new Uint8Array(await file.arrayBuffer()));
    } catch {
      setErgebnis({ art: "fehler", fehler: "Datei konnte nicht gelesen werden." });
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    const format = konten.find((k) => k.id === kontoId)?.csvFormat;
    const res = werteCsvAus(inhalt, format, monatIndex, jahrVoll);
    inhalt = null; // Dateiinhalt diente nur der Berechnung, wird nicht weiter gehalten.

    if (res.fehler) {
      const hilfe = format ? "Prüfe das CSV-Format" : "Richte das CSV-Format ein";
      setErgebnis({ art: "fehler", fehler: `${res.fehler} ${hilfe} unter „Einstellungen“ beim Konto.` });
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
        setErgebnis({ art: "ok", anzahl: res.anzahl, saldo: res.saldo, neuerKontostand: neu });
        onErgebnis(kontoId, neu.toFixed(2).replace(".", ","));
      }
    }

    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="csv-import">
      {konten.length > 1 && (
        <div className="field csv-import-konto-feld">
          <span>Konto für CSV-Import</span>
          <KontoAuswahl titel="Konto für CSV-Import" konten={konten} value={kontoId} onChange={setKontoId} />
        </div>
      )}

      <div
        className={`csv-dropzone${dragActive ? " active" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          verarbeiteDatei(e.dataTransfer.files?.[0]);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
      >
        <Upload size={SYMBOL.normal} />
        <span>CSV-Datei hierher ziehen oder klicken zum Auswählen</span>
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          hidden
          onChange={(e) => verarbeiteDatei(e.target.files?.[0])}
        />
      </div>

      {ergebnis && (
        <div className={`csv-ergebnis${ergebnis.art === "fehler" ? " fehler" : ergebnis.art === "leer" ? " hinweis" : ""}`}>
          {ergebnis.art === "fehler" ? (
            <>
              <AlertTriangle size={SYMBOL.klein} />
              <span>{ergebnis.fehler}</span>
            </>
          ) : ergebnis.art === "leer" ? (
            <>
              <AlertTriangle size={SYMBOL.klein} />
              <span>Keine Umsätze für {zielMonat} gefunden.</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={SYMBOL.klein} />
              <span>
                {ergebnis.anzahl} Buchung{ergebnis.anzahl === 1 ? "" : "en"} für {zielMonat} gefunden ·{" "}
                <span className={ergebnis.saldo >= 0 ? "csv-saldo-positiv" : "csv-saldo-negativ"}>
                  {ergebnis.saldo >= 0 ? "+ " : ""}{fmtEURFull(ergebnis.saldo)}
                </span>
                {" · Neuer Kontostand: "}
                <strong>{fmtEURFull(ergebnis.neuerKontostand)}</strong>
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
