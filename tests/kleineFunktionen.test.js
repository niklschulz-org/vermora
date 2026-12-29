// Direkte Tests für Funktionen, die bisher nur indirekt mitgeprüft wurden (Testkonzept T7:
// jede exportierte Funktion in src/lib braucht einen Test, das Prüfskript achtet darauf).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bekannterWert, positionsWert, luckenImDepot, depotWertOderNull, gesamtWertOderNull, kontenGesamtOderNull, hatDepotWert } from '../src/lib/berechnungen.ts';
import { tabelleFuer, rateDatumsfolge, rateDezimal } from '../src/lib/csvFormat.ts';
import { normalizeDepotFarbe } from '../src/lib/farbKeys.ts';
import { resolveFarbe } from '../src/lib/farben.ts';
import { fmtVeraenderung, fmtEURFull } from '../src/lib/format.ts';
import { getKontoIcon } from '../src/lib/iconKatalog.ts';
import { istIconKey } from '../src/lib/iconSchluessel.ts';
import { hatKontenWerte, hatIrgendwelcheWerte, istVerlaesslicherMonat } from '../src/lib/monatsauswahl.ts';
import { genutzteKontoIds } from '../src/lib/uebersicht.ts';
import { tonKlasse } from '../src/lib/vergleich.ts';

const p = (anteile, kurs) => ({ anteile, kurs });

test('Wert einer Position: Anteile x Kurs; fehlt eins, ist er unbekannt (in Summen 0)', () => {
  assert.equal(bekannterWert(p(12, 105.5)), 1266);
  assert.equal(bekannterWert(p(0, 100)), 0);
  assert.equal(bekannterWert(p(null, 100)), null);
  assert.equal(bekannterWert(undefined), null);
  assert.equal(positionsWert(p(10, null)), 0);
  assert.equal(positionsWert(p(2, 3)), 6);
});

test('Lücken im Depot werden je Position benannt', () => {
  assert.deepEqual(luckenImDepot({ a: p(1, 2), b: p(null, 2), c: p(1, null), d: p(null, null) }), [
    { positionId: 'b', fehlt: 'Anteile' },
    { positionId: 'c', fehlt: 'Kurs' },
  ]);
  assert.deepEqual(luckenImDepot(undefined), []);
});

test('Tabellenwerte: unvollständiger Monat zählt die Positionen mit Anteilen und Kurs (ADR 0023)', () => {
  const voll = { konten: { g: 100 }, positionen: { a: p(2, 50) } };
  const luecke = { konten: { g: 100 }, positionen: { a: p(2, null) } };
  assert.equal(depotWertOderNull(voll), 100);
  assert.equal(gesamtWertOderNull(voll), 200);
  assert.equal(depotWertOderNull(luecke), null);
  assert.equal(gesamtWertOderNull(luecke), 100);
  const teils = { konten: {}, positionen: { a: p(2, 50), b: p(3, null) } };
  assert.equal(depotWertOderNull(teils), 100);
  assert.equal(gesamtWertOderNull(teils), 100);
});

test('Tabellenwerte: ohne einen einzigen Wert ist die Summe „kein Wert“, nicht 0 (ADR 0017)', () => {
  const nurInvestition = { konten: {}, positionen: { a: p(null, null, 300) } };
  assert.equal(hatDepotWert(nurInvestition), false);
  assert.equal(depotWertOderNull(nurInvestition), null);
  assert.equal(kontenGesamtOderNull(nurInvestition), null);
  assert.equal(gesamtWertOderNull(nurInvestition), null);
  assert.equal(kontenGesamtOderNull({ konten: { g: null } }), null);
});

test('Tabellenwerte: eingetragene Nullen bleiben 0, ein leeres Depot lässt Gesamt stehen', () => {
  assert.equal(kontenGesamtOderNull({ konten: { g: 0 } }), 0);
  assert.equal(depotWertOderNull({ positionen: { a: p(0, 50) } }), 0);
  const nurKonten = { konten: { g: 100 }, positionen: {} };
  assert.equal(depotWertOderNull(nurKonten), null);
  assert.equal(gesamtWertOderNull(nurKonten), 100);
});

test('Monat: Konten-Werte, irgendwelche Werte, verlässlich', () => {
  assert.equal(hatKontenWerte({ konten: { g: null } }), true);
  assert.equal(hatKontenWerte({ konten: {} }), false);
  assert.equal(hatIrgendwelcheWerte({ konten: {}, positionen: { a: p(null, null) } }), true);
  assert.equal(hatIrgendwelcheWerte({}), false);
  assert.equal(istVerlaesslicherMonat({ konten: { g: 1 }, positionen: {} }), true);
  assert.equal(istVerlaesslicherMonat({ konten: { g: 1 }, positionen: { a: p(1, null) } }), true);
  assert.equal(istVerlaesslicherMonat({ konten: {}, positionen: { a: p(1, 5) } }), true);
  assert.equal(istVerlaesslicherMonat({ konten: { g: null }, positionen: {} }), false);
  assert.equal(istVerlaesslicherMonat({ konten: {}, positionen: { a: p(null, null) } }), false);
});

test('Genutzte Konten: alle mit einem Eintrag in irgendeinem Monat, auch mit „kein Wert“', () => {
  const eintraege = [{ konten: { a: 1 } }, { konten: { b: null } }];
  assert.deepEqual(genutzteKontoIds(eintraege, [{ id: 'a' }, { id: 'b' }, { id: 'c' }]), ['a', 'b']);
});

test('Veränderung: Vorzeichen und Ton; auf den Cent null ist neutral', () => {
  assert.equal(fmtVeraenderung(5), `+${fmtEURFull(5)}`);
  assert.equal(fmtVeraenderung(-5), fmtEURFull(-5));
  assert.equal(fmtVeraenderung(0.004), fmtEURFull(0));
  assert.equal(tonKlasse(1), 'ton-gut');
  assert.equal(tonKlasse(-1), 'ton-schlecht');
  assert.equal(tonKlasse(-0.004), 'ton-neutral');
});

test('CSV: Kopfzeile finden, Datumsreihenfolge und Dezimalzeichen erraten', () => {
  const format = { spalteDatum: 'Datum', spalteBetrag: 'Betrag', trenner: ';', datumsfolge: 'TMJ', dezimal: ',' };
  const t = tabelleFuer('Konto 1\nDatum;Betrag\n01.12.2026;5,00', format);
  assert.deepEqual(t, { spalten: ['Datum', 'Betrag'], zeilen: [['01.12.2026', '5,00']] });
  assert.equal(tabelleFuer('a;b\n1;2', format), null);
  assert.equal(rateDatumsfolge(['2026-12-01']), 'JMT');
  assert.equal(rateDatumsfolge(['12/31/2026']), 'MTJ');
  assert.equal(rateDatumsfolge(['01.02.2026']), 'TMJ');
  assert.equal(rateDezimal(['1.234,56', '-3,00']), ',');
  assert.equal(rateDezimal(['1,234.56', '-3.00']), '.');
});

test('Farben und Symbole: unbekannte Angaben bekommen den Standard', () => {
  assert.equal(normalizeDepotFarbe('rot'), 'rot');
  assert.equal(normalizeDepotFarbe('pink'), 'gruen');
  assert.equal(resolveFarbe('gelb'), 'var(--gelb)');
  assert.equal(resolveFarbe(undefined), 'var(--blau)');
  assert.equal(istIconKey('wallet'), true);
  assert.equal(istIconKey('gibt-es-nicht'), false);
  assert.equal(getKontoIcon('gibt-es-nicht'), getKontoIcon('wallet'));
});
