// Rebalancing-Rechner: nur Käufe ganzer Anteile (nur erfundene Daten).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { berechneRebalancing } from '../src/lib/rebalancing.ts';

const pos = (id, anteile, kurs, zielAnteil) => ({
  id, name: `${id} Test`, icon: null, color: 'var(--blau)', anteile, kurs, wert: anteile * kurs, zielAnteil,
});

// Positionen mit Zielanteil: 1600 (Welt 62,5 %, Schwellen 37,5 %). Gold ohne Zielanteil zählt nicht mit.
const depot = () => [pos('welt', 10, 100, 70), pos('schwellen', 20, 30, 30), pos('gold', 8, 50, null)];

const kurz = (ergebnis) => ergebnis.positionen.map((p) => [p.id, p.kaufAnteile]);

test('Ohne Zielanteile: Hinweis, keine Positionen', () => {
  const e = berechneRebalancing([pos('welt', 10, 100, null), pos('gold', 1, 50, 0)], 500);
  assert.equal(e.fehler, 'Lege für mindestens eine Position einen Zielanteil fest, um den Rechner zu nutzen.');
  assert.deepEqual(e.positionen, []);
  assert.equal(e.gesamtVorher, 0);
  assert.equal(e.restbetrag, 0);
});

test('Ohne Einzahlung: Ruhezustand, Kandidaten ohne Kauf mit heutigem Anteil', () => {
  const e = berechneRebalancing(depot(), 0);
  assert.equal(e.fehler, null);
  assert.equal(e.gesamtVorher, 1600);
  assert.equal(e.vNeu, 1600);
  assert.deepEqual(kurz(e), [['welt', 0], ['schwellen', 0]]);
  assert.equal(e.positionen[0].anteilVorherProzent, 62.5);
  assert.equal(e.positionen[1].anteilNachherProzent, 37.5);
});

test('Einzahlung kleiner als günstigster Kurs: Hinweis, Betrag bleibt Rest', () => {
  const e = berechneRebalancing(depot(), 20);
  assert.equal(e.fehler, 'Der verfügbare Betrag reicht nicht aus, um mindestens einen Anteil zu kaufen.');
  assert.equal(e.restbetrag, 20);
  assert.deepEqual(kurz(e), [['welt', 0], ['schwellen', 0]]);
});

test('Budget reicht nicht für alle Lücken: anteilig kürzen, Rest optimal verteilen', () => {
  const e = berechneRebalancing(depot(), 1000);
  assert.equal(e.fehler, null);
  assert.equal(e.vNeu, 2600);
  assert.deepEqual(kurz(e), [['welt', 8], ['schwellen', 6]]);
  assert.equal(e.restbetrag, 20);
  const [welt, schwellen] = e.positionen;
  assert.equal(welt.kaufWert, 800);
  assert.equal(welt.anteileNachher, 18);
  assert.equal(welt.wertNachher, 1800);
  assert.equal(schwellen.wertNachher, 780);
  assert.equal(schwellen.anteilNachherProzent, (780 / 2580) * 100);
});

test('Alle Lücken schließbar: Überschuss nach Zielanteilen verteilt', () => {
  const e = berechneRebalancing([pos('a', 10, 100, 40), pos('b', 20, 50, 40)], 1000);
  assert.deepEqual(kurz(e), [['a', 5], ['b', 10]]);
  assert.equal(e.restbetrag, 0);
});

test('Niemand unter Ziel: Kauf dort, wo die Quote am stärksten zurückliegt', () => {
  const e = berechneRebalancing([pos('a', 14, 100, 50), pos('b', 20, 30, 20)], 60);
  assert.deepEqual(kurz(e), [['a', 0], ['b', 2]]);
  assert.equal(e.restbetrag, 0);
});

test('Nie Verkäufe, nie mehr ausgeben als eingezahlt', () => {
  for (const einzahlung of [30, 99.99, 250, 1234.56, 10000]) {
    const e = berechneRebalancing(depot(), einzahlung);
    const ausgegeben = e.positionen.reduce((s, p) => s + p.kaufWert, 0);
    assert.ok(e.positionen.every((p) => p.kaufAnteile >= 0 && Number.isInteger(p.kaufAnteile)), `${einzahlung}`);
    assert.ok(ausgegeben <= einzahlung + 1e-9, `${einzahlung}`);
    assert.ok(Math.abs(ausgegeben + e.restbetrag - einzahlung) < 1e-6, `${einzahlung}`);
  }
});

test('Anteil vorher und danach rechnen mit den Eingabe-Kursen', () => {
  const p = (id, kurs, zielAnteil) => ({ id, name: id, color: '', anteile: 10, kurs, wert: 10 * kurs, zielAnteil });
  const bestand = [p('a', 100, 50), p('b', 100, 50)];
  const eingabe = [p('a', 300, 50), p('b', 100, 50)];
  const { positionen } = berechneRebalancing(eingabe, 2000, bestand);
  assert.deepEqual(positionen.map((x) => x.anteilVorherProzent), [75, 25]);
  assert.deepEqual(positionen.map((x) => [x.kaufAnteile, x.anteilNachherProzent]), [[0, 50], [20, 50]]);
});

test('Fehlt ein Kurs, wird nicht gekauft, der heutige Anteil bleibt sichtbar', () => {
  const p = (id, kurs) => ({ id, name: id, color: '', anteile: 10, kurs, wert: 10 * (kurs ?? 0), zielAnteil: 50 });
  const { fehler, positionen } = berechneRebalancing([p('a', null), p('b', 100)], 1000, [p('a', 100), p('b', 100)]);
  assert.equal(fehler, 'Trage für jede Position einen Kurs ein.');
  assert.deepEqual(positionen.map((x) => [x.anteilVorherProzent, x.kaufAnteile]), [[50, 0], [50, 0]]);
});

test('Der Restbetrag zählt nicht zum Depot: Anteile danach ergeben zusammen 100 %', () => {
  // 500 € bei Kursen 110 und 50: 4 + 1 Anteile, 10 € Rest, Depot danach 1550 €
  const e = berechneRebalancing([pos('welt', 6, 110, 70), pos('schwellen', 8, 50, 30)], 500);
  assert.deepEqual(kurz(e), [['welt', 4], ['schwellen', 1]]);
  assert.equal(e.restbetrag, 10);
  const [welt, schwellen] = e.positionen;
  assert.equal(welt.anteilNachherProzent, (1100 / 1550) * 100);
  assert.equal(schwellen.anteilNachherProzent, (450 / 1550) * 100);
});

test('Positionen ohne Zielanteil ändern weder Käufe noch Anteile', () => {
  const ohne = berechneRebalancing([pos('welt', 6, 100, 70), pos('schwellen', 8, 50, 30)], 500);
  const mit = berechneRebalancing([pos('welt', 6, 100, 70), pos('schwellen', 8, 50, 30), pos('gold', 5, 100, null)], 500);
  assert.deepEqual(mit, ohne);
});

test('Fehlt ein Kurs, zählen auch beim gespeicherten Anteil nur Positionen mit Zielanteil', () => {
  const bestand = [pos('a', 6, 100, 70), pos('b', 8, 50, 30), pos('gold', 5, 100, null)];
  const eingabe = [{ ...bestand[0], kurs: null, wert: 0 }, bestand[1], bestand[2]];
  const { positionen } = berechneRebalancing(eingabe, 500, bestand);
  assert.deepEqual(positionen.map((x) => x.anteilVorherProzent), [60, 40]);
});
