// Zufallstests (Testkonzept T2): Grundregeln, die für JEDEN Datensatz gelten müssen, geprüft an
// vielen zufällig erzeugten (erfundenen) Datensätzen. Feste Startzahl: jeder Lauf ist gleich, jeder
// Fehler reproduzierbar. Schlägt eine Regel fehl, zeigt der Test den kleinsten Datensatz, der sie
// verletzt. Die Gegenseite (die Regeln selbst) ist hier bewusst einfach und unabhängig von der App
// geschrieben; Sollwerte kommen nie aus den Rechenfunktionen der App.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zufallsgenerator, erzeugeDatensatz, verkleinere } from './zufallsGenerator.js';
import { uebersichtsDaten, kopfzahlMonate, zeitraumDaten, anteilAmGesamt } from '../src/lib/uebersicht.ts';
import { vergleichMitVormonat } from '../src/lib/vergleich.ts';
import { depotKennzahlen } from '../src/lib/depotKennzahlen.ts';
import { berechnePositionInvestitionsVerlauf } from '../src/lib/investition.ts';
import { kontenKennzahlen, bisherigerKontostand } from '../src/lib/kontenKennzahlen.ts';
import { sortByMonat, monatSortKey } from '../src/lib/monat.ts';

const STARTZAHL = 20261215;
const FAELLE = 1000;

// `offen`: Regel, bei der die App heute abweicht und die fachliche Frage noch nicht entschieden ist.
// Der Test läuft weiter und meldet die Abweichung, lässt die Prüfung aber nicht scheitern.
function eigenschaft(name, pruefung, { offen } = {}) {
  test(name, offen ? { todo: offen } : {}, () => {
    const zufall = zufallsgenerator(STARTZAHL);
    for (let i = 0; i < FAELLE; i++) {
      const daten = erzeugeDatensatz(zufall);
      try {
        pruefung(daten);
      } catch (fehler) {
        const klein = verkleinere(daten, pruefung);
        assert.fail(
          `Fall ${i} (Startzahl ${STARTZAHL}): ${fehler.message}\n` +
          `Kleinster Datensatz, der die Regel verletzt:\n${JSON.stringify(klein.eintraege, null, 1)}`,
        );
      }
    }
  });
}

const nahe = (ist, soll, text, toleranz = 1e-6) => {
  const ok = Number.isFinite(ist) && Math.abs(ist - soll) <= toleranz * Math.max(1, Math.abs(ist), Math.abs(soll));
  assert.ok(ok, `${text}: ${ist} statt ${soll}`);
};
const naheAbs = (ist, soll, text, toleranz) => {
  assert.ok(Number.isFinite(ist) && Math.abs(ist - soll) <= toleranz, `${text}: ${ist} statt ${soll}`);
};

// ---- Gegenseite: die Regeln in einfacher, eigener Schreibweise ------------------------------------
const hatBeide = (p) => p.anteile != null && p.kurs != null;
const istHalb = (p) => (p.anteile == null) !== (p.kurs == null);
const hatStandIn = (e) => Object.values(e.positionen).some(hatBeide);
const istLeer = (p) => p.anteile == null && p.kurs == null;
// Lücke: nur Anteile oder nur Kurs, oder eine leere Position neben einem Depotstand (ADR 0015 und 0016)
const depotUnvollstaendig = (e) => Object.values(e.positionen).some(istHalb) || (hatStandIn(e) && Object.values(e.positionen).some(istLeer));
const hatKonten = (e) => Object.keys(e.konten).length > 0;
const hatKontowert = (e) => Object.values(e.konten).some((v) => v != null);
const hatBestand = hatStandIn;
const verlaesslich = (e) => hatKontowert(e) || hatBestand(e);
const depotSumme = (e) => Object.values(e.positionen).reduce((s, p) => s + (hatBeide(p) ? p.anteile * p.kurs : 0), 0);
const kontenSumme = (e) => Object.values(e.konten).reduce((s, v) => s + (v ?? 0), 0);
const rund2 = (x) => Math.round(x * 100) / 100;
const investition = (e, id) => e.positionen[id]?.investition || 0;
const wertOderNull = (e, id) => (!e.positionen[id] || !hatBeide(e.positionen[id]) ? null : e.positionen[id].anteile * e.positionen[id].kurs);

// Erwartete Diagrammwerte einer Serie: Nullen ohne Nachbarwert ungleich 0 werden zur Lücke.
function erwarteteSerie(werte) {
  return werte.map((v, i) => (v === 0 && !(i > 0 && werte[i - 1] !== 0) && !(i < werte.length - 1 && werte[i + 1] !== 0) ? null : v));
}

