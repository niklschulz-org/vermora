// Rundreise der Eingabe (Testkonzept T3): Jede Zahl, die man in einem Feld tippen kann, wird so
// gespeichert und wieder angezeigt, wie sie gemeint ist. Zufällige Zahlen mit fester Startzahl.
import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zufallsgenerator } from './zufallsGenerator.js';
import { parseNum, alsEingabe, anteileEingabeErlaubt } from '../src/lib/eingabeHelpers.ts';
import { parseBetrag, formatKursInput, betragEingabeErlaubt, formatBetragEingabe } from '../src/lib/rebalancingEingabe.ts';
import { fmtEURFull } from '../src/lib/format.ts';
import { VermoraDatenbank } from '../src/daten/datenbank.ts';
import { erstelleDatenschicht } from '../src/daten/datenschicht.ts';

const FAELLE = 3000;

// Zahl mit 0 bis `stellen` Nachkommastellen, über alle Größenordnungen (auch 0, Tausender, Millionen).
function zahl(zufall, { stellen = 4, negativ = true } = {}) {
  const nachkomma = Math.floor(zufall() * (stellen + 1));
  const groesse = 10 ** Math.floor(zufall() * 8);
  const betrag = Math.round(zufall() * groesse * 10 ** nachkomma) / 10 ** nachkomma;
  return negativ && zufall() < 0.3 && betrag !== 0 ? -betrag : betrag;
}

// So tippt man eine Zahl auf Deutsch, mit oder ohne Tausenderpunkte.
const deutsch = (x, gruppiert) =>
  x.toLocaleString('de-DE', { useGrouping: gruppiert, maximumFractionDigits: 10 });

function alle(pruefung, optionen) {
  const zufall = zufallsgenerator(20261216);
  for (let i = 0; i < FAELLE; i++) pruefung(zahl(zufall, optionen), zufall);
}

test('Vorbelegtes Feld: gespeicherter Wert kommt nach erneutem Speichern unverändert an', () => {
  alle((x) => assert.equal(parseNum(alsEingabe(x)), x, `${x} -> "${alsEingabe(x)}"`));
});

test('Deutsch getippt, mit und ohne Tausenderpunkte', () => {
  alle((x) => {
    const mitKomma = deutsch(x, false);
    assert.equal(parseNum(mitKomma), x, `"${mitKomma}"`);
    const gruppiert = deutsch(x, true);
    // Ohne Komma liest "0.500" als 0,5 (ADR 0014); gruppierte Ganzzahlen beginnen nie mit 0.
    assert.equal(parseNum(gruppiert), x, `"${gruppiert}"`);
  });
});

test('Feste Beispiele aus ADR 0014', () => {
  const faelle = [
    ['1.500', 1500], ['1.234,56', 1234.56], ['101,50', 101.5], ['101.50', 101.5], ['12.5', 12.5], ['0.500', 0.5],
    ['-1.234', -1234], ['1,', 1], [',5', 0.5], ['1.234.567', 1234567],
  ];
  for (const [text, soll] of faelle) assert.equal(parseNum(text), soll, `"${text}"`);
  // Ungewöhnliche Schreibweisen gelten nicht (Entscheidung O2, ADR 0014)
  for (const text of ['1.23,5', '12.34.567', '1,5,3', 'abc', '-', ',', '1.234,5,6', '1e3', '0x10', '0b1', '0o7', 'Infinity', '-Infinity', 'NaN', '1_000', '9'.repeat(400)]) {
    assert.ok(Number.isNaN(parseNum(text)), `"${text}" müsste ungültig sein`);
  }
});

test('Sehr kleine Werte werden ohne Exponent vorbelegt und wieder gelesen', () => {
  for (const x of [1e-7, -5.5e-17, 0.000001, 1.5e-9]) {
    assert.ok(!alsEingabe(x).includes('e'), alsEingabe(x));
    assert.equal(parseNum(alsEingabe(x)), x);
  }
});

