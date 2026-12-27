import { kontenGesamtOderNull, farbeFuerKonto } from "../lib/berechnungen.ts";
import { kontenKennzahlen } from "../lib/kontenKennzahlen.ts";
import { genutzteKontoIds } from "../lib/uebersicht.ts";
import { getKontoIcon } from "../lib/iconKatalog.ts";
import KopfKarte from "./KopfKarte.tsx";
import KontoKarte from "./KontoKarte.tsx";
import KontoListe from "./KontoListe.tsx";
import MonatsUebersicht, { type Spalte } from "./MonatsTabelle.tsx";
import type { Eintrag, Konto } from "../lib/typen.ts";
import LeerHinweis from "./LeerHinweis.tsx";
import useIstIPhone from "./useIstIPhone.ts";
import EntwicklungsKarte from "./EntwicklungsKarte.tsx";
import { kontenVerlauf } from "../lib/verlauf.ts";

// Seite „Konten“ als Karten-Raster (Plan 7.4): Kopfkarte, Kontokarten, Entwicklung, Monatsübersicht.

interface Props {
  entries: Eintrag[];
  konten: Konto[];
  onEditEntry: (e: Eintrag) => void;
  onDeleteEntry: (monat: string) => void;
}

export default function KontenTab({ entries, konten, onEditEntry, onDeleteEntry }: Props) {
  const iphone = useIstIPhone();

  if (entries.length === 0) {
    return (
      <LeerHinweis>
        Noch keine Einträge vorhanden. Trage deinen ersten Monat über „Neuer Eintrag“ ein.
      </LeerHinweis>
    );
  }

  const kennzahlen = kontenKennzahlen(entries);

  if (kennzahlen === null) {
    return (
      <div className="seiten-raster">
        <LeerHinweis>
          Noch keine Konto-Werte erfasst. Über {iphone ? "„Bearbeiten“" : "den Stift"} bei einem Monat unten lassen sich welche nachtragen.
        </LeerHinweis>
        <MonatsUebersicht entries={entries} spalten={[]} gesamtFn={kontenGesamtOderNull} editable={true} onEdit={onEditEntry} onDelete={onDeleteEntry} />
      </div>
    );
  }

  const { last, prevEntry, gesamt, delta, deltaPct, isUp } = kennzahlen;

  const kontoIdsUsed = genutzteKontoIds(entries, konten);
  const kontoNameById = Object.fromEntries(konten.map((k) => [k.id, k.name]));
  const kontoById = Object.fromEntries(konten.map((k) => [k.id, k]));
  const verlauf = kontenVerlauf(entries, konten);
  const serien = verlauf.ids.map((id) => ({ key: id, name: kontoNameById[id] ?? id, farbe: farbeFuerKonto(kontoById[id]), oben: 0.45, unten: 0.04 }));
  const tabellenSpalten: Spalte[] = kontoIdsUsed.map((id) => ({
    id,
    label: kontoNameById[id],
    wert: (e) => e.konten[id],
  }));

  return (
    <div className="seiten-raster">
      <KopfKarte betrag={gesamt} delta={delta} deltaPct={deltaPct} isUp={isUp} label="Kontostand über alle Konten" />

      <KontoListe>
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
      </KontoListe>

      <div className="diagramm-raster">
        <EntwicklungsKarte kennung="konten" daten={verlauf.zeilen} serien={serien} />
      </div>

      <MonatsUebersicht
        entries={entries}
        spalten={tabellenSpalten}
        gesamtFn={kontenGesamtOderNull}
        editable={true}
        onEdit={onEditEntry}
        onDelete={onDeleteEntry}
      />
    </div>
  );
}
