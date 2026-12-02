import { Router } from "express";
import db from "./db.js";
import { sortByMonat } from "../shared/monat.ts";
import { normalizeKontoIcon, DEFAULT_KONTO_ICON } from "../shared/kontoIconKeys.ts";
import { normalizePositionIcon, DEFAULT_POSITION_ICON } from "../shared/positionIconKeys.ts";
import { normalizeFarbe } from "../shared/farbKeys.ts";

const router = Router();

function slugify(name, existingIds) {
  const base = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "konto";
  let id = base;
  let n = 2;
  while (existingIds.has(id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  return id;
}

function bereinigeLink(link) {
  if (typeof link !== "string") return "";
  const trimmed = link.trim();
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return "";
  return trimmed;
}

function rowToKonto(row) {
  return {
    id: row.id,
    name: row.name,
    aktiv: !!row.aktiv,
    reihenfolge: row.reihenfolge,
    icon: normalizeKontoIcon(row.icon),
    link: row.link || "",
    farbe: normalizeFarbe(row.farbe),
  };
}

function normalizeZielAnteil(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (Number.isNaN(n)) return null;
  return Math.min(100, Math.max(0, n));
}

function rowToPosition(row) {
  return {
    id: row.id,
    name: row.name,
    kuerzel: row.kuerzel || "",
    aktiv: !!row.aktiv,
    reihenfolge: row.reihenfolge,
    icon: normalizePositionIcon(row.icon),
    zielAnteil: row.ziel_anteil === null || row.ziel_anteil === undefined ? null : row.ziel_anteil,
    farbe: normalizeFarbe(row.farbe),
  };
}

function rowToEntry(row) {
  return {
    monat: row.monat,
    konten: JSON.parse(row.konten_werte),
    positionen: JSON.parse(row.positionen_werte),
    updatedAt: row.updated_at,
  };
}

function getDepotLink() {
  const row = db.prepare("SELECT wert FROM einstellungen WHERE schluessel = 'depot_link'").get();
  return row ? row.wert : "";
}

function setDepotLink(link) {
  db.prepare(
    "INSERT INTO einstellungen (schluessel, wert) VALUES ('depot_link', ?) ON CONFLICT(schluessel) DO UPDATE SET wert = excluded.wert"
  ).run(bereinigeLink(link));
}

function getFullState() {
  const konten = db.prepare("SELECT * FROM konten ORDER BY reihenfolge, name").all().map(rowToKonto);
  const positionen = db.prepare("SELECT * FROM positionen ORDER BY reihenfolge, name").all().map(rowToPosition);
  const entryRows = db.prepare("SELECT * FROM entries").all();
  const entries = sortByMonat(entryRows.map(rowToEntry));
  const updatedAt = entryRows.reduce((max, r) => (r.updated_at > max ? r.updated_at : max), "") || null;
  return { konten, positionen, entries, updatedAt, depotLink: getDepotLink() };
}

router.get("/state", (req, res) => {
  res.json(getFullState());
});

// ---- Konten ----

router.post("/konten", (req, res) => {
  const { name, icon, link, farbe } = req.body;
  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Name ist erforderlich." });
  }
  const existingIds = new Set(db.prepare("SELECT id FROM konten").all().map((r) => r.id));
  const id = slugify(name, existingIds);
  const maxOrder = db.prepare("SELECT MAX(reihenfolge) AS m FROM konten").get().m ?? -1;
  db.prepare("INSERT INTO konten (id, name, aktiv, reihenfolge, icon, link, farbe) VALUES (?, ?, 1, ?, ?, ?, ?)").run(
    id,
    name.trim(),
    maxOrder + 1,
    normalizeKontoIcon(icon || DEFAULT_KONTO_ICON),
    bereinigeLink(link),
    normalizeFarbe(farbe)
  );
  res.status(201).json(rowToKonto(db.prepare("SELECT * FROM konten WHERE id = ?").get(id)));
});

router.patch("/konten/:id", (req, res) => {
  const { id } = req.params;
  const existing = db.prepare("SELECT * FROM konten WHERE id = ?").get(id);
  if (!existing) return res.status(404).json({ error: "Konto nicht gefunden." });
  const name = typeof req.body.name === "string" && req.body.name.trim() ? req.body.name.trim() : existing.name;
  const aktiv = typeof req.body.aktiv === "boolean" ? (req.body.aktiv ? 1 : 0) : existing.aktiv;
  const icon = typeof req.body.icon === "string" ? normalizeKontoIcon(req.body.icon) : existing.icon;
  const link = typeof req.body.link === "string" ? bereinigeLink(req.body.link) : existing.link;
  const farbe = "farbe" in req.body ? normalizeFarbe(req.body.farbe) : existing.farbe;
  const reihenfolge = Number.isInteger(req.body.reihenfolge) ? req.body.reihenfolge : existing.reihenfolge;
  db.prepare("UPDATE konten SET name = ?, aktiv = ?, icon = ?, link = ?, farbe = ?, reihenfolge = ? WHERE id = ?").run(name, aktiv, icon, link, farbe, reihenfolge, id);
  res.json(rowToKonto(db.prepare("SELECT * FROM konten WHERE id = ?").get(id)));
});

router.delete("/konten/:id", (req, res) => {
  const { id } = req.params;
  const existing = db.prepare("SELECT * FROM konten WHERE id = ?").get(id);
  if (!existing) return res.status(404).json({ error: "Konto nicht gefunden." });
  const loeschen = db.transaction(() => {
    const entryRows = db.prepare("SELECT monat, konten_werte FROM entries").all();
    const updateEntry = db.prepare("UPDATE entries SET konten_werte = ? WHERE monat = ?");
    for (const row of entryRows) {
      const werte = JSON.parse(row.konten_werte);
      if (id in werte) {
        delete werte[id];
        updateEntry.run(JSON.stringify(werte), row.monat);
      }
    }
    db.prepare("DELETE FROM konten WHERE id = ?").run(id);
  });
  loeschen();
  res.status(204).end();
});

// ---- Einstellungen (Depot-Link) ----

router.patch("/depot-link", (req, res) => {
  setDepotLink(req.body.link);
  res.json({ depotLink: getDepotLink() });
});

// ---- Positionen ----

router.post("/positionen", (req, res) => {
  const { name, kuerzel, icon, zielAnteil, farbe } = req.body;
  if (!name || typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ error: "Name ist erforderlich." });
  }
  const existingIds = new Set(db.prepare("SELECT id FROM positionen").all().map((r) => r.id));
  const id = slugify(name, existingIds);
  const maxOrder = db.prepare("SELECT MAX(reihenfolge) AS m FROM positionen").get().m ?? -1;
  db.prepare("INSERT INTO positionen (id, name, kuerzel, aktiv, reihenfolge, icon, ziel_anteil, farbe) VALUES (?, ?, ?, 1, ?, ?, ?, ?)").run(
    id,
    name.trim(),
    kuerzel ? String(kuerzel).trim() : "",
    maxOrder + 1,
    normalizePositionIcon(icon || DEFAULT_POSITION_ICON),
    normalizeZielAnteil(zielAnteil),
    normalizeFarbe(farbe)
  );
  res.status(201).json(rowToPosition(db.prepare("SELECT * FROM positionen WHERE id = ?").get(id)));
});

