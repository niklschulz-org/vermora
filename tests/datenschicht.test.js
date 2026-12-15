// Datenschicht im Browser-Speicher (nachgebaut mit fake-indexeddb), nur erfundene Daten.
import 'fake-indexeddb/auto';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VermoraDatenbank } from '../src/daten/datenbank.ts';
import { erstelleDatenschicht } from '../src/daten/datenschicht.ts';
import { monatZuSchluessel, schluesselZuMonat } from '../src/lib/monat.ts';

const BEISPIEL = JSON.parse(readFileSync(new URL('./fixtures/beispieldaten-app.json', import.meta.url), 'utf8'));

let zaehler = 0;
// Jede Probe bekommt eine eigene, leere Datenbank, eine feste Uhr und vorhersagbare IDs.
function neueSchicht() {
  zaehler += 1;
  const db = new VermoraDatenbank(`vermora-test-${zaehler}`);
  let minute = 0;
  let id = 0;
  const uhr = {
    jetzt: () => `2026-12-01T10:${String(minute).padStart(2, '0')}:00.000Z`,
    weiter: () => { minute += 1; },
  };
  const schicht = erstelleDatenschicht(db, { jetzt: uhr.jetzt, neueId: () => `id-${++id}` });
  return { db, schicht, uhr };
}

const GIRO = { id: 'giro', name: 'Girokonto Test', aktiv: true, icon: 'wallet', farbe: 'blau', link: '' };
const TAGESGELD = { id: 'tagesgeld', name: 'Tagesgeld Test', aktiv: true, icon: 'piggy-bank', farbe: 'gelb', link: '' };
const WELT = { id: 'welt', name: 'ETF Welt Test', kuerzel: 'WELT', aktiv: true, icon: 'globe', farbe: 'blau', zielAnteil: 70 };

async function mitGrunddaten(entries = []) {
  const t = neueSchicht();
  await t.schicht.importState({ konten: [GIRO, TAGESGELD], positionen: [WELT], entries, depotLink: '' });
  return t;
}

// ---- Monatsformat

test('Monatsformat: Anzeige und Speicherformat hin und zurück', () => {
  assert.equal(monatZuSchluessel('Jun 26'), '2026-06');
  assert.equal(monatZuSchluessel('Mär 25'), '2025-03');
  assert.equal(monatZuSchluessel('Dez 30'), '2030-12');
  assert.equal(schluesselZuMonat('2026-06'), 'Jun 26');
  assert.equal(schluesselZuMonat('2025-03'), 'Mär 25');
  assert.throws(() => monatZuSchluessel('June 26'), /Ungültiger Monat/);
  assert.throws(() => monatZuSchluessel('Jun 2026'), /Ungültiger Monat/);
  assert.throws(() => schluesselZuMonat('2026-13'), /Ungültiger Monatsschlüssel/);
});

// ---- Einrichtung

test('Erster Start: neutrale Beispiel-Konten und -Positionen, nur ein einziges Mal', async () => {
  const { schicht } = neueSchicht();
  await schicht.richteEin();
  let s = await schicht.getState();
  assert.deepEqual(s.konten.map((k) => k.name), ['Girokonto', 'Tagesgeldkonto']);
  assert.deepEqual(s.positionen.map((p) => [p.name, p.zielAnteil]), [['MSCI World', 70], ['Emerging Markets', 30]]);
  assert.deepEqual(s.entries, []);
  assert.equal(s.updatedAt, null);

  for (const k of s.konten) await schicht.deleteKonto(k.id);
  await schicht.richteEin();
  s = await schicht.getState();
  assert.deepEqual(s.konten, [], 'nach dem Löschen nicht neu angelegt');
});

test('Nach einem Import werden keine Beispieldaten mehr angelegt', async () => {
  const { schicht } = await mitGrunddaten();
  await schicht.richteEin();
  assert.deepEqual((await schicht.getState()).konten.map((k) => k.id), ['giro', 'tagesgeld']);
});

// ---- Konten

