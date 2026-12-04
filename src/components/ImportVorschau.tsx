import { useState } from "react";
import { AlertTriangle } from "lucide-react";
import type { GeleseneSicherung, ImportWarnung } from "../daten/backup.ts";
import { fmtZeitpunkt } from "../lib/format.ts";

interface Props {
  dateiname: string;
  sicherung: GeleseneSicherung;
  /** Gesetzt, wenn auf diesem Gerät neuere Änderungen verloren gingen. */
  warnung: ImportWarnung | null;
  /** Sichert den aktuellen Stand als Datei, bevor importiert wird. */
  onSichern: () => Promise<void>;
  onBestaetigen: () => void;
  onAbbrechen: () => void;
}

function warntext(warnung: ImportWarnung): string {
  const geraet = fmtZeitpunkt(warnung.geraetStand);
  return warnung.art === "geraetNeuer"
    ? `Auf diesem Gerät wurde am ${geraet} etwas geändert, nach dem Stand dieser Datei (${fmtZeitpunkt(warnung.dateiStand)}). Diese Änderungen gehen beim Import verloren.`
    : `Die Datei enthält keinen Zeitpunkt. Auf diesem Gerät wurde zuletzt am ${geraet} etwas geändert; diese Änderungen könnten beim Import verloren gehen.`;
}

// Zeigt vor dem Import, was in der Datei steckt. Erst „Ja“ ersetzt die Daten.
export default function ImportVorschau({ dateiname, sicherung, warnung, onSichern, onBestaetigen, onAbbrechen }: Props) {
  const { format, exportedAt, geraet, vorschau } = sicherung;
  const [gesichert, setGesichert] = useState(false);

  const herkunft = format === "alt"
    ? "Älteres Format (Export der bisherigen App)"
    : ["Erstellt", exportedAt ? `am ${fmtZeitpunkt(exportedAt)}` : null, geraet ? `auf ${geraet}` : null]
      .filter((teil) => teil !== null)
      .join(" ");

  const zeitraum = vorschau.anzahlMonate === 0
    ? "Keine Monate"
    : `${vorschau.anzahlMonate} ${vorschau.anzahlMonate === 1 ? "Monat" : "Monate"}: ${vorschau.ersterMonat} bis ${vorschau.letzterMonat}`;

  const sichern = async () => {
    await onSichern();
    setGesichert(true);
  };

  return (
    <div className="import-vorschau">
      <div className="import-vorschau-titel">Sicherung „{dateiname}“</div>
      <div>{herkunft}</div>
      <div>{zeitraum}</div>
      <div>Konten: {vorschau.konten.join(", ") || "keine"}</div>
      <div>Positionen: {vorschau.positionen.join(", ") || "keine"}</div>
      {warnung && (
        <div className="warn-box import-warnung">
          <AlertTriangle size={14} />
          <div>
            {warntext(warnung)}
            <div className="import-warnung-aktion">
              {gesichert ? (
                <span>Aktueller Stand gesichert.</span>
              ) : (
                <button type="button" className="btn-secondary" onClick={sichern}>Aktuellen Stand zuerst sichern</button>
              )}
            </div>
          </div>
        </div>
      )}
      <div className="confirm-inline">
        <span>Import ersetzt alle aktuellen Daten. Fortfahren?</span>
        <button className="confirm-yes" onClick={onBestaetigen}>Ja</button>
        <button onClick={onAbbrechen}>Abbrechen</button>
      </div>
    </div>
  );
}
