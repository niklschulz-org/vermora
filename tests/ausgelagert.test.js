// Tests für die aus den Bildschirmteilen ausgelagerten Rechnungen (nur erfundene Daten).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  kontenMonate, depotMonate, sichtbareMonate, verlaesslicheMonate, standDatumFuerTab,
} from '../src/lib/monatsauswahl.ts';
import { vergleichMitVormonat } from '../src/lib/vergleich.ts';
import {
  berechneAchsenTicks, nulleIsolierteNullphasen, uebersichtsDaten, kopfzahlMonate, zeitraumDaten, anteilAmGesamt,
} from '../src/lib/uebersicht.ts';
import { depotKennzahlen, positionsWertImMonat } from '../src/lib/depotKennzahlen.ts';
import { kontenKennzahlen, bisherigerKontostand } from '../src/lib/kontenKennzahlen.ts';
import {
  parseBetrag, formatKursInput, effektiverKurs, hatZielAnteil, positionenMitEingabeKurs,
  betragEingabeErlaubt, formatBetragEingabe,
} from '../src/lib/rebalancingEingabe.ts';
import { eintraege, konten, positionen } from './testdaten.js';

const monate = (liste) => liste.map((e) => e.monat);
const monat = (m) => eintraege.find((e) => e.monat === m);

// ---- Welche Monate wo zählen

test('Monatsauswahl je Bereich', () => {
  assert.deepEqual(monate(kontenMonate(eintraege)), ['Nov 25', 'Dez 25', 'Jan 26', 'Feb 26', 'Apr 26']);
  // Dez 25 hat neben dem Stand von welt eine Position nur mit Investition: Lücke, der Monat zählt nicht im Depot
  assert.deepEqual(monate(depotMonate(eintraege)), ['Nov 25', 'Jan 26', 'Apr 26']);
  assert.deepEqual(monate(sichtbareMonate(eintraege)), monate(eintraege));
  // Reine Investition ohne Bestand und ohne Konten (Mär 26) ist kein verlässlicher Monat
  // und der unvollständige Dez 25 zählt gar nicht (ADR 0016)
  assert.deepEqual(monate(verlaesslicheMonate(eintraege)), ['Nov 25', 'Jan 26', 'Feb 26', 'Apr 26']);
  assert.deepEqual(sichtbareMonate([{ monat: 'Jan 26', konten: {}, positionen: {} }]), []);
});

test('Stand-Datum je Tab', () => {
  assert.equal(standDatumFuerTab(eintraege, 'uebersicht'), '30. April 2026');
  const bisFeb = eintraege.slice(0, 4);
  assert.equal(standDatumFuerTab(bisFeb, 'konten'), '28. Februar 2026');
  assert.equal(standDatumFuerTab(bisFeb, 'depot'), '31. Januar 2026');
  assert.equal(standDatumFuerTab(bisFeb, 'uebersicht'), '28. Februar 2026');
  assert.equal(standDatumFuerTab([], 'konten'), '–');
});

// ---- Vormonatsvergleich

test('Vergleich mit dem Vormonat', () => {
  assert.deepEqual(vergleichMitVormonat(110, 100), { delta: 10, deltaPct: 10, isUp: true });
  assert.deepEqual(vergleichMitVormonat(90, 100), { delta: -10, deltaPct: -10, isUp: false });
  assert.deepEqual(vergleichMitVormonat(100, 100), { delta: 0, deltaPct: 0, isUp: true });
  // Ohne Vormonatswert: Prozent 0
  assert.deepEqual(vergleichMitVormonat(50, 0), { delta: 50, deltaPct: 0, isUp: true });
});

// ---- Übersicht

test('Achsenbeschriftung: erster und letzter Monat, dazwischen gleichmäßig verteilt', () => {
  assert.deepEqual(berechneAchsenTicks(['a', 'b', 'c']), ['a', 'b', 'c']);
  assert.deepEqual(berechneAchsenTicks([]), []);
  const viele = Array.from({ length: 26 }, (_, i) => `m${i}`);
  assert.deepEqual(berechneAchsenTicks(viele, 6), ['m0', 'm5', 'm10', 'm15', 'm20', 'm25']);
  assert.deepEqual(berechneAchsenTicks(viele, 1), ['m0', 'm25']); // mindestens Anfang und Ende
  assert.equal(berechneAchsenTicks(viele).length, 12);
  // Wenn möglich exakt gleiche Abstände: 36 Monate, höchstens 7 -> 6 Beschriftungen im Abstand 7
  const sechsunddreissig = Array.from({ length: 36 }, (_, i) => i);
  assert.deepEqual(berechneAchsenTicks(sechsunddreissig, 7), [0, 7, 14, 21, 28, 35]);
});

test('Nullphasen: nur Nullen ohne Nachbarwert werden zur Lücke', () => {
  const zeilen = [0, 0, 5, 0, 0, 0, 7, 0].map((x) => ({ x }));
  nulleIsolierteNullphasen(zeilen, 'x');
  assert.deepEqual(zeilen.map((z) => z.x), [null, 0, 5, 0, null, 0, 7, 0]);
});

