import { fmtEURFull, fmtAnteileGanz, fmtPct } from "../lib/format.ts";
import { depotWertOderNull, farbeFuerPosition } from "../lib/berechnungen.ts";
import { depotKennzahlen, positionsWertImMonat } from "../lib/depotKennzahlen.ts";
import { istUnveraendert, tonKlasse } from "../lib/vergleich.ts";
import Geldbetrag from "./Geldbetrag.tsx";
import KopfKarte from "./KopfKarte.tsx";
import PositionsKarte from "./PositionsKarte.tsx";
import MonatsUebersicht, { type Spalte } from "./MonatsTabelle.tsx";
import type { Eintrag, Position } from "../lib/typen.ts";
import Karte from "./Karte.tsx";
import LeerHinweis from "./LeerHinweis.tsx";
import useIstIPhone from "./useIstIPhone.ts";
import Legende from "./Legende.tsx";
import Kennzahl from "./Kennzahl.tsx";
import EntwicklungsKarte from "./EntwicklungsKarte.tsx";
import { depotVerlauf } from "../lib/verlauf.ts";

// Seite „Depot“ als Karten-Raster (Plan 7.5/7.9): Kopfkarte, Entwicklung, Rendite, Positionen,
// Monatsübersicht. Positionen: am Mac Karten und Tabelle, am iPhone eine gemeinsame Karte.

interface Props {
  entries: Eintrag[];
  positionen: Position[];
  onEditEntry: (e: Eintrag) => void;
  onDeleteEntry: (monat: string) => void;
}

// Darstellung eines Gewinns oder Verlusts; auf den Cent null ist er grau und ohne Plus.
function gewinnAnzeige(betrag: number) {
  const ton = tonKlasse(betrag);
  if (istUnveraendert(betrag)) return { wert: 0, vorzeichen: "", ton };
  return { wert: betrag, vorzeichen: betrag > 0 ? "+" : "", ton };
}

export default function DepotTab({ entries, positionen, onEditEntry, onDeleteEntry }: Props) {
  const iphone = useIstIPhone();

  if (entries.length === 0) {
    return (
      <LeerHinweis>
        Noch keine Einträge vorhanden. Trage deinen ersten Monat über „Neuer Eintrag“ ein.
      </LeerHinweis>
    );
  }

  const kennzahlen = depotKennzahlen(entries, positionen);

  if (kennzahlen === null) {
    // Keine Position hat irgendwo einen Wert (sonst wäre depotHistorie nicht leer) — die
    // Monatsübersicht zeigt also nur die Konto-Monate, damit sich darüber Depot-Werte nachtragen lassen.
    return (
      <div className="seiten-raster">
        <LeerHinweis>
          Noch keine Depot-Werte erfasst. Über {iphone ? "„Bearbeiten“" : "den Stift"} bei einem Monat unten lassen sich welche nachtragen.
        </LeerHinweis>
        <MonatsUebersicht entries={entries} spalten={[]} gesamtFn={depotWertOderNull} editable={true} bereich="depot" onEdit={onEditEntry} onDelete={onDeleteEntry} />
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
  const positionById = Object.fromEntries(positionen.map((p) => [p.id, p]));
  const verlauf = depotVerlauf(entries, positionen);
  const serien = verlauf.ids.map((id) => ({ key: id, name: positionNameById[id] ?? id, farbe: farbeFuerPosition(positionById[id]), oben: 0.45, unten: 0.04 }));

  return (
    <div className="seiten-raster">
      <KopfKarte betrag={gesamt} delta={delta} deltaPct={deltaPct} isUp={isUp} label="Depotwert" />

      <div className="diagramm-raster">
        <EntwicklungsKarte kennung="depot" daten={verlauf.zeilen} serien={serien} />
      </div>

      <Karte titel="Rendite">
        <div className="kennzahl-reihe">
          <Kennzahl wert={<Geldbetrag value={gesamtInvestition} />} label="Kapitaleinsatz" />
          <Kennzahl ton={gesamtGewinn.ton} label="Kursgewinn"
            wert={<>{gesamtGewinn.vorzeichen}<Geldbetrag value={gesamtGewinn.wert} /></>} />
          {gesamtRendite !== null && (
            <Kennzahl ton={gesamtGewinn.ton} label="Gesamtrendite"
              wert={<>{gesamtGewinn.vorzeichen}{fmtPct(istUnveraendert(gesamtKursgewinn) ? 0 : gesamtRendite)}</>} />
          )}
        </div>
        <div className="invest-bar-track">
          <div className="invest-bar-invest" style={{ width: `${investitionAnteilProzent}%` }} />
          <div
            className={`invest-bar-gain ${gesamtKursgewinn >= 0 ? "positiv" : "negativ"}`}
            style={{ width: `${100 - investitionAnteilProzent}%` }}
          />
        </div>
        <Legende eintraege={[
          { id: "einsatz", name: "Kapitaleinsatz", farbe: "var(--blau)" },
          { id: "gewinn", name: "Kursgewinn", farbe: gesamtKursgewinn >= 0 ? "var(--tanne)" : "var(--rose)" },
        ]} />
      </Karte>

      {iphone ? (
        <Karte titel="Positionen" className="positionen-liste">
          {positionenMitAnteil.map((p, i) => {
            const invest = positionenMitInvestition[i];
            const gewinn = gewinnAnzeige(invest?.kumKursgewinn ?? 0);
            return (
              <PositionsKarte key={p.id} p={p}>
                <dl className="pos-investition num">
                  <div><dt>Investiert</dt><dd>{fmtEURFull(invest?.kumInvestition ?? 0)}</dd></div>
                  <div><dt>Kursgewinn</dt><dd className={gewinn.ton}>{gewinn.vorzeichen}{fmtEURFull(gewinn.wert)}</dd></div>
                </dl>
              </PositionsKarte>
            );
          })}
        </Karte>
      ) : (
        <>
          <div className="accounts-row positionen-row">
            {positionenMitAnteil.map((p) => <PositionsKarte key={p.id} p={p} />)}
          </div>

          <Karte titel="Positionen">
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
                      <td>
                        <strong>{p.name}</strong>
                        {p.kuerzel && <div className="zusatzzeile">{p.kuerzel}</div>}
                      </td>
                      <td>{fmtAnteileGanz(p.anteile ?? 0)}</td>
                      <td>{fmtEURFull(p.kurs ?? 0)}</td>
                      <td>{fmtEURFull(p.kumInvestition)}</td>
                      <td className={gewinnAnzeige(p.kumKursgewinn).ton}>
                        {gewinnAnzeige(p.kumKursgewinn).vorzeichen}{fmtEURFull(gewinnAnzeige(p.kumKursgewinn).wert)}
                      </td>
                      <td>{fmtEURFull(p.wert)}</td>
                    </tr>
                  ))}
                  <tr className="num">
                    <td className="total">Gesamt</td>
                    <td></td>
                    <td></td>
                    <td>{fmtEURFull(gesamtInvestition)}</td>
                    <td className={gesamtGewinn.ton}>
                      {gesamtGewinn.vorzeichen}{fmtEURFull(gesamtGewinn.wert)}
                    </td>
                    <td className="total">{fmtEURFull(gesamt)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Karte>
        </>
      )}

      <MonatsUebersicht
        entries={entries}
        spalten={tabellenSpalten}
        gesamtFn={depotWertOderNull}
        editable={true}
        bereich="depot"
        onEdit={onEditEntry}
        onDelete={onDeleteEntry}
      />
    </div>
  );
}