test('Konto anlegen: neue ID, Name ohne Leerzeichen am Rand, ans Ende der Reihenfolge', async () => {
  const { schicht } = await mitGrunddaten();
  const neu = await schicht.createKonto('  Depotkonto Test  ', 'landmark');
  assert.deepEqual(neu, { id: 'id-1', name: 'Depotkonto Test', aktiv: true, reihenfolge: 2, icon: 'landmark', link: '', farbe: 'blau' });
  assert.deepEqual((await schicht.getState()).konten.map((k) => k.id), ['giro', 'tagesgeld', 'id-1']);
  const ohneIcon = await schicht.createKonto('Bar Test', 'gibt-es-nicht');
  assert.equal(ohneIcon.icon, 'wallet');
  await assert.rejects(schicht.createKonto('   '), { message: 'Name ist erforderlich.' });
  await assert.rejects(schicht.createKonto(undefined), { message: 'Name ist erforderlich.' });
});

test('Konto ändern: nur gültige Angaben werden übernommen', async () => {
  const { schicht } = await mitGrunddaten();
  let k = await schicht.updateKonto('giro', { name: '  ', aktiv: 'ja', reihenfolge: 1.5 });
  assert.equal(k.name, 'Girokonto Test');
  assert.equal(k.aktiv, true);
  assert.equal(k.reihenfolge, 0);
  k = await schicht.updateKonto('giro', { name: 'Giro Neu', aktiv: false, reihenfolge: 5, icon: 'euro' });
  assert.deepEqual([k.name, k.aktiv, k.reihenfolge, k.icon], ['Giro Neu', false, 5, 'euro']);
  k = await schicht.updateKonto('giro', { link: 'ftp://nicht-erlaubt' });
  assert.equal(k.link, '');
  k = await schicht.updateKonto('giro', { link: ' https://example.com/konto ' });
  assert.equal(k.link, 'https://example.com/konto');
  k = await schicht.updateKonto('giro', { farbe: 'rot' });
  assert.equal(k.farbe, 'rot');
  k = await schicht.updateKonto('giro', { farbe: undefined });
  assert.equal(k.farbe, 'blau', 'farbe ausdrücklich angegeben, aber ungültig: Standardfarbe');
  await assert.rejects(schicht.updateKonto('gibt-es-nicht', { name: 'x' }), { message: 'Konto nicht gefunden.' });
});

test('Konto deaktivieren behält die Werte, Konto löschen entfernt sie – das Depot bleibt', async () => {
  const { schicht } = await mitGrunddaten([
    { monat: 'Jan 26', konten: { giro: 100, tagesgeld: 200 }, positionen: { welt: { anteile: 1, kurs: 10, investition: 10 } } },
    { monat: 'Feb 26', konten: { giro: 150 }, positionen: {} },
  ]);
  await schicht.updateKonto('giro', { aktiv: false });
  assert.equal((await schicht.getState()).entries[0].konten.giro, 100);

  await schicht.deleteKonto('giro');
  const s = await schicht.getState();
  assert.deepEqual(s.konten.map((k) => k.id), ['tagesgeld']);
  assert.deepEqual(s.entries.map((e) => e.monat), ['Jan 26'], 'Feb 26 hatte nur Werte des gelöschten Kontos');
  assert.deepEqual(s.entries[0].konten, { tagesgeld: 200 });
  assert.deepEqual(s.entries[0].positionen, { welt: { anteile: 1, kurs: 10, investition: 10 } });
  await assert.rejects(schicht.deleteKonto('giro'), { message: 'Konto nicht gefunden.' });
});

test('Löschen setzt Löschmarken statt Zeilen zu entfernen', async () => {
  const { db, schicht, uhr } = await mitGrunddaten([{ monat: 'Jan 26', konten: { giro: 100 }, positionen: {} }]);
  uhr.weiter();
  await schicht.deleteKonto('giro');
  const konto = await db.konten.get('giro');
  const stand = await db.kontostaende.get('2026-01|giro');
  assert.equal(konto.deletedAt, '2026-12-01T10:01:00.000Z');
  assert.equal(stand.deletedAt, '2026-12-01T10:01:00.000Z');
  assert.equal(stand.betrag, 100);
});

