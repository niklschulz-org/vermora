import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { AlertTriangle } from "lucide-react";
import { createEntry, updateEntry } from "../daten/api.ts";
import { parseNum, startMonat, fehlertext } from "../lib/eingabeHelpers.ts";
import type { Eintrag, Position, PositionsWert } from "../lib/typen.ts";
import MitEinheit from "./MitEinheit.tsx";
import Arbeitsfenster, { MonatsWahl } from "./Arbeitsfenster.tsx";
import { SymbolName } from "./Avatar.tsx";
import { getPositionIcon } from "../lib/positionIcons.ts";
import { round, farbeFuerPosition } from "../lib/berechnungen.ts";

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
  const istGesperrt = lockedMonat !== null;
  const [monatName, setMonatName] = useState(() => startMonat(lockedMonat).name);
  const [jahr, setJahr] = useState(() => startMonat(lockedMonat).jahr);
  const monat = `${monatName} ${jahr}`;

  const bestehenderEintrag = entries.find((e) => e.monat === monat) || null;
  const fieldPositionen = positionen.filter((p) => p.aktiv || (bestehenderEintrag && bestehenderEintrag.positionen[p.id] !== undefined));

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
          if (kauf !== undefined) return [p.id, String(round((erfasst ?? 0) + kauf, 2)).replace(".", ",")];
          return [p.id, erfasst === null ? "" : String(erfasst)];
        })
      )
    );
    setConfirmUeberschreiben(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monat]);

  const [confirmUeberschreiben, setConfirmUeberschreiben] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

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
        setError("Bitte nur gültige Zahlen eingeben.");
        return;
      }
      positionZahlen[p.id] = { anteile, kurs, investition };
    }

    setSaving(true);
    try {
      if (bestehenderEintrag) {
        await updateEntry(monat, { konten: bestehenderEintrag.konten, positionen: positionZahlen });
      } else {
        await createEntry({ monat, konten: {}, positionen: positionZahlen });
      }
      onSaved();
    } catch (e) {
      setError(fehlertext(e));
    } finally {
      setSaving(false);
    }
  };

  const titel = istGesperrt ? "Investition bearbeiten" : "Neue Investition";

  return (
    <Arbeitsfenster
      titel={titel}
      monat={<MonatsWahl monatName={monatName} jahr={jahr} gesperrt={istGesperrt} onChange={(m, j) => { setMonatName(m); setJahr(j); }} />}
      onClose={onClose}
      onSubmit={handleSubmit}
      aktionen={<>
        <button type="button" className="btn-secondary" onClick={onClose}>Abbrechen</button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {confirmUeberschreiben ? "Trotzdem speichern" : "Speichern"}
        </button>
      </>}
      hinweise={<>
        {vorgabe && <div className="ergebnis-hinweis">Die Käufe aus dem Rechner sind zum bereits Erfassten addiert.</div>}
        {confirmUeberschreiben && (
          <div className="warn-box">
            <AlertTriangle size={14} />
            Für {monat} ist bereits eine Investition hinterlegt. Speichern überschreibt diese.
          </div>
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
                  <input inputMode="decimal" placeholder="0,00" value={investitionWerte[p.id] ?? ""} onChange={setInvestition(p.id)} />
                </MitEinheit>
              </label>
            ))}
          </div>
        ) : (
          <div className="form-error">
            Keine aktiven Depot-Positionen. Lege zuerst welche unter „Einstellungen“ an.
          </div>
        )}
    </Arbeitsfenster>
  );
}
