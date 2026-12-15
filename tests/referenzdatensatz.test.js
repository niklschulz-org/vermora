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
  ['Jul 26', 1692, 7600, 9292, 1500, 6100, null],
];

test('Übersicht: Depot, Konten und Gesamt je Monat; Mär 26 (nur Investition) und Jun 26 (unvollständig) fehlen', () => {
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

test('Kopfzahl: Jul 26 gegen Mai 26 (Jun 26 ist unvollständig und zählt nicht)', () => {
  const { chartEntries, fullData } = uebersichtsDaten(eintraege, konten);
  const kopf = kopfzahlMonate(eintraege, chartEntries, fullData);
  assert.equal(kopf.last.monat, 'Jul 26');
  assert.equal(kopf.prev.monat, 'Mai 26');
  assert.equal(kopf.unfertigerMonatVorhanden, false);
  const v = vergleichMitVormonat(kopf.last.Gesamt, kopf.prev.Gesamt);
  nahe(v.delta, 338, 'Veränderung');
  nahe(v.deltaPct, 3.774849229394684, 'Veränderung in Prozent');
  assert.equal(v.isUp, true);
  nahe(anteilAmGesamt(kopf.last.Depot, kopf.last.Gesamt), 18.209212225570383, 'Depotanteil am Gesamtvermögen');
});

test('Zeitraum: laufendes Jahr und letzte 12 Monate', () => {
  const { fullData } = uebersichtsDaten(eintraege, konten);
  const last = fullData[fullData.length - 1];
  assert.deepEqual(zeitraumDaten(fullData, 'YTD', last).map((z) => z.monat), ['Jan 26', 'Feb 26', 'Apr 26', 'Mai 26', 'Jul 26']);
  assert.equal(zeitraumDaten(fullData, '1J', last).length, 9);
  assert.equal(zeitraumDaten(fullData, 'MAX', last).length, 9);
});

test('Depot: Gesamtwert, Vormonat (Mai 26), Veränderung', () => {
  const k = depotKennzahlen(eintraege, positionen);
  nahe(k.gesamt, 1692, 'Gesamt');
  nahe(k.prevGesamt, 1654, 'Vormonat');
  nahe(k.delta, 38, 'Veränderung');
  nahe(k.deltaPct, 2.2974607013301087, 'Veränderung in Prozent');
});

test('Depot: Kapitaleinsatz, Kursgewinn und Rendite (Kauf vor Bestand, Verkauf, Lücken)', () => {
  const k = depotKennzahlen(eintraege, positionen);
  nahe(k.gesamtInvestition, 1550, 'Kapitaleinsatz');
  nahe(k.gesamtKursgewinn, 142, 'Kursgewinn');
  nahe(k.gesamtRendite, 9.161290322580646, 'Rendite');
  nahe(k.investitionAnteilProzent, 91.60756501182033, 'Anteil Kapitaleinsatz am Wert');
  // Grundregel: Wert = Kapitaleinsatz + Kursgewinn
  nahe(k.gesamt, k.gesamtInvestition + k.gesamtKursgewinn, 'Wert = Einsatz + Gewinn');
});

test('Depot: je Position Wert, Anteil, Einsatz und Kursgewinn', () => {
  const k = depotKennzahlen(eintraege, positionen);
  const nachId = (liste) => Object.fromEntries(liste.map((x) => [x.id, x]));
  const anteil = nachId(k.positionenMitAnteil);
  const invest = nachId(k.positionenMitInvestition);
  nahe(anteil.welt.wert, 1180, 'Welt Wert');
  nahe(anteil.schwellen.wert, 512, 'Schwellen Wert');
  nahe(anteil.welt.anteilAmDepot, 69.73995271867612, 'Welt Anteil');
  nahe(anteil.schwellen.anteilAmDepot, 30.260047281323878, 'Schwellen Anteil');
  nahe(anteil.welt.anteilAmDepot + anteil.schwellen.anteilAmDepot, 100, 'Anteile ergeben 100 %');
  nahe(invest.welt.kumInvestition, 1050, 'Welt Einsatz');
  nahe(invest.welt.kumKursgewinn, 130, 'Welt Kursgewinn');
  nahe(invest.schwellen.kumInvestition, 500, 'Schwellen Einsatz');
  nahe(invest.schwellen.kumKursgewinn, 12, 'Schwellen Kursgewinn');
});

test('Positionswert je Monat: Cent-Kurs, unvollständiger Monat und Monat ohne Depot haben keinen Wert', () => {
  const monat = (name) => eintraege.find((e) => e.monat === name);
  nahe(positionsWertImMonat(monat('Dez 25'), 'welt'), 1264.44, 'Dez 25 Welt');
  assert.equal(positionsWertImMonat(monat('Jun 26'), 'welt'), undefined);
  assert.equal(positionsWertImMonat(monat('Feb 26'), 'welt'), undefined);
  assert.equal(positionsWertImMonat(monat('Mär 26'), 'welt'), undefined);
});

test('Konten: letzter Monat ist Jul 26, Vormonat Jun 26 (zählt hier mit, nur das Depot ist dort unvollständig)', () => {
  const k = kontenKennzahlen(eintraege);
  assert.equal(k.last.monat, 'Jul 26');
  assert.equal(k.prevEntry.monat, 'Jun 26');
  nahe(k.gesamt, 7600, 'Gesamt');
  nahe(k.prevGesamt, 7400, 'Vormonat');
  nahe(k.delta, 200, 'Veränderung');
  nahe(k.deltaPct, 2.7027027027027026, 'Veränderung in Prozent');
});

test('Bisheriger Kontostand für den CSV-Abgleich', () => {
  assert.equal(bisherigerKontostand(eintraege, 'giro', 'Mär 26'), 300);
  assert.equal(bisherigerKontostand(eintraege, 'giro', 'Jun 26'), 1300);
  assert.equal(bisherigerKontostand(eintraege, 'giro', 'Sep 25'), 0);
  assert.equal(bisherigerKontostand(eintraege, 'altkonto', 'Nov 25'), 0);
  assert.equal(bisherigerKontostand(eintraege, 'altkonto', 'Dez 25'), null);
  assert.equal(bisherigerKontostand(eintraege, 'altkonto', 'Jan 26'), null);
});
