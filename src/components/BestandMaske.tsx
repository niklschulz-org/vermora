import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { AlertTriangle } from "lucide-react";
import { createEntry, updateEntry } from "../daten/api.ts";
import { parseNum, positionenOhneKurs, anteileEingabeErlaubt, startMonat, fehlertext } from "../lib/eingabeHelpers.ts";
import { hatEchtenDepotBestand, farbeFuerKonto, farbeFuerPosition } from "../lib/berechnungen.ts";
import { SymbolName } from "./Avatar.tsx";
import { getKontoIcon } from "../lib/kontoIcons.ts";
import { getPositionIcon } from "../lib/positionIcons.ts";
import CsvImportKonto from "./CsvImportKonto.tsx";
import type { Eintrag, Konto, Position, PositionsWert } from "../lib/typen.ts";
import MitEinheit from "./MitEinheit.tsx";
import Arbeitsfenster, { MonatsWahl } from "./Arbeitsfenster.tsx";

interface Props {
  konten: Konto[];
  positionen: Position[];
  entries: Eintrag[];
  /** Monat, der fest bearbeitet wird; `null` = Monat frei wählbar. */
  lockedMonat: string | null;
  onClose: () => void;
  onSaved: () => void;
}

interface PositionEingabe {
  anteile: string;
  kurs: string;
}

