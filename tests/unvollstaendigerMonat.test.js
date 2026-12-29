// Unvollständiger Monat: Hat eine Position nur Anteile oder nur einen Kurs, ist das Depot des Monats
// unvollständig. So lässt sich der Bestand nicht speichern. Stammt ein solcher Monat aus alten Daten,
// zählt er mit den Positionen, die Anteile und Kurs haben (ADR 0023). Konten dürfen leer bleiben, das Depot darf ganz leer sein (nur erfundene Daten).
import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VermoraDatenbank } from '../src/daten/datenbank.ts';
import { erstelleDatenschicht } from '../src/daten/datenschicht.ts';
import { istDepotUnvollstaendig, hatEchtenDepotBestand } from '../src/lib/berechnungen.ts';
import { verlaesslicheMonate, depotMonate, kontenMonate } from '../src/lib/monatsauswahl.ts';
import { uebersichtsDaten, kopfzahlMonate } from '../src/lib/uebersicht.ts';
import { depotKennzahlen } from '../src/lib/depotKennzahlen.ts';
import { berechnePositionInvestitionsVerlauf } from '../src/lib/investition.ts';
import { unvollstaendigePositionen } from '../src/lib/eingabeHelpers.ts';

const p = (anteile, kurs, investition = 0) => ({ anteile, kurs, investition });
const monat = (name, konten, positionen) => ({ monat: name, konten, positionen });
const POSITIONEN = [
  { id: 'A', name: 'A Test', kuerzel: '', icon: 'globe', farbe: 'blau', zielAnteil: 50, aktiv: true },
  { id: 'B', name: 'B Test', kuerzel: '', icon: 'globe', farbe: 'blau', zielAnteil: 50, aktiv: true },
];
const KONTEN = [{ id: 'giro', name: 'Giro Test', aktiv: true, icon: 'wallet', farbe: 'blau', link: '' }];

// Okt: vollständig (A 1000, B 1000), Nov: B hat Anteile, aber keinen Kurs, Dez: wieder vollständig
const OKT = monat('Okt 26', { giro: 100 }, { A: p(10, 100), B: p(5, 200) });
const NOV_UNVOLLSTAENDIG = monat('Nov 26', { giro: 100 }, { A: p(10, 110), B: p(5, null) });
const DEZ = monat('Dez 26', { giro: 100 }, { A: p(10, 120), B: p(5, 210) });

// ---- Regel

test('Unvollständig ist ein Monat, in dem eine Position nur Anteile oder nur einen Kurs hat', () => {
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(10, null) })), true);
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(null, 100) })), true);
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(0, null) })), true);
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(10, 100), B: p(5, null) })), true);
});

test('Eine leere Position neben einem Depotstand ist keine Lücke, auch mit Investition (ADR 0024)', () => {
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(10, 100), B: p(null, null, 500) })), false);
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(0, 100), B: p(null, null, 500) })), false); // Stand 0 ist ein Stand
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(10, 100), B: p(null, null, 0) })), false);
});

test('Ohne Depotstand sind leere Positionen und reine Investitionen vollständig', () => {
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(null, null, 500), B: p(null, null, 200) })), false);
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(null, null), B: p(null, null, -50) })), false);
});

test('Vollständig ist ein Monat mit Anteilen und Kurs, nur einer Investition, ohne Positionen oder ganz ohne Depot', () => {
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(10, 100) })), false);
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(0, 100) })), false);
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(null, null, 500) })), false);
  assert.equal(istDepotUnvollstaendig(monat('x', { giro: 5 }, {})), false);
  assert.equal(istDepotUnvollstaendig({}), false);
});

test('Ein unvollständiger Monat hat einen Depot-Bestand, sobald eine Position vollständig ist', () => {
  assert.equal(hatEchtenDepotBestand(NOV_UNVOLLSTAENDIG), true);
  assert.equal(hatEchtenDepotBestand(monat('x', {}, { A: p(10, null) })), false);
});

test('Fehlende Angaben einer Position werden benannt', () => {
  assert.deepEqual(
    unvollstaendigePositionen([
      { name: 'Nur Anteile Test', anteile: 10, kurs: null },
      { name: 'Nur Kurs Test', anteile: null, kurs: 30 },
      { name: 'Beides Test', anteile: 5, kurs: 20 },
      { name: 'Leer Test', anteile: null, kurs: null },
    ]),
    [
      { name: 'Nur Anteile Test', fehlt: 'Kurs' },
      { name: 'Nur Kurs Test', fehlt: 'Anteile' },
    ],
  );
  // Beides leer ist nie eine Lücke (ADR 0024)
  assert.deepEqual(unvollstaendigePositionen([{ name: 'Leer Test', anteile: null, kurs: null }]), []);
});

// ---- Berechnungen

