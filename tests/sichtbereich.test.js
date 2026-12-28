import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sichtbereich } from '../src/lib/sichtbereich.ts';

test('ohne Tastatur bleibt das Fenster, wie es ist', () => {
  assert.equal(sichtbereich(812, 812, 0), null);
  assert.equal(sichtbereich(812, 760, 0), null);
});

test('mit Tastatur zählt der sichtbare Ausschnitt, auch wenn iOS ihn verschoben hat', () => {
  assert.deepEqual(sichtbereich(812, 480, 0), { oben: 0, hoehe: 480 });
  assert.deepEqual(sichtbereich(812, 480, 260), { oben: 260, hoehe: 480 });
});