// ---- Positionen

test('Position anlegen, ändern (Zielanteil begrenzt auf 0–100) und löschen', async () => {
  const { schicht } = await mitGrunddaten([
    { monat: 'Jan 26', konten: { giro: 100 }, positionen: { welt: { anteile: 1, kurs: 10, investition: 10 } } },
  ]);
  const p = await schicht.createPosition(' Anleihen Test ', 'landmark');
  assert.deepEqual(p, { id: 'id-1', name: 'Anleihen Test', kuerzel: '', aktiv: true, reihenfolge: 1, icon: 'landmark', zielAnteil: null, farbe: 'blau' });
  assert.equal((await schicht.updatePosition('id-1', { zielAnteil: 150 })).zielAnteil, 100);
  assert.equal((await schicht.updatePosition('id-1', { zielAnteil: -5 })).zielAnteil, 0);
  assert.equal((await schicht.updatePosition('id-1', { zielAnteil: '25' })).zielAnteil, 25);
  assert.equal((await schicht.updatePosition('id-1', { zielAnteil: '' })).zielAnteil, null);
  assert.equal((await schicht.updatePosition('id-1', { zielAnteil: 'abc' })).zielAnteil, null);
  assert.equal((await schicht.updatePosition('id-1', { kuerzel: ' ANL ' })).kuerzel, 'ANL');
  assert.equal((await schicht.updatePosition('id-1', { name: 'x' })).zielAnteil, null, 'ohne Angabe bleibt der Zielanteil');

  await schicht.deletePosition('welt');
  const s = await schicht.getState();
  assert.deepEqual(s.positionen.map((x) => x.id), ['id-1']);
  assert.deepEqual(s.entries[0].positionen, {});
  assert.deepEqual(s.entries[0].konten, { giro: 100 }, 'Konten bleiben unberührt');
  await assert.rejects(schicht.updatePosition('welt', {}), { message: 'Position nicht gefunden.' });
});

// ---- Monate

test('Monat anlegen: kein Wert (null), 0 und nicht erfasst bleiben unterscheidbar', async () => {
  const { schicht } = await mitGrunddaten();
  await schicht.createEntry({ monat: 'Mär 26', konten: { giro: 0, tagesgeld: null }, positionen: {} });
  const e = (await schicht.getState()).entries[0];
  assert.deepEqual(e.konten, { giro: 0, tagesgeld: null });
  assert.ok(!('altkonto' in e.konten));
  await assert.rejects(schicht.createEntry({ monat: 'Mär 26', konten: {}, positionen: {} }), {
    message: 'Für Mär 26 existiert bereits ein Eintrag.',
  });
  await assert.rejects(schicht.createEntry({ konten: {} }), { message: 'Monat ist erforderlich.' });
  await assert.rejects(schicht.createEntry({ monat: 'März 26', konten: {} }), /Ungültiger Monat/);
});

test('Bestand und Investition werden getrennt gespeichert und wieder zusammengesetzt', async () => {
  const { db, schicht } = await mitGrunddaten();
  // Mit Stand im Depot braucht jede Position Anteile und Kurs (ADR 0016); ohne Stand sind Positionen
  // nur mit Investition oder ganz leer erlaubt. Deshalb zwei Monate.
  await schicht.createEntry({
    monat: 'Apr 26',
    konten: {},
    positionen: {
      welt: { anteile: 5, kurs: 20, investition: 100 },
      nurBestand: { anteile: 3, kurs: 7 },
    },
  });
  await schicht.createEntry({
    monat: 'Mai 26',
    konten: {},
    positionen: {
      nurInvestition: { anteile: null, kurs: null, investition: 50 },
      investitionNull: { anteile: null, kurs: null, investition: 0 },
      leer: { anteile: null, kurs: null },
    },
  });
  const [apr, mai] = (await schicht.getState()).entries;
  assert.deepEqual(apr.positionen, {
    welt: { anteile: 5, kurs: 20, investition: 100 },
    nurBestand: { anteile: 3, kurs: 7 },
  });
  assert.deepEqual(mai.positionen, {
    nurInvestition: { anteile: null, kurs: null, investition: 50 },
    investitionNull: { anteile: null, kurs: null, investition: 0 },
  });
  assert.equal(await db.depotstaende.count(), 2);
  assert.equal(await db.investitionen.count(), 3);
});