test('Monatsauswahl: der unvollständige Monat zählt überall', () => {
  const alle = [OKT, NOV_UNVOLLSTAENDIG, DEZ];
  assert.deepEqual(verlaesslicheMonate(alle).map((e) => e.monat), ['Okt 26', 'Nov 26', 'Dez 26']);
  assert.deepEqual(depotMonate(alle).map((e) => e.monat), ['Okt 26', 'Nov 26', 'Dez 26']);
  assert.deepEqual(kontenMonate(alle).map((e) => e.monat), ['Okt 26', 'Nov 26', 'Dez 26']);
});

test('Übersicht: der unvollständige Monat zählt mit den vollständigen Positionen', () => {
  const { fullData } = uebersichtsDaten([OKT, NOV_UNVOLLSTAENDIG, DEZ], KONTEN);
  assert.deepEqual(fullData.map((z) => [z.monat, z.Depot, z.Gesamt]), [['Okt 26', 2000, 2100], ['Nov 26', 1100, 1200], ['Dez 26', 2250, 2350]]);
});

test('Kopfzahl: auch ein unvollständiger neuester Monat gilt', () => {
  const alle = [OKT, DEZ, monat('Jan 27', { giro: 100 }, { A: p(10, 130), B: p(null, 220) })];
  const { fullData } = uebersichtsDaten(alle, KONTEN);
  const kopf = kopfzahlMonate(fullData);
  assert.equal(kopf.last.monat, 'Jan 27');
  assert.equal(kopf.last.Gesamt, 1400);
});

test('Kopfzahl: ein Monat nur mit Depotwerten gilt, ohne Konten', () => {
  const alle = [monat('Dez 26', {}, { A: p(10, 100) })];
  const { fullData } = uebersichtsDaten(alle, KONTEN);
  assert.equal(kopfzahlMonate(fullData).last.Gesamt, 1000);
  assert.equal(fullData[0].Konten, null);
});

test('Depot-Kennzahlen: Vergleich mit dem Vormonat schließt den unvollständigen Monat ein', () => {
  const k = depotKennzahlen([OKT, NOV_UNVOLLSTAENDIG, DEZ], POSITIONEN);
  assert.equal(k.gesamt, 2250);
  assert.equal(k.prevGesamt, 1100);
  assert.equal(k.delta, 1150);
});

test('Depot-Kennzahlen: unvollständiger neuester Monat: Position ohne Kurs zählt nicht mit', () => {
  const k = depotKennzahlen([OKT, NOV_UNVOLLSTAENDIG], POSITIONEN);
  assert.equal(k.gesamt, 1100);
  const kursgewinn = Object.fromEntries(k.positionenMitInvestition.map((x) => [x.id, x.kumKursgewinn]));
  assert.deepEqual(kursgewinn, { A: 1100, B: 1000 });
});

test('Investition in einem unvollständigen Monat: die vollständige Position wird gemessen', () => {
  const nov = monat('Nov 26', { giro: 100 }, { A: p(10, 110, 50), B: p(5, null) });
  const verlauf = berechnePositionInvestitionsVerlauf([OKT, nov, DEZ], 'A');
  assert.deepEqual(verlauf.map((z) => [z.monat, z.investition, z.kursgewinn]), [
    ['Okt 26', 0, 1000],
    ['Nov 26', 50, 50],
    ['Dez 26', 0, 100],
  ]);
  assert.equal(verlauf[2].kumInvestition + verlauf[2].kumKursgewinn, 1200);
});

// ---- Speichern

let zaehler = 0;
function neueSchicht() {
  zaehler += 1;
  const db = new VermoraDatenbank(`vermora-unvollstaendig-${zaehler}`);
  let id = 0;
  return erstelleDatenschicht(db, { jetzt: () => '2026-12-01T10:00:00.000Z', neueId: () => `id-${++id}` });
}

async function mitStammdaten() {
  const s = neueSchicht();
  await s.importState({ konten: KONTEN, positionen: POSITIONEN, entries: [] });
  return s;
}

test('Bestand mit nur Anteilen oder nur Kurs wird nicht gespeichert, es bleibt nichts zurück', async () => {
  const s = await mitStammdaten();
  for (const positionen of [{ A: p(10, null) }, { A: p(null, 100) }, { A: p(10, 100), B: p(5, null) }]) {
    await assert.rejects(s.createEntry({ monat: 'Dez 26', konten: { giro: 1 }, positionen }), /Anteile und Kurs zusammen/);
  }
  assert.deepEqual((await s.getState()).entries, []);
});

test('Auch das Ändern eines Monats prüft die Regel, die alten Werte bleiben erhalten', async () => {
  const s = await mitStammdaten();
  await s.createEntry({ monat: 'Dez 26', konten: { giro: 1 }, positionen: { A: p(10, 100) } });
  await assert.rejects(s.updateEntry('Dez 26', { konten: { giro: 1 }, positionen: { A: p(10, null) } }), /Anteile und Kurs zusammen/);
  assert.deepEqual((await s.getState()).entries[0].positionen, { A: p(10, 100) });
});

