// Export und Import (Testkonzept T4): Eine Sicherung schreiben und wieder einlesen ändert keinen Wert
// und keine Kennzahl. Nur erfundene Daten (Referenzdatensatz und Zufallsdaten mit fester Startzahl).
import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VermoraDatenbank } from '../src/daten/datenbank.ts';
import { erstelleDatenschicht } from '../src/daten/datenschicht.ts';
import { erstelleBackup, leseSicherung } from '../src/daten/backup.ts';
import { uebersichtsDaten, kopfzahlMonate } from '../src/lib/uebersicht.ts';
import { depotKennzahlen } from '../src/lib/depotKennzahlen.ts';
import { kontenKennzahlen } from '../src/lib/kontenKennzahlen.ts';
import * as referenz from './referenzdaten.js';
import { zufallsgenerator, erzeugeDatensatz } from './zufallsGenerator.js';

let zaehler = 0;
function neueSchicht() {
  zaehler += 1;
  const db = new VermoraDatenbank(`vermora-sicherung-rundreise-${zaehler}`);
  return erstelleDatenschicht(db, { jetzt: () => '2026-12-16T10:00:00.000Z' });
}

// Alle Zahlen, die die App aus einem Stand zeigt. Symbole (Funktionen/Objekte) fallen beim JSON weg.
function kennzahlen({ entries, konten, positionen }) {
  const u = uebersichtsDaten(entries, konten);
  const kopf = kopfzahlMonate(entries, u.chartEntries, u.fullData);
  const d = depotKennzahlen(entries, positionen);
  const k = kontenKennzahlen(entries);
  return JSON.parse(JSON.stringify({
    uebersicht: u.fullData,
    kopf,
    depot: d && { ...d, positionenMitAnteil: d.positionenMitAnteil.map(({ icon, ...p }) => p), positionenMitInvestition: d.positionenMitInvestition.map(({ icon, ...p }) => p) },
    konten: k && { gesamt: k.gesamt, prevGesamt: k.prevGesamt, delta: k.delta, deltaPct: k.deltaPct, monat: k.last.monat },
  }));
}

// Wie in der App: Stand lesen -> Sicherung schreiben (Text) -> Datei lesen -> in ein leeres Gerät importieren.
async function rundreise(stand) {
  const datei = JSON.stringify(erstelleBackup(stand, '2026-12-16T10:00:00.000Z', 'Mac'));
  const ziel = neueSchicht();
  await ziel.importState(leseSicherung(datei).daten);
  return ziel.getState();
}

test('Referenzdatensatz: Import ändert keine Kennzahl', async () => {
  const schicht = neueSchicht();
  await schicht.importState({ konten: referenz.konten, positionen: referenz.positionen, entries: referenz.eintraege });
  const gelesen = await schicht.getState();
  assert.deepEqual(kennzahlen(gelesen), kennzahlen({ ...gelesen, entries: referenz.eintraege }));
});

test('Referenzdatensatz: Export und erneuter Import ergeben denselben Stand und dieselben Kennzahlen', async () => {
  const schicht = neueSchicht();
  await schicht.importState({ konten: referenz.konten, positionen: referenz.positionen, entries: referenz.eintraege, depotLink: 'https://example.com/depot' });
  const vorher = await schicht.getState();
  const nachher = await rundreise(vorher);
  assert.deepEqual(nachher, vorher);
  assert.deepEqual(kennzahlen(nachher), kennzahlen(vorher));
});

// Eine Position ganz ohne Angaben (auch ohne Investition) speichert die App nie, weder über die Maske noch
// beim Import. Der Zufallsgenerator kann sie erzeugen; für den Vergleich mit den Rohdaten fällt sie weg.
const ohneLeereEintraege = (eintraege) => eintraege.map((e) => ({
  ...e,
  positionen: Object.fromEntries(Object.entries(e.positionen).filter(
    ([, p]) => p.anteile !== null || p.kurs !== null || p.investition !== undefined,
  )),
  // Ebenso gibt es keinen Monat ganz ohne Werte: In der Datenbank steht dafür nichts.
})).filter((e) => Object.keys(e.konten).length > 0 || Object.keys(e.positionen).length > 0);

test('Zufallsdaten: Export und Import sind verlustfrei (100 Datensätze)', async () => {
  const zufall = zufallsgenerator(20261216);
  for (let i = 0; i < 100; i++) {
    const daten = erzeugeDatensatz(zufall);
    const schicht = neueSchicht();
    await schicht.importState({ konten: daten.konten, positionen: daten.positionen, entries: daten.eintraege });
    const vorher = await schicht.getState();
    const nachher = await rundreise(vorher);
    assert.deepEqual(nachher, vorher, `Datensatz ${i}`);
    assert.deepEqual(kennzahlen(nachher), kennzahlen(vorher), `Datensatz ${i}`);
    // Der erste Import selbst darf an den Zahlen auch nichts ändern.
    assert.deepEqual(kennzahlen(vorher), kennzahlen({ ...vorher, entries: ohneLeereEintraege(daten.eintraege) }), `Datensatz ${i}: Import ändert Zahlen`);
  }
});
