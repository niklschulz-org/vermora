// Seiten-Adresse (Plan 7.2): Die gewählte Seite bleibt beim Neuladen erhalten.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEITEN, TAB_SEITEN, seiteAusAdresse, adresseFuerSeite, tabFuerSeite } from '../src/lib/seiten.ts';

test('Seite wird aus der Adresse gelesen', () => {
  assert.equal(seiteAusAdresse('#konten'), 'konten');
  assert.equal(seiteAusAdresse('#depot'), 'depot');
  assert.equal(seiteAusAdresse('#/depot'), 'depot');
  assert.equal(seiteAusAdresse('#DEPOT'), 'depot');
  assert.equal(seiteAusAdresse('#einstellungen'), 'einstellungen');
});

test('Ohne oder mit unbekannter Seite: Übersicht', () => {
  assert.equal(seiteAusAdresse(''), 'uebersicht');
  assert.equal(seiteAusAdresse('#'), 'uebersicht');
  assert.equal(seiteAusAdresse('#gibt-es-nicht'), 'uebersicht');
  assert.equal(seiteAusAdresse('#%E0'), 'uebersicht');
});

test('Hin und zurück ergibt dieselbe Seite', () => {
  for (const seite of SEITEN) assert.equal(seiteAusAdresse(adresseFuerSeite(seite)), seite);
  assert.equal(adresseFuerSeite('uebersicht'), '');
});

test('Tab-Leiste am iPhone: vier Reiter, „Einstellungen“ gehört zu „Mehr“', () => {
  assert.deepEqual([...TAB_SEITEN], ['uebersicht', 'konten', 'depot', 'mehr']);
  assert.equal(tabFuerSeite('einstellungen'), 'mehr');
  for (const seite of TAB_SEITEN) assert.equal(tabFuerSeite(seite), seite);
  assert.equal(seiteAusAdresse('#mehr'), 'mehr');
});
