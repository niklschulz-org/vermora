// Hält das heutige Rechenverhalten fest (nur erfundene Daten).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  round, depotWert, hatEchtenDepotBestand, kontenGesamt, gesamtWert, jahrVon,
  depotFarbe, farbeFuerKonto, farbeFuerPosition,
} from '../src/lib/berechnungen.ts';
import { eintraege } from './testdaten.js';

const monat = (m) => eintraege.find((e) => e.monat === m);

test('depotWert: Anteile mal Kurs über alle Positionen', () => {
  assert.equal(depotWert(monat('Nov 25')), 1000);
  assert.equal(depotWert(monat('Jan 26')), 12 * 105 + 20 * 30);
});

test('depotWert: Position nur mit Investition zählt 0, kein NaN', () => {
  assert.equal(depotWert(monat('Dez 25')), 1100);
  assert.equal(depotWert(monat('Mär 26')), 0);
});

test('depotWert: Monat ohne Positionen ergibt 0', () => {
  assert.equal(depotWert(monat('Feb 26')), 0);
  assert.equal(depotWert({ monat: 'Jan 26' }), 0);
});

test('hatEchtenDepotBestand: nur mit Anteilen UND Kurs', () => {
  assert.equal(hatEchtenDepotBestand(monat('Nov 25')), true);
  // Dez 25: Stand von welt, aber schwellen nur mit Investition: Lücke, kein echter Bestand (ADR 0016)
  assert.equal(hatEchtenDepotBestand(monat('Dez 25')), false);
  assert.equal(hatEchtenDepotBestand(monat('Feb 26')), false);
  assert.equal(hatEchtenDepotBestand(monat('Mär 26')), false);
  assert.equal(
    hatEchtenDepotBestand({ positionen: { welt: { anteile: 5, kurs: null, investition: 0 } } }),
    false,
  );
});

test('kontenGesamt: Summe, inklusive 0 und negativer Werte', () => {
  assert.equal(kontenGesamt(monat('Nov 25')), 6200);
  assert.equal(kontenGesamt(monat('Dez 25')), 1500.5);
  assert.equal(kontenGesamt(monat('Jan 26')), 3950);
});

test('kontenGesamt: kein Wert (null) zählt wie 0, leerer Monat ergibt 0', () => {
  assert.equal(kontenGesamt({ konten: { giro: null, tagesgeld: 100 } }), 100);
  assert.equal(kontenGesamt(monat('Mär 26')), 0);
  assert.equal(kontenGesamt({ monat: 'Jan 26' }), 0);
});

test('gesamtWert: Depot plus Konten', () => {
  assert.equal(gesamtWert(monat('Nov 25')), 7200);
  assert.equal(gesamtWert(monat('Dez 25')), 2600.5);
  assert.equal(gesamtWert(monat('Jan 26')), 5810);
  assert.equal(gesamtWert(monat('Feb 26')), 800);
});

test('round: auf Nachkommastellen', () => {
  assert.equal(round(1234.5678, 2), 1234.57);
  assert.equal(round(-2.25, 1), -2.2);
  assert.equal(round(7, 0), 7);
});

test('jahrVon: zweistelliges Jahr als Text', () => {
  assert.equal(jahrVon('Jun 26'), '26');
});

test('Farben: aus der Verwaltung, sonst Standard Blau', () => {
  assert.equal(depotFarbe(), 'var(--gruen)');
  assert.equal(depotFarbe('blau'), 'var(--blau)');
  assert.equal(farbeFuerKonto({ farbe: 'rot' }), 'var(--rot)');
  assert.equal(farbeFuerKonto({ farbe: 'pink' }), 'var(--blau)');
  assert.equal(farbeFuerKonto(null), 'var(--blau)');
  assert.equal(farbeFuerPosition({ farbe: 'gruen' }), 'var(--gruen)');
  assert.equal(farbeFuerPosition(undefined), 'var(--blau)');
});