router.patch("/positionen/:id", (req, res) => {
  const { id } = req.params;
  const existing = db.prepare("SELECT * FROM positionen WHERE id = ?").get(id);
  if (!existing) return res.status(404).json({ error: "Position nicht gefunden." });
  const name = typeof req.body.name === "string" && req.body.name.trim() ? req.body.name.trim() : existing.name;
  const kuerzel = typeof req.body.kuerzel === "string" ? req.body.kuerzel.trim() : existing.kuerzel;
  const aktiv = typeof req.body.aktiv === "boolean" ? (req.body.aktiv ? 1 : 0) : existing.aktiv;
  const icon = typeof req.body.icon === "string" ? normalizePositionIcon(req.body.icon) : existing.icon;
  const zielAnteil = "zielAnteil" in req.body ? normalizeZielAnteil(req.body.zielAnteil) : existing.ziel_anteil;
  const farbe = "farbe" in req.body ? normalizeFarbe(req.body.farbe) : existing.farbe;
  const reihenfolge = Number.isInteger(req.body.reihenfolge) ? req.body.reihenfolge : existing.reihenfolge;
  db.prepare("UPDATE positionen SET name = ?, kuerzel = ?, aktiv = ?, icon = ?, ziel_anteil = ?, farbe = ?, reihenfolge = ? WHERE id = ?").run(name, kuerzel, aktiv, icon, zielAnteil, farbe, reihenfolge, id);
  res.json(rowToPosition(db.prepare("SELECT * FROM positionen WHERE id = ?").get(id)));
});

