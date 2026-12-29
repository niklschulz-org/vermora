// Referenzdatensatz: Jede Kennzahl wird gegen Sollwerte geprüft, die unabhängig von der App aus den
// Rohdaten gerechnet wurden (mit Brüchen, ohne Rundungsfehler). Rechenweg: docs/referenzdatensatz.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { konten, positionen, eintraege } from './referenzdaten.js';
import { uebersichtsDaten, kopfzahlMonate, zeitraumDaten, anteilAmGesamt } from '../src/lib/uebersicht.ts';
import { vergleichMitVormonat } from '../src/lib/vergleich.ts';
import { depotKennzahlen, positionsWertImMonat } from '../src/lib/depotKennzahlen.ts';
import { kontenKennzahlen, bisherigerKontostand } from '../src/lib/kontenKennzahlen.ts';

const nahe = (ist, soll, text) => {
  if (soll === null) return assert.equal(ist, null, text);
  assert.ok(Math.abs(ist - soll) < 1e-9, `${text}: ${ist} statt ${soll}`);
};

// Soll: Monat, Depot, Konten, Gesamt, Girokonto, Tagesgeld, Altkonto (null = Lücke im Diagramm)
const SOLL_UEBERSICHT = [
  ['Sep 25', 0, 6200, 6200, 1000, 5000, 200],
  ['Okt 25', 1000, 6200, 7200, 1200, 5000, 0],
  ['Nov 25', 1045, 5900.5, 6945.5, 900.5, 5000, null],
  ['Dez 25', 1764.44, 7000.25, 8764.69, 1500.25, 5500, null],
  ['Jan 26', 1800, 5950, 7750, -50, 6000, null],
  ['Feb 26', 0, 6300, 6300, 300, 6000, null],
  ['Apr 26', 2056, 6800, 8856, 800, 6000, null],
  ['Mai 26', 1654, 7300, 8954, 1300, 6000, null],
  ['Jun 26', 512, 7400, 7912, 1400, 6000, null],
  ['Jul 26', 1692, 7600, 9292, 1500, 6100, null],
  ['Aug 26', 1200, 7700, 8900, 1600, 6100, null],
];

test('Übersicht: Depot, Konten und Gesamt je Monat; auch unvollständige Monate zählen, nur Mär 26 (nur Investition) fehlt', () => {
  const { fullData } = uebersichtsDaten(eintraege, konten);
  assert.deepEqual(fullData.map((z) => z.monat), SOLL_UEBERSICHT.map((s) => s[0]));
  SOLL_UEBERSICHT.forEach(([monat, depot, kontenSumme, gesamt, giro, tagesgeld, altkonto], i) => {
    const z = fullData[i];
    nahe(z.Depot, depot, `${monat} Depot`);
    nahe(z.Konten, kontenSumme, `${monat} Konten`);
    nahe(z.Gesamt, gesamt, `${monat} Gesamt`);
    nahe(z.giro, giro, `${monat} Girokonto`);
    nahe(z.tagesgeld, tagesgeld, `${monat} Tagesgeld`);
    nahe(z.altkonto, altkonto, `${monat} Altkonto`);
  });
});

test('Kopfzahl: Aug 26 gegen Jul 26 (auch der unvollständige neueste Monat zählt)', () => {
  const { fullData } = uebersichtsDaten(eintraege, konten);
  const kopf = kopfzahlMonate(fullData);
  assert.equal(kopf.last.monat, 'Aug 26');
  assert.equal(kopf.prev.monat, 'Jul 26');
  const v = vergleichMitVormonat(kopf.last.Gesamt, kopf.prev.Gesamt);
  nahe(v.delta, -392, 'Veränderung');
  nahe(v.deltaPct, (-392 / 9292) * 100, 'Veränderung in Prozent');
  assert.equal(v.isUp, false);
  nahe(anteilAmGesamt(kopf.last.Depot, kopf.last.Gesamt), (1200 / 8900) * 100, 'Depotanteil am Gesamtvermögen');
});

test('Zeitraum: laufendes Jahr und letzte 12 Monate', () => {
  const { fullData } = uebersichtsDaten(eintraege, konten);
  const last = fullData[fullData.length - 1];
  assert.deepEqual(zeitraumDaten(fullData, 'YTD', last).map((z) => z.monat), ['Jan 26', 'Feb 26', 'Apr 26', 'Mai 26', 'Jun 26', 'Jul 26', 'Aug 26']);
  assert.equal(zeitraumDaten(fullData, '1J', last).length, 11);
  assert.equal(zeitraumDaten(fullData, 'MAX', last).length, 11);
});

