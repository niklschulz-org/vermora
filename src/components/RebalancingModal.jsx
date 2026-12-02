import { useEffect, useMemo, useState } from "react";
import { X, Wallet } from "lucide-react";
import { berechneRebalancing } from "../lib/rebalancing.js";
import { fmtEURFull, fmtAnteileGanz, fmtPct } from "../lib/format.js";

function parseBetrag(str) {
  const bereinigt = str.replace(/\./g, "").replace(",", ".").trim();
  const n = Number(bereinigt);
  return Number.isFinite(n) ? n : 0;
}

function formatKursInput(n) {
  return n.toFixed(2).replace(".", ",");
}

// Ein leeres oder ungültiges Kursfeld fällt auf den zuletzt hinterlegten DB-Kurs zurück, statt die
// Position (bei Kurs 0) aus der Berechnung verschwinden zu lassen.
function effektiverKurs(overrideStr, fallbackKurs) {
  const n = overrideStr === undefined ? NaN : parseBetrag(overrideStr);
  return n > 0 ? n : fallbackKurs;
}

function AllokationsZeile({ label, prozent, ziel, color }) {
  const leer = prozent === null;
  return (
    <div className="rebalancing-bar-row">
      <span className="rebalancing-bar-label">{label}</span>
      <div className="alloc-track rebalancing-track">
        {!leer && (
          <div className="alloc-fill" style={{ width: `${Math.min(100, Math.max(0, prozent))}%`, background: color }} />
        )}
        {ziel !== undefined && (
          <div className="alloc-ziel" style={{ left: `${Math.min(100, Math.max(0, ziel))}%` }} title={`Ziel: ${fmtPct(ziel)}`} />
        )}
      </div>
      <span className="rebalancing-bar-value num">{leer ? "–" : fmtPct(prozent)}</span>
    </div>
  );
}

export default function RebalancingModal({ positionen, onClose }) {
  const [einzahlungStr, setEinzahlungStr] = useState("");
  const einzahlung = parseBetrag(einzahlungStr);
  const hatKandidaten = positionen.some((p) => p.zielAnteil !== null && p.zielAnteil > 0);

  // Kurs-Eingaben je Position, vorausgefüllt mit dem zuletzt hinterlegten DB-Kurs — rein lokal für
  // diese Berechnung, wird nicht gespeichert.
  const [kursStr, setKursStr] = useState(() =>
    Object.fromEntries(
      positionen
        .filter((p) => p.zielAnteil !== null && p.zielAnteil > 0)
        .map((p) => [p.id, formatKursInput(p.kurs)])
    )
  );

  const positionenMitKurs = useMemo(
    () =>
      positionen.map((p) => {
        if (p.zielAnteil === null || p.zielAnteil <= 0) return p;
        const kurs = effektiverKurs(kursStr[p.id], p.kurs);
        return { ...p, kurs, wert: p.anteile * kurs };
      }),
    [positionen, kursStr]
  );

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
