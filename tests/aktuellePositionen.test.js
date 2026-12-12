// Aktueller Depotbestand je Position (nur erfundene Daten).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aktuellePositionenMitBestand, positionenFuerRebalancing } from '../src/lib/aktuellePositionen.ts';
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

test('Rechner: neue Position mit Zielanteil erscheint ohne Kurs, inaktive nicht', () => {
  const basis = { kuerzel: '', icon: 'globe', farbe: 'blau', zielAnteil: 50 };
  const liste = positionenFuerRebalancing([], [
    { ...basis, id: 'neu', name: 'Neu Test' },
    { ...basis, id: 'aus', name: 'Aus Test', aktiv: false },
    { ...basis, id: 'ohneZiel', name: 'Ohne Ziel Test', zielAnteil: null },
  ]);
  assert.deepEqual(liste.map((p) => [p.id, p.kurs, p.anteile, p.wert]), [['neu', null, null, 0]]);
});

test('Rechner: letzter verfügbarer Kurs füllt das Feld, auch aus einem früheren Monat', () => {
  const position = { id: 'p', name: 'P Test', kuerzel: '', icon: 'globe', farbe: 'blau', zielAnteil: 50 };
  const [p] = positionenFuerRebalancing([
    { monat: 'Okt 26', konten: {}, positionen: { p: { anteile: 1, kurs: 80 } } },
    { monat: 'Nov 26', konten: {}, positionen: { p: { anteile: 2, kurs: null } } },
  ], [position]);
  assert.equal(p.kurs, 80);
});
