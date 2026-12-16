#!/usr/bin/env node
// Prüfskript gegen Datenlecks und private Angaben (s. CLAUDE.md), für die Doku-Verweise und dafür,
// dass keine Rechenfunktion ohne Test bleibt.
//
// Geprüft werden nur Dateien, die Git übernehmen würde (versioniert oder neu,
// nicht ignoriert). Verbotene Dateien werden allein am NAMEN erkannt und nie
// geöffnet – echte Vermögensdaten dürfen auch von diesem Skript nicht gelesen
// werden. Inhalte werden nur bei Textdateien des Repos durchsucht.
//
// Aufruf: npm run check  (läuft zusätzlich automatisch vor jedem Commit)

import { execFileSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const fehler = [];
const melde = (datei, text) => fehler.push(`${datei}: ${text}`);

const dateien = execFileSync(
  'git',
  ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
  { encoding: 'utf8' },
)
  .split('\0')
  .filter(Boolean)
  .filter((d) => existsSync(d));

// 1. Verbotene Dateien – nur am Namen erkannt, nicht geöffnet
const VERBOTENE_NAMEN = [
  [/(^|\/)data\//, 'Datenordner'],
  [/\.(db|sqlite3?)(-wal|-shm|-journal)?$/i, 'Datenbankdatei'],
  [/(backup|export|import)[^/]*\.json$/i, 'Backup-, Export- oder Importdatei'],
  [/(^|\/)(vermoegen|vermora)[^/]*\.json$/i, 'mögliche Datendatei'],
  [/(^|\/)\.env(\.|$)/, 'Umgebungsdatei mit möglichen Geheimnissen'],
];
const geschuetzt = new Set();
for (const datei of dateien) {
  for (const [muster, art] of VERBOTENE_NAMEN) {
    if (muster.test(datei)) {
      melde(datei, `${art} darf nicht ins Repo`);
      geschuetzt.add(datei);
      break;
    }
  }
}

// 2. Private Angaben im Text
const TEXT_ENDUNGEN = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.json', '.md', '.html',
  '.css', '.yml', '.yaml', '.txt', '.svg', '.sh', '',
]);
const ERLAUBTE_MAILS = [
  /@users\.noreply\.github\.com$/i,
  /@example\.(com|org|net)$/i,
  /^noreply@anthropic\.com$/i,
];
const INHALTS_REGELN = [
  [/\/Users\/[A-Za-z0-9._-]+/g, 'lokaler Pfad mit Benutzernamen'],
  [/\/home\/[A-Za-z0-9._-]+\//g, 'lokaler Pfad mit Benutzernamen'],
  [/(?<![A-Za-z0-9])[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,3})?(?![A-Za-z0-9])/g, 'IBAN-ähnliche Nummer'],
  [/\b[a-z0-9-]+\.[a-z0-9-]+\.ts\.net\b/gi, 'Tailscale-Adresse'],
  [/\b100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b/g, 'Tailscale-IP-Adresse'],
];
const MAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

for (const datei of dateien) {
  if (geschuetzt.has(datei)) continue;
  if (!TEXT_ENDUNGEN.has(path.extname(datei).toLowerCase())) continue;
  // Die Paketliste enthält nur Paketnamen und Prüfsummen; die IBAN-Regel würde
  // dort zufällig anschlagen. Pfade und Mail-Adressen werden trotzdem geprüft.
  const istLock = datei.endsWith('package-lock.json');
  const zeilen = readFileSync(datei, 'utf8').split('\n');
  zeilen.forEach((zeile, i) => {
    const ort = `${datei}:${i + 1}`;
    for (const [muster, art] of INHALTS_REGELN) {
      if (istLock && art === 'IBAN-ähnliche Nummer') continue;
      if (zeile.match(muster)) melde(ort, art);
    }
    for (const mail of zeile.match(MAIL) ?? []) {
      if (/\.(png|jpe?g|svg|webp|gif)$/i.test(mail)) continue; // z. B. icon@2x.png
      if (!ERLAUBTE_MAILS.some((m) => m.test(mail))) melde(ort, 'E-Mail-Adresse');
    }
  });
}

// 3. Doku: Verweise und Statuszeilen der Entscheidungsnotizen
for (const datei of dateien.filter((d) => d.endsWith('.md'))) {
  const text = readFileSync(datei, 'utf8');
  for (const [, ziel] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:|#)/.test(ziel)) continue;
    const pfad = path.normalize(path.join(path.dirname(datei), decodeURI(ziel.split('#')[0])));
    if (!existsSync(pfad)) melde(datei, `Verweis ins Leere: ${ziel}`);
  }
  if (/^docs\/decisions\/\d{4}-/.test(datei)) {
    const zeilen = text.split('\n');
    const status = zeilen.find((z) => z.trim()) === zeilen[0] ? zeilen.slice(1).find((z) => z.trim()) : '';
    if (!/^\*\*Status:\*\* (Gültig|Überholt durch ADR \d{4}|Teilweise überholt durch ADR \d{4})/.test(status ?? '')) {
      melde(datei, 'Statuszeile fehlt oder ist ungültig');
    }
  }
}

// 4. Jede exportierte Funktion in src/lib braucht einen Test (docs/testkonzept.md, T7). Geprüft wird,
// ob ihr Name in einer Datei unter tests/ vorkommt. Die Mindestabdeckung prüft `npm test`.
const testText = dateien.filter((d) => /^tests\/.*\.js$/.test(d)).map((d) => readFileSync(d, 'utf8')).join('\n');
const EXPORTIERTE_FUNKTION =
  /^export (?:async )?function ([A-Za-z0-9_]+)|^export const ([A-Za-z0-9_]+)\s*(?::[^=]+)?=\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z0-9_]+)\s*(?::[^=]*?)?=>/gm;
for (const datei of dateien.filter((d) => /^src\/lib\/.*\.ts$/.test(d))) {
  for (const treffer of readFileSync(datei, 'utf8').matchAll(EXPORTIERTE_FUNKTION)) {
    const name = treffer[1] ?? treffer[2];
    if (!new RegExp(`\\b${name}\\b`).test(testText)) melde(datei, `Funktion ohne Test: ${name}`);
  }
}

if (fehler.length) {
  console.error(`\n✗ Prüfung fehlgeschlagen (${fehler.length}):\n`);
  for (const f of fehler) console.error(`  - ${f}`);
  console.error('\nNichts davon darf ins Repo. Siehe CLAUDE.md.\n');
  process.exit(1);
}
console.log(`✓ Prüfung bestanden (${dateien.length} Dateien).`);