test('Diagrammdaten der Übersicht', () => {
  const { kontoIdsUsed, chartEntries, fullData } = uebersichtsDaten(eintraege, konten);
  assert.deepEqual(kontoIdsUsed, ['giro', 'tagesgeld', 'altkonto']);
  // Dez 25 ist unvollständig (Position nur mit Investition neben einem Stand) und fehlt im Diagramm
  assert.deepEqual(monate(chartEntries), ['Nov 25', 'Jan 26', 'Feb 26', 'Apr 26']);
  assert.deepEqual(fullData, [
    { monat: 'Nov 25', Depot: 1000, Konten: 6200, Gesamt: 7200, giro: 1000, tagesgeld: 5000, altkonto: 200 },
    // Altkonto: 0 direkt nach einem Wert bleibt als Punkt, danach Lücke
    { monat: 'Jan 26', Depot: 1860, Konten: 3950, Gesamt: 5810, giro: -50, tagesgeld: 4000, altkonto: 0 },
    // unfertiger Monat: fehlendes Tagesgeld erscheint als 0 neben einem Wert, Depot 0 neben einem Wert
    { monat: 'Feb 26', Depot: null, Konten: 800, Gesamt: 800, giro: 800, tagesgeld: 0, altkonto: null },
    { monat: 'Apr 26', Depot: 1500, Konten: 5000, Gesamt: 6500, giro: 900, tagesgeld: 4100, altkonto: null },
  ]);
});

test('Kopfzahl: letzter Monat mit Kontowerten, Hinweis bei unfertigem Monat', () => {
  const alle = uebersichtsDaten(eintraege, konten);
  const k = kopfzahlMonate(eintraege, alle.chartEntries, alle.fullData);
  assert.equal(k.last.monat, 'Apr 26');
  assert.equal(k.prev.monat, 'Feb 26');
  assert.equal(k.unfertigerMonatVorhanden, false);

  const bisMaerz = eintraege.slice(0, 5);
  const d = uebersichtsDaten(bisMaerz, konten);
  const k2 = kopfzahlMonate(bisMaerz, d.chartEntries, d.fullData);
  assert.equal(k2.last.monat, 'Feb 26');
  assert.equal(k2.last.Gesamt, 800);
  assert.equal(k2.prev.monat, 'Jan 26');
  assert.equal(k2.neuesterMonat, 'Mär 26');
  assert.equal(k2.unfertigerMonatVorhanden, true);

  const nurInvestition = [monat('Mär 26')];
  const d3 = uebersichtsDaten(nurInvestition, konten);
  assert.equal(kopfzahlMonate(nurInvestition, d3.chartEntries, d3.fullData), null);
});

test('Kopfzahl: bei nur einem Monat ist der Vormonat derselbe', () => {
  const eins = [monat('Nov 25')];
  const d = uebersichtsDaten(eins, konten);
  const k = kopfzahlMonate(eins, d.chartEntries, d.fullData);
  assert.equal(k.prev, k.last);
});

test('Zeitraum: 1 Jahr, laufendes Jahr, alles', () => {
  const { fullData } = uebersichtsDaten(eintraege, konten);
  const last = fullData[fullData.length - 1];
  assert.equal(zeitraumDaten(fullData, '1J', last).length, 4);
  assert.deepEqual(zeitraumDaten(fullData, 'YTD', last).map((d) => d.monat), ['Jan 26', 'Feb 26', 'Apr 26']);
  assert.equal(zeitraumDaten(fullData, 'MAX', last), fullData);
  const lang = Array.from({ length: 20 }, (_, i) => ({ monat: `M ${i}` }));
  assert.deepEqual(zeitraumDaten(lang, '1J', lang[19]).map((d) => d.monat)[0], 'M 8');
});

test('Anteil am Gesamtvermögen', () => {
  assert.equal(anteilAmGesamt(25, 100), 25);
  assert.equal(anteilAmGesamt(5, 0), 0);
  assert.equal(anteilAmGesamt(null, 100), 0);
});

// ---- Depot-Tab

test('Depot-Kennzahlen', () => {
  const k = depotKennzahlen(eintraege, positionen);
  assert.equal(k.gesamt, 1500);
  assert.equal(k.prevGesamt, 1860);
  assert.equal(k.delta, -360);
  assert.ok(Math.abs(k.deltaPct - (-360 / 1860) * 100) < 1e-9);
  assert.equal(k.isUp, false);
  assert.deepEqual(k.positionenMitAnteil.map((p) => [p.id, p.anteilAmDepot]), [['welt', 100]]);
  assert.equal(k.gesamtInvestition, 1500);
  assert.equal(k.gesamtKursgewinn, 0);
  assert.equal(k.gesamtRendite, 0);
  assert.equal(k.investitionAnteilProzent, 100);
});

test('Depot-Kennzahlen: ohne Investition keine Rendite', () => {
  const pos = [
    { id: 'a', name: 'A Test', zielAnteil: 55 },
    { id: 'b', name: 'B Test', zielAnteil: 45 },
  ];
  const daten = (wa, wb) => [{ monat: 'Jan 26', konten: {}, positionen: { a: { anteile: wa, kurs: 1, investition: 0 }, b: { anteile: wb, kurs: 1, investition: 0 } } }];
  assert.equal(depotKennzahlen(daten(60, 40), pos).gesamtRendite, null);
});

