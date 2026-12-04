import type { GeleseneSicherung } from "../daten/backup.ts";
import { fmtZeitpunkt } from "../lib/format.ts";

interface Props {
  dateiname: string;
  sicherung: GeleseneSicherung;
  onBestaetigen: () => void;
  onAbbrechen: () => void;
}

// Zeigt vor dem Import, was in der Datei steckt. Erst „Ja“ ersetzt die Daten.
export default function ImportVorschau({ dateiname, sicherung, onBestaetigen, onAbbrechen }: Props) {
  const { format, exportedAt, geraet, vorschau } = sicherung;

  const herkunft = format === "alt"
    ? "Älteres Format (Export der bisherigen App)"
    : ["Erstellt", exportedAt ? `am ${fmtZeitpunkt(exportedAt)}` : null, geraet ? `auf ${geraet}` : null]
      .filter((teil) => teil !== null)
      .join(" ");

  const zeitraum = vorschau.anzahlMonate === 0
    ? "Keine Monate"
    : `${vorschau.anzahlMonate} ${vorschau.anzahlMonate === 1 ? "Monat" : "Monate"}: ${vorschau.ersterMonat} bis ${vorschau.letzterMonat}`;

  return (
    <div className="import-vorschau">
      <div className="import-vorschau-titel">Sicherung „{dateiname}“</div>
      <div>{herkunft}</div>
      <div>{zeitraum}</div>
      <div>Konten: {vorschau.konten.join(", ") || "keine"}</div>
      <div>Positionen: {vorschau.positionen.join(", ") || "keine"}</div>
      <div className="confirm-inline">
        <span>Import ersetzt alle aktuellen Daten. Fortfahren?</span>
        <button className="confirm-yes" onClick={onBestaetigen}>Ja</button>
        <button onClick={onAbbrechen}>Abbrechen</button>
      </div>
    </div>
  );
}
