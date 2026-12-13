import { useState, useLayoutEffect } from "react";
import { ChevronLeft, ChevronRight, Pencil, Trash2 } from "lucide-react";
import { fmtEURFull, fmtOrDash } from "../lib/format.ts";
import { jahrVon } from "../lib/berechnungen.ts";
import type { Eintrag } from "../lib/typen.ts";

export interface Spalte {
  id: string;
  label: string | undefined;
  wert: (e: Eintrag) => number | null | undefined;
}

interface Props {
  entries: Eintrag[];
  spalten: Spalte[];
  gesamtLabel?: string;
  gesamtFn: (e: Eintrag) => number;
  editable?: boolean;
  onEdit?: (e: Eintrag) => void;
  onDelete?: (monat: string) => void;
}

// Wiederverwendbare Monatstabelle mit Jahres-Navigation, genutzt in Übersicht (nur lesend),
// Depot und Konten (jeweils bearbeitbar, aber nur für ihren eigenen Datenbereich).
export default function MonatsTabelle({ entries, spalten, gesamtLabel = "Gesamt", gesamtFn, editable, onEdit, onDelete }: Props) {
  const [jahrIndex, setJahrIndex] = useState(0);
  const [confirmDeleteMonat, setConfirmDeleteMonat] = useState<string | null>(null);

  const jahre = [...new Set(entries.map((e) => jahrVon(e.monat)))];
  const letzterEintrag = entries.at(-1);
  const letztesJahr = letzterEintrag ? jahrVon(letzterEintrag.monat) : null;

  // Springt automatisch zum neuesten Jahr, wenn sich der letzte Eintrag ändert.
  useLayoutEffect(() => {
    if (jahre.length > 0) setJahrIndex(jahre.length - 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letztesJahr]);

  if (!letzterEintrag) return null;

  const letzterMonat = letzterEintrag.monat;
  const aktuellesJahr = jahre[Math.min(jahrIndex, jahre.length - 1)];
  const tableData = entries.filter((e) => jahrVon(e.monat) === aktuellesJahr);

  return (
    <>
      <div className="year-nav">
        <button type="button" className="icon-btn blaettern" disabled={jahrIndex <= 0}
          onClick={() => setJahrIndex((i) => Math.max(0, i - 1))} aria-label="Vorheriges Jahr">
          <ChevronLeft size={18} />
        </button>
        <span className="year-label num">20{aktuellesJahr}</span>
        <button type="button" className="icon-btn blaettern" disabled={jahrIndex >= jahre.length - 1}
          onClick={() => setJahrIndex((i) => Math.min(jahre.length - 1, i + 1))} aria-label="Nächstes Jahr">
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="table-scroll">
        <table className="ledger">
          <thead>
            <tr>
              <th>Monat</th>
              {spalten.map((s) => <th key={s.id}>{s.label}</th>)}
              <th>{gesamtLabel}</th>
              {editable && <th></th>}
            </tr>
          </thead>
          <tbody>
            {tableData.map((entry) => (
              <tr key={entry.monat} className={`num ${entry.monat === letzterMonat ? "last" : ""}`}>
                <td style={{ fontFamily: "IBM Plex Sans" }}>{entry.monat}</td>
                {spalten.map((s) => <td key={s.id}>{fmtOrDash(s.wert(entry))}</td>)}
                <td className="total">{fmtEURFull(gesamtFn(entry))}</td>
                {editable && (
                  <td className="actions-cell">
                    {confirmDeleteMonat === entry.monat ? (
                      <div className="confirm-inline">
                        <span>Löschen?</span>
                        <button type="button" className="btn-gefahr gefuellt klein" onClick={() => { onDelete?.(entry.monat); setConfirmDeleteMonat(null); }}>Löschen</button>
                        <button type="button" className="btn-secondary klein" onClick={() => setConfirmDeleteMonat(null)}>Abbrechen</button>
                      </div>
                    ) : (
                      <div className="row-actions">
                        <button className="icon-btn" aria-label="Bearbeiten" onClick={() => onEdit?.(entry)}>
                          <Pencil size={14} />
                        </button>
                        <button className="icon-btn danger" aria-label="Löschen" onClick={() => setConfirmDeleteMonat(entry.monat)}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
