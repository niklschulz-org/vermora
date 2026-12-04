// Schutzregel der veröffentlichten App (ADR 0007): nur eigene Dateien, keine fremden Verbindungen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCHUTZREGEL } from '../vite.config.js';

const regeln = Object.fromEntries(SCHUTZREGEL.split('; ').map((r) => {
  const [name, ...werte] = r.split(' ');
  return [name, werte];
}));

test('Grundsatz: alles verboten, was nicht ausdrücklich erlaubt ist', () => {
  assert.deepEqual(regeln['default-src'], ["'none'"]);
  assert.deepEqual(regeln['base-uri'], ["'none'"]);
  assert.deepEqual(regeln['form-action'], ["'none'"]);
});

test('Erlaubt ist nur die eigene Adresse, ohne Ausnahmen für eingebetteten Code', () => {
  for (const [name, werte] of Object.entries(regeln)) {
    for (const wert of werte) assert.ok(["'self'", "'none'"].includes(wert), `${name} ${wert}`);
  }
  for (const name of ['script-src', 'style-src', 'img-src', 'font-src', 'connect-src']) {
    assert.deepEqual(regeln[name], ["'self'"], name);
  }
});