test('Leer ist erlaubt: ohne Konten, ohne Depot, nur Investition, Anteile 0 mit Kurs', async () => {
  const s = await mitStammdaten();
  await s.createEntry({ monat: 'Okt 26', konten: {}, positionen: { A: p(10, 100) } });
  await s.createEntry({ monat: 'Nov 26', konten: { giro: 5 }, positionen: {} });
  await s.createEntry({ monat: 'Dez 26', konten: {}, positionen: { A: p(null, null, 300), B: p(null, null) } });
  await s.createEntry({ monat: 'Jan 27', konten: {}, positionen: { A: p(0, 100), B: p(0, 200) } });
  assert.equal((await s.getState()).entries.length, 4);
});

test('Eine leere Position (nur Investition) neben einem Depotstand wird gespeichert (ADR 0024)', async () => {
  const s = await mitStammdaten();
  await s.createEntry({ monat: 'Okt 26', konten: {}, positionen: { A: p(10, 100), B: p(null, null, 500) } });
  assert.deepEqual((await s.getState()).entries[0].positionen.B, p(null, null, 500));
  // Beim Ändern gilt dasselbe
  await s.updateEntry('Okt 26', { konten: {}, positionen: { A: p(10, 100), B: p(null, null, 700) } });
  assert.deepEqual((await s.getState()).entries[0].positionen.B, p(null, null, 700));
});

test('Eine schon vorhandene leere Position bleibt änderbar, eine neue Lücke nicht', async () => {
  const s = neueSchicht();
  const alt = monat('Okt 26', { giro: 1 }, { A: p(10, 100), B: p(null, null, 500) }); // z. B. aus einer älteren Sicherung
  await s.importState({ konten: KONTEN, positionen: POSITIONEN, entries: [alt] });
  await s.updateEntry('Okt 26', { konten: { giro: 2 }, positionen: { A: p(10, 100), B: p(null, null, 700) } }); // Investition ändern
  assert.deepEqual((await s.getState()).entries[0].positionen.B, p(null, null, 700));
  await assert.rejects(
    s.updateEntry('Okt 26', { konten: { giro: 2 }, positionen: { A: p(10, null), B: p(null, null, 700) } }), // neue Lücke bei A
    /Anteile und Kurs zusammen/,
  );
});

test('Beispiel aus den Zufallstests: leere Position neben Stand, Verkauf eingetragen', () => {
  // Apr 27: A hat 36,168 x 26,11 = 944,34648. Jul 27: A leer (nur Verkauf -118,75), B hat 0 Anteile.
  const apr = monat('Apr 27', {}, { A: p(36.168, 26.11) });
  const jul = monat('Jul 27', {}, { A: p(null, null, -118.75), B: p(0, 118.83) });
  assert.equal(istDepotUnvollstaendig(jul), false);
  const k = depotKennzahlen([apr, jul], [{ id: 'A', name: 'A', kuerzel: 'A', aktiv: true, icon: 'globe', farbe: 'blau', zielAnteil: null }]);
  // Jul 27 zählt (B hat den Stand 0): A ist darin ohne Wert und zählt im Depotwert nicht mit, sein
  // Kursgewinn bleibt beim letzten bekannten Stand (in ADR 0023 als Folge festgehalten).
  assert.equal(k.gesamt, 0);
  assert.ok(Math.abs(k.gesamtInvestition + 118.75) < 1e-9);
  assert.ok(Math.abs(k.gesamtKursgewinn - 944.34648) < 1e-9);
});

test('Eine schon vorhandene Lücke im Monat blockiert nicht das Erfassen der Investition', async () => {
  const s = neueSchicht();
  await s.importState({ konten: KONTEN, positionen: POSITIONEN, entries: [NOV_UNVOLLSTAENDIG] });
  const geaendert = { A: p(10, 110, 70), B: p(5, null) };
  await s.updateEntry('Nov 26', { konten: { giro: 100 }, positionen: geaendert });
  assert.deepEqual((await s.getState()).entries[0].positionen, geaendert);
  await assert.rejects(s.updateEntry('Nov 26', { konten: { giro: 100 }, positionen: { A: p(10, 110, 70), B: p(6, null) } }), /Anteile und Kurs zusammen/);
});

test('Import überträgt auch unvollständige Monate unverändert, nur die Berechnung lässt sie aus', async () => {
  const s = neueSchicht();
  await s.importState({ konten: KONTEN, positionen: POSITIONEN, entries: [OKT, NOV_UNVOLLSTAENDIG] });
  const { entries } = await s.getState();
  assert.deepEqual(entries.map((e) => e.positionen.B), [p(5, 200), p(5, null)]);
});