test('Feld „Anteile“ nimmt jede vorbelegte und deutsch getippte Zahl ab 0 an', () => {
  alle((x) => {
    for (const text of [alsEingabe(x), deutsch(x, false), deutsch(x, true)]) {
      assert.ok(anteileEingabeErlaubt(text), `"${text}" wird abgelehnt`);
      assert.equal(parseNum(text), x, `"${text}"`);
    }
  }, { negativ: false });
});

test('Rechner: Betrag (bis 2 Stellen) bleibt beim Verlassen des Felds erhalten', () => {
  alle((x) => {
    for (const text of [deutsch(x, false), deutsch(x, true)]) {
      assert.ok(betragEingabeErlaubt(text), `"${text}" wird abgelehnt`);
      const nachVerlassen = formatBetragEingabe(text);
      assert.ok(betragEingabeErlaubt(nachVerlassen), `"${nachVerlassen}" wäre nicht mehr eingebbar`);
      assert.equal(parseBetrag(nachVerlassen), x, `"${text}" -> "${nachVerlassen}"`);
    }
  }, { stellen: 2, negativ: false });
});

test('Rechner: vorbelegter Kurs ist der gespeicherte Kurs auf den Cent', () => {
  alle((x) => assert.equal(parseBetrag(formatKursInput(x)), Number(x.toFixed(2)), `${x}`), { negativ: false });
});

test('CSV-Stand wird mit zwei Stellen ins Feld geschrieben und genauso gelesen', () => {
  alle((x) => assert.equal(parseNum(alsEingabe(x.toFixed(2))), Number(x.toFixed(2)), `${x}`));
});

test('Angezeigter Betrag, wieder eingetippt, ergibt denselben Wert auf den Cent', () => {
  alle((x) => {
    const angezeigt = fmtEURFull(x).replace(/[€\s]/g, '').replace('−', '-');
    assert.ok(Math.abs(parseNum(angezeigt) - x) <= 0.005 + 1e-9, `${x} -> "${angezeigt}"`);
  }, { stellen: 2 });
});

test('Getippt, gespeichert, neu geladen, vorbelegt: überall dieselbe Zahl', async () => {
  const db = new VermoraDatenbank('vermora-rundreise-eingabe');
  const schicht = erstelleDatenschicht(db, { jetzt: () => '2026-12-16T10:00:00.000Z' });
  const giro = await schicht.createKonto('Konto Test');
  const etf = await schicht.createPosition('ETF Test');
  const zufall = zufallsgenerator(20261216);
  for (let i = 0; i < 60; i++) {
    const getippt = {
      konto: deutsch(zahl(zufall, { stellen: 2 }), zufall() < 0.5),
      anteile: deutsch(zahl(zufall, { stellen: 4, negativ: false }), zufall() < 0.5),
      kurs: deutsch(zahl(zufall, { stellen: 4, negativ: false }), zufall() < 0.5),
      investition: deutsch(zahl(zufall, { stellen: 2 }), zufall() < 0.5),
    };
    const soll = Object.fromEntries(Object.entries(getippt).map(([k, v]) => [k, parseNum(v)]));
    const monat = `${['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][i % 12]} ${27 + Math.floor(i / 12)}`;
    await schicht.createEntry({
      monat,
      konten: { [giro.id]: soll.konto },
      positionen: { [etf.id]: { anteile: soll.anteile, kurs: soll.kurs, investition: soll.investition } },
    });
    const e = (await schicht.getState()).entries.find((x) => x.monat === monat);
    const gelesen = {
      konto: e.konten[giro.id], anteile: e.positionen[etf.id].anteile,
      kurs: e.positionen[etf.id].kurs, investition: e.positionen[etf.id].investition,
    };
    assert.deepEqual(gelesen, soll, JSON.stringify(getippt));
    for (const [k, v] of Object.entries(gelesen)) assert.equal(parseNum(alsEingabe(v)), soll[k], `${k} vorbelegt`);
  }
});
