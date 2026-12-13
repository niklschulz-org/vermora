import { fmtEURFull, fmtAnteileGanz, fmtPct } from "../lib/format.ts";
import { depotWert } from "../lib/berechnungen.ts";
import { depotKennzahlen, positionsWertImMonat } from "../lib/depotKennzahlen.ts";
import { istUnveraendert } from "../lib/vergleich.ts";
import Geldbetrag from "./Geldbetrag.tsx";
import KopfKarte from "./KopfKarte.tsx";
import PositionsKarte from "./PositionsKarte.tsx";
import MonatsTabelle, { type Spalte } from "./MonatsTabelle.tsx";
import type { Eintrag, Position } from "../lib/typen.ts";

// Seite „Depot“ als Karten-Raster (Plan 7.5): Kopfkarte, Positionskarten,
// „Rendite“ und „Positionen“ (je über die volle Breite), Monatsübersicht.

interface Props {
  entries: Eintrag[];
  positionen: Position[];
  onEditEntry: (e: Eintrag) => void;
  onDeleteEntry: (monat: string) => void;
}

// Darstellung eines Gewinns oder Verlusts; auf den Cent null ist er grau und ohne Plus.
function gewinnAnzeige(betrag: number) {
  if (istUnveraendert(betrag)) return { wert: 0, vorzeichen: "", klasse: "invest-gleich", farbe: "var(--ink-soft)" };
  return betrag > 0
    ? { wert: betrag, vorzeichen: "+", klasse: "invest-positiv", farbe: "var(--tanne)" }
    : { wert: betrag, vorzeichen: "", klasse: "invest-negativ", farbe: "var(--rose)" };
}

export default function DepotTab({ entries, positionen, onEditEntry, onDeleteEntry }: Props) {
  if (entries.length === 0) {
    return (
      <div className="panel-card karte leer-hinweis">
        Noch keine Einträge vorhanden. Trage deinen ersten Monat über „Neuer Eintrag“ ein.
      </div>
    );
  }

  const kennzahlen = depotKennzahlen(entries, positionen);

  if (kennzahlen === null) {
    // Keine Position hat irgendwo einen Wert (sonst wäre depotHistorie nicht leer) — die
    // Monatsübersicht zeigt also nur die Konto-Monate, damit sich darüber Depot-Werte nachtragen lassen.
    return (
      <div className="seiten-raster">
        <div className="panel-card karte leer-hinweis">
          Noch keine Depot-Werte erfasst. Über den Stift bei einem Monat unten lassen sich welche nachtragen.
        </div>
        <section className="panel-card karte">
          <h2 className="karten-titel">Monatsübersicht</h2>
          <MonatsTabelle entries={entries} spalten={[]} gesamtFn={depotWert} editable={true} onEdit={onEditEntry} onDelete={onDeleteEntry} />
        </section>
      </div>
    );
  }

  const {
    gesamt, delta, deltaPct, isUp, positionenMitAnteil, positionenMitInvestition,
    gesamtInvestition, gesamtKursgewinn, gesamtRendite, investitionAnteilProzent,
  } = kennzahlen;

  const positionIdsUsed = positionen.filter((p) => entries.some((e) => e.positionen[p.id] !== undefined)).map((p) => p.id);
  const positionNameById = Object.fromEntries(positionen.map((p) => [p.id, p.name]));
  const tabellenSpalten: Spalte[] = positionIdsUsed.map((id) => ({
    id,
    label: positionNameById[id],
    wert: (e) => positionsWertImMonat(e, id),
  }));

  const gesamtGewinn = gewinnAnzeige(gesamtKursgewinn);

  return (
    <div className="seiten-raster">
      <KopfKarte betrag={gesamt} delta={delta} deltaPct={deltaPct} isUp={isUp} label="Depotwert" />

      <div className="accounts-row positionen-row">
        {positionenMitAnteil.map((p) => <PositionsKarte key={p.id} p={p} />)}
      </div>

      <div className="depot-raster">
        <section className="panel-card karte">
          <h2 className="karten-titel">Rendite</h2>
          <div className="kennzahl-reihe">
            <div className="kennzahl-box">
              <div className="invest-kachel-value num"><Geldbetrag value={gesamtInvestition} /></div>
              <div className="invest-kachel-label">Kapitaleinsatz</div>
            </div>
            <div className="kennzahl-box">
              <div className={`invest-kachel-value num ${gesamtGewinn.klasse}`}>
                {gesamtGewinn.vorzeichen}<Geldbetrag value={gesamtGewinn.wert} />
              </div>
              <div className="invest-kachel-label">Kursgewinn</div>
            </div>
            {gesamtRendite !== null && (
              <div className="kennzahl-box">
                <div className={`invest-kachel-value num ${gesamtGewinn.klasse}`}>
                  {gesamtGewinn.vorzeichen}{fmtPct(istUnveraendert(gesamtKursgewinn) ? 0 : gesamtRendite)}
                </div>
                <div className="invest-kachel-label">Gesamtrendite</div>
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
            <span className="legend-item"><span className="legend-dot" style={{ background: "var(--blau)" }} />Kapitaleinsatz</span>
            <span className="legend-item">
              <span className="legend-dot" style={{ background: gesamtKursgewinn >= 0 ? "var(--tanne)" : "var(--rose)" }} />
              Kursgewinn
            </span>
          </div>
        </section>

        <section className="panel-card karte">
          <h2 className="karten-titel">Positionen</h2>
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
                      <strong>{p.name}</strong>
                      {p.kuerzel && <div style={{ fontSize: "var(--schrift-klein)", color: "var(--ink-soft)" }}>{p.kuerzel}</div>}
                    </td>
                    <td>{fmtAnteileGanz(p.anteile ?? 0)}</td>
                    <td>{fmtEURFull(p.kurs ?? 0)}</td>
                    <td>{fmtEURFull(p.kumInvestition)}</td>
                    <td style={{ color: gewinnAnzeige(p.kumKursgewinn).farbe }}>
                      {gewinnAnzeige(p.kumKursgewinn).vorzeichen}{fmtEURFull(gewinnAnzeige(p.kumKursgewinn).wert)}
                    </td>
                    <td>{fmtEURFull(p.wert)}</td>
                  </tr>
                ))}
                <tr className="num last">
                  <td style={{ fontFamily: "IBM Plex Sans", fontWeight: "var(--gewicht-stark)" }}>Gesamt</td>
                  <td></td>
                  <td></td>
                  <td>{fmtEURFull(gesamtInvestition)}</td>
                  <td style={{ color: gesamtGewinn.farbe }}>
                    {gesamtGewinn.vorzeichen}{fmtEURFull(gesamtGewinn.wert)}
                  </td>
                  <td className="total">{fmtEURFull(gesamt)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <section className="panel-card karte">
        <h2 className="karten-titel">Monatsübersicht</h2>
        <MonatsTabelle
          entries={entries}
          spalten={tabellenSpalten}
          gesamtFn={depotWert}
          editable={true}
          onEdit={onEditEntry}
          onDelete={onDeleteEntry}
        />
      </section>
    </div>
  );
}
