// Backup-Datei: Kopf, Prüfung, Vorschau und Rundlauf Export -> Import (nur erfundene Daten).
import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VermoraDatenbank } from '../src/daten/datenbank.ts';
import { erstelleDatenschicht } from '../src/daten/datenschicht.ts';
import {
  BACKUP_APP, BACKUP_FORMAT_VERSION, erstelleBackup, leseSicherung, geraetAus, importWarnung,
} from '../src/daten/backup.ts';

// Beispieldaten im alten Format (ohne Kopf), wie sie die bisherige App exportiert.
const ALT_TEXT = readFileSync(new URL('./fixtures/beispieldaten-app.json', import.meta.url), 'utf8');
const ALT = JSON.parse(ALT_TEXT);

let zaehler = 0;
function neueSchicht(jetzt = '2026-12-01T10:00:00.000Z') {
  zaehler += 1;
  const db = new VermoraDatenbank(`vermora-backup-test-${zaehler}`);
  return erstelleDatenschicht(db, { jetzt: () => jetzt });
}

const GIRO = { id: 'giro', name: 'Girokonto Test', aktiv: true, icon: 'wallet', farbe: 'blau', link: '' };
const mitKopf = (data, kopf = {}) =>
  JSON.stringify({ app: 'vermora', formatVersion: 1, exportedAt: '2026-12-04T09:30:00.000Z', geraet: 'Mac', data, ...kopf });

// ---- Export

test('Export: Kopf mit App, Formatversion, Zeitpunkt und Gerät, darunter die Daten', () => {
  const daten = { konten: [], positionen: [], entries: [], updatedAt: null, depotLink: '' };
  assert.deepEqual(erstelleBackup(daten, '2026-12-04T09:30:00.000Z', 'iPhone'), {
    app: BACKUP_APP, formatVersion: BACKUP_FORMAT_VERSION, exportedAt: '2026-12-04T09:30:00.000Z', geraet: 'iPhone', data: daten,
  });
  assert.equal(BACKUP_APP, 'vermora');
  assert.equal(BACKUP_FORMAT_VERSION, 1);
});

test('Gerät grob aus der Browser-Kennung', () => {
  const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
  assert.equal(geraetAus(iphone, 5), 'iPhone');
  assert.equal(geraetAus(mac, 0), 'Mac');
  assert.equal(geraetAus(mac, 5), 'iPad');
  assert.equal(geraetAus('Mozilla/5.0 (X11; Linux x86_64)', 0), 'Unbekanntes Gerät');
});

// ---- Lesen und Vorschau

test('Neues Format: Kopf wird gelesen, Vorschau zeigt Zeitraum, Konten und Positionen', () => {
  const s = leseSicherung(mitKopf(ALT));
  assert.equal(s.format, 'neu');
  assert.equal(s.exportedAt, '2026-12-04T09:30:00.000Z');
  assert.equal(s.geraet, 'Mac');
  assert.deepEqual(s.vorschau, {
    anzahlMonate: 23,
    ersterMonat: 'Jan 25',
    letzterMonat: 'Nov 26',
    konten: ['Girokonto Test', 'Tagesgeld Test', 'Kreditkarte Test', 'Altkonto Test'],
    positionen: ['ETF Welt Test', 'ETF Schwellen Test', 'Gold Test'],
  });
});

test('Altes Format ohne Kopf wird erkannt', () => {
  const s = leseSicherung(ALT_TEXT);
  assert.equal(s.format, 'alt');
  assert.equal(s.exportedAt, null);
  assert.equal(s.geraet, null);
  assert.equal(s.vorschau.anzahlMonate, 23);
  assert.deepEqual(s.daten, ALT);
});

test('Vorschau sortiert Monate unabhängig von der Reihenfolge in der Datei', () => {
  const daten = { konten: [GIRO], positionen: [], entries: [{ monat: 'Mär 26' }, { monat: 'Dez 25' }, { monat: 'Jan 26' }] };
  assert.deepEqual(leseSicherung(JSON.stringify(daten)).vorschau, {
    anzahlMonate: 3, ersterMonat: 'Dez 25', letzterMonat: 'Mär 26', konten: ['Girokonto Test'], positionen: [],
  });
});

test('Leere Sicherung: keine Monate', () => {
  const v = leseSicherung(JSON.stringify({ konten: [], positionen: [], entries: [] })).vorschau;
  assert.deepEqual(v, { anzahlMonate: 0, ersterMonat: null, letzterMonat: null, konten: [], positionen: [] });
});

// ---- Abgelehnte Dateien

test('Abgelehnt: keine lesbare Datei, fremde App, neuere Version', () => {
  assert.throws(() => leseSicherung('kein json'), { message: 'Die Datei ist keine lesbare Sicherung.' });
  assert.throws(() => leseSicherung(mitKopf(ALT, { app: 'fitlog' })), { message: 'Diese Datei stammt nicht aus Vermora.' });
  assert.throws(() => leseSicherung(mitKopf(ALT, { formatVersion: 2 })), /neueren Version von Vermora/);
});

