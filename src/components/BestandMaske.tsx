import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { parseNum, alsEingabe, unvollstaendigePositionen, anteileEingabeErlaubt, istKeineZahl, ZAHLEN_FEHLER, mitCent } from "../lib/eingabeHelpers.ts";
import { hatEchtenDepotBestand, istDepotUnvollstaendig, farbeFuerKonto, farbeFuerPosition } from "../lib/berechnungen.ts";
import { SymbolName } from "./Avatar.tsx";
import { getKontoIcon, getPositionIcon } from "../lib/iconKatalog.ts";
import CsvImportKonto from "./CsvImportKonto.tsx";
import type { Eintrag, Konto, Position, PositionsWert } from "../lib/typen.ts";
import MitEinheit from "./MitEinheit.tsx";
import Arbeitsfenster, { MonatsWahl, SpeichernAktionen } from "./Arbeitsfenster.tsx";
import { monatLang } from "../lib/monat.ts";
import { useMonatsMaske, feldEintraege } from "./useMonatsMaske.ts";
import Warnung from "./Warnung.tsx";

const LUECKEN_FEHLER = "Bitte Anteile und Kurs vollständig eintragen";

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
  const {
    monat, monatName, jahr, istGesperrt, bestehenderEintrag, monatsWahl, error, setError, saving, speichere,
  } = useMonatsMaske(entries, lockedMonat, onSaved);
  const fieldKonten = feldEintraege(konten, bestehenderEintrag?.konten);
  const fieldPositionen = feldEintraege(positionen, bestehenderEintrag?.positionen);

  const [kontoWerte, setKontoWerte] = useState<Record<string, string>>({});
  const [positionWerte, setPositionWerte] = useState<Record<string, PositionEingabe>>({});
  const [luecken, setLuecken] = useState<ReturnType<typeof unvollstaendigePositionen>>([]);

  // Lädt die Felder neu, sobald sich der ausgewählte Monat ändert (auch bei freier Monatswahl über
  // den "+"-Button) — so zeigt die Maske für jeden Monat automatisch die dafür schon vorhandenen
  // Bestandswerte an, statt nur beim ersten Öffnen einmalig zu befüllen.
  useEffect(() => {
    setKontoWerte(
      Object.fromEntries(
        fieldKonten.map((k): [string, string] => [
          k.id,
          // Ein ausdrücklich leerer Stand (`null`) bleibt ein leeres Feld.
          bestehenderEintrag && bestehenderEintrag.konten[k.id] != null ? mitCent(alsEingabe(String(bestehenderEintrag.konten[k.id]))) : "",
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
              anteile: vorhanden && vorhanden.anteile != null ? alsEingabe(vorhanden.anteile) : "",
              kurs: vorhanden && vorhanden.kurs != null ? mitCent(alsEingabe(vorhanden.kurs)) : "",
            },
          ];
        })
      )
    );
    setConfirmUeberschreiben(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monat]);

  const [confirmUeberschreiben, setConfirmUeberschreiben] = useState(false);

  const setKonto = (id: string) => (ev: ChangeEvent<HTMLInputElement>) => setKontoWerte((w) => ({ ...w, [id]: ev.target.value }));
  const setPosition = (id: string, feld: keyof PositionEingabe) => (ev: ChangeEvent<HTMLInputElement>) => {
    setPositionWerte((w) => ({ ...w, [id]: { anteile: "", kurs: "", ...w[id], [feld]: ev.target.value } }));
  };

  const kursMitCent = (id: string) =>
    setPositionWerte((w) => ({ ...w, [id]: { anteile: "", ...w[id], kurs: mitCent(w[id]?.kurs ?? "") } }));

  // Bei freier Monatswahl (nicht über den Bearbeiten-Stift geöffnet) wird gewarnt, wenn für den
  // gewählten Monat schon echter Bestand existiert — beim gesperrten Monat (Stift) ist das Bearbeiten
  // bereits die explizite Absicht, dort ist keine zusätzliche Warnung nötig.
  const hatVorhandenenBestand =
    !istGesperrt &&
    !!bestehenderEintrag &&
    (Object.keys(bestehenderEintrag.konten || {}).length > 0 ||
      hatEchtenDepotBestand(bestehenderEintrag) ||
      istDepotUnvollstaendig(bestehenderEintrag));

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
        setError(ZAHLEN_FEHLER);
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
        setError(ZAHLEN_FEHLER);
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

    // Anteile und Kurs gehören zusammen (ADR 0024). Sonst wird nicht gespeichert.
    // Als „Name“ geht die Kennung hinein, damit sich die Felder der Lücke eindeutig markieren lassen.
    const gefunden = unvollstaendigePositionen(
      Object.entries(positionZahlen).map(([id, w]) => ({ name: id, anteile: w.anteile, kurs: w.kurs })),
    );
    setLuecken(gefunden);
    if (gefunden.length > 0) {
      const namen = Object.fromEntries(positionen.map((p) => [p.id, p.name]));
      setError(`${LUECKEN_FEHLER}: ${gefunden.map((l) => namen[l.name] ?? l.name).join(", ")}.`);
      return;
    }

    await speichere({ konten: kontoZahlen, positionen: positionZahlen });
  };

  // Nach der Meldung bekommen alle Felder ohne gültige Zahl einen roten Rahmen, bis sie berichtigt sind.
  const fehlerhaft = (roh: string | undefined) => error === ZAHLEN_FEHLER && istKeineZahl(roh);

  // Ebenso das Feld, das bei einer Position noch fehlt, bis etwas darin steht.
  const fehlt = (id: string, feld: "Anteile" | "Kurs") =>
    error.startsWith(LUECKEN_FEHLER) && !(positionWerte[id]?.[feld === "Anteile" ? "anteile" : "kurs"] ?? "").trim()
    && luecken.some((l) => l.name === id && l.fehlt.includes(feld));

  const titel = istGesperrt ? "Bestand bearbeiten" : "Neuer Bestand";

  return (
    <Arbeitsfenster
      titel={titel}
      monat={<MonatsWahl {...monatsWahl} />}
      onClose={onClose}
      onSubmit={handleSubmit}
      aktionen={<SpeichernAktionen saving={saving} trotzdem={confirmUeberschreiben} />}
      hinweise={<>
        {confirmUeberschreiben && (
          <Warnung>
            Für {monatLang(monat)} sind bereits Bestandswerte hinterlegt. Speichern überschreibt diese.
          </Warnung>
        )}
        {error && <div className="form-error">{error}</div>}
      </>}
    >

        {fieldKonten.length > 0 && (
          <div className="modal-section">
            <div className="modal-section-head">Konten</div>
            {fieldKonten.map((k) => (
              <CsvImportKonto
                key={k.id}
                konto={k}
                entries={entries}
                monatName={monatName}
                jahrKurz={jahr}
                mitImport={!istGesperrt}
                onErgebnis={(wert) => setKontoWerte((w) => ({ ...w, [k.id]: wert }))}
                name={<SymbolName Symbol={getKontoIcon(k.icon)} farbe={farbeFuerKonto(k)} name={k.name} />}
                feld={
                  <MitEinheit einheit="€">
                    <input aria-label={`Kontostand ${k.name}`} inputMode="decimal" placeholder="0,00" aria-invalid={fehlerhaft(kontoWerte[k.id])} value={kontoWerte[k.id] ?? ""} onChange={setKonto(k.id)} onBlur={() => setKontoWerte((w) => ({ ...w, [k.id]: mitCent(w[k.id] ?? "") }))} />
                  </MitEinheit>
                }
              />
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
                        aria-invalid={fehlerhaft(positionWerte[p.id]?.anteile) || fehlt(p.id, "Anteile")}
                        value={positionWerte[p.id]?.anteile ?? ""}
                        onChange={(ev) => { if (anteileEingabeErlaubt(ev.target.value)) setPosition(p.id, "anteile")(ev); }}
                      />
                    </MitEinheit>
                  </label>
                  <label className="field">
                    <span>Kurs</span>
                    <MitEinheit einheit="€">
                      <input inputMode="decimal" placeholder="0,00" aria-invalid={fehlerhaft(positionWerte[p.id]?.kurs) || fehlt(p.id, "Kurs")} value={positionWerte[p.id]?.kurs ?? ""} onChange={setPosition(p.id, "kurs")} onBlur={() => kursMitCent(p.id)} />
                    </MitEinheit>
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}

        {fieldKonten.length === 0 && fieldPositionen.length === 0 && (
          <div className="form-error">
            Keine aktiven Konten oder Positionen vorhanden.
          </div>
        )}
    </Arbeitsfenster>
  );
}