test('Ungültige Zahlen werden wie früher beim Speichern als JSON zu null', async () => {
  const { schicht } = await mitGrunddaten();
  await schicht.createEntry({ monat: 'Mai 26', konten: { giro: NaN, tagesgeld: Infinity }, positionen: { welt: { anteile: NaN, kurs: Infinity } } });
  const e = (await schicht.getState()).entries[0];
  assert.deepEqual(e.konten, { giro: null, tagesgeld: null });
  assert.deepEqual(e.positionen, {});
  // Eine ungültige Zahl neben einer gültigen lässt eine Lücke: nicht speichern (siehe unvollstaendigerMonat.test.js).
  await assert.rejects(
    schicht.createEntry({ monat: 'Jun 26', konten: {}, positionen: { welt: { anteile: NaN, kurs: 10 } } }),
    /Anteile und Kurs zusammen/,
  );
});

test('Monat ändern ersetzt alle Werte; Konten-Tab löschen lässt das Depot stehen', async () => {
  const { schicht, uhr } = await mitGrunddaten([
    { monat: 'Jan 26', konten: { giro: 100, tagesgeld: 200 }, positionen: { welt: { anteile: 1, kurs: 10 } }, updatedAt: '2026-01-31T12:00:00.000Z' },
  ]);
  uhr.weiter();
  const geaendert = await schicht.updateEntry('Jan 26', { konten: { giro: 110 }, positionen: { welt: { anteile: 1, kurs: 10 } } });
  assert.deepEqual(geaendert.konten, { giro: 110 });
  assert.equal(geaendert.updatedAt, '2026-12-01T10:01:00.000Z');

  // So löscht der Konten-Tab heute: alle Kontowerte leeren, Depot unverändert zurückschreiben.
  await schicht.updateEntry('Jan 26', { konten: {}, positionen: { welt: { anteile: 1, kurs: 10 } } });
  const e = (await schicht.getState()).entries[0];
  assert.deepEqual(e.konten, {});
  assert.deepEqual(e.positionen, { welt: { anteile: 1, kurs: 10 } });
  await assert.rejects(schicht.updateEntry('Feb 26', { konten: {} }), { message: 'Eintrag nicht gefunden.' });
});

test('Monat löschen entfernt alle Werte des Monats', async () => {
  const { schicht } = await mitGrunddaten([
    { monat: 'Jan 26', konten: { giro: 100 }, positionen: { welt: { anteile: 1, kurs: 10, investition: 5 } } },
    { monat: 'Feb 26', konten: { giro: 120 }, positionen: {} },
  ]);
  await schicht.deleteEntry('Jan 26');
  assert.deepEqual((await schicht.getState()).entries.map((e) => e.monat), ['Feb 26']);
  await assert.rejects(schicht.deleteEntry('Jan 26'), { message: 'Eintrag nicht gefunden.' });
  await schicht.createEntry({ monat: 'Jan 26', konten: { giro: 1 }, positionen: {} });
  assert.deepEqual((await schicht.getState()).entries.map((e) => e.monat), ['Jan 26', 'Feb 26'], 'neu anlegen geht wieder');
});

// ---- Gesamtstand