// ---- Übersicht ------------------------------------------------------------------------------------
eigenschaft('Übersicht: genau die verlässlichen Monate, in Reihenfolge', ({ konten, eintraege }) => {
  const { fullData, chartEntries } = uebersichtsDaten(eintraege, konten);
  const soll = eintraege.filter(verlaesslich).map((e) => e.monat);
  assert.deepEqual(fullData.map((z) => z.monat), soll);
  assert.deepEqual(chartEntries.map((e) => e.monat), soll);
});

eigenschaft('Übersicht: Gesamt = Depot + Konten (Lücke zählt 0), alle Zahlen endlich', ({ konten, eintraege }) => {
  for (const z of uebersichtsDaten(eintraege, konten).fullData) {
    naheAbs(z.Gesamt, (z.Depot ?? 0) + (z.Konten ?? 0), `${z.monat} Gesamt`, 0.0101);
    for (const [schluessel, wert] of Object.entries(z)) {
      if (wert !== null && typeof wert === 'number') assert.ok(Number.isFinite(wert), `${z.monat} ${schluessel} nicht endlich`);
    }
  }
});

eigenschaft('Übersicht: Depot, Konten und Gesamt stimmen mit den Rohdaten überein', ({ konten, eintraege }) => {
  const { fullData } = uebersichtsDaten(eintraege, konten);
  const zeilen = eintraege.filter(verlaesslich);
  // Ohne erfassten Depotwert steht im Diagramm eine Lücke (ADR 0017).
  const depot = erwarteteSerie(zeilen.map((e) => (Object.values(e.positionen).some(hatBeide) ? rund2(depotSumme(e)) : null)));
  const kontenSerie = erwarteteSerie(zeilen.map((e) => (hatKontowert(e) ? rund2(kontenSumme(e)) : null)));
  fullData.forEach((z, i) => {
    assert.equal(z.Depot, depot[i], `${z.monat} Depot`);
    assert.equal(z.Konten, kontenSerie[i], `${z.monat} Konten`);
    naheAbs(z.Gesamt, depotSumme(zeilen[i]) + kontenSumme(zeilen[i]), `${z.monat} Gesamt`, 0.0051);
  });
});

eigenschaft('Übersicht: jede Kontolinie zeigt den Rohwert; Lücke nur bei Nullen ohne Nachbarwert', ({ konten, eintraege }) => {
  const { fullData, kontoIdsUsed } = uebersichtsDaten(eintraege, konten);
  const zeilen = eintraege.filter(verlaesslich);
  for (const id of kontoIdsUsed) {
    const soll = erwarteteSerie(zeilen.map((e) => e.konten[id] ?? 0));
    fullData.forEach((z, i) => assert.equal(z[id], soll[i], `${z.monat} ${id}`));
  }
});

eigenschaft('Übersicht: Monate ohne jeden Wert ändern nichts, auch nicht Kopfzahl und Zeiträume', ({ konten, eintraege }) => {
  const mit = uebersichtsDaten(eintraege, konten);
  const ohneEintraege = eintraege.filter(verlaesslich);
  const ohne = uebersichtsDaten(ohneEintraege, konten);
  // Ein Konto, das nur in einem ausgeschlossenen Monat vorkommt, bleibt als Spalte ohne Linie (nur Lücken).
  const nurMit = mit.kontoIdsUsed.filter((id) => !ohne.kontoIdsUsed.includes(id));
  for (const z of mit.fullData) for (const id of nurMit) assert.equal(z[id], null, `${z.monat} ${id} muss Lücke sein`);
  const ohneSpalten = (z) => z && Object.fromEntries(Object.entries(z).filter(([schluessel]) => !nurMit.includes(schluessel)));
  assert.deepEqual(mit.fullData.map(ohneSpalten), ohne.fullData);
  const kopfMit = kopfzahlMonate(mit.fullData);
  const kopfOhne = kopfzahlMonate(ohne.fullData);
  assert.deepEqual(ohneSpalten(kopfMit?.last), kopfOhne?.last);
  assert.deepEqual(ohneSpalten(kopfMit?.prev), kopfOhne?.prev);
});

eigenschaft('Übersicht: Reihenfolge der gespeicherten Monate ist egal (nach Sortieren)', ({ konten, eintraege }) => {
  const umgekehrt = [...eintraege].reverse();
  assert.deepEqual(
    uebersichtsDaten(sortByMonat(umgekehrt), konten).fullData,
    uebersichtsDaten(eintraege, konten).fullData,
  );
  const schluessel = sortByMonat(umgekehrt).map((e) => monatSortKey(e.monat));
  assert.deepEqual(schluessel, [...schluessel].sort((a, b) => a - b));
});

