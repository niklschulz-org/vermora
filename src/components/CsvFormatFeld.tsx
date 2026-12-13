import { useState } from "react";
import type { CsvFormat } from "../lib/csvFormat.ts";
import CsvKonfigurator from "./CsvKonfigurator.tsx";

interface Props {
  kontoName: string;
  format: CsvFormat | null | undefined;
  /** `null` = zurück zur automatischen Erkennung. */
  onSave: (format: CsvFormat | null) => void;
}

// Zeile „CSV-Import“ im Konto-Detail der Einstellungen; öffnet den Konfigurator (ADR 0013).
export default function CsvFormatFeld({ kontoName, format, onSave }: Props) {
  const [offen, setOffen] = useState(false);
  return (
    <div className="asset-feld">
      <span className="asset-feld-label">CSV-Import</span>
      <span className="csv-format-stand">
        {format ? `Eigenes Format: Datum „${format.spalteDatum}“, Betrag „${format.spalteBetrag}“` : "Automatisch (DKB)"}
      </span>
      <div className="csv-format-knoepfe">
        <button type="button" className="btn-secondary klein" onClick={() => setOffen(true)}>
          {format ? "Format ändern" : "Format einrichten"}
        </button>
        {format && (
          <button type="button" className="btn-secondary klein" onClick={() => onSave(null)}>
            Auf automatisch zurücksetzen
          </button>
        )}
      </div>
      {offen && (
        <CsvKonfigurator
          kontoName={kontoName}
          bisher={format ?? null}
          onClose={() => setOffen(false)}
          onSave={(neu) => { onSave(neu); setOffen(false); }}
        />
      )}
    </div>
  );
}
