// Seiten-Adresse (Plan 7.2): Die gewählte Seite bleibt beim Neuladen erhalten.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEITEN, seiteAusAdresse, adresseFuerSeite } from '../src/lib/seiten.ts';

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
