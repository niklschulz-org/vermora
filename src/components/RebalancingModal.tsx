import { useMemo, useState } from "react";
import useIstIPhone from "./useIstIPhone.ts";
import { mitCent } from "../lib/eingabeHelpers.ts";
import { berechneRebalancing, kaufZusammenfassung, type RebalancingPosition } from "../lib/rebalancing.ts";
import { parseBetrag, formatKursInput, hatZielAnteil, positionenMitEingabeKurs, betragEingabeErlaubt, formatBetragEingabe } from "../lib/rebalancingEingabe.ts";
import { fmtEURFull, fmtAnteileGanz, fmtPct } from "../lib/format.ts";
import type { AktuellePosition } from "../lib/aktuellePositionen.ts";
import { SymbolName } from "./Avatar.tsx";
import MitEinheit from "./MitEinheit.tsx";
import Arbeitsfenster, { ErgebnisZeile, ErgebnisPosten } from "./Arbeitsfenster.tsx";

const balken = (prozent: number) => `${Math.min(100, Math.max(0, prozent))}%`;

// Ergebnis je Position: der Kaufbetrag steht groß, die Stückzahl klein daneben. Ein Balken zeigt den
// Anteil (kräftig), bei einem Zuwachs hell abgesetzt, und das Ziel (Strich); darunter steht beides als Text.
function KaufKarte({ position: p, gerechnet, kursFehlt }: { position: RebalancingPosition; gerechnet: boolean; kursFehlt: boolean }) {
  const kauf = p.kaufAnteile > 0;
  const vorher = p.anteilVorherProzent;
  // Ohne Kauf gibt es kein „danach“: weder im Text noch im Balken.
  const mitNachher = gerechnet && kauf;
  const nachher = mitNachher ? p.anteilNachherProzent : vorher;
  return (
    <ErgebnisPosten
      Symbol={p.icon}
      farbe={p.color}
      name={p.name}
      betont={kauf}
      wert={gerechnet ? fmtEURFull(p.kaufWert) : "–"}
      zusatz={kursFehlt ? "Kurs fehlt" : gerechnet ? (kauf ? `${fmtAnteileGanz(p.kaufAnteile)} Anteile` : "Kein Kauf") : undefined}
    >
      <div className="alloc-track posten-balken" aria-hidden="true">
        <div className="alloc-fill zuwachs" style={{ width: balken(nachher), background: p.color }} />
        <div className="alloc-fill" style={{ width: balken(Math.min(vorher, nachher)), background: p.color }} />
        <div className="alloc-ziel" style={{ left: balken(p.zielAnteil) }} />
      </div>
      <div className="posten-fuss num">
        <span>{fmtPct(vorher)}{mitNachher && ` → ${fmtPct(nachher)}`}</span>
        <span>Ziel {fmtPct(p.zielAnteil)}</span>
      </div>
    </ErgebnisPosten>
  );
}

interface Props {
  positionen: AktuellePosition[];
  onClose: () => void;
  /** Berechnete Käufe (€ je Position) in die Investitionsmaske übernehmen. */
  onUebernehmen: (kaeufe: Record<string, number>) => void;
}

