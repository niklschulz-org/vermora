// CSV-Umsatzabgleich (nur erfundene Umsätze).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsvUmsatz } from '../src/lib/csvUmsatz.ts';

const CSV_SEMIKOLON = [
  '"Konto:";"Girokonto Test";',
  '"Zeitraum:";"01.01.2026 - 31.01.2026";',
  '',
  '"Buchungsdatum";"Wertstellung";"Status";"Zahlungspflichtige*r";"Verwendungszweck";"Betrag (€)"',
  '"15.01.26";"15.01.26";"Gebucht";"Test GmbH";"Gehalt Test";"2.500,00 €"',
  '"20.01.26";"20.01.2026";"Gebucht";"Testmarkt";"Einkauf";"-45,90 €"',
  '"31.01.26";"01.02.26";"Gebucht";"Testbank";"Gebühr";"-10,00 €"',
  '"31.12.25";"31.01.25";"Gebucht";"Testbank";"anderes Jahr";"-1,00 €"',
  '"xx";"kein Datum";"Gebucht";"Test";"kaputt";"-5,00 €"',
  '"21.01.26";"21.01.26";"Gebucht";"Test";"ohne Betrag";""',
  '"zu";"kurz"',
].join('\r\n');

test('DKB-ähnliche Datei: Kopfzeilen überspringen, nur Zielmonat zählen', () => {
  assert.deepEqual(parseCsvUmsatz(CSV_SEMIKOLON, 0, 2026), { fehler: null, anzahl: 2, saldo: 2454.1 });
});

test('Anderer Monat aus derselben Datei', () => {
  assert.deepEqual(parseCsvUmsatz(CSV_SEMIKOLON, 1, 2026), { fehler: null, anzahl: 1, saldo: -10 });
  assert.deepEqual(parseCsvUmsatz(CSV_SEMIKOLON, 0, 2025), { fehler: null, anzahl: 1, saldo: -1 });
});

test('Komma als Trenner, Betrag (EUR), Groß-/Kleinschreibung egal', () => {
  const csv = 'WERTSTELLUNG,Text,BETRAG (EUR)\n03.03.26,Test,100\n04.03.26,Test,-30\n';
  assert.deepEqual(parseCsvUmsatz(csv, 2, 2026), { fehler: null, anzahl: 2, saldo: 70 });
});

test('Komma als Trenner: Beträge in Anführungszeichen mit Dezimalkomma', () => {
  // Geändert mit Freigabe (Plan 2.5 c): vorher wurde "12,50" als 12 gelesen.
  const csv = 'Wertstellung,Text,Betrag (€)\n"03.03.26","Test, mit Komma","12,50"\n"04.03.26",Test,"-1.000,25"\n';
  assert.deepEqual(parseCsvUmsatz(csv, 2, 2026), { fehler: null, anzahl: 2, saldo: -987.75 });
});

test('Semikolon im Verwendungszweck verschiebt die Spalten nicht', () => {
  const csv = '"Wertstellung";"Verwendungszweck";"Betrag (€)"\n"05.03.26";"Miete; März ""Test""";"-500,00 €"\n';
  assert.deepEqual(parseCsvUmsatz(csv, 2, 2026), { fehler: null, anzahl: 1, saldo: -500 });
});

test('Saldo wird auf Cent gerundet', () => {
  const csv = 'Wertstellung;Betrag (€)\n01.05.26;0,10\n02.05.26;0,20\n';
  assert.deepEqual(parseCsvUmsatz(csv, 4, 2026), { fehler: null, anzahl: 2, saldo: 0.3 });
});

test('Fehlende Pflichtspalten: Fehlermeldung', () => {
  assert.deepEqual(parseCsvUmsatz('Datum;Betrag\n01.01.26;5\n', 0, 2026), {
    fehler: "Ungültiges CSV-Format. Spalten 'Wertstellung' und 'Betrag (€)' erforderlich.",
    anzahl: 0,
    saldo: 0,
  });
});

test('Leerer Monat ergibt 0 Umsätze', () => {
  assert.deepEqual(parseCsvUmsatz(CSV_SEMIKOLON, 6, 2026), { fehler: null, anzahl: 0, saldo: 0 });
});
