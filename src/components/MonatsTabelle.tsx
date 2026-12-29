import { useState, useLayoutEffect, useRef } from "react";
import { ChevronRight, Pencil, Trash2 } from "lucide-react";
import { fmtOrDash } from "../lib/format.ts";
import { jahrVon } from "../lib/berechnungen.ts";
import type { Eintrag } from "../lib/typen.ts";
import BlaetterKnopf from "./BlaetterKnopf.tsx";
import { SYMBOL } from "../lib/symbolGroessen.ts";
import Karte from "./Karte.tsx";
import Dialog from "./Dialog.tsx";
import { monatLang } from "../lib/monat.ts";
import useIstIPhone from "./useIstIPhone.ts";

export interface Spalte {
  id: string;
  label: string | undefined;
  wert: (e: Eintrag) => number | null | undefined;
}

interface Props {
  entries: Eintrag[];
  spalten: Spalte[];
  gesamtLabel?: string;
  gesamtFn: (e: Eintrag) => number | null;
  editable?: boolean;
  /** Welcher Teil des Monats beim Löschen geleert wird (für den Text der Rückfrage). */
  bereich?: "konten" | "depot";
  onEdit?: (e: Eintrag) => void;
  onDelete?: (monat: string) => void;
}

// Karte „Monatsübersicht“ mit Jahres-Navigation, genutzt in Übersicht (nur lesend), Depot und Konten
// (jeweils bearbeitbar, aber nur für ihren eigenen Datenbereich). Am Mac eine Tabelle; am iPhone
// zunächst zugeklappt, darin je Monat aufklappbar (Plan 7.9).
export default function MonatsUebersicht({ entries, spalten, gesamtLabel = "Gesamt", gesamtFn, editable, bereich = "konten", onEdit, onDelete }: Props) {
  const [jahrIndex, setJahrIndex] = useState(0);
  const [confirmDeleteMonat, setConfirmDeleteMonat] = useState<string | null>(null);
  const [offen, setOffen] = useState(false);
  const [offenerMonat, setOffenerMonat] = useState<string | null>(null);
  const iphone = useIstIPhone();
  // Nach „Abbrechen“ kehrt die Auswahl auf den Löschen-Knopf der Zeile zurück.
  const abgebrochen = useRef<string | null>(null);

  const jahre = [...new Set(entries.map((e) => jahrVon(e.monat)))];
  const letzterEintrag = entries.at(-1);
  const letztesJahr = letzterEintrag ? jahrVon(letzterEintrag.monat) : null;

  // Springt automatisch zum neuesten Jahr, wenn sich der letzte Eintrag ändert.
  useLayoutEffect(() => {
    if (jahre.length > 0) setJahrIndex(jahre.length - 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letztesJahr]);

  if (!letzterEintrag) return null;

  const aktuellesJahr = jahre[Math.min(jahrIndex, jahre.length - 1)];
  const tableData = entries.filter((e) => jahrVon(e.monat) === aktuellesJahr);

  const jahresWahl = (
      <div className="year-nav">
        <BlaetterKnopf richtung="zurueck" label="Vorheriges Jahr" disabled={jahrIndex <= 0}
          onClick={() => setJahrIndex((i) => Math.max(0, i - 1))} />
        <span className="year-label num">20{aktuellesJahr}</span>
        <BlaetterKnopf richtung="vor" label="Nächstes Jahr" disabled={jahrIndex >= jahre.length - 1}
          onClick={() => setJahrIndex((i) => Math.min(jahre.length - 1, i + 1))} />
      </div>
  );

  const rueckfrage = (monat: string) => (
    <div key="rueckfrage" className="confirm-inline">
      <span>Löschen?</span>
      <button type="button" className="btn-gefahr gefuellt klein" onClick={() => { onDelete?.(monat); setConfirmDeleteMonat(null); }}>Löschen</button>
      <button type="button" className="btn-secondary klein" autoFocus onClick={() => { abgebrochen.current = monat; setConfirmDeleteMonat(null); }}>Abbrechen</button>
    </div>
  );

  const loeschWort = bereich === "depot" ? "Depotwerte" : "Kontostände";

  if (iphone) {
    return (
      <section className="panel-card monats-liste">
        <h2>
          <button type="button" className="monats-kopf" aria-expanded={offen} onClick={() => setOffen((o) => !o)}>
            <span className="karten-titel">Monatsübersicht</span>
            <ChevronRight size={SYMBOL.text} />
          </button>
        </h2>
        {offen && (
          <>
            {jahresWahl}
            {tableData.map((entry) => (
              <div key={entry.monat} className="monats-eintrag">
                <button type="button" className="monats-zeile" aria-expanded={offenerMonat === entry.monat}
                  onClick={() => { setOffenerMonat((m) => (m === entry.monat ? null : entry.monat)); setConfirmDeleteMonat(null); }}>
                  <span>{entry.monat}</span>
                  <span className="num monats-summe">{fmtOrDash(gesamtFn(entry))}</span>
                  <ChevronRight size={SYMBOL.text} />
                </button>
                {offenerMonat === entry.monat && (
                  <div className="monats-details">
                    <dl>
                      {spalten.map((s) => (
                        <div key={s.id}><dt>{s.label}</dt><dd className="num">{fmtOrDash(s.wert(entry))}</dd></div>
                      ))}
                    </dl>
                    {editable && (
                      <div className="monats-knoepfe">
                        <button type="button" className="btn-secondary klein" onClick={() => onEdit?.(entry)}>Bearbeiten</button>
                        <button type="button" className="btn-gefahr klein" onClick={() => setConfirmDeleteMonat(entry.monat)}>Löschen</button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </>
        )}
        {confirmDeleteMonat && (
          <Dialog
            titel={`${loeschWort} löschen?`}
            onClose={() => setConfirmDeleteMonat(null)}
            schliessenBeiKlickDaneben
            aktionen={<>
              <button type="button" className="btn-secondary" onClick={() => setConfirmDeleteMonat(null)}>Abbrechen</button>
              <button type="button" className="btn-gefahr gefuellt" onClick={() => { onDelete?.(confirmDeleteMonat); setConfirmDeleteMonat(null); }}>
                {loeschWort} löschen
              </button>
            </>}
          >
            <p className="asset-loeschen-text">
              {bereich === "depot" ? (
                <>Gelöscht werden <b>Anteile, Kurse und Investitionen</b> aller Positionen im <b>{monatLang(confirmDeleteMonat)}</b>. Die Kontostände dieses Monats bleiben erhalten.</>
              ) : (
                <>Gelöscht werden die <b>Kontostände</b> aller Konten im <b>{monatLang(confirmDeleteMonat)}</b>. Depotwerte und Investitionen dieses Monats bleiben erhalten.</>
              )}
            </p>
          </Dialog>
        )}
      </section>
    );
  }

  return (
    <Karte titel="Monatsübersicht">
      {jahresWahl}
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
              <tr key={entry.monat} className="num">
                <td>{entry.monat}</td>
                {spalten.map((s) => <td key={s.id}>{fmtOrDash(s.wert(entry))}</td>)}
                <td className="total">{fmtOrDash(gesamtFn(entry))}</td>
                {editable && (
                  <td className="actions-cell">
                    {confirmDeleteMonat === entry.monat ? rueckfrage(entry.monat) : (
                      <div key="knoepfe" className="row-actions">
                        <button className="icon-btn" aria-label="Bearbeiten" onClick={() => onEdit?.(entry)}>
                          <Pencil size={SYMBOL.text} />
                        </button>
                        <button className="icon-btn danger" aria-label="Löschen" onClick={() => setConfirmDeleteMonat(entry.monat)}
                          ref={(el) => { if (el && abgebrochen.current === entry.monat) { abgebrochen.current = null; el.focus(); } }}>
                          <Trash2 size={SYMBOL.text} />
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
    </Karte>
  );
}
