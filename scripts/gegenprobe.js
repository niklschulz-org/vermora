#!/usr/bin/env node
// Gegenprobe (docs/testkonzept.md, T8): Baut absichtlich Fehler in die Rechenregeln ein und prüft, dass
// die Tests jeden davon bemerken. Gearbeitet wird NUR auf einer Kopie in einem temporären Ordner; die
// Dateien im Projekt werden nicht verändert.
//
// Aufruf: npm run gegenprobe  (vor einer größeren Version und nach Änderungen an den Rechenregeln)

import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FEHLER = [
  ['Depotwert zählt nur die Anteile', 'src/lib/berechnungen.ts', 'p.anteile * p.kurs : null', 'p.anteile : null'],
  ['Negative Kontostände zählen nicht', 'src/lib/berechnungen.ts', '(sum, v) => sum + (v || 0), 0)', '(sum, v) => sum + Math.max(v || 0, 0), 0)'],
  ['Unvollständige Monate zählen mit', 'src/lib/berechnungen.ts', 'luckenImDepot(entry.positionen).length > 0;', 'luckenImDepot(entry.positionen).length < 0;'],
  ['Leere Position neben Stand gilt nicht als Lücke', 'src/lib/berechnungen.ts', 'p.kurs == null && hatStand)', 'p.kurs == null && !hatStand)'],
  ['Prozent gegenüber dem falschen Monat', 'src/lib/vergleich.ts', '(delta / vorher) * 100', '(delta / aktuell) * 100'],
  ['Kursgewinn vergisst, die Investition zurückzusetzen', 'src/lib/investition.ts', 'investitionSeitMessung = 0;\n    }', '}'],
  ['Rendite auf den Wert statt auf den Einsatz', 'src/lib/depotKennzahlen.ts', '(gesamtKursgewinn / gesamtInvestition) * 100', '(gesamtKursgewinn / gesamt) * 100'],
  ['Rechner kauft aufgerundete Anteile', 'src/lib/rebalancing.ts', 'Math.floor((idealBuyEuro[i] ?? 0) / p.kurs + EPS)', 'Math.ceil((idealBuyEuro[i] ?? 0) / p.kurs)'],
  ['Komma wird nicht als Dezimalzeichen gelesen', 'src/lib/eingabeHelpers.ts', 'if (!vorKomma.includes(".")) return Number(`${vorKomma}.${nachKomma}`);', 'if (!vorKomma.includes(".")) return Number(`${vorKomma}${nachKomma}`);'],
  ['CSV: Minus am Betrag geht verloren', 'src/lib/csvFormat.ts', 'vorzeichen = -1;', 'vorzeichen = 1;'],
  ['CSV-Stand: Umsätze werden abgezogen', 'src/lib/kontenKennzahlen.ts', 'bisher + saldo', 'bisher - saldo'],
  ['Import verliert die Investitionen', 'src/daten/datenschicht.ts', 'await db.investitionen.bulkPut(zeilen.investitionen);', ''],
];

const projekt = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const kopie = mkdtempSync(path.join(tmpdir(), 'vermora-gegenprobe-'));
// Nur Code und erfundene Testdaten; keine anderen Ordner des Projekts.
for (const teil of ['src', 'tests', 'package.json', 'tsconfig.json', 'vite.config.js', 'index.html']) cpSync(path.join(projekt, teil), path.join(kopie, teil), { recursive: true });
symlinkSync(path.join(projekt, 'node_modules'), path.join(kopie, 'node_modules'));

const testen = () =>
  spawnSync(process.execPath, ['--test', 'tests/**/*.test.js'], {
    cwd: kopie, env: { ...process.env, TZ: 'Europe/Berlin' }, encoding: 'utf8', timeout: 180_000,
  }).status;

let problem = 0;
try {
  if (testen() !== 0) throw new Error('Die Tests sind schon ohne eingebauten Fehler rot.');
  for (const [name, datei, alt, neu] of FEHLER) {
    const pfad = path.join(kopie, datei);
    const original = readFileSync(pfad, 'utf8');
    if (original.split(alt).length !== 2) {
      console.error(`✗ Veraltet: „${name}“ passt nicht mehr zu ${datei}. Gegenprobe anpassen.`);
      problem += 1;
      continue;
    }
    writeFileSync(pfad, original.replace(alt, () => neu));
    const bemerkt = testen() !== 0;
    writeFileSync(pfad, original);
    console.log(`${bemerkt ? '✓ bemerkt' : '✗ NICHT bemerkt'}: ${name}`);
    if (!bemerkt) problem += 1;
  }
} finally {
  rmSync(kopie, { recursive: true, force: true });
}

if (problem) {
  console.error(`\n✗ Gegenprobe nicht bestanden (${problem}).`);
  process.exit(1);
}
console.log(`\n✓ Gegenprobe bestanden: alle ${FEHLER.length} eingebauten Fehler wurden bemerkt.`);
