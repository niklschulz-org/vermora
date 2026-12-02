import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "data");
const DB_PATH = path.join(DATA_DIR, "vermoegen.db");

fs.mkdirSync(DATA_DIR, { recursive: true });

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS konten (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    aktiv INTEGER NOT NULL DEFAULT 1,
    reihenfolge INTEGER NOT NULL DEFAULT 0,
    icon TEXT NOT NULL DEFAULT 'wallet',
    link TEXT NOT NULL DEFAULT '',
    farbe TEXT
  );

  CREATE TABLE IF NOT EXISTS einstellungen (
    schluessel TEXT PRIMARY KEY,
    wert TEXT NOT NULL DEFAULT ''
  );

  CREATE TABLE IF NOT EXISTS positionen (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    kuerzel TEXT,
    aktiv INTEGER NOT NULL DEFAULT 1,
    reihenfolge INTEGER NOT NULL DEFAULT 0,
    icon TEXT NOT NULL DEFAULT 'globe',
    ziel_anteil REAL,
    farbe TEXT
  );

  CREATE TABLE IF NOT EXISTS entries (
    monat TEXT PRIMARY KEY,
    konten_werte TEXT NOT NULL,
    positionen_werte TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`);

// Migration für bereits bestehende Datenbanken (vor Einführung der Icon-Auswahl angelegt).
const kontenSpalten = db.prepare("PRAGMA table_info(konten)").all().map((c) => c.name);
if (!kontenSpalten.includes("icon")) {
  db.exec("ALTER TABLE konten ADD COLUMN icon TEXT NOT NULL DEFAULT 'wallet'");
}
const positionenSpalten = db.prepare("PRAGMA table_info(positionen)").all().map((c) => c.name);
if (!positionenSpalten.includes("icon")) {
  db.exec("ALTER TABLE positionen ADD COLUMN icon TEXT NOT NULL DEFAULT 'globe'");
}
if (!kontenSpalten.includes("link")) {
  db.exec("ALTER TABLE konten ADD COLUMN link TEXT NOT NULL DEFAULT ''");
}
if (!positionenSpalten.includes("ziel_anteil")) {
  db.exec("ALTER TABLE positionen ADD COLUMN ziel_anteil REAL");
}
if (!kontenSpalten.includes("farbe")) {
  db.exec("ALTER TABLE konten ADD COLUMN farbe TEXT");
}
if (!positionenSpalten.includes("farbe")) {
  db.exec("ALTER TABLE positionen ADD COLUMN farbe TEXT");
}

// Migration: Konten/Positionen ohne gültige Farbe im neuen, reduzierten Sechs-Farben-System bekommen
// einen festen Farbwert statt der bisherigen index-basierten Auto-Zuordnung ("keine Index-Farben mehr").
// Alte Werte aus früheren Paletten werden dabei möglichst sinngemäß übernommen (z. B. das frühere
// "acct-blue" → "blau"), da das der explizit vom Nutzer in der Verwaltung gewählten Farbe entspricht.
// Konten ganz ohne vorherige Farbe bekommen die Farbe, die die alte Index-Logik ohnehin schon zeigte
// (Reihenfolge der Konten, die tatsächlich in mindestens einem Eintrag einen Wert haben); nie verwendete
// Konten sowie alle Depot-Positionen ohne übernehmbaren Altwert bekommen den neuen Standard „grau“.
function migriereBestehendeFarben() {
  const NEUE_FARBEN = ["rot", "blau", "gelb", "gruen", "violett", "grau"];
  const GUELTIGE_FARBEN = new Set(NEUE_FARBEN);
  const ALT_FARBEN_MAP = { "acct-red": "rot", "acct-blue": "blau", "acct-yellow": "gelb", "acct-green": "gruen" };

  const alleKonten = db.prepare("SELECT id, farbe FROM konten ORDER BY reihenfolge, name").all();
  const kontenZuMigrieren = alleKonten.filter((k) => !GUELTIGE_FARBEN.has(k.farbe));
  if (kontenZuMigrieren.length > 0) {
    const alleKontenWerte = db.prepare("SELECT konten_werte FROM entries").all().map((r) => JSON.parse(r.konten_werte));
    const kontoIdsUsed = alleKonten.map((k) => k.id).filter((id) => alleKontenWerte.some((werte) => werte[id] !== undefined));
    const updateKontoFarbe = db.prepare("UPDATE konten SET farbe = ? WHERE id = ?");
    kontenZuMigrieren.forEach((k) => {
      if (k.farbe && ALT_FARBEN_MAP[k.farbe]) {
        updateKontoFarbe.run(ALT_FARBEN_MAP[k.farbe], k.id);
        return;
      }
      const index = kontoIdsUsed.indexOf(k.id);
      updateKontoFarbe.run(index === -1 ? "grau" : NEUE_FARBEN[index % NEUE_FARBEN.length], k.id);
    });
  }

  const positionenZuMigrieren = db.prepare("SELECT id, farbe FROM positionen").all().filter((p) => !GUELTIGE_FARBEN.has(p.farbe));
  if (positionenZuMigrieren.length > 0) {
    const updatePositionFarbe = db.prepare("UPDATE positionen SET farbe = ? WHERE id = ?");
    positionenZuMigrieren.forEach((p) => {
      const uebernommen = p.farbe && ALT_FARBEN_MAP[p.farbe];
      updatePositionFarbe.run(uebernommen || "grau", p.id);
    });
  }
}

const kontenCount = db.prepare("SELECT COUNT(*) AS n FROM konten").get().n;
if (kontenCount === 0) {
  const insert = db.prepare(
    "INSERT INTO konten (id, name, aktiv, reihenfolge, icon, link) VALUES (?, ?, ?, ?, ?, ?)"
  );
  insert.run("dkb", "Girokonto (DKB)", 1, 0, "wallet", "");
  insert.run("tagesgeld", "Tagesgeldkonto", 1, 1, "piggy-bank", "");
}

const positionenCount = db.prepare("SELECT COUNT(*) AS n FROM positionen").get().n;
if (positionenCount === 0) {
  const insert = db.prepare(
    "INSERT INTO positionen (id, name, kuerzel, aktiv, reihenfolge, icon, ziel_anteil) VALUES (?, ?, ?, ?, ?, ?, ?)"
  );
  insert.run("world", "MSCI World", "ETF, thesaurierend", 1, 0, "globe", 70);
  insert.run("em", "Emerging Markets", "ETF, thesaurierend", 1, 1, "sparkles", 30);
}

migriereBestehendeFarben();

export default db;
