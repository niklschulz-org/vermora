// Ablage der Sicherung: Teilen-Menü oder Download (nur erfundene Inhalte).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gibDateiAus } from '../src/daten/dateiAusgabe.ts';

const DATEI = new File(['{}'], 'sicherung-test.json', { type: 'application/json' });

async function lauf(teiler) {
  const geladen = [];
  const abgelegt = await gibDateiAus(DATEI, teiler, (d) => geladen.push(d.name));
  return { abgelegt, geladen: geladen.length };
}
const teiler = (share, darf = true) => ({ canShare: () => darf, share });
const fehler = (name) => async () => { throw Object.assign(new Error('x'), { name }); };

test('Mit Teilen-Menü wird nichts heruntergeladen', async () => {
  assert.deepEqual(await lauf(teiler(async () => {})), { abgelegt: true, geladen: 0 });
});

test('Geschlossenes Teilen-Menü zählt nicht als gesichert', async () => {
  assert.deepEqual(await lauf(teiler(fehler('AbortError'))), { abgelegt: false, geladen: 0 });
});

test('Ohne oder bei verweigertem Teilen wird heruntergeladen', async () => {
  for (const t of [null, {}, teiler(async () => {}, false), teiler(fehler('NotAllowedError'))]) {
    assert.deepEqual(await lauf(t), { abgelegt: true, geladen: 1 });
  }
});
