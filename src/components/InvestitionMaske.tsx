import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { parseNum, alsEingabe, istKeineZahl, ZAHLEN_FEHLER, mitCent } from "../lib/eingabeHelpers.ts";
import type { Eintrag, Position, PositionsWert } from "../lib/typen.ts";
import MitEinheit from "./MitEinheit.tsx";
import Arbeitsfenster, { MonatsWahl, SpeichernAktionen } from "./Arbeitsfenster.tsx";
import { monatLang } from "../lib/monat.ts";
import { useMonatsMaske, feldEintraege } from "./useMonatsMaske.ts";
import { SymbolName } from "./Avatar.tsx";
import { getPositionIcon } from "../lib/iconKatalog.ts";
import { farbeFuerPosition } from "../lib/berechnungen.ts";
import { investitionMitKauf } from "../lib/investition.ts";
import Warnung from "./Warnung.tsx";

interface Props {
  positionen: Position[];
  entries: Eintrag[];
  /** Monat, der fest bearbeitet wird; `null` = Monat frei wählbar. */
  lockedMonat: string | null;
  /** Käufe aus dem Rebalancing-Rechner (€ je Position); werden zum Erfassten addiert. */
  vorgabe?: Readonly<Record<string, number>> | undefined;
  onClose: () => void;
  onSaved: () => void;
}

// Erfasst nur die Investition (z. B. ein ETF-Kauf direkt bei Ausführung) — unabhängig vom Depot-
// Bestand (Anteile+Kurs), der oft erst später beim Monatsabschluss feststeht (siehe BestandMaske.tsx).
// Konten sind hier bewusst nicht Teil der Maske: Investitionen betreffen ausschließlich Depot-
// Positionen, nicht Kontostände.
export default function InvestitionMaske({ positionen, entries, lockedMonat, vorgabe, onClose, onSaved }: Props) {
  const {
    monat, monatName, jahr, istGesperrt, bestehenderEintrag, monatsWahl, error, setError, saving, speichere,
  } = useMonatsMaske(entries, lockedMonat, onSaved);
  const fieldPositionen = feldEintraege(positionen, bestehenderEintrag?.positionen);

  const [investitionWerte, setInvestitionWerte] = useState<Record<string, string>>({});

  // Lädt die Felder neu, sobald sich der ausgewählte Monat ändert — so zeigt die Maske für jeden
  // Monat automatisch die dafür schon erfasste Investition an.
  useEffect(() => {
    setInvestitionWerte(
      Object.fromEntries(
        fieldPositionen.map((p): [string, string] => {
          const vorhanden = bestehenderEintrag && bestehenderEintrag.positionen[p.id];
          const erfasst = vorhanden && vorhanden.investition != null ? vorhanden.investition : null;
          const kauf = vorgabe?.[p.id];
          if (kauf !== undefined) return [p.id, mitCent(alsEingabe(investitionMitKauf(erfasst, kauf)))];
          return [p.id, erfasst === null ? "" : mitCent(alsEingabe(erfasst))];
        })
      )
    );
    setConfirmUeberschreiben(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monat]);

  const [confirmUeberschreiben, setConfirmUeberschreiben] = useState(false);

  const setInvestition = (id: string) => (ev: ChangeEvent<HTMLInputElement>) => setInvestitionWerte((w) => ({ ...w, [id]: ev.target.value }));

  const hatVorhandeneInvestition =
    !istGesperrt &&
    !vorgabe &&
    !!bestehenderEintrag &&
    Object.values(bestehenderEintrag.positionen || {}).some((p) => p.investition);

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setError("");

    if (hatVorhandeneInvestition && !confirmUeberschreiben) {
      setConfirmUeberschreiben(true);
      return;
    }

    // Startet von den bestehenden Positionsdaten (bewahrt so insbesondere dort schon erfassten
    // Bestand — Anteile/Kurs) und überschreibt nur die Investition mit den Werten aus diesem Formular.
    const positionZahlen: Record<string, PositionsWert> = { ...(bestehenderEintrag ? bestehenderEintrag.positionen : {}) };
    for (const p of fieldPositionen) {
      const raw = (investitionWerte[p.id] ?? "").trim();
      const bestehende = positionZahlen[p.id];
      const anteile = bestehende && bestehende.anteile != null ? bestehende.anteile : null;
      const kurs = bestehende && bestehende.kurs != null ? bestehende.kurs : null;

      if (raw === "") {
        if (anteile === null && kurs === null) delete positionZahlen[p.id];
        else positionZahlen[p.id] = { anteile, kurs, investition: 0 };
        continue;
      }
      const investition = parseNum(raw);
      if (Number.isNaN(investition)) {
        setError(ZAHLEN_FEHLER);
        return;
      }
      positionZahlen[p.id] = { anteile, kurs, investition };
    }

    await speichere({ konten: bestehenderEintrag?.konten ?? {}, positionen: positionZahlen });
  };

  // Nach der Meldung bekommen alle Felder ohne gültige Zahl einen roten Rahmen, bis sie berichtigt sind.
  const fehlerhaft = (roh: string | undefined) => error === ZAHLEN_FEHLER && istKeineZahl(roh);

  const titel = istGesperrt ? "Investition bearbeiten" : "Neue Investition";

  return (
    <Arbeitsfenster
      titel={titel}
      monat={<MonatsWahl {...monatsWahl} />}
      onClose={onClose}
      onSubmit={handleSubmit}
      aktionen={<SpeichernAktionen saving={saving} trotzdem={confirmUeberschreiben} />}
      hinweise={<>
        {vorgabe && <div className="ergebnis-hinweis">Die Käufe aus dem Rebalancing-Rechner wurden zu bereits erfassten Investitionen addiert.</div>}
        {confirmUeberschreiben && (
          <Warnung>
            Für {monatLang(monat)} ist bereits eine Investition hinterlegt. Speichern überschreibt diese.
          </Warnung>
        )}
        {error && <div className="form-error">{error}</div>}
      </>}
    >
        {fieldPositionen.length > 0 ? (
          <div className="modal-section">
            <div className="modal-section-head">Investition</div>
            {fieldPositionen.map((p) => (
              <label key={p.id} className="field zeilen-feld">
                <SymbolName Symbol={getPositionIcon(p.icon)} farbe={farbeFuerPosition(p)} name={p.name} />
                <MitEinheit einheit="€">
                  <input inputMode="decimal" placeholder="0,00" aria-invalid={fehlerhaft(investitionWerte[p.id])} value={investitionWerte[p.id] ?? ""} onChange={setInvestition(p.id)} onBlur={() => setInvestitionWerte((w) => ({ ...w, [p.id]: mitCent(w[p.id] ?? "") }))} />
                </MitEinheit>
              </label>
            ))}
          </div>
        ) : (
          <div className="form-error">
            Keine aktiven Konten oder Positionen vorhanden.
          </div>
        )}
    </Arbeitsfenster>
  );
}
