// Rechnungen, die früher in Bildschirmteilen standen (Testkonzept T5): CSV-Stand, Summen im
// Rebalancing-Rechner, Übernahme als Investition. Dazu: angezeigte Summe = Summe der angezeigten Zeilen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zufallsgenerator } from './zufallsGenerator.js';
import { kontostandNachUmsaetzen } from '../src/lib/kontenKennzahlen.ts';
import { berechneRebalancing, kaufZusammenfassung } from '../src/lib/rebalancing.ts';
import { investitionMitKauf } from '../src/lib/investition.ts';
import { fmtEURFull } from '../src/lib/format.ts';
import { parseNum, mitCent } from '../src/lib/eingabeHelpers.ts';
import { kontenGesamt, depotWert, gesamtWert } from '../src/lib/berechnungen.ts';

const FAELLE = 3000;
const gelesen = (x) => parseNum(fmtEURFull(x).replace(/[€\s]/g, '').replace('−', '-'));

test('CSV-Stand: alter Stand plus Umsätze, ohne bekannten Stand wird nicht gerechnet', () => {
  assert.equal(kontostandNachUmsaetzen(1000, -250.5), 749.5);
  assert.equal(kontostandNachUmsaetzen(0, 30), 30);
  assert.equal(kontostandNachUmsaetzen(-100, 100), 0);
  assert.equal(kontostandNachUmsaetzen(null, 30), null);
  assert.equal(kontostandNachUmsaetzen(0.1, 0.2).toFixed(2), '0.30');
});

test('Übernahme aus dem Rechner: zum Erfassten addiert, auf den Cent', () => {
  assert.equal(investitionMitKauf(null, 250), 250);
  assert.equal(investitionMitKauf(100.1, 200.2), 300.3);
  assert.equal(investitionMitKauf(-500, 120.5), -379.5);
});

const position = (id, anteile, kurs, zielAnteil) => ({
  id, name: id, kuerzel: '', icon: null, color: '', anteile, kurs, wert: anteile * kurs, zielAnteil,
});

test('Summen im Rechner: Beispiel von Hand', () => {
  // Je Ziel 50 %, Depot A = 10 x 100 = 1000, B = 0. Einzahlung 500: alles in B, 500 / 30 = 16 Anteile = 480, Rest 20.
  const ergebnis = berechneRebalancing([position('a', 10, 100, 50), position('b', 0, 30, 50)], 500);
  const { kaeufe, summe, jePosition } = kaufZusammenfassung(ergebnis.positionen);
  assert.deepEqual(kaeufe.map((p) => p.id), ['b']);
  assert.equal(summe, 480);
  assert.deepEqual(jePosition, { b: 480 });
  assert.equal(ergebnis.restbetrag, 20);
});

test('Summen im Rechner: Investition gesamt + Restbetrag = Betrag, Anzeige passt auf den Cent', () => {
  const zufall = zufallsgenerator(20261216);
  const cent = (von, bis) => Math.round(von + zufall() * (bis - von)) / 100;
  for (let i = 0; i < FAELLE; i++) {
    const positionen = Array.from({ length: 1 + Math.floor(zufall() * 4) }, (_, n) =>
      position(`p${n}`, Math.floor(zufall() * 100), cent(100, 50000), 1 + Math.floor(zufall() * 60)));
    const einzahlung = cent(0, 2000000);
    const ergebnis = berechneRebalancing(positionen, einzahlung);
    const { kaeufe, summe, jePosition } = kaufZusammenfassung(ergebnis.positionen);
    assert.equal(Object.keys(jePosition).length, kaeufe.length);
    if (einzahlung > 0 && summe > 0) {
      assert.ok(Math.abs(summe + ergebnis.restbetrag - einzahlung) < 1e-6, `Fall ${i}: ${summe} + ${ergebnis.restbetrag} != ${einzahlung}`);
    }
    const summeDerZeilen = kaeufe.reduce((s, p) => s + gelesen(p.kaufWert), 0);
    assert.ok(Math.abs(gelesen(summe) - summeDerZeilen) < 1e-6, `Fall ${i}: Summe ${gelesen(summe)}, Zeilen ${summeDerZeilen}`);
  }
});

// In der Monatstabelle stehen Konten, Depot und Gesamt je auf den Cent gerundet. Anteile x Kurs hat oft
// mehr als zwei Stellen, deshalb kann die angezeigte Summe um höchstens 1 Cent abweichen.
test('Monatstabelle: angezeigtes Gesamt = angezeigtes Depot + angezeigte Konten (höchstens 1 Cent Rundung)', () => {
  const zufall = zufallsgenerator(20261216);
  for (let i = 0; i < FAELLE; i++) {
    const eintrag = {
      konten: { a: Math.round(zufall() * 1e7) / 100, b: Math.round(zufall() * 1e6) / 100 },
      positionen: { p: { anteile: Math.round(zufall() * 1e6) / 1000, kurs: Math.round(zufall() * 5e4) / 100 } },
    };
    const abweichung = Math.abs(gelesen(gesamtWert(eintrag)) - (gelesen(depotWert(eintrag)) + gelesen(kontenGesamt(eintrag))));
    assert.ok(abweichung < 0.0101, `Fall ${i}: ${abweichung}`);
  }
});

test("istKeineZahl: nur ein ausgefülltes, unlesbares Feld ist fehlerhaft", async () => {
  const { istKeineZahl } = await import("../src/lib/eingabeHelpers.ts");
  assert.equal(istKeineZahl(",,"), true);
  assert.equal(istKeineZahl("abc"), true);
  assert.equal(istKeineZahl("12,50"), false);
  assert.equal(istKeineZahl("  "), false);
  assert.equal(istKeineZahl(undefined), false);
});

test('Kontofeld: ganze Beträge bekommen ,00 – alles andere bleibt', () => {
  assert.equal(mitCent('500'), '500,00');
  assert.equal(mitCent(' -20 '), '-20,00');
  assert.equal(mitCent('1.500'), '1.500,00');
  for (const roh of ['', '500,5', '500,00', '12.5', '0.500', 'abc']) assert.equal(mitCent(roh), roh);
});
