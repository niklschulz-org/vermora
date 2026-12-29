import { useState } from "react";
import { ChevronDown, Upload } from "lucide-react";
import {
  DATUMSFOLGEN, DEZIMALZEICHEN, TRENNER, findeTabelle, leseBetrag, leseDatum, schlageFormatVor, tabelleFuer,
  type CsvFormat, type Datumsfolge, type Dezimalzeichen, type Trenner,
} from "../lib/csvFormat.ts";
import { fmtEURFull } from "../lib/format.ts";
import { SYMBOL } from "../lib/symbolGroessen.ts";
import { MONAT_NAMEN } from "../lib/monat.ts";
import Dialog from "./Dialog.tsx";
import PopupAuswahl from "./PopupAuswahl.tsx";
import AuswahlListe from "./AuswahlListe.tsx";
import { useDateiAblage, leseCsvDatei } from "./useDateiAblage.ts";
import useIstIPhone from "./useIstIPhone.ts";

const TRENNER_NAMEN: Record<Trenner, string> = { ";": "Semikolon ( ; )", ",": "Komma ( , )", "\t": "Tabulator" };
const DATUM_NAMEN: Record<Datumsfolge, string> = { TMJ: "Tag.Monat.Jahr", MTJ: "Monat/Tag/Jahr", JMT: "Jahr-Monat-Tag" };
const DEZIMAL_NAMEN: Record<Dezimalzeichen, string> = { ",": "Komma (1.234,56)", ".": "Punkt (1,234.56)" };
const VORSCHAU_ZEILEN = 5;

interface AuswahlProps<T extends string> {
  titel: string;
  wert: T | "";
  optionen: readonly { wert: T; name: string }[];
  onChange: (wert: T) => void;
}

function Auswahl<T extends string>({ titel, wert, optionen, onChange }: AuswahlProps<T>) {
  const name = optionen.find((o) => o.wert === wert)?.name ?? "Bitte wählen";
  return (
    <div className="field">
      <span>{titel}</span>
      <PopupAuswahl
        beschriftung={`${titel}: ${name}`}
        knopf={<><span className="popup-knopf-text">{name}</span><ChevronDown size={SYMBOL.text} aria-hidden="true" /></>}
      >
        {(schliessen) => (
          <AuswahlListe
            gewaehlt={wert}
            onWahl={(neu) => { onChange(neu); schliessen(); }}
            eintraege={optionen.map((o) => ({ wert: o.wert, inhalt: o.name }))}
          />
        )}
      </PopupAuswahl>
    </div>
  );
}

interface Props {
  bisher: CsvFormat | null;
  onClose: () => void;
  onSave: (format: CsvFormat) => void;
}