eigenschaft('Kopfzahl: letzter und vorletzter Monat mit Werten, Veränderung stimmt', ({ konten, eintraege }) => {
  const { fullData, chartEntries } = uebersichtsDaten(eintraege, konten);
  const kopf = kopfzahlMonate(fullData);
  const mitWerten = eintraege.filter(verlaesslich);
  if (mitWerten.length === 0) return assert.equal(kopf, null);
  const last = mitWerten[mitWerten.length - 1];
  const prev = mitWerten[mitWerten.length - 2] ?? last;
  assert.equal(kopf.last.monat, last.monat);
  assert.equal(kopf.prev.monat, prev.monat);
  const v = vergleichMitVormonat(kopf.last.Gesamt, kopf.prev.Gesamt);
  nahe(v.delta, kopf.last.Gesamt - kopf.prev.Gesamt, 'Veränderung');
  assert.equal(v.isUp, v.delta >= 0);
});

eigenschaft('Zeiträume: 12 Monate und laufendes Jahr sind passende Ausschnitte, Alles ist alles', ({ konten, eintraege }) => {
  const { fullData } = uebersichtsDaten(eintraege, konten);
  const last = fullData[fullData.length - 1];
  if (!last) return;
  assert.deepEqual(zeitraumDaten(fullData, 'MAX', last), fullData);
  const eins = zeitraumDaten(fullData, '1J', last);
  assert.ok(eins.length <= 12 && eins.length <= fullData.length);
  assert.deepEqual(eins, fullData.slice(fullData.length - eins.length));
  const jahr = zeitraumDaten(fullData, 'YTD', last);
  assert.ok(jahr.length >= 1 && jahr.every((z) => z.monat.endsWith(last.monat.slice(-2))));
});

// ---- Vergleich ------------------------------------------------------------------------------------
eigenschaft('Vergleich mit Vormonat: Veränderung, Prozent und Richtung passen zusammen', ({ eintraege }) => {
  eintraege.forEach((e, i) => {
    const a = rund2(kontenSumme(e));
    const b = rund2(depotSumme(eintraege[Math.max(0, i - 1)]));
    const v = vergleichMitVormonat(a, b);
    nahe(v.delta, a - b, 'delta');
    if (b === 0) assert.equal(v.deltaPct, 0);
    else nahe(v.deltaPct, ((a - b) / b) * 100, 'Prozent');
    assert.equal(v.isUp, a - b >= 0);
  });
});

// ---- Depot ----------------------------------------------------------------------------------------
eigenschaft('Depot: Gesamt und Vormonat sind die Depotwerte der letzten beiden Bestandsmonate', ({ positionen, eintraege }) => {
  const k = depotKennzahlen(eintraege, positionen);
  const monate = eintraege.filter(hatBestand);
  if (monate.length === 0) return assert.equal(k, null);
  const last = monate[monate.length - 1];
  const prev = monate[monate.length - 2] ?? last;
  nahe(k.gesamt, depotSumme(last), 'Gesamt');
  nahe(k.prevGesamt, depotSumme(prev), 'Vormonat');
  nahe(k.delta, depotSumme(last) - depotSumme(prev), 'Veränderung');
  nahe(k.gesamt, k.positionenMitAnteil.reduce((s, p) => s + p.wert, 0), 'Gesamt = Summe der Positionen');
});

eigenschaft('Depot: Anteile der Positionen ergeben 100 % (bei Depotwert 0 überall 0)', ({ positionen, eintraege }) => {
  const k = depotKennzahlen(eintraege, positionen);
  if (!k) return;
  const summe = k.positionenMitAnteil.reduce((s, p) => s + p.anteilAmDepot, 0);
  if (k.gesamt === 0) nahe(summe, 0, 'Summe der Anteile bei Depotwert 0');
  else nahe(summe, 100, 'Summe der Anteile');
  for (const p of k.positionenMitAnteil) assert.ok(Number.isFinite(p.anteilAmDepot), `${p.id} Anteil nicht endlich`);
});

eigenschaft('Depot: Kapitaleinsatz je Position = Summe aller erfassten Investitionen (auch unvollständiger Monate)', ({ positionen, eintraege }) => {
  const k = depotKennzahlen(eintraege, positionen);
  if (!k) return;
  for (const p of k.positionenMitInvestition) {
    nahe(p.kumInvestition, eintraege.reduce((s, e) => s + investition(e, p.id), 0), `Einsatz ${p.id}`);
  }
  nahe(k.gesamtInvestition, k.positionenMitInvestition.reduce((s, p) => s + p.kumInvestition, 0), 'Gesamteinsatz');
  nahe(k.gesamtKursgewinn, k.positionenMitInvestition.reduce((s, p) => s + p.kumKursgewinn, 0), 'Gesamtgewinn');
});

