// CSV-Format je Konto (nur erfundene Umsätze).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCsvMitFormat, findeTabelle, schlageFormatVor, leseBetrag, leseDatum, dekodiereCsv, normalisiereCsvFormat,
} from '../src/lib/csvFormat.ts';

const DEUTSCH = [
  'Konto:;Testkonto',
  'Zeitraum:;Januar',
  'Buchungstag;Text;Umsatz',
  '05.01.2026;Gehalt Test;2.500,00',
  '09.01.2026;Einkauf Test;-45,90',
  '02.02.2026;anderer Monat;-10,00',
].join('\r\n');

const ENGLISCH = 'Date,Description,Amount\n2026-03-04,"Test, shop",-12.50\n2026-03-20,Refund Test,"1,000.00"\n';

const format = (teile) => ({ spalteDatum: 'Buchungstag', spalteBetrag: 'Umsatz', trenner: ';', datumsfolge: 'TMJ', dezimal: ',', ...teile });

test('Vorschlag: Vorspann überspringen, Spalten und Schreibweise erkennen', () => {
  assert.deepEqual(schlageFormatVor(findeTabelle(DEUTSCH)), format());
  assert.deepEqual(schlageFormatVor(findeTabelle(ENGLISCH)),
    format({ spalteDatum: 'Date', spalteBetrag: 'Amount', trenner: ',', datumsfolge: 'JMT', dezimal: '.' }));
});

test('Vorschlag ohne bekannte Spaltennamen: nach Inhalt', () => {
  const v = schlageFormatVor(findeTabelle('A\tB\tC\nx\t01/25/2026\t5.00\ny\t01/26/2026\t-1.25\n'));
  assert.deepEqual([v.spalteDatum, v.spalteBetrag, v.trenner, v.datumsfolge, v.dezimal], ['B', 'C', '\t', 'MTJ', '.']);
});

test('Summe nur des gewählten Monats', () => {
  assert.deepEqual(parseCsvMitFormat(DEUTSCH, format(), 0, 2026), { fehler: null, anzahl: 2, saldo: 2454.1 });
  const en = format({ spalteDatum: 'Date', spalteBetrag: 'Amount', trenner: ',', datumsfolge: 'JMT', dezimal: '.' });
  assert.deepEqual(parseCsvMitFormat(ENGLISCH, en, 2, 2026), { fehler: null, anzahl: 2, saldo: 987.5 });
});

test('Falsches Format rechnet nicht, sondern meldet einen Fehler', () => {
  for (const falsch of [{ spalteBetrag: 'Betrag' }, { datumsfolge: 'JMT' }, { dezimal: '.' }]) {
    const r = parseCsvMitFormat(DEUTSCH, format(falsch), 0, 2026);
    assert.ok(r.fehler, JSON.stringify(falsch));
    assert.equal(r.anzahl, 0);
  }
});

test('Abgeschnittene Zeile im Zielmonat ist ein Fehler, leerer Betrag nicht', () => {
  assert.ok(parseCsvMitFormat('Buchungstag;Text;Umsatz\n05.01.2026;x\n', format(), 0, 2026).fehler);
  assert.deepEqual(parseCsvMitFormat('Buchungstag;Text;Umsatz\n05.01.2026;x;\n', format(), 0, 2026), { fehler: null, anzahl: 0, saldo: 0 });
});

test('Beträge: Schreibweisen, Vorzeichen, Währung', () => {
  assert.equal(leseBetrag('-1.234,56 €', ','), -1234.56);
  assert.equal(leseBetrag('12,50-', ','), -12.5);
  assert.equal(leseBetrag('+EUR 1,234.56', '.'), 1234.56);
  assert.equal(leseBetrag("1'000.00", '.'), 1000);
  for (const [text, dezimal] of [['1,234.56', ','], ['45.90', ','], ['45,90', '.'], ['', ','], ['abc', ','], ['-5-', ',']]) {
    assert.equal(leseBetrag(text, dezimal), null, `${text} ${dezimal}`);
  }
});

test('Datum: Reihenfolgen, Uhrzeit, Unsinn', () => {
  assert.deepEqual(leseDatum('3.4.26', 'TMJ'), { tag: 3, monat: 4, jahr: 2026 });
  assert.deepEqual(leseDatum('04/03/2026', 'MTJ'), { tag: 3, monat: 4, jahr: 2026 });
  assert.deepEqual(leseDatum('2026-04-03T10:00:00', 'JMT'), { tag: 3, monat: 4, jahr: 2026 });
  for (const t of ['Summe', '32.01.2026', '01.13.2026', '01-02.2026', '26-04-03']) assert.equal(leseDatum(t, t.startsWith('26') ? 'JMT' : 'TMJ'), null, t);
});

test('Zeichensatz: UTF-8, Windows-1252 und UTF-16', () => {
  assert.equal(dekodiereCsv(new TextEncoder().encode('Betrag (€)')), 'Betrag (€)');
  assert.equal(dekodiereCsv(Uint8Array.from([0x80, 0xfc])), '€ü');
  assert.equal(dekodiereCsv(Uint8Array.from([0xff, 0xfe, 0x41, 0x00])), 'A');
});

test('Gespeichertes Format wird geprüft', () => {
  assert.deepEqual(normalisiereCsvFormat({ ...format(), extra: 1 }), format());
  for (const falsch of [null, 'x', {}, format({ trenner: '|' }), format({ spalteDatum: ' ' })]) {
    assert.equal(normalisiereCsvFormat(falsch), null);
  }
});

// Bank-Export mit Vorspann und Anführungszeichen (früher fest eingebaute Erkennung).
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

test('Bank-Export mit Anführungszeichen: Vorschlag passt, nur Zielmonat zählt', () => {
  const vorschlag = schlageFormatVor(findeTabelle(CSV_SEMIKOLON));
  assert.deepEqual(vorschlag, format({ spalteDatum: 'Wertstellung', spalteBetrag: 'Betrag (€)' }));
  assert.deepEqual(parseCsvMitFormat(CSV_SEMIKOLON, vorschlag, 0, 2026), { fehler: null, anzahl: 2, saldo: 2454.1 });
  assert.deepEqual(parseCsvMitFormat(CSV_SEMIKOLON, vorschlag, 0, 2025), { fehler: null, anzahl: 1, saldo: -1 });
});

test('Komma als Trenner und Semikolon im Text verschieben keine Spalten', () => {
  const komma = 'Wertstellung,Text,Betrag (€)\n"03.03.26","Test, mit Komma","12,50"\n"04.03.26",Test,"-1.000,25"\n';
  const f = format({ spalteDatum: 'Wertstellung', spalteBetrag: 'Betrag (€)', trenner: ',' });
  assert.deepEqual(parseCsvMitFormat(komma, f, 2, 2026), { fehler: null, anzahl: 2, saldo: -987.75 });
  const semikolon = '"Wertstellung";"Zweck";"Betrag (€)"\n"05.03.26";"Miete; März ""Test""";"-500,00 €"\n';
  assert.deepEqual(parseCsvMitFormat(semikolon, { ...f, trenner: ';' }, 2, 2026), { fehler: null, anzahl: 1, saldo: -500 });
});

test('Saldo wird auf Cent gerundet', () => {
  const csv = 'Buchungstag;Umsatz\n01.05.26;0,10\n02.05.26;0,20\n';
  assert.deepEqual(parseCsvMitFormat(csv, format(), 4, 2026), { fehler: null, anzahl: 2, saldo: 0.3 });
});