test('Abgelehnt: kaputter Kopf oder kaputte Daten', () => {
  const ungueltig = { message: 'Die Sicherung ist beschädigt oder unvollständig.' };
  for (const text of [
    'null',
    '[]',
    mitKopf(ALT, { formatVersion: 0 }),
    mitKopf(ALT, { formatVersion: '1' }),
    mitKopf(ALT, { formatVersion: 1.5 }),
    mitKopf(null),
    mitKopf({ konten: [], positionen: [] }),
    JSON.stringify({ konten: [{ id: 'x' }], positionen: [], entries: [] }),
    JSON.stringify({ konten: [], positionen: [{ name: 'ohne ID' }], entries: [] }),
    JSON.stringify({ konten: [], positionen: [], entries: [{ konten: {} }] }),
  ]) {
    assert.throws(() => leseSicherung(text), ungueltig, text);
  }
  assert.throws(() => leseSicherung(JSON.stringify({ konten: [], positionen: [], entries: [{ monat: 'Kaputt' }] })), /Ungültiger Monat/);
  assert.throws(
    () => leseSicherung(JSON.stringify({ konten: [], positionen: [], entries: [{ monat: 'Jan 26' }, { monat: 'Jan 26' }] })),
    /kommt in der Sicherung doppelt vor/,
  );
});

// ---- Rundlauf

test('Export -> Import ergibt denselben Stand (neues Format)', async () => {
  const a = neueSchicht();
  const stand = await a.importState(ALT);
  const datei = JSON.stringify(erstelleBackup(stand, '2026-12-04T09:30:00.000Z', 'Mac'));
  const b = neueSchicht();
  const nachher = await b.importState(leseSicherung(datei).daten);
  assert.deepEqual(nachher, stand);
});

test('Altes Format lässt sich wie bisher einlesen', async () => {
  const a = neueSchicht();
  const direkt = await a.importState(ALT);
  const b = neueSchicht();
  assert.deepEqual(await b.importState(leseSicherung(ALT_TEXT).daten), direkt);
});

// ---- Warnung vor dem Überschreiben neuerer Änderungen

test('Stand der Datei: Exportzeitpunkt, sonst letzte Monatsänderung, sonst unbekannt', () => {
  assert.equal(leseSicherung(mitKopf(ALT)).stand, '2026-12-04T09:30:00.000Z');
  const mitMonat = { konten: [], positionen: [], entries: [], updatedAt: '2026-11-02T10:00:00.000Z' };
  assert.equal(leseSicherung(mitKopf(mitMonat, { exportedAt: undefined })).stand, '2026-11-02T10:00:00.000Z');
  assert.equal(leseSicherung(JSON.stringify(mitMonat)).stand, '2026-11-02T10:00:00.000Z');
  assert.equal(leseSicherung(JSON.stringify({ ...mitMonat, updatedAt: 'gestern' })).stand, null);
  assert.equal(leseSicherung(JSON.stringify({ konten: [], positionen: [], entries: [] })).stand, null);
});

test('Warnung nur, wenn das Gerät nach dem Stand der Datei geändert wurde', () => {
  assert.equal(importWarnung(null, '2026-12-04T09:30:00.000Z'), null);
  assert.equal(importWarnung(null, null), null);
  assert.equal(importWarnung('2026-12-04T09:30:00.000Z', '2026-12-04T09:30:00.000Z'), null);
  assert.equal(importWarnung('2026-12-03T09:30:00.000Z', '2026-12-04T09:30:00.000Z'), null);
  assert.deepEqual(importWarnung('2026-12-04T09:31:00.000Z', '2026-12-04T09:30:00.000Z'), {
    art: 'geraetNeuer', geraetStand: '2026-12-04T09:31:00.000Z', dateiStand: '2026-12-04T09:30:00.000Z',
  });
  assert.deepEqual(importWarnung('2026-12-04T09:31:00.000Z', null), { art: 'dateiOhneZeit', geraetStand: '2026-12-04T09:31:00.000Z' });
});

test('Nach dem Import warnt dieselbe Datei nicht erneut, nach einer Änderung schon', async () => {
  const schicht = neueSchicht('2026-12-05T08:00:00.000Z');
  const sicherung = leseSicherung(mitKopf(ALT));
  await schicht.importState(sicherung.daten, sicherung.stand);
  assert.equal(importWarnung(await schicht.letzteAenderung(), sicherung.stand), null);
  await schicht.updateDepotLink('https://example.com/depot');
  assert.equal(importWarnung(await schicht.letzteAenderung(), sicherung.stand)?.art, 'geraetNeuer');
});

test('Frisch eingerichtetes Gerät mit Beispieldaten warnt nicht', async () => {
  const schicht = neueSchicht();
  await schicht.richteEin();
  assert.equal(importWarnung(await schicht.letzteAenderung(), null), null);
});
