// Aktueller Depotbestand je Position (nur erfundene Daten).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aktuellePositionenMitBestand } from '../src/lib/aktuellePositionen.ts';
import { getPositionIcon } from '../src/lib/positionIcons.ts';
import { eintraege, positionen } from './testdaten.js';

const ohneIcon = ({ icon, ...rest }) => rest;

test('Nimmt den letzten Monat mit echtem Bestand (Monate ohne Bestand zählen nicht)', () => {
  const ergebnis = aktuellePositionenMitBestand(eintraege, positionen);
  assert.deepEqual(ergebnis.map(ohneIcon), [
    { id: 'welt', name: 'ETF Welt Test', kuerzel: 'WELT', color: 'var(--blau)', anteile: 15, kurs: 100, wert: 1500, zielAnteil: 70 },
  ]);
  assert.equal(ergebnis[0].icon, getPositionIcon('globe'));
});

test('Mehrere Positionen, unbekanntes Symbol wird Standard', () => {
  const bisJan = eintraege.slice(0, 3);
  const ergebnis = aktuellePositionenMitBestand(bisJan, positionen);
  assert.deepEqual(ergebnis.map((p) => [p.id, p.wert]), [['welt', 1260], ['schwellen', 600]]);
  assert.equal(ergebnis[1].icon, getPositionIcon('globe'));
  assert.equal(ergebnis[1].color, 'var(--gruen)');
});

test('Position ohne Eintrag in der Verwaltung: Name = ID, kein Zielanteil', () => {
  const ergebnis = aktuellePositionenMitBestand(
    [{ monat: 'Jan 26', konten: {}, positionen: { geloescht: { anteile: 2, kurs: 50, investition: 0 } } }],
    positionen,
  );
  assert.deepEqual(ergebnis.map(ohneIcon), [
    { id: 'geloescht', name: 'geloescht', kuerzel: '', color: 'var(--blau)', anteile: 2, kurs: 50, wert: 100, zielAnteil: null },
  ]);
});

test('Ohne jeden Bestand: leere Liste', () => {
  assert.deepEqual(aktuellePositionenMitBestand([], positionen), []);
  assert.deepEqual(aktuellePositionenMitBestand(eintraege.slice(3, 5), positionen), []);
});
