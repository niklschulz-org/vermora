// Unvollständiger Monat: Hat eine Position nur Anteile oder nur einen Kurs, ist das Depot des Monats
// unvollständig. Solche Monate zählen nicht in die Berechnungen, und der Bestand lässt sich so nicht
// speichern. Konten dürfen leer bleiben, das Depot darf ganz leer sein (nur erfundene Daten).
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
import { unvollstaendigePositionen, luckeAlsText } from '../src/lib/eingabeHelpers.ts';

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

test('Unvollständig ist auch ein Monat mit Depotstand und einer leeren Position (nur Investition), ADR 0016', () => {
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(10, 100), B: p(null, null, 500) })), true);
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(0, 100), B: p(null, null, 500) })), true); // Stand 0 ist ein Stand
  assert.equal(istDepotUnvollstaendig(monat('x', {}, { A: p(10, 100), B: p(null, null, 0) })), true);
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

test('Ein unvollständiger Monat hat keinen echten Depot-Bestand, auch wenn andere Positionen vollständig sind', () => {
  assert.equal(hatEchtenDepotBestand(NOV_UNVOLLSTAENDIG), false);
  assert.equal(hatEchtenDepotBestand(OKT), true);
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
      // Steht im Depot ein Stand, gilt auch eine leere Position als Lücke (ADR 0016)
      { name: 'Leer Test', fehlt: 'Anteile und Kurs' },
    ],
  );
  // Ohne Stand im Depot ist nichts zu melden
  assert.deepEqual(unvollstaendigePositionen([{ name: 'Leer Test', anteile: null, kurs: null }]), []);
});

test('Meldung zu einer Lücke: Einzahl und Mehrzahl', () => {
  assert.equal(luckeAlsText({ name: 'ETF', fehlt: 'Kurs' }), 'ETF (Kurs fehlt)');
  assert.equal(luckeAlsText({ name: 'ETF', fehlt: 'Anteile und Kurs' }), 'ETF (Anteile und Kurs fehlen)');
});

// ---- Berechnungen

test('Monatsauswahl: unvollständiger Monat zählt nicht, Konten-Seite bleibt unberührt', () => {
  const alle = [OKT, NOV_UNVOLLSTAENDIG, DEZ];
  assert.deepEqual(verlaesslicheMonate(alle).map((e) => e.monat), ['Okt 26', 'Dez 26']);
  assert.deepEqual(depotMonate(alle).map((e) => e.monat), ['Okt 26', 'Dez 26']);
  assert.deepEqual(kontenMonate(alle).map((e) => e.monat), ['Okt 26', 'Nov 26', 'Dez 26']);
});

test('Übersicht: der unvollständige Monat fehlt im Diagramm, es gibt keinen Einbruch', () => {
  const { fullData } = uebersichtsDaten([OKT, NOV_UNVOLLSTAENDIG, DEZ], KONTEN);
  assert.deepEqual(fullData.map((z) => [z.monat, z.Depot, z.Gesamt]), [['Okt 26', 2000, 2100], ['Dez 26', 2250, 2350]]);
});

test('Kopfzahl: ist der neueste Monat unvollständig, gilt der letzte vollständige und es kommt der Hinweis', () => {
  const alle = [OKT, DEZ, monat('Jan 27', { giro: 100 }, { A: p(10, 130), B: p(null, 220) })];
  const { chartEntries, fullData } = uebersichtsDaten(alle, KONTEN);
  const kopf = kopfzahlMonate(alle, chartEntries, fullData);
  assert.equal(kopf.last.monat, 'Dez 26');
  assert.equal(kopf.unfertigerMonatVorhanden, true);
});

test('Depot-Kennzahlen: Vergleich mit dem Vormonat nur zwischen vollständigen Monaten', () => {
  const k = depotKennzahlen([OKT, NOV_UNVOLLSTAENDIG, DEZ], POSITIONEN);
  assert.equal(k.gesamt, 2250);
  assert.equal(k.prevGesamt, 2000);
  assert.equal(k.delta, 250);
});

test('Depot-Kennzahlen: unvollständiger neuester Monat ändert Wert und Kursgewinn nicht', () => {
  const k = depotKennzahlen([OKT, NOV_UNVOLLSTAENDIG], POSITIONEN);
  assert.equal(k.gesamt, 2000);
  const kursgewinn = Object.fromEntries(k.positionenMitInvestition.map((x) => [x.id, x.kumKursgewinn]));
  assert.deepEqual(kursgewinn, { A: 1000, B: 1000 });
});

test('Investition in einem unvollständigen Monat zählt sofort, der Kursgewinn wird später nachgeholt', () => {
  const nov = monat('Nov 26', { giro: 100 }, { A: p(10, 110, 50), B: p(5, null) });
  const verlauf = berechnePositionInvestitionsVerlauf([OKT, nov, DEZ], 'A');
  assert.deepEqual(verlauf.map((z) => [z.monat, z.investition, z.kursgewinn]), [
    ['Okt 26', 0, 1000],
    ['Nov 26', 50, 0],
    ['Dez 26', 0, 150],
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

test('Eine leere Position (nur Investition) neben einem Depotstand wird nicht gespeichert', async () => {
  const s = await mitStammdaten();
  await assert.rejects(
    s.createEntry({ monat: 'Okt 26', konten: {}, positionen: { A: p(10, 100), B: p(null, null, 500) } }),
    /Anteile und Kurs zusammen/,
  );
  assert.equal((await s.getState()).entries.length, 0);
  // Beim Ändern gilt dasselbe
  await s.createEntry({ monat: 'Okt 26', konten: {}, positionen: { A: p(10, 100), B: p(5, 200) } });
  await assert.rejects(
    s.updateEntry('Okt 26', { konten: {}, positionen: { A: p(10, 100), B: p(null, null, 500) } }),
    /Anteile und Kurs zusammen/,
  );
  assert.deepEqual((await s.getState()).entries[0].positionen.B, p(5, 200));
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
  assert.equal(istDepotUnvollstaendig(jul), true);
  const k = depotKennzahlen([apr, jul], [{ id: 'A', name: 'A', kuerzel: 'A', aktiv: true, icon: 'globe', farbe: 'blau', zielAnteil: null }]);
  // Jul 27 zählt nicht: Wert bleibt der von Apr 27, der Verkauf zählt schon im Kapitaleinsatz.
  assert.ok(Math.abs(k.gesamt - 944.34648) < 1e-9);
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