router.delete("/positionen/:id", (req, res) => {
  const { id } = req.params;
  const existing = db.prepare("SELECT * FROM positionen WHERE id = ?").get(id);
  if (!existing) return res.status(404).json({ error: "Position nicht gefunden." });
  const loeschen = db.transaction(() => {
    const entryRows = db.prepare("SELECT monat, positionen_werte FROM entries").all();
    const updateEntry = db.prepare("UPDATE entries SET positionen_werte = ? WHERE monat = ?");
    for (const row of entryRows) {
      const werte = JSON.parse(row.positionen_werte);
      if (id in werte) {
        delete werte[id];
        updateEntry.run(JSON.stringify(werte), row.monat);
      }
    }
    db.prepare("DELETE FROM positionen WHERE id = ?").run(id);
  });
  loeschen();
  res.status(204).end();
});

// ---- Entries ----

router.post("/entries", (req, res) => {
  const { monat, konten, positionen } = req.body;
  if (!monat || typeof monat !== "string") {
    return res.status(400).json({ error: "Monat ist erforderlich." });
  }
  const existing = db.prepare("SELECT monat FROM entries WHERE monat = ?").get(monat);
  if (existing) {
    return res.status(409).json({ error: `Für ${monat} existiert bereits ein Eintrag.` });
  }
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO entries (monat, konten_werte, positionen_werte, updated_at) VALUES (?, ?, ?, ?)"
  ).run(monat, JSON.stringify(konten || {}), JSON.stringify(positionen || {}), now);
  res.status(201).json(rowToEntry(db.prepare("SELECT * FROM entries WHERE monat = ?").get(monat)));
});

router.put("/entries/:monat", (req, res) => {
  const { monat } = req.params;
  const existing = db.prepare("SELECT * FROM entries WHERE monat = ?").get(monat);
  if (!existing) return res.status(404).json({ error: "Eintrag nicht gefunden." });
  const { konten, positionen } = req.body;
  const now = new Date().toISOString();
  db.prepare("UPDATE entries SET konten_werte = ?, positionen_werte = ?, updated_at = ? WHERE monat = ?").run(
    JSON.stringify(konten || {}),
    JSON.stringify(positionen || {}),
    now,
    monat
  );
  res.json(rowToEntry(db.prepare("SELECT * FROM entries WHERE monat = ?").get(monat)));
});

router.delete("/entries/:monat", (req, res) => {
  const { monat } = req.params;
  const result = db.prepare("DELETE FROM entries WHERE monat = ?").run(monat);
  if (result.changes === 0) return res.status(404).json({ error: "Eintrag nicht gefunden." });
  res.status(204).end();
});

// ---- Export / Import ----

router.get("/export", (req, res) => {
  const state = getFullState();
  const date = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Disposition", `attachment; filename="vermoegen-backup-${date}.json"`);
  res.json(state);
});

router.post("/import", (req, res) => {
  const { konten, positionen, entries, depotLink } = req.body;
  if (!Array.isArray(konten) || !Array.isArray(positionen) || !Array.isArray(entries)) {
    return res.status(400).json({ error: "Ungültiges Backup-Format." });
  }
  const importAll = db.transaction(() => {
    db.prepare("DELETE FROM entries").run();
    db.prepare("DELETE FROM konten").run();
    db.prepare("DELETE FROM positionen").run();
    setDepotLink(depotLink || "");

    const insertKonto = db.prepare("INSERT INTO konten (id, name, aktiv, reihenfolge, icon, link, farbe) VALUES (?, ?, ?, ?, ?, ?, ?)");
    konten.forEach((k, i) => insertKonto.run(k.id, k.name, k.aktiv ? 1 : 0, i, normalizeKontoIcon(k.icon), bereinigeLink(k.link), normalizeFarbe(k.farbe)));

    const insertPosition = db.prepare(
      "INSERT INTO positionen (id, name, kuerzel, aktiv, reihenfolge, icon, ziel_anteil, farbe) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    positionen.forEach((p, i) => insertPosition.run(p.id, p.name, p.kuerzel || "", p.aktiv ? 1 : 0, i, normalizePositionIcon(p.icon), normalizeZielAnteil(p.zielAnteil), normalizeFarbe(p.farbe)));

    const insertEntry = db.prepare(
      "INSERT INTO entries (monat, konten_werte, positionen_werte, updated_at) VALUES (?, ?, ?, ?)"
    );
    entries.forEach((e) =>
      insertEntry.run(
        e.monat,
        JSON.stringify(e.konten || {}),
        JSON.stringify(e.positionen || {}),
        e.updatedAt || new Date().toISOString()
      )
    );
  });
  importAll();
  res.json(getFullState());
});

export default router;
