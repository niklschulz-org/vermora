import { useEffect, useMemo, useState } from "react";
import { X, Wallet } from "lucide-react";
import { berechneRebalancing } from "../lib/rebalancing.ts";
import { parseBetrag, formatKursInput, hatZielAnteil, positionenMitEingabeKurs } from "../lib/rebalancingEingabe.ts";
import { fmtEURFull, fmtAnteileGanz, fmtPct } from "../lib/format.ts";
import type { AktuellePosition } from "../lib/aktuellePositionen.ts";

interface AllokationsZeileProps {
  label: string;
  /** `null` = noch nichts zu zeigen (Strich). */
  prozent: number | null;
  ziel?: number;
  color: string;
}

function AllokationsZeile({ label, prozent, ziel, color }: AllokationsZeileProps) {
  return (
    <div className="rebalancing-bar-row">
      <span className="rebalancing-bar-label">{label}</span>
      <div className="alloc-track rebalancing-track">
        {prozent !== null && (
          <div className="alloc-fill" style={{ width: `${Math.min(100, Math.max(0, prozent))}%`, background: color }} />
        )}
        {ziel !== undefined && (
          <div className="alloc-ziel" style={{ left: `${Math.min(100, Math.max(0, ziel))}%` }} title={`Ziel: ${fmtPct(ziel)}`} />
        )}
      </div>
      <span className="rebalancing-bar-value num">{prozent === null ? "–" : fmtPct(prozent)}</span>
    </div>
  );
}

interface Props {
  positionen: AktuellePosition[];
  onClose: () => void;
}

export default function RebalancingModal({ positionen, onClose }: Props) {
  const [einzahlungStr, setEinzahlungStr] = useState("");
  const einzahlung = parseBetrag(einzahlungStr);
  const hatKandidaten = positionen.some(hatZielAnteil);

  // Kurs-Eingaben je Position, vorausgefüllt mit dem zuletzt hinterlegten DB-Kurs — rein lokal für
  // diese Berechnung, wird nicht gespeichert.
  const [kursStr, setKursStr] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      positionen
        .filter(hatZielAnteil)
        // Ohne hinterlegten Kurs bleibt das Feld leer (vorher brach der Rechner hier ab).
        .map((p) => [p.id, p.kurs === null ? "" : formatKursInput(p.kurs)])
    )
  );

  const positionenMitKurs = useMemo(() => positionenMitEingabeKurs(positionen, kursStr), [positionen, kursStr]);

  const ergebnis = useMemo(() => berechneRebalancing(positionenMitKurs, einzahlung), [positionenMitKurs, einzahlung]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>Rebalancing-Rechner</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Schließen">
            <X size={16} />
          </button>
        </div>

        {!hatKandidaten ? (
          <div className="form-error">
            Lege für mindestens eine Depot-Position einen Zielanteil fest (Verwaltung → Depot), um den Rechner zu nutzen.
          </div>
        ) : (
          <>
            <div className="field">
              <label htmlFor="rebalancing-einzahlung">Einzahlungsbetrag</label>
              <input
                id="rebalancing-einzahlung"
                type="text"
                inputMode="decimal"
                placeholder="z. B. 500"
                value={einzahlungStr}
                onChange={(e) => setEinzahlungStr(e.target.value)}
                autoFocus
              />
            </div>
            <div className="rebalancing-hinweis">
              Die Kurse sind mit den zuletzt eingetragenen Werten vorausgefüllt und lassen sich je Position
              anpassen (keine automatischen Live-Kurse). Es werden ausschließlich Anteile zugekauft, nie verkauft.
            </div>

            <div className="rebalancing-status">{ergebnis.fehler || " "}</div>

            {ergebnis.positionen.length > 0 && (
              <>
                <div className="rebalancing-liste">
                  {ergebnis.positionen.map((p) => {
                    const Icon = p.icon;
                    return (
                      <div key={p.id} className="rebalancing-item">
                        <div className="rebalancing-item-head">
                          <span className="rebalancing-name">
                            {Icon && <Icon size={14} color={p.color} />}
                            {p.name}
                          </span>
                          <span className={`rebalancing-kauf${p.kaufAnteile === 0 ? " leer" : ""}`}>
                            {p.kaufAnteile > 0
                              ? `Kauf von ${fmtAnteileGanz(p.kaufAnteile)} Anteilen (${fmtEURFull(p.kaufWert)})`
                              : "Kein Kauf"}
                          </span>
                        </div>
                        <div className="rebalancing-kurs-row">
                          <label htmlFor={`rebalancing-kurs-${p.id}`}>Kurs</label>
                          <input
                            id={`rebalancing-kurs-${p.id}`}
                            type="text"
                            inputMode="decimal"
                            className="rebalancing-kurs-input"
                            value={kursStr[p.id] ?? ""}
                            onChange={(e) => setKursStr((cur) => ({ ...cur, [p.id]: e.target.value }))}
                          />
                          <span className="rebalancing-kurs-suffix">€</span>
                        </div>
                        <AllokationsZeile label="Vorher" prozent={p.anteilVorherProzent} color={p.color} />
                        <AllokationsZeile
                          label="Nachher"
                          prozent={einzahlung > 0 ? p.anteilNachherProzent : null}
                          ziel={p.zielAnteil}
                          color={p.color}
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="rebalancing-rest">
                  <Wallet size={13} />
                  Verbleibender Restbetrag im Broker: <span className="num">{fmtEURFull(ergebnis.restbetrag)}</span>
                </div>
              </>
            )}
          </>
        )}

        <div className="modal-actions">
          <button type="button" className="btn-primary" onClick={onClose}>Fertig</button>
        </div>
      </div>
    </div>
  );
}
