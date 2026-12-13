// Fachliche Testfälle des Rebalancing-Rechners (docs/testkonzept.md), nur erfundene Daten.
// Die Nummern (F.., G.., N..) entsprechen den Zeilen im Testkonzept. Gerechnet wird wie im Fenster:
// Eingaben als Text, Kursfelder mit dem gespeicherten Kurs vorausgefüllt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { berechneRebalancing } from '../src/lib/rebalancing.ts';
import {
  parseBetrag, punktAlsKomma, betragEingabeErlaubt, effektiverKurs, formatKursInput, hatZielAnteil, positionenMitEingabeKurs,
} from '../src/lib/rebalancingEingabe.ts';

const pos = (id, anteile, kurs, zielAnteil) => ({
  id, name: `${id} Test`, icon: null, color: 'var(--blau)', anteile, kurs, wert: (anteile ?? 0) * (kurs ?? 0), zielAnteil,
});

// Testdepot: Welt 600 € (Ziel 70 %), Schwellen 400 € (Ziel 30 %)
const depot = (welt = 6, schwellen = 8) => [pos('welt', welt, 100, 70), pos('schwellen', schwellen, 50, 30)];

function rechne(betrag, { positionen = depot(), kurse = {} } = {}) {
  const felder = Object.fromEntries(
    positionen.filter(hatZielAnteil).map((p) => [p.id, p.kurs === null ? '' : formatKursInput(p.kurs)]),
  );
  const eingabe = positionenMitEingabeKurs(positionen, { ...felder, ...kurse });
  return berechneRebalancing(eingabe, parseBetrag(punktAlsKomma(betrag)), positionen);
}

const prozent = (n) => Math.round(n * 10) / 10;
const kauf = (e) => e.positionen.map((p) => p.kaufAnteile);
const vorher = (e) => e.positionen.map((p) => prozent(p.anteilVorherProzent));
const nachher = (e) => e.positionen.map((p) => prozent(p.anteilNachherProzent));

function erwarte(e, anteile, rest) {
  assert.deepEqual(kauf(e), anteile);
  assert.ok(Math.abs(e.restbetrag - rest) < 1e-6, `Rest ${e.restbetrag} statt ${rest}`);
}

// ---- Normale Nutzung

test('F01: 500 € verfügbar', () => {
  const e = rechne('500');
  erwarte(e, [4, 2], 0);
  assert.deepEqual(nachher(e), [66.7, 33.3]);
});

test('F02, F08: Brokerkurs 110 € – Käufe, Anteil vorher und danach', () => {
  const e = rechne('500', { kurse: { welt: '110' } });
  erwarte(e, [4, 1], 10);
  assert.deepEqual(vorher(e), [62.3, 37.7]);
  assert.deepEqual(nachher(e), [71, 29]);
});

test('F03: Depot stark schief, nur die fehlende Position wird gekauft', () => {
  erwarte(rechne('300', { positionen: depot(2, 16) }), [3, 0], 0);
});

test('F04: 120 € verfügbar', () => {
  erwarte(rechne('120'), [1, 0], 20);
});

test('F05: Depot genau im Ziel bleibt im Ziel', () => {
  const e = rechne('1.000', { positionen: depot(7, 6) });
  erwarte(e, [7, 6], 0);
  assert.deepEqual(nachher(e), [70, 30]);
});

test('F06: Position ohne Zielanteil zählt nicht mit', () => {
  const e = rechne('500', { positionen: [...depot(), pos('gold', 5, 100, null)] });
  erwarte(e, [4, 2], 0);
  assert.deepEqual(vorher(e), [60, 40]);
  assert.deepEqual(nachher(e), [66.7, 33.3]);
});

test('F07: Restgeld darf auch über das Ziel hinaus investiert werden', () => {
  erwarte(rechne('150'), [1, 1], 0);
});

// ---- Grenzfälle

test('G01: Betrag leer oder 0 – kein Kauf, keine Meldung', () => {
  for (const betrag of ['', '0']) {
    const e = rechne(betrag);
    erwarte(e, [0, 0], 0);
    assert.equal(e.fehler, null);
  }
});

test('G02: Betrag kleiner als der billigste Anteil', () => {
  const e = rechne('30');
  erwarte(e, [0, 0], 30);
  assert.match(e.fehler, /reicht nicht aus/);
});

test('G03, G04: Betrag genau ein Anteil', () => {
  erwarte(rechne('50'), [0, 1], 0);
  erwarte(rechne('100'), [1, 0], 0);
});

test('G05: Cent-Beträge ohne Rundungsrest', () => {
  erwarte(rechne('99,99', { positionen: [pos('a', 1, 33.33, 100)] }), [3], 0);
});

test('G06: sehr großer Betrag', () => {
  const e = rechne('1.000.000');
  erwarte(e, [7001, 5998], 0);
  assert.deepEqual(nachher(e), [70, 30]);
});

test('G07: Zielanteile zusammen 90 % – kein Hinweis', () => {
  const e = rechne('500', { positionen: [pos('welt', 6, 100, 60), pos('schwellen', 8, 50, 30)] });
  erwarte(e, [4, 2], 0);
  assert.equal(e.fehler, null);
});

test('G08: neue Position ohne Kurs – es wird nicht gerechnet', () => {
  const e = rechne('500', { positionen: [...depot(), pos('neu', null, null, 10)] });
  assert.deepEqual(kauf(e), [0, 0, 0]);
  assert.match(e.fehler, /Kurs/);
});

test('G09: keine Position mit Zielanteil', () => {
  const e = rechne('500', { positionen: [pos('gold', 5, 100, null)] });
  assert.deepEqual(e.positionen, []);
  assert.match(e.fehler, /Zielanteil/);
});

// ---- Nutzerfehler

test('N01, N02: Betragsfeld', () => {
  for (const nein of ['-500', 'abc', '500 €', '12,345']) assert.equal(betragEingabeErlaubt(nein), false, nein);
  assert.equal(parseBetrag(punktAlsKomma('1.500')), 1500);
  assert.equal(parseBetrag(punktAlsKomma('12.50')), 12.5);
});

test('N03 bis N06: Kursfeld', () => {
  erwarte(rechne('500', { kurse: { welt: '101,50' } }), [4, 1], 44);
  assert.equal(effektiverKurs('101.50'), 10150); // Punkt gilt hier als Tausenderpunkt (so gewollt)
  assert.equal(effektiverKurs('1.250,00'), 1250);
  for (const fehlt of ['', '0', '-110', '110 €']) assert.equal(effektiverKurs(fehlt), null, fehlt);
});

test('N07: Tippfehler im Kurs – keine Warnung', () => {
  const e = rechne('500', { kurse: { welt: '1000' } });
  erwarte(e, [0, 10], 0);
  assert.equal(e.fehler, null);
});
