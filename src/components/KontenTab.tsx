import { kontenGesamt, farbeFuerKonto } from "../lib/berechnungen.ts";
import { kontenKennzahlen } from "../lib/kontenKennzahlen.ts";
import { genutzteKontoIds } from "../lib/uebersicht.ts";
import { getKontoIcon } from "../lib/kontoIcons.ts";
import KopfKarte from "./KopfKarte.tsx";
import KontoKarte from "./KontoKarte.tsx";
import MonatsTabelle, { type Spalte } from "./MonatsTabelle.tsx";
import type { Eintrag, Konto } from "../lib/typen.ts";

// Seite „Konten“ als Karten-Raster (Plan 7.4): Kopfkarte, Kontokarten, Monatsübersicht.

interface Props {
  entries: Eintrag[];
  konten: Konto[];
  onEditEntry: (e: Eintrag) => void;
  onDeleteEntry: (monat: string) => void;
}

export default function KontenTab({ entries, konten, onEditEntry, onDeleteEntry }: Props) {
  if (entries.length === 0) {
    return (
      <div className="panel-card karte headline-label">
        Noch keine Einträge vorhanden. Trage deinen ersten Monat über „Neuer Eintrag“ ein.
      </div>
    );
  }

  const kennzahlen = kontenKennzahlen(entries);

  if (kennzahlen === null) {
    return (
      <div className="seiten-raster">
        <div className="panel-card karte headline-label">
          Noch keine Konto-Werte erfasst. Über den Stift bei einem Monat unten lassen sich welche nachtragen.
        </div>
        <section className="panel-card karte">
          <h2 className="karten-titel">Monatsübersicht</h2>
          <MonatsTabelle entries={entries} spalten={[]} gesamtFn={kontenGesamt} editable={true} onEdit={onEditEntry} onDelete={onDeleteEntry} />
        </section>
      </div>
    );
  }

  const { last, prevEntry, gesamt, delta, deltaPct, isUp } = kennzahlen;

  const kontoIdsUsed = genutzteKontoIds(entries, konten);
  const kontoNameById = Object.fromEntries(konten.map((k) => [k.id, k.name]));
  const tabellenSpalten: Spalte[] = kontoIdsUsed.map((id) => ({
    id,
    label: kontoNameById[id],
    wert: (e) => e.konten[id],
  }));

  return (
    <div className="seiten-raster">
      <KopfKarte betrag={gesamt} delta={delta} deltaPct={deltaPct} isUp={isUp} label="Kontostand über alle Konten" />

      <div className="accounts-row">
        {konten
          .filter((k) => k.aktiv)
          .map((k) => (
            <KontoKarte
              key={k.id}
              label={k.name}
              Symbol={getKontoIcon(k.icon)}
              farbe={farbeFuerKonto(k)}
              wert={last.konten[k.id] ?? 0}
              vormonat={prevEntry.konten[k.id] ?? 0}
            />
          ))}
      </div>

      <section className="panel-card karte">
        <h2 className="karten-titel">Monatsübersicht</h2>
        <MonatsTabelle
          entries={entries}
          spalten={tabellenSpalten}
          gesamtFn={kontenGesamt}
          editable={true}
          onEdit={onEditEntry}
          onDelete={onDeleteEntry}
        />
      </section>
    </div>
  );
}
