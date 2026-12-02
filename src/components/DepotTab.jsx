import { fmtEURFull, fmtAnteileGanz, fmtPct } from "../lib/format.js";
import { ArrowUpRight, ArrowDownRight, AlertTriangle } from "lucide-react";
import { depotWert, hatEchtenDepotBestand } from "../lib/berechnungen.js";
import { aktuellePositionenMitBestand } from "../lib/aktuellePositionen.js";
import { berechnePositionInvestitionsVerlauf } from "../lib/investition.js";
import Geldbetrag from "./Geldbetrag.jsx";
import MonatsTabelle from "./MonatsTabelle.jsx";

export default function DepotTab({ entries, positionen, onEditEntry, onDeleteEntry }) {
  if (entries.length === 0) {
    return (
      <div className="headline-label" style={{ marginTop: 20 }}>
        Noch keine Einträge vorhanden. Trage deinen ersten Monat über den „+“-Button ein.
      </div>
    );
  }

  // Headline/Kennzahlen beziehen sich nur auf Monate mit echtem Depot-Bestand (Anteile+Kurs bekannt) —
  // ein Monat, der nur eine Investition ohne Anteile/Kurs enthält (z. B. ETF-Kauf direkt eingetragen,
  // bevor der aktuelle Kurswert bekannt ist), zählt hier bewusst noch nicht mit. Die Monatsübersicht
  // unten zeigt trotzdem alle sichtbaren Monate, inkl. reiner Konto- oder Investitions-Monate, damit
  // sich Werte nachträglich ergänzen lassen.
  const depotHistorie = entries.filter(hatEchtenDepotBestand);

  if (depotHistorie.length === 0) {
    // Keine Position hat irgendwo einen Wert (sonst wäre depotHistorie nicht leer) — die
    // Monatsübersicht zeigt also nur die Konto-Monate, damit sich darüber Depot-Werte nachtragen lassen.
    return (
      <>
        <div className="headline-label" style={{ marginTop: 20 }}>
          Noch keine Depot-Werte erfasst. Über den Stift bei einem Monat unten lassen sich welche nachtragen.
        </div>
        <div className="section-title">Monatsübersicht</div>
        <MonatsTabelle entries={entries} spalten={[]} gesamtFn={depotWert} editable={true} onEdit={onEditEntry} onDelete={onDeleteEntry} />
      </>
    );
  }

  const prevEntry = depotHistorie[depotHistorie.length - 2] || depotHistorie[depotHistorie.length - 1];
  const positions = aktuellePositionenMitBestand(entries, positionen);
  const gesamt = positions.reduce((s, p) => s + p.wert, 0);
  const prevGesamt = depotWert(prevEntry);
  const delta = gesamt - prevGesamt;
  const deltaPct = prevGesamt ? (delta / prevGesamt) * 100 : 0;
  const isUp = delta >= 0;

  const positionenMitAnteil = positions.map((p) => ({
    ...p,
    anteilAmDepot: gesamt ? (p.wert / gesamt) * 100 : 0,
  }));
  const zielAbweichung = positionenMitAnteil.some(
    (p) => p.zielAnteil !== null && Math.abs(p.anteilAmDepot - p.zielAnteil) > 5
  );

  // Gesamt wird bewusst aus den aktuell gelisteten Positionen aufsummiert (nicht aus der kompletten
  // Historie inkl. evtl. geschlossener Positionen) — das entspricht genau dem bereits bestehenden
  // Muster für den Depotwert (gesamt = Summe der aktuellen Positionswerte) und bleibt so konsistent
  // mit der Headline und der Gesamt-Zeile der Positionstabelle.
  const positionenMitInvestition = positions.map((p) => {
    const verlauf = berechnePositionInvestitionsVerlauf(entries, p.id);
    const letzte = verlauf[verlauf.length - 1] || { kumInvestition: 0, kumKursgewinn: 0 };
    return { ...p, kumInvestition: letzte.kumInvestition, kumKursgewinn: letzte.kumKursgewinn };
  });
  const gesamtInvestition = positionenMitInvestition.reduce((s, p) => s + p.kumInvestition, 0);
  const gesamtKursgewinn = positionenMitInvestition.reduce((s, p) => s + p.kumKursgewinn, 0);
  const gesamtRendite = gesamtInvestition !== 0 ? (gesamtKursgewinn / gesamtInvestition) * 100 : null;
  const investitionAnteilProzent = gesamt > 0 ? Math.min(100, Math.max(0, (gesamtInvestition / gesamt) * 100)) : 0;

  const positionIdsUsed = positionen.filter((p) => entries.some((e) => e.positionen[p.id] !== undefined)).map((p) => p.id);
  const positionNameById = Object.fromEntries(positionen.map((p) => [p.id, p.name]));
  const tabellenSpalten = positionIdsUsed.map((id) => ({
    id,
    label: positionNameById[id],
    wert: (e) => {
      const p = e.positionen[id];
      return p && p.anteile != null && p.kurs != null ? p.anteile * p.kurs : undefined;
    },
  }));

  return (
    <>
      <div className="headline">
        <div className="headline-value num"><Geldbetrag value={gesamt} /></div>
        <div className={`delta-pill ${isUp ? "delta-up" : "delta-down"}`}>
          {isUp ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
          {fmtEURFull(Math.abs(delta))} ({deltaPct.toFixed(1).replace(".", ",")}%) ggü. Vormonat
        </div>
      </div>
      <div className="headline-label">Depotwert</div>

      <div className="accounts-row" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
        {positionenMitAnteil.map((p) => {
          const Icon = p.icon;
          const anteilAmDepot = p.anteilAmDepot;
          return (
            <div key={p.id} className="account-card">
              <div className="account-head">
                <Icon size={14} color={p.color} />
                {p.name}
              </div>
              <div className="account-value num"><Geldbetrag value={p.wert} /></div>
              <div className="pos-details num">
                <span>{fmtAnteileGanz(p.anteile)} Anteile</span>
                <span>Kurs {fmtEURFull(p.kurs)}</span>
              </div>
              <div className="alloc-track">
                <div className="alloc-fill" style={{ width: `${anteilAmDepot}%`, background: p.color }} />
                {p.zielAnteil !== null && (
                  <div className="alloc-ziel" style={{ left: `${p.zielAnteil}%` }} title={`Ziel: ${fmtPct(p.zielAnteil)}`} />
                )}
              </div>
              <div className="num" style={{ fontSize: 11, color: "var(--ink-soft)", marginTop: 4 }}>
                {fmtPct(anteilAmDepot)} des Depots
                {p.zielAnteil !== null && ` · Ziel ${fmtPct(p.zielAnteil)}`}
              </div>
            </div>
          );
        })}
      </div>
      {zielAbweichung && (
        <div className="delta-pill delta-down" style={{ marginTop: 10 }}>
          <AlertTriangle size={13} />
          Positionsanteile weichen um mehr als 5% vom Zielwert ab.
        </div>
      )}

      <div className="section-title">Investition vs. Kursgewinn</div>
      <div className="invest-overview">
        <div className="invest-kachel-row">
          <div className="invest-kachel">
            <div className="invest-kachel-label">Eingesetztes Kapital</div>
            <div className="invest-kachel-value num"><Geldbetrag value={gesamtInvestition} /></div>
          </div>
          <div className="invest-kachel">
            <div className="invest-kachel-label">Kursgewinn</div>
            <div className={`invest-kachel-value num ${gesamtKursgewinn >= 0 ? "invest-positiv" : "invest-negativ"}`}>
              {gesamtKursgewinn >= 0 ? "+" : ""}<Geldbetrag value={gesamtKursgewinn} />
            </div>
          </div>
          {gesamtRendite !== null && (
            <div className={`invest-rendite-badge ${gesamtRendite >= 0 ? "invest-positiv-bg" : "invest-negativ-bg"}`}>
              {gesamtRendite >= 0 ? "+" : ""}{fmtPct(gesamtRendite)} Gesamtrendite
            </div>
          )}
        </div>
        <div className="invest-bar-track">
          <div className="invest-bar-invest" style={{ width: `${investitionAnteilProzent}%` }} />
          <div
            className={`invest-bar-gain ${gesamtKursgewinn >= 0 ? "positiv" : "negativ"}`}
            style={{ width: `${100 - investitionAnteilProzent}%` }}
          />
        </div>
        <div className="legend-row">
          <span className="legend-item"><span className="legend-dot" style={{ background: "var(--blau)" }} />Eingesetztes Kapital</span>
          <span className="legend-item">
            <span className="legend-dot" style={{ background: gesamtKursgewinn >= 0 ? "var(--tanne)" : "var(--rose)" }} />
            Kursgewinn
          </span>
        </div>
      </div>

      <div className="section-title">Positionen</div>
      <div className="table-scroll">
        <table className="ledger">
          <thead>
            <tr>
              <th>Position</th>
              <th>Anteile</th>
              <th>Kurs</th>
              <th>Investiert</th>
              <th>Kursgewinn</th>
              <th>Wert</th>
            </tr>
          </thead>
          <tbody>
            {positionenMitInvestition.map((p) => (
              <tr key={p.id} className="num">
                <td style={{ fontFamily: "IBM Plex Sans" }}>
                  {p.name}
                  {p.kuerzel && <div style={{ fontSize: 10.5, color: "var(--ink-soft)" }}>{p.kuerzel}</div>}
                </td>
                <td>{fmtAnteileGanz(p.anteile)}</td>
                <td>{fmtEURFull(p.kurs)}</td>
                <td>{fmtEURFull(p.kumInvestition)}</td>
                <td style={{ color: p.kumKursgewinn >= 0 ? "var(--tanne)" : "var(--rose)" }}>
                  {p.kumKursgewinn >= 0 ? "+" : ""}{fmtEURFull(p.kumKursgewinn)}
                </td>
                <td>{fmtEURFull(p.wert)}</td>
              </tr>
            ))}
            <tr className="num last">
              <td style={{ fontFamily: "IBM Plex Sans", fontWeight: 600 }}>Gesamt</td>
              <td></td>
              <td></td>
              <td>{fmtEURFull(gesamtInvestition)}</td>
              <td style={{ color: gesamtKursgewinn >= 0 ? "var(--tanne)" : "var(--rose)" }}>
                {gesamtKursgewinn >= 0 ? "+" : ""}{fmtEURFull(gesamtKursgewinn)}
              </td>
              <td className="total">{fmtEURFull(gesamt)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="section-title">Monatsübersicht</div>
      <MonatsTabelle
        entries={entries}
        spalten={tabellenSpalten}
        gesamtFn={depotWert}
        editable={true}
        onEdit={onEditEntry}
        onDelete={onDeleteEntry}
      />
    </>
  );
}
