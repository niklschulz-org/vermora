import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monatLang } from '../src/lib/monat.ts';

test('Monat ausgeschrieben', () => {
  assert.equal(monatLang('Dez 26'), 'Dezember 2026');
  assert.equal(monatLang('Mär 25'), 'März 2025');
});