test('Depot-Kennzahlen: ohne Bestand null', () => {
  assert.equal(depotKennzahlen(eintraege.slice(3, 5), positionen), null);
});

test('Positionswert je Monat für die Tabelle', () => {
  assert.equal(positionsWertImMonat(monat('Jan 26'), 'schwellen'), 600);
  assert.equal(positionsWertImMonat(monat('Dez 25'), 'schwellen'), undefined);
  assert.equal(positionsWertImMonat(monat('Feb 26'), 'welt'), undefined);
});

// ---- Konten-Tab und CSV-Abgleich

test('Konten-Kennzahlen', () => {
  const k = kontenKennzahlen(eintraege);
  assert.equal(k.last.monat, 'Apr 26');
  assert.equal(k.prevEntry.monat, 'Feb 26');
  assert.equal(k.gesamt, 5000);
  assert.equal(k.prevGesamt, 800);
  assert.equal(k.delta, 4200);
  assert.equal(k.deltaPct, 525);
  assert.equal(k.isUp, true);
  assert.equal(kontenKennzahlen([monat('Mär 26')]), null);
});

test('Bisheriger Kontostand vor einem Monat', () => {
  assert.equal(bisherigerKontostand(eintraege, 'tagesgeld', 'Apr 26'), 4000);
  assert.equal(bisherigerKontostand(eintraege, 'giro', 'Mär 26'), 800);
  assert.equal(bisherigerKontostand(eintraege, 'giro', 'Nov 25'), 0);
  assert.equal(bisherigerKontostand([...eintraege].reverse(), 'tagesgeld', 'Apr 26'), 4000);
});

test('Bisheriger Kontostand: bewusst leer gelassen ergibt null, nicht 0', () => {
  // Geändert mit Freigabe (Plan 2.5 e): Der CSV-Abgleich rechnet dann nicht, sondern zeigt einen Hinweis.
  const liste = [
    { monat: 'Jan 26', konten: { giro: 500 }, positionen: {} },
    { monat: 'Feb 26', konten: { giro: null }, positionen: {} },
  ];
  assert.equal(bisherigerKontostand(liste, 'giro', 'Mär 26'), null);
  assert.equal(bisherigerKontostand(liste, 'giro', 'Feb 26'), 500);
});

// ---- Rebalancing-Eingaben

test('Rebalancing-Betrag: Tausenderpunkte erlaubt, Ungültiges wird 0', () => {
  assert.equal(parseBetrag('2.500,50'), 2500.5);
  assert.equal(parseBetrag('1.500'), 1500);
  assert.equal(parseBetrag('12.5'), 12.5);
  assert.equal(parseBetrag('1000'), 1000);
  assert.equal(parseBetrag('abc'), 0);
  assert.equal(parseBetrag(''), 0);
  assert.equal(formatKursInput(12.3), '12,30');
});

test('Rebalancing-Kurs: nur der Feldinhalt zählt, leer, 0 oder ungültig ist kein Kurs', () => {
  assert.equal(effektiverKurs(undefined), null);
  assert.equal(effektiverKurs(''), null);
  assert.equal(effektiverKurs('0'), null);
  assert.equal(effektiverKurs('-3'), null);
  assert.equal(effektiverKurs('55,5'), 55.5);
});

test('Rebalancing: Kurs-Eingabe nur für Positionen mit Zielanteil', () => {
  const a = { id: 'a', anteile: 10, kurs: 100, wert: 1000, zielAnteil: 50 };
  const b = { id: 'b', anteile: 5, kurs: 20, wert: 100, zielAnteil: null };
  assert.equal(hatZielAnteil(a), true);
  assert.equal(hatZielAnteil(b), false);
  assert.equal(hatZielAnteil({ zielAnteil: 0 }), false);
  const [neuA, neuB] = positionenMitEingabeKurs([a, b], { a: '110', b: '999' });
  assert.deepEqual(neuA, { ...a, kurs: 110, wert: 1100 });
  assert.equal(neuB, b);
});

test('Verfügbarer Betrag: nur 0 oder positiv, höchstens zwei Nachkommastellen', () => {
  for (const ok of ['', '0', '500', '1.500', '1.500,50', '12,5', '12.5']) assert.equal(betragEingabeErlaubt(ok), true, ok);
  for (const nein of ['-1', '1,234', 'abc', '1e3', '5 €']) assert.equal(betragEingabeErlaubt(nein), false, nein);
  assert.equal(formatBetragEingabe(''), '');
  assert.equal(formatBetragEingabe('0'), '0,00');
  assert.equal(formatBetragEingabe('500'), '500,00');
  assert.equal(formatBetragEingabe('1.500'), '1500,00');
  assert.equal(formatBetragEingabe('12.5'), '12,50');
  assert.equal(parseBetrag('12.50'), 12.5);
});