export default function RebalancingModal({ positionen, onClose, onUebernehmen }: Props) {
  const iphone = useIstIPhone();
  const [einzahlungStr, setEinzahlungStr] = useState("");
  const einzahlung = parseBetrag(einzahlungStr);
  const hatKandidaten = positionen.some(hatZielAnteil);

  // Kurs-Eingaben je Position, mit dem letzten verfügbaren Kurs vorausgefüllt. Gerechnet wird nur mit
  // dem Inhalt der Felder; gespeichert wird er nicht.
  const [kursStr, setKursStr] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      positionen
        .filter(hatZielAnteil)
        // Ohne bekannten Kurs bleibt das Feld leer.
        .map((p) => [p.id, p.kurs === null ? "" : formatKursInput(p.kurs)])
    )
  );

  const positionenMitKurs = useMemo(() => positionenMitEingabeKurs(positionen, kursStr), [positionen, kursStr]);

  const ergebnis = useMemo(() => berechneRebalancing(positionenMitKurs, einzahlung, positionen), [positionenMitKurs, einzahlung, positionen]);

  // Die Kursfelder stehen für jede Position mit Zielanteil da, auch bei leerem Feld.
  const zielPositionen = positionenMitKurs.filter(hatZielAnteil);
  const ohneKurs = zielPositionen.filter((p) => p.kurs === null);
  const { kaeufe, summe: kaufSumme, jePosition } = kaufZusammenfassung(ergebnis.positionen);

  return (
    <Arbeitsfenster
      titel="Rebalancing-Rechner"
      onClose={onClose}
      aktionen={
        <button
          type="button"
          className="btn-primary"
          disabled={kaeufe.length === 0}
          onClick={() => onUebernehmen(jePosition)}
        >
          Als Investition übernehmen
        </button>
      }
      // Ohne Zielanteil gibt es nichts auszurechnen; die Ergebnisfläche entfällt dann ganz.
      ergebnis={!hatKandidaten ? undefined : <>
        {/* Erst melden, wenn ein Betrag da ist: Beim Öffnen hat man noch nichts falsch gemacht.
            Fehlende Kurse werden hier nie gemeldet – „Kurs fehlt“ steht schon bei der Position. */}
        <div className="rebalancing-status" role="status">{einzahlung > 0 && ohneKurs.length === 0 && ergebnis.fehler}</div>
        {/* Positionen mit Kauf zuerst. */}
        {[...ergebnis.positionen].sort((x, y) => y.kaufWert - x.kaufWert).map((p) => (
          <KaufKarte
            key={p.id}
            position={p}
            gerechnet={einzahlung > 0 && ohneKurs.length === 0}
            kursFehlt={ohneKurs.some((o) => o.id === p.id)}
          />
        ))}
        {ergebnis.positionen.length > 0 && (
          <div className="posten-summen">
            <ErgebnisZeile label="Investition gesamt" wert={kaeufe.length === 0 ? "–" : fmtEURFull(kaufSumme)} />
            <ErgebnisZeile label="Restbetrag" wert={ohneKurs.length > 0 ? "–" : fmtEURFull(ergebnis.restbetrag)} />
          </div>
        )}
      </>}
    >
      {!hatKandidaten ? (
        <div className="form-error">
          Lege für mindestens eine Depot-Position einen Zielanteil fest.
        </div>
      ) : (
        <>
          {/* Gleicher Aufbau wie die Kurs-Zeilen darunter. */}
          <div className="modal-section">
            <label className="field zeilen-feld">
              <span className="zeilen-titel">Verfügbarer Betrag</span>
              <MitEinheit einheit="€">
                <input
                  id="rebalancing-einzahlung"
                  type="text"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={einzahlungStr}
                  onChange={(e) => { if (betragEingabeErlaubt(e.target.value)) setEinzahlungStr(e.target.value); }}
                  onBlur={() => setEinzahlungStr(formatBetragEingabe)}
                  autoFocus={!iphone}
                />
              </MitEinheit>
            </label>
          </div>
          {zielPositionen.length > 0 && (
            <div className="modal-section">
              <div className="modal-section-head">Kurse</div>
              {zielPositionen.map((p) => (
                  <label key={p.id} className="field zeilen-feld">
                    <SymbolName Symbol={p.icon} farbe={p.color} name={p.name} />
                    <MitEinheit einheit="€">
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="z. B. 100"
                        value={kursStr[p.id] ?? ""}
                        onChange={(e) => setKursStr((cur) => ({ ...cur, [p.id]: e.target.value }))}
                        onBlur={() => setKursStr((cur) => ({ ...cur, [p.id]: mitCent(cur[p.id] ?? "") }))}
                      />
                    </MitEinheit>
                  </label>
              ))}
            </div>
          )}
        </>
      )}
    </Arbeitsfenster>
  );
}
