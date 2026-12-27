// Diagrammdaten der Seiten Konten und Depot (nur erfundene Daten).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { kontenVerlauf, depotVerlauf } from '../src/lib/verlauf.ts';

const konten = [{ id: 'giro' }, { id: 'tages' }, { id: 'ungenutzt' }];
const positionen = [{ id: 'welt' }, { id: 'schwellen' }];
const eintraege = [
  { monat: 'Jan 26', konten: { giro: 100 }, positionen: { welt: { anteile: 2, kurs: 50 } } },
  { monat: 'Feb 26', konten: {}, positionen: { welt: { anteile: 2, kurs: 60 }, schwellen: { anteile: 1, kurs: 30 } } },
  { monat: 'Mär 26', konten: { giro: 200, tages: 50 }, positionen: { welt: { anteile: 3, kurs: null } } },
];

test('Konten: nur Monate mit Konto-Werten, je Konto ein Feld und die Summe', () => {
  const { ids, zeilen } = kontenVerlauf(eintraege, konten);
  assert.deepEqual(ids, ['giro', 'tages']);
  assert.deepEqual(zeilen.map((z) => z.monat), ['Jan 26', 'Mär 26']);
  assert.deepEqual(zeilen.map((z) => z.Gesamt), [100, 250]);
  assert.deepEqual(zeilen.map((z) => z.tages), [0, 50]);
});

test('Depot: unvollständige Monate fehlen, je Position ein Wert', () => {
  const { ids, zeilen } = depotVerlauf(eintraege, positionen);
  assert.deepEqual(ids, ['welt', 'schwellen']);
  assert.deepEqual(zeilen.map((z) => z.monat), ['Jan 26', 'Feb 26']);
  assert.deepEqual(zeilen.map((z) => z.welt), [100, 120]);
  assert.deepEqual(zeilen.map((z) => z.Gesamt), [100, 150]);
});

test('Ohne Einträge: nichts zu zeichnen', () => {
  assert.deepEqual(kontenVerlauf([], konten), { ids: [], zeilen: [] });
  assert.deepEqual(depotVerlauf([], positionen), { ids: [], zeilen: [] });
});
