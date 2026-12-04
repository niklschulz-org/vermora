// Dauerhafter Speicher und Erkennung der installierten App (Plan 6.3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sichereDauerhaftenSpeicher, istInstalliert } from '../src/daten/speicher.ts';

function verwaltung({ schonDauerhaft = false, gewaehrt = false, fehler = false } = {}) {
  const aufrufe = [];
  return {
    aufrufe,
    async persisted() { aufrufe.push('persisted'); if (fehler) throw new Error('nicht erlaubt'); return schonDauerhaft; },
    async persist() { aufrufe.push('persist'); return gewaehrt; },
  };
}

test('Schon dauerhaft: keine erneute Bitte', async () => {
  const v = verwaltung({ schonDauerhaft: true });
  assert.equal(await sichereDauerhaftenSpeicher(v), 'dauerhaft');
  assert.deepEqual(v.aufrufe, ['persisted']);
});

test('Noch nicht dauerhaft: App bittet darum, Ergebnis wird übernommen', async () => {
  const gewaehrt = verwaltung({ gewaehrt: true });
  assert.equal(await sichereDauerhaftenSpeicher(gewaehrt), 'dauerhaft');
  assert.deepEqual(gewaehrt.aufrufe, ['persisted', 'persist']);
  assert.equal(await sichereDauerhaftenSpeicher(verwaltung({ gewaehrt: false })), 'nichtDauerhaft');
});

test('Ohne Auskunft des Browsers: unbekannt, nie ein Fehler', async () => {
  assert.equal(await sichereDauerhaftenSpeicher(undefined), 'unbekannt');
  assert.equal(await sichereDauerhaftenSpeicher(verwaltung({ fehler: true })), 'unbekannt');
});

test('Installierte App: eigenes Fenster oder ältere iPhone-Angabe', () => {
  assert.equal(istInstalliert(true, undefined), true);
  assert.equal(istInstalliert(false, true), true);
  assert.equal(istInstalliert(false, false), false);
  assert.equal(istInstalliert(false, undefined), false);
});
