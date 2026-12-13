import { useState } from "react";
import type { CsvFormat } from "../lib/csvFormat.ts";
import CsvKonfigurator from "./CsvKonfigurator.tsx";

interface Props {
  format: CsvFormat | null | undefined;
  onSave: (format: CsvFormat) => void;
}

// Zeile „CSV-Import“ im Konto-Detail der Einstellungen; öffnet den Konfigurator (ADR 0013).
export default function CsvFormatFeld({ format, onSave }: Props) {
  const [offen, setOffen] = useState(false);
  return (
    <div className="asset-feld">
      <span className="asset-feld-label">CSV-Import</span>
      <div className={`csv-format-zeile${format ? "" : " leer"}`}>
        {format ? (
          <dl className="csv-format-stand">
            <dt>Datum</dt>
            <dd>{format.spalteDatum}</dd>
            <dt>Betrag</dt>
            <dd>{format.spalteBetrag}</dd>
          </dl>
        ) : (
          <span className="csv-format-fehlt">Noch nicht eingerichtet</span>
        )}
        <button type="button" className="btn-secondary klein" onClick={() => setOffen(true)}>
          {format ? "Format ändern" : "Format einrichten"}
        </button>
      </div>
      {offen && (
        <CsvKonfigurator
          bisher={format ?? null}
          onClose={() => setOffen(false)}
          onSave={(neu) => { onSave(neu); setOffen(false); }}
        />
      )}
    </div>
  );
}