test('Gesamtstand: Monate chronologisch, Konten nach Reihenfolge, neuester Änderungszeitpunkt', async () => {
  const { schicht } = await mitGrunddaten([
    { monat: 'Feb 26', konten: { giro: 2 }, positionen: {}, updatedAt: '2026-03-01T08:00:00.000Z' },
    { monat: 'Dez 25', konten: { giro: 1 }, positionen: {}, updatedAt: '2026-01-02T08:00:00.000Z' },
    { monat: 'Jan 26', konten: { tagesgeld: 3, giro: 4 }, positionen: {}, updatedAt: '2026-02-01T08:00:00.000Z' },
  ]);
  await schicht.updateKonto('tagesgeld', { reihenfolge: -1 });
  const s = await schicht.getState();
  assert.deepEqual(s.entries.map((e) => e.monat), ['Dez 25', 'Jan 26', 'Feb 26']);
  assert.deepEqual(s.konten.map((k) => k.id), ['tagesgeld', 'giro']);
  assert.deepEqual(Object.keys(s.entries[1].konten), ['tagesgeld', 'giro'], 'Werte in der Reihenfolge der Konten');
  assert.equal(s.updatedAt, '2026-03-01T08:00:00.000Z');
});

test('Depot-Link: nur http(s)-Adressen', async () => {
  const { schicht } = await mitGrunddaten();
  assert.deepEqual(await schicht.updateDepotLink(' https://example.com/depot '), { depotLink: 'https://example.com/depot' });
  assert.deepEqual(await schicht.updateDepotLink('javascript:alert(1)'), { depotLink: '' });
  assert.equal((await schicht.getState()).depotLink, '');
});

test('Depot-Farbe: Standard Grün, wählbar, Unbekanntes fällt auf Grün zurück', async () => {
  const { schicht } = await mitGrunddaten();
  assert.equal((await schicht.getState()).depotFarbe, 'gruen');
  assert.deepEqual(await schicht.updateDepotFarbe('violett'), { depotFarbe: 'violett' });
  assert.equal((await schicht.getState()).depotFarbe, 'violett');
  assert.deepEqual(await schicht.updateDepotFarbe('pink'), { depotFarbe: 'gruen' });
});

test('Depot-Farbe steht in der Sicherung; ältere Sicherungen ohne Farbe ergeben Grün', async () => {
  const { schicht } = await mitGrunddaten();
  await schicht.updateDepotFarbe('rot');
  const sicherung = await schicht.getState();
  await schicht.updateDepotFarbe('gelb');
  assert.equal((await schicht.importState(sicherung)).depotFarbe, 'rot');
  assert.equal((await schicht.importState({ konten: [GIRO], positionen: [], entries: [] })).depotFarbe, 'gruen');
});

test('Jede Änderung merkt sich den Zeitpunkt, auch Löschen und Einstellungen', async () => {
  const { schicht, uhr } = neueSchicht();
  assert.equal(await schicht.letzteAenderung(), null);
  await schicht.importState({ konten: [GIRO], positionen: [], entries: [] });
  uhr.weiter();
  await schicht.updateDepotLink('https://example.com/depot');
  assert.equal(await schicht.letzteAenderung(), '2026-12-01T10:01:00.000Z');
  uhr.weiter();
  await schicht.deleteKonto('giro');
  assert.equal(await schicht.letzteAenderung(), '2026-12-01T10:02:00.000Z');
});

test('Import merkt sich den Stand der Sicherung als letzte Änderung, sonst den Importzeitpunkt', async () => {
  const { schicht } = neueSchicht();
  await schicht.importState({ konten: [GIRO], positionen: [], entries: [] }, '2026-11-30T08:00:00.000Z');
  assert.equal(await schicht.letzteAenderung(), '2026-11-30T08:00:00.000Z');
  await schicht.importState({ konten: [GIRO], positionen: [], entries: [] });
  assert.equal(await schicht.letzteAenderung(), '2026-12-01T10:00:00.000Z');
});

// ---- Sicherung im bisherigen Format