test('Depot: Gesamtwert, Vormonat (Jul 26), Veränderung', () => {
  const k = depotKennzahlen(eintraege, positionen);
  // Aug 26: nur welt hat Anteile und Kurs, schwellen zählt nicht mit
  nahe(k.gesamt, 1200, 'Gesamt');
  nahe(k.prevGesamt, 1692, 'Vormonat');
  nahe(k.delta, -492, 'Veränderung');
  nahe(k.deltaPct, (-492 / 1692) * 100, 'Veränderung in Prozent');
});

test('Depot: Kapitaleinsatz, Kursgewinn und Rendite (Kauf vor Bestand, Verkauf, Lücken)', () => {
  const k = depotKennzahlen(eintraege, positionen);
  nahe(k.gesamtInvestition, 1590, 'Kapitaleinsatz');
  nahe(k.gesamtKursgewinn, 162, 'Kursgewinn');
  nahe(k.gesamtRendite, (162 / 1590) * 100, 'Rendite');
  nahe(k.investitionAnteilProzent, 100, 'Anteil Kapitaleinsatz am Wert (gedeckelt)');
});

test('Depot: je Position Wert, Anteil, Einsatz und Kursgewinn', () => {
  const k = depotKennzahlen(eintraege, positionen);
  const nachId = (liste) => Object.fromEntries(liste.map((x) => [x.id, x]));
  const anteil = nachId(k.positionenMitAnteil);
  const invest = nachId(k.positionenMitInvestition);
  nahe(anteil.welt.wert, 1200, 'Welt Wert');
  nahe(anteil.schwellen.wert, 0, 'Schwellen ohne Stand im Aug 26');
  nahe(anteil.welt.anteilAmDepot, 100, 'Welt Anteil');
  nahe(anteil.schwellen.anteilAmDepot, 0, 'Schwellen Anteil');
  nahe(invest.welt.kumInvestition, 1050, 'Welt Einsatz');
  nahe(invest.welt.kumKursgewinn, 150, 'Welt Kursgewinn');
  nahe(invest.schwellen.kumInvestition, 540, 'Schwellen Einsatz (500 + 40 aus Aug 26)');
  // zuletzt bekannter Wert (Jul 26: 512) minus Einsatz bis dahin (500)
  nahe(invest.schwellen.kumKursgewinn, 12, 'Schwellen Kursgewinn');
});

test('Positionswert je Monat: Cent-Kurs, unvollständiger Monat und Monat ohne Depot haben keinen Wert', () => {
  const monat = (name) => eintraege.find((e) => e.monat === name);
  nahe(positionsWertImMonat(monat('Dez 25'), 'welt'), 1264.44, 'Dez 25 Welt');
  assert.equal(positionsWertImMonat(monat('Jun 26'), 'welt'), undefined);
  assert.equal(positionsWertImMonat(monat('Feb 26'), 'welt'), undefined);
  assert.equal(positionsWertImMonat(monat('Mär 26'), 'welt'), undefined);
});

test('Konten: letzter Monat ist Aug 26, Vormonat Jul 26 (die Konten zählen auch dort, wo nur das Depot unvollständig ist)', () => {
  const k = kontenKennzahlen(eintraege);
  assert.equal(k.last.monat, 'Aug 26');
  assert.equal(k.prevEntry.monat, 'Jul 26');
  nahe(k.gesamt, 7700, 'Gesamt');
  nahe(k.prevGesamt, 7600, 'Vormonat');
  nahe(k.delta, 100, 'Veränderung');
  nahe(k.deltaPct, 1.3157894736842106, 'Veränderung in Prozent');
});

test('Bisheriger Kontostand für den CSV-Abgleich', () => {
  assert.equal(bisherigerKontostand(eintraege, 'giro', 'Mär 26'), 300);
  assert.equal(bisherigerKontostand(eintraege, 'giro', 'Jun 26'), 1300);
  assert.equal(bisherigerKontostand(eintraege, 'giro', 'Sep 25'), 0);
  assert.equal(bisherigerKontostand(eintraege, 'altkonto', 'Nov 25'), 0);
  assert.equal(bisherigerKontostand(eintraege, 'altkonto', 'Dez 25'), null);
  assert.equal(bisherigerKontostand(eintraege, 'altkonto', 'Jan 26'), null);
});