// Konfigurator für das CSV-Format eines Kontos: Beispiel-Export wählen, Vorschlag prüfen, speichern.
// Die Datei bleibt nur im Arbeitsspeicher, solange das Fenster offen ist; gespeichert werden allein
// die Spaltennamen und die Schreibweise.
export default function CsvKonfigurator({ bisher, onClose, onSave }: Props) {
  const iphone = useIstIPhone();
  const [text, setText] = useState<string | null>(null);
  const [format, setFormat] = useState<CsvFormat | null>(null);
  const [fehler, setFehler] = useState("");
  const verarbeiteDatei = async (file: File) => {
    setFehler("");
    try {
      const inhalt = await leseCsvDatei(file);
      // Passt das gespeicherte Format zur Datei, gilt es weiter; sonst ein neuer Vorschlag.
      const tabelle = findeTabelle(inhalt);
      const vorschlag = bisher && tabelleFuer(inhalt, bisher) ? bisher : tabelle && schlageFormatVor(tabelle);
      if (!vorschlag) {
        setText(null);
        setFehler("In dieser Datei wurde keine Tabelle erkannt.");
      } else {
        setText(inhalt);
        setFormat(vorschlag);
      }
    } catch {
      setFehler("Datei konnte nicht gelesen werden.");
    }
  };
  const ablage = useDateiAblage(verarbeiteDatei);

  // Bei anderem Trennzeichen ändern sich die Spalten – dann neu vorschlagen.
  const setTrenner = (trenner: Trenner) => {
    if (text === null) return;
    const tabelle = findeTabelle(text, trenner);
    setFormat(tabelle ? schlageFormatVor(tabelle) : { spalteDatum: "", spalteBetrag: "", trenner, datumsfolge: "TMJ", dezimal: "," });
  };
  const aendere = (teil: Partial<CsvFormat>) => setFormat((f) => f && { ...f, ...teil });

  const gewaehlt = format && format.spalteDatum !== "" && format.spalteBetrag !== "" ? format : null;
  const tabelle = text === null || !format ? null : gewaehlt ? tabelleFuer(text, gewaehlt) : findeTabelle(text, format.trenner);
  const spalten = [...new Set((tabelle?.spalten ?? []).filter((s) => s !== ""))].map((s) => ({ wert: s, name: s }));

  let lesbar = 0;
  let gesamt = 0;
  const vorschau: { datum: string; betrag: string; gelesen: string }[] = [];
  if (tabelle && gewaehlt) {
    const idxDatum = tabelle.spalten.indexOf(gewaehlt.spalteDatum);
    const idxBetrag = tabelle.spalten.indexOf(gewaehlt.spalteBetrag);
    for (const zeile of tabelle.zeilen) {
      const datum = zeile[idxDatum] ?? "";
      const betrag = zeile[idxBetrag] ?? "";
      const tag = leseDatum(datum, gewaehlt.datumsfolge);
      const wert = leseBetrag(betrag, gewaehlt.dezimal);
      gesamt += 1;
      const ok = tag !== null && wert !== null;
      if (ok) lesbar += 1;
      // Monat ausgeschrieben, damit vertauschter Tag und Monat auffallen.
      const gelesen = ok ? `${tag.tag}. ${MONAT_NAMEN[tag.monat - 1]} ${tag.jahr} · ${fmtEURFull(wert)}` : "nicht lesbar";
      if (vorschau.length < VORSCHAU_ZEILEN) vorschau.push({ datum, betrag, gelesen });
    }
  }
  const speicherbar = gewaehlt !== null && gewaehlt.spalteDatum !== gewaehlt.spalteBetrag && lesbar > 0;

  return (
    <Dialog
      titel="CSV-Format bearbeiten"
      onClose={onClose}
      breit
      aktionen={<>
        <button type="button" className="btn-primary" disabled={!speicherbar} onClick={() => { if (gewaehlt) onSave(gewaehlt); }}>
          Format speichern
        </button>
      </>}
    >
      <button
        type="button"
        className={`csv-dropzone${ablage.zieht ? " active" : ""}`}
        {...ablage.ziehen}
        onClick={ablage.oeffnen}
      >
        <Upload size={SYMBOL.normal} aria-hidden="true" />
        <span>{text !== null ? "Andere Datei wählen" : iphone ? "Beispiel-Export deiner Bank auswählen" : "Beispiel-Export deiner Bank hierher ziehen oder klicken"}</span>
      </button>
      <input {...ablage.feld} accept=".csv,.txt" />
      {fehler && <div className="csv-ergebnis fehler" role="status">{fehler}</div>}

      {format && text !== null && (
        <>
          <div className="field-grid">
            <Auswahl titel="Spalte mit Datum" wert={format.spalteDatum} optionen={spalten} onChange={(spalteDatum) => aendere({ spalteDatum })} />
            <Auswahl titel="Spalte mit Betrag" wert={format.spalteBetrag} optionen={spalten} onChange={(spalteBetrag) => aendere({ spalteBetrag })} />
            <Auswahl titel="Datum geschrieben als" wert={format.datumsfolge} optionen={DATUMSFOLGEN.map((w) => ({ wert: w, name: DATUM_NAMEN[w] }))} onChange={(datumsfolge) => aendere({ datumsfolge })} />
            <Auswahl titel="Dezimalzeichen" wert={format.dezimal} optionen={DEZIMALZEICHEN.map((w) => ({ wert: w, name: DEZIMAL_NAMEN[w] }))} onChange={(dezimal) => aendere({ dezimal })} />
            <Auswahl titel="Spalten getrennt durch" wert={format.trenner} optionen={TRENNER.map((w) => ({ wert: w, name: TRENNER_NAMEN[w] }))} onChange={setTrenner} />
          </div>

          {gewaehlt && (
            <>
              <table className="csv-vorschau">
                <caption>Beispiel ausgelesener Zeilen</caption>
                <thead>
                  <tr><th scope="col">Datum in der Datei</th><th scope="col">Betrag in der Datei</th><th scope="col">Gelesen als</th></tr>
                </thead>
                <tbody>
                  {vorschau.map((z, i) => (
                    <tr key={i}>
                      <td className="num">{z.datum}</td>
                      <td className="num">{z.betrag}</td>
                      <td className="num">{z.gelesen}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="csv-format-hinweis">{lesbar} von {gesamt} Zeilen lesbar.</p>
              {lesbar < gesamt && (
                <div className="warn-box">Prüfe die ausgelesenen Zeilen vor dem Speichern.</div>
              )}
            </>
          )}
        </>
      )}
    </Dialog>
  );
}