test('Import der Beispieldaten: alles kommt unverändert wieder heraus', async () => {
  const { schicht } = neueSchicht();
  const s = await schicht.importState(BEISPIEL);
  assert.deepEqual(s.entries, BEISPIEL.entries);
  assert.deepEqual(
    s.konten,
    BEISPIEL.konten.map((k, i) => ({ ...k, reihenfolge: i })),
  );
  assert.deepEqual(
    s.positionen,
    BEISPIEL.positionen.map((p, i) => ({ ...p, reihenfolge: i })),
  );
  assert.equal(s.depotLink, BEISPIEL.depotLink);
  assert.equal(s.updatedAt, BEISPIEL.entries.map((e) => e.updatedAt).sort().at(-1));
});

test('Import ersetzt alle bisherigen Daten', async () => {
  const { schicht } = await mitGrunddaten([{ monat: 'Jan 20', konten: { giro: 1 }, positionen: {} }]);
  await schicht.createKonto('Wird ersetzt Test');
  const s = await schicht.importState({ konten: [TAGESGELD], positionen: [], entries: [], depotLink: 'https://example.com/x' });
  assert.deepEqual(s.konten.map((k) => k.id), ['tagesgeld']);
  assert.deepEqual(s.positionen, []);
  assert.deepEqual(s.entries, []);
  assert.equal(s.depotLink, 'https://example.com/x');
});

test('Ungültige Sicherung: Fehler, und die bisherigen Daten bleiben vollständig erhalten', async () => {
  const { schicht } = await mitGrunddaten([{ monat: 'Jan 26', konten: { giro: 100 }, positionen: {} }]);
  const vorher = await schicht.getState();
  await assert.rejects(schicht.importState({ konten: [] }), { message: 'Ungültiges Backup-Format.' });
  await assert.rejects(schicht.importState(null), { message: 'Ungültiges Backup-Format.' });
  await assert.rejects(
    schicht.importState({ konten: [GIRO], positionen: [], entries: [{ monat: 'Jan 26', konten: {} }, { monat: 'Kaputt', konten: {} }] }),
    /Ungültiger Monat/,
  );
  await assert.rejects(
    schicht.importState({ konten: [GIRO], positionen: [], entries: [{ monat: 'Jan 26' }, { monat: 'Jan 26' }] }),
    /Monat doppelt/,
  );
  assert.deepEqual(await schicht.getState(), vorher);
});

test('Gesamtstand ist zugleich der Export im bisherigen Format und lässt sich wieder einlesen', async () => {
  const a = neueSchicht();
  const export1 = await a.schicht.importState(BEISPIEL);
  const b = neueSchicht();
  const export2 = await b.schicht.importState(JSON.parse(JSON.stringify(export1)));
  assert.deepEqual(export2, export1);
});

// ---- CSV-Format je Konto

const CSV_FORMAT = { spalteDatum: 'Buchungstag', spalteBetrag: 'Umsatz', trenner: ';', datumsfolge: 'TMJ', dezimal: ',' };

test('CSV-Format je Konto: speichern, behalten, zurücksetzen', async () => {
  const { schicht } = await mitGrunddaten();
  await schicht.updateKonto('giro', { csvFormat: CSV_FORMAT });
  await schicht.updateKonto('giro', { name: 'Giro neu Test' });
  let [giro, tagesgeld] = (await schicht.getState()).konten;
  assert.deepEqual(giro.csvFormat, CSV_FORMAT);
  assert.equal('csvFormat' in tagesgeld, false);

  await schicht.updateKonto('giro', { csvFormat: null });
  [giro] = (await schicht.getState()).konten;
  assert.equal('csvFormat' in giro, false);
});

test('CSV-Format steht in der Sicherung und kommt beim Import zurück; Unbrauchbares nicht', async () => {
  const { schicht } = await mitGrunddaten();
  await schicht.updateKonto('giro', { csvFormat: CSV_FORMAT });
  const stand = await schicht.getState();
  const ziel = neueSchicht();
  const s = await ziel.schicht.importState({ ...stand, konten: [stand.konten[0], { ...stand.konten[1], csvFormat: { trenner: '|' } }] });
  assert.deepEqual(s.konten[0].csvFormat, CSV_FORMAT);
  assert.equal('csvFormat' in s.konten[1], false);
});
