import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { TrendingUp, X, AlertTriangle } from "lucide-react";
import { MONAT_NAMEN } from "../lib/monat.ts";
import { createEntry, updateEntry } from "../daten/api.ts";
import { parseNum, jahreOptionen, startMonat, fehlertext } from "../lib/eingabeHelpers.ts";
import type { Eintrag, Position, PositionsWert } from "../lib/typen.ts";

interface Props {
  positionen: Position[];
  entries: Eintrag[];
  /** Monat, der fest bearbeitet wird; `null` = Monat frei wählbar. */
  lockedMonat: string | null;
  onClose: () => void;
  onSaved: () => void;
}

// Erfasst nur die Investition (z. B. ein ETF-Kauf direkt bei Ausführung) — unabhängig vom Depot-
// Bestand (Anteile+Kurs), der oft erst später beim Monatsabschluss feststeht (siehe BestandMaske.tsx).
// Konten sind hier bewusst nicht Teil der Maske: Investitionen betreffen ausschließlich Depot-
// Positionen, nicht Kontostände.
export default function InvestitionMaske({ positionen, entries, lockedMonat, onClose, onSaved }: Props) {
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
          return [p.id, vorhanden && vorhanden.investition != null ? String(vorhanden.investition) : ""];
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

  const titel = istGesperrt ? `${lockedMonat} bearbeiten` : "Neue Investition";

  return (
    <div className="modal-overlay" onClick={onClose}>
      <form className="modal-card" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <div className="modal-head">
          <span>{titel}</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Schließen">
            <X size={16} />
          </button>
        </div>

        {istGesperrt ? (
          <div className="field" style={{ marginBottom: "var(--abstand-4)" }}>
            <span>Monat</span>
            <input type="text" value={lockedMonat} disabled />
          </div>
        ) : (
          <div className="field-grid">
            <label className="field">
              <span>Monat</span>
              <select value={monatName} onChange={(e) => setMonatName(e.target.value)}>
                {MONAT_NAMEN.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Jahr</span>
              <select value={jahr} onChange={(e) => setJahr(e.target.value)}>
                {jahreOptionen().map((j) => <option key={j} value={j}>20{j}</option>)}
              </select>
            </label>
          </div>
        )}

        {fieldPositionen.length > 0 ? (
          <div className="modal-section section-depot">
            <div className="modal-section-head">
              <TrendingUp size={13} />
              Investition
            </div>
            <div className="field-grid">
              {fieldPositionen.map((p) => (
                <label key={p.id} className="field">
                  <span>{p.name} (€)</span>
                  <input inputMode="decimal" placeholder="0,00" value={investitionWerte[p.id] ?? ""} onChange={setInvestition(p.id)} />
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="form-error">
            Keine aktiven Depot-Positionen. Lege zuerst welche über die Verwaltung an.
          </div>
        )}

        {confirmUeberschreiben && (
          <div className="warn-box">
            <AlertTriangle size={14} />
            Für {monat} ist bereits eine Investition hinterlegt. Speichern überschreibt diese.
          </div>
        )}

        {error && <div className="form-error">{error}</div>}

        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>Abbrechen</button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {confirmUeberschreiben ? "Trotzdem speichern" : "Speichern"}
          </button>
        </div>
      </form>
    </div>
  );
}