eigenschaft('Depot: Rendite = Kursgewinn / Kapitaleinsatz (ohne Einsatz: keine Rendite)', ({ positionen, eintraege }) => {
  const k = depotKennzahlen(eintraege, positionen);
  if (!k) return;
  if (k.gesamtInvestition === 0) assert.equal(k.gesamtRendite, null);
  else nahe(k.gesamtRendite, (k.gesamtKursgewinn / k.gesamtInvestition) * 100, 'Rendite');
  assert.ok(k.investitionAnteilProzent >= 0 && k.investitionAnteilProzent <= 100);
});

eigenschaft('Investitionsverlauf: Kursgewinn = zuletzt bekannter Wert minus Einsatz bis dahin', ({ positionen, eintraege }) => {
  for (const pos of positionen) {
    const verlauf = berechnePositionInvestitionsVerlauf(eintraege, pos.id);
    assert.equal(verlauf.length, eintraege.length);
    let letzterWert = 0;
    let einsatzBisMessung = 0;
    let einsatz = 0;
    eintraege.forEach((e) => {
      einsatz += investition(e, pos.id);
      const w = wertOderNull(e, pos.id);
      if (w !== null) { letzterWert = w; einsatzBisMessung = einsatz; }
    });
    const letzte = verlauf[verlauf.length - 1];
    nahe(letzte.kumInvestition, einsatz, `${pos.id} Einsatz`);
    nahe(letzte.kumKursgewinn, letzterWert - einsatzBisMessung, `${pos.id} Kursgewinn`);
    nahe(letzte.wert, letzterWert, `${pos.id} letzter Wert`);
  }
});

eigenschaft('Depot: Wert jeder Position = Einsatz + Kursgewinn (Investitionen ohne Wert noch abgezogen, O1 entschieden)', ({ positionen, eintraege }) => {
  const k = depotKennzahlen(eintraege, positionen);
  if (!k) return;
  for (const p of k.positionenMitInvestition) {
    // Ohne Anteile und Kurs im letzten Bestandsmonat zählt die Position dort mit 0 (ADR 0023).
    const letzterBestand = eintraege.filter(hatBestand).at(-1);
    if (wertOderNull(letzterBestand, p.id) === null) continue;
    let ausstehend = 0;
    for (let i = eintraege.length - 1; i >= 0 && wertOderNull(eintraege[i], p.id) === null; i--) ausstehend += investition(eintraege[i], p.id);
    nahe(p.kumInvestition + p.kumKursgewinn - ausstehend, p.wert, `${p.id}: Einsatz + Gewinn - ausstehend`);
  }
});

// ---- Konten ---------------------------------------------------------------------------------------
eigenschaft('Konten: Gesamt und Vormonat sind die Kontensummen der letzten beiden Monate mit Konten', ({ eintraege }) => {
  const k = kontenKennzahlen(eintraege);
  const monate = eintraege.filter(hatKonten);
  if (monate.length === 0) return assert.equal(k, null);
  const last = monate[monate.length - 1];
  const prev = monate[monate.length - 2] ?? last;
  nahe(k.gesamt, kontenSumme(last), 'Gesamt');
  nahe(k.prevGesamt, kontenSumme(prev), 'Vormonat');
  nahe(k.delta, kontenSumme(last) - kontenSumme(prev), 'Veränderung');
});

eigenschaft('Bisheriger Kontostand: letzter früherer Eintrag des Kontos, sonst 0', ({ konten, eintraege }) => {
  for (const konto of konten) {
    eintraege.forEach((ziel, i) => {
      const frueher = eintraege.slice(0, i).filter((e) => konto.id in e.konten);
      const soll = frueher.length ? frueher[frueher.length - 1].konten[konto.id] : 0;
      assert.equal(bisherigerKontostand(eintraege, konto.id, ziel.monat), soll, `${konto.id} vor ${ziel.monat}`);
    });
  }
});

test('Anteil am Gesamtvermögen: Teil / Gesamt in Prozent, bei Gesamt 0 gleich 0', () => {
  const zufall = zufallsgenerator(STARTZAHL);
  for (let i = 0; i < FAELLE; i++) {
    const teil = Math.round(zufall() * 1e6) / 100;
    const gesamt = zufall() < 0.1 ? 0 : teil + Math.round(zufall() * 1e6) / 100;
    if (gesamt === 0) assert.equal(anteilAmGesamt(teil, gesamt), 0);
    else nahe(anteilAmGesamt(teil, gesamt), (teil / gesamt) * 100, 'Anteil');
  }
});
