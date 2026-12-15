// Monate, Formatierung, Eingaben, Auswahllisten (nur erfundene Werte).
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import { MONAT_NAMEN, monatSortKey, sortByMonat, letzterTagDesMonats } from '../src/lib/monat.ts';
import { normalizeFarbe } from '../src/lib/farbKeys.ts';
import { normalizeKontoIcon, normalizePositionIcon } from '../src/lib/iconSchluessel.ts';
import { fmtEUR, fmtEURFull, fmtOrDash, fmtAnteileGanz, fmtPct, fmtZeitpunkt, fmtDatumLang } from '../src/lib/format.ts';
import { istUnveraendert } from '../src/lib/vergleich.ts';
import { parseNum, alsEingabe, positionenOhneKurs, jahreOptionen, startMonat, fehlertext, anteileEingabeErlaubt } from '../src/lib/eingabeHelpers.ts';

const NBSP = ' ';

test('Monatsnamen in deutscher Kurzform', () => {
  assert.deepEqual(MONAT_NAMEN, ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez']);
});

test('Monate sortieren über den Jahreswechsel', () => {
  assert.ok(monatSortKey('Dez 25') < monatSortKey('Jan 26'));
  const sortiert = sortByMonat([{ monat: 'Jan 26' }, { monat: 'Mär 25' }, { monat: 'Dez 25' }, { monat: 'Feb 26' }]);
  assert.deepEqual(sortiert.map((e) => e.monat), ['Mär 25', 'Dez 25', 'Jan 26', 'Feb 26']);
});

test('sortByMonat: eigener Schlüssel, Original bleibt unverändert', () => {
  const liste = [{ m: 'Jun 26' }, { m: 'Mai 26' }];
  assert.deepEqual(sortByMonat(liste, (x) => x.m).map((x) => x.m), ['Mai 26', 'Jun 26']);
  assert.deepEqual(liste.map((x) => x.m), ['Jun 26', 'Mai 26']);
});

test('Letzter Tag des Monats, auch im Schaltjahr', () => {
  const tag = (m) => { const d = letzterTagDesMonats(m); return [d.getFullYear(), d.getMonth() + 1, d.getDate()]; };
  assert.deepEqual(tag('Jun 26'), [2026, 6, 30]);
  assert.deepEqual(tag('Feb 24'), [2024, 2, 29]);
  assert.deepEqual(tag('Feb 26'), [2026, 2, 28]);
  assert.deepEqual(tag('Dez 25'), [2025, 12, 31]);
});

test('Unbekannte Farben und Symbole fallen auf den Standard zurück', () => {
  assert.equal(normalizeFarbe('violett'), 'violett');
  assert.equal(normalizeFarbe('#ff0000'), 'blau');
  assert.equal(normalizeKontoIcon('euro'), 'euro');
  assert.equal(normalizeKontoIcon(undefined), 'wallet');
  assert.equal(normalizePositionIcon('coins'), 'coins');
  assert.equal(normalizePositionIcon('gibt-es-nicht'), 'globe');
  // Alle bisher vergebenen Schlüssel bleiben gültig (gemeinsame Auswahl für Konten und Positionen)
  for (const k of ['wallet', 'piggy-bank', 'landmark', 'credit-card', 'banknote', 'building-2', 'coins', 'euro']) assert.equal(normalizeKontoIcon(k), k);
  for (const k of ['globe', 'sparkles', 'trending-up', 'bar-chart', 'line-chart', 'coins', 'landmark', 'piggy-bank']) assert.equal(normalizePositionIcon(k), k);
  assert.equal(normalizeKontoIcon('gem'), 'gem');
  assert.equal(normalizePositionIcon('wallet'), 'wallet');
});

test('Euro-Beträge', () => {
  assert.equal(fmtEUR(1234.56), `1.235${NBSP}€`);
  assert.equal(fmtEUR(-50), `-50${NBSP}€`);
  assert.equal(fmtEURFull(1500.5), `1.500,50${NBSP}€`);
  assert.equal(fmtEURFull(0), `0,00${NBSP}€`);
});

test('Kein Wert zeigt Strich, 0 zeigt 0,00 €', () => {
  assert.equal(fmtOrDash(undefined), '–');
  assert.equal(fmtOrDash(null), '–');
  assert.equal(fmtOrDash(0), `0,00${NBSP}€`);
});

test('Anteile ganzzahlig, Prozent mit einer Nachkommastelle', () => {
  assert.equal(fmtAnteileGanz(1234.4), '1.234');
  assert.equal(fmtAnteileGanz(2.5), '3');
  assert.equal(fmtPct(12.34), '12,3 %');
  assert.equal(fmtPct(0), '0,0 %');
  assert.equal(fmtPct(3150), '3.150,0 %');
  assert.equal(fmtPct(-12.34), '-12,3 %');
  assert.equal(istUnveraendert(0), true);
  assert.equal(istUnveraendert(-0.001), true);
  assert.equal(istUnveraendert(0.01), false);
  assert.equal(istUnveraendert(-0.01), false);
});

test('Zeitpunkt und Datum (deutsche Zeit)', () => {
  assert.equal(fmtZeitpunkt(null), null);
  assert.equal(fmtZeitpunkt('2026-01-15T09:05:00Z'), '15.01.2026, 10:05');
  assert.equal(fmtDatumLang(new Date(2026, 5, 30)), '30. Juni 2026');
});

test('Zahleneingabe: Komma oder Punkt als Dezimalzeichen', () => {
  assert.equal(parseNum('12,5'), 12.5);
  assert.equal(parseNum('12.5'), 12.5);
  assert.equal(parseNum(7), 7);
  assert.equal(parseNum('-3,25'), -3.25);
  assert.ok(Number.isNaN(parseNum('abc')));
});

test('Zahleneingabe: Tausenderpunkte vor dem Komma werden verstanden', () => {
  // Geändert mit Freigabe (Plan 2.5 a): vorher ergab "1.234,56" keine Zahl.
  assert.equal(parseNum('1.234,56'), 1234.56);
  assert.equal(parseNum('12.345.678,9'), 12345678.9);
  assert.equal(parseNum('-1.000,00'), -1000);
  assert.equal(parseNum('1234,56'), 1234.56);
});

test('Zahleneingabe: ohne Komma zählen Dreiergruppen als Tausender, falsche Gruppen sind ungültig', () => {
  // Die Masken füllen gespeicherte Werte deshalb mit Komma vor (alsEingabe).
  assert.equal(parseNum('1.234'), 1234);
  assert.equal(parseNum('0.500'), 0.5);
  assert.equal(parseNum('12.345'), 12345);
  assert.equal(parseNum(alsEingabe(12.345)), 12.345);
  assert.ok(Number.isNaN(parseNum('1.23,5')));
  assert.ok(Number.isNaN(parseNum('1.2345,6')));
  assert.ok(Number.isNaN(parseNum('1.234.5')));
});

test('Positionen mit Anteilen, aber ohne Kurs', () => {
  assert.deepEqual(
    positionenOhneKurs([
      { name: 'Welt-ETF Test', anteile: 10, kurs: null },
      { name: 'Schwellen-ETF Test', anteile: 5, kurs: 20 },
      { name: 'Nur Kurs Test', anteile: null, kurs: 30 },
      { name: 'Leer Test', anteile: null, kurs: null },
    ]),
    ['Welt-ETF Test'],
  );
});

test('Jahresauswahl: drei Jahre zurück bis ein Jahr voraus', () => {
  mock.timers.enable({ apis: ['Date'], now: new Date(2026, 5, 15) });
  try {
    assert.deepEqual(jahreOptionen(), ['23', '24', '25', '26', '27']);
  } finally {
    mock.timers.reset();
  }
});

test('Startmonat der Masken: gesperrter Monat oder aktueller Monat', () => {
  assert.deepEqual(startMonat('Mär 25'), { name: 'Mär', jahr: '25' });
  mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 4) });
  try {
    assert.deepEqual(startMonat(null), { name: 'Dez', jahr: '26' });
  } finally {
    mock.timers.reset();
  }
});

test('Fehlermeldung beim Speichern', () => {
  assert.equal(fehlertext(new Error('Name ist erforderlich.')), 'Name ist erforderlich.');
  assert.equal(fehlertext(new Error('')), 'Speichern fehlgeschlagen.');
  assert.equal(fehlertext('kaputt'), 'Speichern fehlgeschlagen.');
});

test('Anteile: nur 0 oder positive Zahlen, auch mit Nachkommastellen, kein Text', () => {
  for (const ok of ['', '0', '12', '12,5', '12.5', '0,125', '1.234,5']) {
    assert.equal(anteileEingabeErlaubt(ok), true, ok);
  }
  for (const nein of ['-1', 'abc', '1e3', '1 000', '1,2,3', '+5']) assert.equal(anteileEingabeErlaubt(nein), false, nein);
});