// Erfasst Kontostände und Depot-Bestand (Anteile+Kurs) für einen Monat — bewusst getrennt von der
// Investition (siehe InvestitionMaske.tsx), die unabhängig davon zu einem anderen Zeitpunkt erfasst
// wird. Ist für den gewählten Monat schon eine Investition ohne Bestand hinterlegt, lässt sich der
// Bestand hier trotzdem ergänzen — die Investition bleibt dabei unangetastet erhalten.
export default function BestandMaske({ konten, positionen, entries, lockedMonat, onClose, onSaved }: Props) {
  const istGesperrt = lockedMonat !== null;
  const [monatName, setMonatName] = useState(() => startMonat(lockedMonat).name);
  const [jahr, setJahr] = useState(() => startMonat(lockedMonat).jahr);
  const monat = `${monatName} ${jahr}`;

  const bestehenderEintrag = entries.find((e) => e.monat === monat) || null;
  const fieldKonten = konten.filter((k) => k.aktiv || (bestehenderEintrag && bestehenderEintrag.konten[k.id] !== undefined));
  const fieldPositionen = positionen.filter((p) => p.aktiv || (bestehenderEintrag && bestehenderEintrag.positionen[p.id] !== undefined));

  const [kontoWerte, setKontoWerte] = useState<Record<string, string>>({});
  const [positionWerte, setPositionWerte] = useState<Record<string, PositionEingabe>>({});

  // Lädt die Felder neu, sobald sich der ausgewählte Monat ändert (auch bei freier Monatswahl über
  // den "+"-Button) — so zeigt die Maske für jeden Monat automatisch die dafür schon vorhandenen
  // Bestandswerte an, statt nur beim ersten Öffnen einmalig zu befüllen.
  useEffect(() => {
    setKontoWerte(
      Object.fromEntries(
        fieldKonten.map((k): [string, string] => [
          k.id,
          bestehenderEintrag && bestehenderEintrag.konten[k.id] !== undefined ? String(bestehenderEintrag.konten[k.id]) : "",
        ])
      )
    );
    setPositionWerte(
      Object.fromEntries(
        fieldPositionen.map((p): [string, PositionEingabe] => {
          const vorhanden = bestehenderEintrag && bestehenderEintrag.positionen[p.id];
          return [
            p.id,
            {
              anteile: vorhanden && vorhanden.anteile != null ? String(vorhanden.anteile) : "",
              kurs: vorhanden && vorhanden.kurs != null ? String(vorhanden.kurs) : "",
            },
          ];
        })
      )
    );
    setConfirmUeberschreiben(false);
    setKursWarnung(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monat]);

  const [confirmUeberschreiben, setConfirmUeberschreiben] = useState(false);
  // Namen der Positionen mit Anteilen, aber ohne Kurs; gesetzt = Warnung wird gezeigt, nächstes Speichern gilt.
  const [kursWarnung, setKursWarnung] = useState<string[] | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const setKonto = (id: string) => (ev: ChangeEvent<HTMLInputElement>) => setKontoWerte((w) => ({ ...w, [id]: ev.target.value }));
  const setPosition = (id: string, feld: keyof PositionEingabe) => (ev: ChangeEvent<HTMLInputElement>) => {
    setKursWarnung(null);
    setPositionWerte((w) => ({ ...w, [id]: { anteile: "", kurs: "", ...w[id], [feld]: ev.target.value } }));
  };

  // Bei freier Monatswahl (nicht über den Bearbeiten-Stift geöffnet) wird gewarnt, wenn für den
  // gewählten Monat schon echter Bestand existiert — beim gesperrten Monat (Stift) ist das Bearbeiten
  // bereits die explizite Absicht, dort ist keine zusätzliche Warnung nötig.
  const hatVorhandenenBestand =
    !istGesperrt &&
    !!bestehenderEintrag &&
    (Object.keys(bestehenderEintrag.konten || {}).length > 0 || hatEchtenDepotBestand(bestehenderEintrag));

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>) => {
    ev.preventDefault();
    setError("");

    if (hatVorhandenenBestand && !confirmUeberschreiben) {
      setConfirmUeberschreiben(true);
      return;
    }

    const kontoZahlen: Record<string, number> = {};
    for (const k of fieldKonten) {
      const raw = (kontoWerte[k.id] ?? "").trim();
      if (raw === "") continue;
      const n = parseNum(raw);
      if (Number.isNaN(n)) {
        setError("Bitte nur gültige Zahlen eingeben.");
        return;
      }
      kontoZahlen[k.id] = n;
    }

    // Startet von den bestehenden Positionsdaten (bewahrt so insbesondere eine dort schon erfasste
    // Investition) und überschreibt nur Anteile/Kurs mit den Werten aus diesem Formular.
    const positionZahlen: Record<string, PositionsWert> = { ...(bestehenderEintrag ? bestehenderEintrag.positionen : {}) };
    const eingegeben: { name: string; anteile: number | null; kurs: number | null }[] = [];
    for (const p of fieldPositionen) {
      const eingabe = positionWerte[p.id] ?? { anteile: "", kurs: "" };
      const anteileStr = eingabe.anteile.trim();
      const kursStr = eingabe.kurs.trim();
      const anteile = anteileStr === "" ? null : parseNum(anteileStr);
      const kurs = kursStr === "" ? null : parseNum(kursStr);
      if ((anteile !== null && Number.isNaN(anteile)) || (kurs !== null && Number.isNaN(kurs))) {
        setError("Bitte nur gültige Zahlen eingeben.");
        return;
      }
      eingegeben.push({ name: p.name, anteile, kurs });
      const bestehende = positionZahlen[p.id];
      const investition = bestehende && bestehende.investition != null ? bestehende.investition : 0;
      if (anteile === null && kurs === null && !investition) {
        delete positionZahlen[p.id];
      } else {
        positionZahlen[p.id] = { anteile, kurs, investition };
      }
    }

    // Anteile ohne Kurs zählen im Depotwert als 0 € – einmal darauf hinweisen, Speichern bleibt möglich.
    const ohneKurs = positionenOhneKurs(eingegeben);
    if (ohneKurs.length > 0 && kursWarnung === null) {
      setKursWarnung(ohneKurs);
      return;
    }

    setSaving(true);
    try {
      if (bestehenderEintrag) {
        await updateEntry(monat, { konten: kontoZahlen, positionen: positionZahlen });
      } else {
        await createEntry({ monat, konten: kontoZahlen, positionen: positionZahlen });
      }
      onSaved();
    } catch (e) {
      setError(fehlertext(e));
    } finally {
      setSaving(false);
    }
  };

  const titel = istGesperrt ? "Bestand bearbeiten" : "Neuer Bestand";

  return (
    <Arbeitsfenster
      titel={titel}
      monat={<MonatsWahl monatName={monatName} jahr={jahr} gesperrt={istGesperrt} onChange={(m, j) => { setMonatName(m); setJahr(j); }} />}
      onClose={onClose}
      onSubmit={handleSubmit}
      aktionen={<>
        <button type="button" className="btn-secondary" onClick={onClose}>Abbrechen</button>
        <button type="submit" className="btn-primary" disabled={saving}>
          {confirmUeberschreiben || kursWarnung ? "Trotzdem speichern" : "Speichern"}
        </button>
      </>}
      hinweise={<>
        {confirmUeberschreiben && (
          <div className="warn-box">
            <AlertTriangle size={14} />
            Für {monat} sind bereits Bestandswerte hinterlegt. Speichern überschreibt diese.
          </div>
        )}
        {kursWarnung && (
          <div className="warn-box">
            <AlertTriangle size={14} />
            Bei {kursWarnung.join(", ")} fehlt der Kurs. Ohne Kurs zählt die Position im Depotwert als 0 €.
          </div>
        )}
        {error && <div className="form-error">{error}</div>}
      </>}
    >

        {fieldKonten.length > 0 && (
          <div className="modal-section">
            <div className="modal-section-head">Konten</div>
            {!istGesperrt && (
              <CsvImportKonto
                konten={fieldKonten}
                entries={entries}
                monatName={monatName}
                jahrKurz={jahr}
                onErgebnis={(id, wert) => setKontoWerte((w) => ({ ...w, [id]: wert }))}
              />
            )}
            {fieldKonten.map((k) => (
              <label key={k.id} className="field zeilen-feld">
                <SymbolName Symbol={getKontoIcon(k.icon)} farbe={farbeFuerKonto(k)} name={k.name} />
                <MitEinheit einheit="€">
                  <input inputMode="decimal" placeholder="0,00" value={kontoWerte[k.id] ?? ""} onChange={setKonto(k.id)} />
                </MitEinheit>
              </label>
            ))}
          </div>
        )}

        {fieldPositionen.length > 0 && (
          <div className="modal-section">
            <div className="modal-section-head">Depot-Bestand</div>
            {fieldPositionen.map((p) => (
              <div key={p.id}>
                <div className="depot-name"><SymbolName Symbol={getPositionIcon(p.icon)} farbe={farbeFuerPosition(p)} name={p.name} /></div>
                <div className="field-grid">
                  <label className="field">
                    <span>Anteile</span>
                    <MitEinheit einheit="Stk.">
                      <input
                        inputMode="decimal"
                        placeholder="0"
                        value={positionWerte[p.id]?.anteile ?? ""}
                        onChange={(ev) => { if (anteileEingabeErlaubt(ev.target.value)) setPosition(p.id, "anteile")(ev); }}
                      />
                    </MitEinheit>
                  </label>
                  <label className="field">
                    <span>Kurs</span>
                    <MitEinheit einheit="€">
                      <input inputMode="decimal" placeholder="0,00" value={positionWerte[p.id]?.kurs ?? ""} onChange={setPosition(p.id, "kurs")} />
                    </MitEinheit>
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}

        {fieldKonten.length === 0 && fieldPositionen.length === 0 && (
          <div className="form-error">
            Keine aktiven Konten oder Positionen. Lege zuerst welche unter „Einstellungen“ an.
          </div>
        )}
    </Arbeitsfenster>
  );
}
