import { luckenImDepot } from "../lib/berechnungen.ts";
import { monatZuSchluessel, schluesselZuMonat } from "../lib/monat.ts";
import { normalizeKontoIcon, normalizePositionIcon, DEFAULT_KONTO_ICON, DEFAULT_POSITION_ICON } from "../lib/iconSchluessel.ts";
import { normalizeFarbe, normalizeDepotFarbe, type FarbKey } from "../lib/farbKeys.ts";
import { normalisiereCsvFormat, type CsvFormat } from "../lib/csvFormat.ts";
import type { Eintrag, Konto, Kontostand, Position, PositionsWert } from "../lib/typen.ts";
import {
  SCHEMA_STAND,
  type DepotstandZeile,
  type InvestitionZeile,
  type KontostandZeile,
  type KontoZeile,
  type PositionZeile,
  type VermoraDatenbank,
  type Zeitstempel,
} from "./datenbank.ts";
import type { Table } from "dexie";

// Datenschicht: bietet der Oberfläche dieselben Befehle wie früher die Server-Verbindung, speichert
// aber im Browser. Die Regeln stammen aus dem früheren Server (in Phase 3 entfernt) und bleiben gleich:
// - „kein Wert“ (null) ist etwas anderes als 0 und als „nicht erfasst“ (Schlüssel fehlt),
// - Konto/Position löschen entfernt ihre Werte in allen Monaten, Deaktivieren behält sie,
// - Bestand (Anteile/Kurs) und Investition sind getrennte Zeilen.
// Gelöscht wird mit Löschmarke (deletedAt), damit ein späterer Abgleich Löschungen kennt.
// Abweichungen vom alten Server stehen in docs/architecture.md (Abschnitt Datenschicht).

export interface Zustand {
  konten: Konto[];
  positionen: Position[];
  entries: Eintrag[];
  updatedAt: string | null;
  depotLink: string;
  /** Farbschlüssel des Depots, z. B. "gruen". */
  depotFarbe: string;
}

export interface KontoAenderung {
  name?: unknown;
  aktiv?: unknown;
  icon?: unknown;
  link?: unknown;
  farbe?: unknown;
  reihenfolge?: unknown;
  /** `null` = eigenes Format entfernen. */
  csvFormat?: unknown;
}

export interface PositionAenderung extends Omit<KontoAenderung, "link" | "csvFormat"> {
  kuerzel?: unknown;
  zielAnteil?: unknown;
}

export interface EintragEingabe {
  monat?: unknown;
  konten?: unknown;
  positionen?: unknown;
}

export interface Optionen {
  /** Aktuelle Zeit als ISO-Text (für Tests austauschbar). */
  jetzt?: () => string;
  /** Neue eindeutige ID (für Tests austauschbar). */
  neueId?: () => string;
}

const DEPOT_LINK = "depot_link";
const DEPOT_FARBE = "depot_farbe";
const META_LETZTE_AENDERUNG = "letzteAenderung";
const META_EINGERICHTET = "eingerichtet";
const META_SCHEMA = "schemaStand";

// ---- Hilfsfunktionen (Regeln wie im alten Server)

const nichtGeloescht = (zeile: { deletedAt: string | null }): boolean => zeile.deletedAt === null;

function bereinigeLink(link: unknown): string {
  if (typeof link !== "string") return "";
  const getrimmt = link.trim();
  if (!getrimmt || !/^https?:\/\//i.test(getrimmt)) return "";
  return getrimmt;
}

function normalizeZielAnteil(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  if (Number.isNaN(n)) return null;
  return Math.min(100, Math.max(0, n));
}

// Der alte Server speicherte Werte als JSON; dabei wurden NaN und Unendlich zu null. Genauso hier.
// Ein Konto ohne (brauchbares) Format bekommt den Schlüssel gar nicht erst.
function mitCsvFormat(wert: unknown): { csvFormat?: CsvFormat } {
  const csvFormat = normalisiereCsvFormat(wert);
  return csvFormat ? { csvFormat } : {};
}

function zahlOderNull(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function istObjekt(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function nichtLeererName(name: unknown): string | null {
  return typeof name === "string" && name.trim() ? name.trim() : null;
}

const vergleicheText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

// Wie "ORDER BY reihenfolge, name" im alten Server.
const nachReihenfolge = (a: { reihenfolge: number; name: string }, b: { reihenfolge: number; name: string }): number =>
  a.reihenfolge - b.reihenfolge || vergleicheText(a.name, b.name);

const zeilenId = (monat: string, id: string): string => `${monat}|${id}`;

function zuKonto(z: KontoZeile): Konto {
  return {
    id: z.id,
    name: z.name,
    aktiv: z.aktiv,
    reihenfolge: z.reihenfolge,
    icon: normalizeKontoIcon(z.icon),
    link: z.link,
    farbe: normalizeFarbe(z.farbe),
    ...mitCsvFormat(z.csvFormat),
  };
}

function zuPosition(z: PositionZeile): Position {
  return {
    id: z.id,
    name: z.name,
    kuerzel: z.kuerzel,
    aktiv: z.aktiv,
    reihenfolge: z.reihenfolge,
    icon: normalizePositionIcon(z.icon),
    zielAnteil: z.zielAnteil,
    farbe: normalizeFarbe(z.farbe),
  };
}

// Reihenfolge der Schlüssel in einem Monat: wie die Konten/Positionen in der Verwaltung, unbekannte
// IDs (z. B. aus alten Backups) danach, alphabetisch.
function ordneIds(ids: Iterable<string>, reihenfolge: readonly string[]): string[] {
  const rang = new Map(reihenfolge.map((id, i) => [id, i]));
  return [...new Set(ids)].sort((a, b) => {
    const ra = rang.get(a);
    const rb = rang.get(b);
    if (ra !== undefined && rb !== undefined) return ra - rb;
    if (ra !== undefined) return -1;
    if (rb !== undefined) return 1;
    return vergleicheText(a, b);
  });
}

interface MonatsZeilen {
  kontostaende: KontostandZeile[];
  depotstaende: DepotstandZeile[];
  investitionen: InvestitionZeile[];
}

function gruppiereNachMonat(
  kontostaende: readonly KontostandZeile[],
  depotstaende: readonly DepotstandZeile[],
  investitionen: readonly InvestitionZeile[],
): Map<string, MonatsZeilen> {
  const monate = new Map<string, MonatsZeilen>();
  const gruppe = (monat: string): MonatsZeilen => {
    let g = monate.get(monat);
    if (!g) {
      g = { kontostaende: [], depotstaende: [], investitionen: [] };
      monate.set(monat, g);
    }
    return g;
  };
  for (const z of kontostaende) gruppe(z.monat).kontostaende.push(z);
  for (const z of depotstaende) gruppe(z.monat).depotstaende.push(z);
  for (const z of investitionen) gruppe(z.monat).investitionen.push(z);
  return monate;
}

// Setzt aus den Zeilen eines Monats wieder einen Eintrag im bisherigen Format zusammen.
function baueEintrag(
  monat: string,
  zeilen: MonatsZeilen,
  kontoReihenfolge: readonly string[],
  positionReihenfolge: readonly string[],
): Eintrag {
  const kontoWerte = new Map(zeilen.kontostaende.map((z) => [z.kontoId, z.betrag]));
  const konten: Record<string, Kontostand> = {};
  for (const id of ordneIds(kontoWerte.keys(), kontoReihenfolge)) konten[id] = kontoWerte.get(id) ?? null;

  const bestand = new Map(zeilen.depotstaende.map((z) => [z.positionId, z]));
  const investition = new Map(zeilen.investitionen.map((z) => [z.positionId, z]));
  const positionen: Record<string, PositionsWert> = {};
  for (const id of ordneIds([...bestand.keys(), ...investition.keys()], positionReihenfolge)) {
    const b = bestand.get(id);
    const inv = investition.get(id);
    positionen[id] = inv
      ? { anteile: b ? b.anteile : null, kurs: b ? b.kurs : null, investition: inv.betrag }
      : { anteile: b ? b.anteile : null, kurs: b ? b.kurs : null };
  }

  const zeitpunkte = [...zeilen.kontostaende, ...zeilen.depotstaende, ...zeilen.investitionen].map((z) => z.updatedAt);
  const updatedAt = zeitpunkte.reduce((max, t) => (t > max ? t : max), "");
  return { monat: schluesselZuMonat(monat), konten, positionen, updatedAt };
}

// Zerlegt die Werte eines Monats (bisheriges Format) in Zeilen. Eine Position bekommt eine
// Bestandszeile, wenn Anteile oder Kurs bekannt sind, und eine Investitionszeile, wenn eine
// Investition angegeben ist (auch 0). Ist beides leer, wird nichts gespeichert.
function zerlegeWerte(
  monat: string,
  konten: unknown,
  positionen: unknown,
  zeit: { createdAt: string; updatedAt: string },
): MonatsZeilen {
  const ergebnis: MonatsZeilen = { kontostaende: [], depotstaende: [], investitionen: [] };
  const basis = { ...zeit, deletedAt: null };
  if (istObjekt(konten)) {
    for (const [kontoId, wert] of Object.entries(konten)) {
      if (wert === undefined) continue;
      ergebnis.kontostaende.push({ ...basis, id: zeilenId(monat, kontoId), monat, kontoId, betrag: zahlOderNull(wert) });
    }
  }
  if (istObjekt(positionen)) {
    for (const [positionId, wert] of Object.entries(positionen)) {
      if (!istObjekt(wert)) continue;
      const anteile = zahlOderNull(wert.anteile);
      const kurs = zahlOderNull(wert.kurs);
      const id = zeilenId(monat, positionId);
      if (anteile !== null || kurs !== null) {
        ergebnis.depotstaende.push({ ...basis, id, monat, positionId, anteile, kurs });
      }
      if (wert.investition !== undefined) {
        ergebnis.investitionen.push({ ...basis, id, monat, positionId, betrag: zahlOderNull(wert.investition) });
      }
    }
  }
  return ergebnis;
}

// Im Depot eines Monats darf keine Lücke stehen (ADR 0015 und 0016): Anteile und Kurs gehören zusammen,
// und steht im Depot ein Stand, braucht auch eine Position mit Investition beides. Sonst wird der Monat
// nicht gespeichert. Eine Lücke, die so schon im Monat steht (z. B. aus einer älteren Sicherung), darf
// bleiben, damit sich in einem solchen Monat weiter eine Investition erfassen lässt.
function pruefeDepotVollstaendig(positionen: unknown, bisher: Eintrag | null): void {
  if (!istObjekt(positionen)) return;
  const neu: Record<string, { anteile: number | null; kurs: number | null }> = {};
  for (const [positionId, wert] of Object.entries(positionen)) {
    if (!istObjekt(wert)) continue;
    neu[positionId] = { anteile: zahlOderNull(wert.anteile), kurs: zahlOderNull(wert.kurs) };
  }
  const bisherigeLuecken = new Set(luckenImDepot(bisher?.positionen).map((l) => l.positionId));
  const neueLuecken = luckenImDepot(neu).filter((l) => {
    const alt = bisher?.positionen[l.positionId];
    const unveraendert = !!alt && alt.anteile === neu[l.positionId]?.anteile && alt.kurs === neu[l.positionId]?.kurs;
    return !(bisherigeLuecken.has(l.positionId) && unveraendert);
  });
  if (neueLuecken.length > 0) {
    throw new Error(
      "Bei jeder Position müssen Anteile und Kurs zusammen eingetragen werden. " +
        "Eine Position mit Investition braucht beides, sobald im Depot ein Stand steht.",
    );
  }
}

// ---- Datenschicht

export function erstelleDatenschicht(db: VermoraDatenbank, optionen: Optionen = {}) {
  const jetzt = optionen.jetzt ?? (() => new Date().toISOString());
  const neueId = optionen.neueId ?? (() => crypto.randomUUID());
  const alleTabellen = [
    db.konten, db.positionen, db.kontostaende, db.depotstaende, db.investitionen, db.einstellungen, db.meta,
  ];
  const wertTabellen = [db.kontostaende, db.depotstaende, db.investitionen];

  const merkeAenderung = (zeit: string) => db.meta.put({ schluessel: META_LETZTE_AENDERUNG, wert: zeit });

  async function einstellungLesen(schluessel: string): Promise<string | undefined> {
    const zeile = await db.einstellungen.get(schluessel);
    return zeile && nichtGeloescht(zeile) ? zeile.wert : undefined;
  }

  async function einstellungSchreiben(schluessel: string, wert: string, zeit: string): Promise<void> {
    const alt = await db.einstellungen.get(schluessel);
    await db.einstellungen.put({ schluessel, wert, createdAt: alt ? alt.createdAt : zeit, updatedAt: zeit, deletedAt: null });
  }

  const depotLinkLesen = async (): Promise<string> => (await einstellungLesen(DEPOT_LINK)) ?? "";
  const depotLinkSchreiben = (link: unknown, zeit: string) => einstellungSchreiben(DEPOT_LINK, bereinigeLink(link), zeit);
  const depotFarbeLesen = async (): Promise<FarbKey> => normalizeDepotFarbe(await einstellungLesen(DEPOT_FARBE));
  const depotFarbeSchreiben = (farbe: unknown, zeit: string) => einstellungSchreiben(DEPOT_FARBE, normalizeDepotFarbe(farbe), zeit);

  async function aktiveKonten(): Promise<KontoZeile[]> {
    return (await db.konten.toArray()).filter(nichtGeloescht).sort(nachReihenfolge);
  }

  async function aktivePositionen(): Promise<PositionZeile[]> {
    return (await db.positionen.toArray()).filter(nichtGeloescht).sort(nachReihenfolge);
  }

  async function monatsZeilen(monat: string): Promise<MonatsZeilen> {
    const [kontostaende, depotstaende, investitionen] = await Promise.all([
      db.kontostaende.where("monat").equals(monat).filter(nichtGeloescht).toArray(),
      db.depotstaende.where("monat").equals(monat).filter(nichtGeloescht).toArray(),
      db.investitionen.where("monat").equals(monat).filter(nichtGeloescht).toArray(),
    ]);
    return { kontostaende, depotstaende, investitionen };
  }

  const istLeer = (z: MonatsZeilen): boolean =>
    z.kontostaende.length === 0 && z.depotstaende.length === 0 && z.investitionen.length === 0;

  async function eintragLesen(monat: string): Promise<Eintrag | null> {
    const zeilen = await monatsZeilen(monat);
    if (istLeer(zeilen)) return null;
    const [konten, positionen] = await Promise.all([aktiveKonten(), aktivePositionen()]);
    return baueEintrag(monat, zeilen, konten.map((k) => k.id), positionen.map((p) => p.id));
  }

  // Ersetzt alle Werte eines Monats: Bisherige Zeilen, die nicht mehr vorkommen, bekommen eine
  // Löschmarke; bleibende Zeilen behalten ihr Anlegedatum.
  async function zeilenErsetzen<T extends { id: string } & Zeitstempel>(
    tabelle: Table<T, string>,
    alteZeilen: readonly T[],
    neueZeilen: readonly T[],
    zeit: string,
  ): Promise<void> {
    const neueIds = new Set(neueZeilen.map((z) => z.id));
    const anlage = new Map(alteZeilen.map((z) => [z.id, z.createdAt]));
    for (const z of alteZeilen) {
      if (!neueIds.has(z.id)) await tabelle.put({ ...z, deletedAt: zeit, updatedAt: zeit });
    }
    for (const z of neueZeilen) {
      await tabelle.put({ ...z, createdAt: anlage.get(z.id) ?? z.createdAt });
    }
  }

  async function monatErsetzen(monat: string, neu: MonatsZeilen, zeit: string): Promise<void> {
    const alt = await monatsZeilen(monat);
    await zeilenErsetzen(db.kontostaende, alt.kontostaende, neu.kontostaende, zeit);
    await zeilenErsetzen(db.depotstaende, alt.depotstaende, neu.depotstaende, zeit);
    await zeilenErsetzen(db.investitionen, alt.investitionen, neu.investitionen, zeit);
  }

  /** Alles, was die Oberfläche anzeigt (wie GET /api/state). */
  async function getState(): Promise<Zustand> {
    return db.transaction("r", alleTabellen, async () => {
      const [konten, positionen, kontostaende, depotstaende, investitionen, depotLink, depotFarbe] = await Promise.all([
        aktiveKonten(),
        aktivePositionen(),
        db.kontostaende.filter(nichtGeloescht).toArray(),
        db.depotstaende.filter(nichtGeloescht).toArray(),
        db.investitionen.filter(nichtGeloescht).toArray(),
        depotLinkLesen(),
        depotFarbeLesen(),
      ]);
      const kontoIds = konten.map((k) => k.id);
      const positionIds = positionen.map((p) => p.id);
      // "JJJJ-MM" sortiert sich als Text richtig: älteste Monate zuerst.
      const entries = [...gruppiereNachMonat(kontostaende, depotstaende, investitionen)]
        .sort(([a], [b]) => vergleicheText(a, b))
        .map(([monat, zeilen]) => baueEintrag(monat, zeilen, kontoIds, positionIds));
      const updatedAt = entries.reduce((max, e) => (e.updatedAt && e.updatedAt > max ? e.updatedAt : max), "") || null;
      return { konten: konten.map(zuKonto), positionen: positionen.map(zuPosition), entries, updatedAt, depotLink, depotFarbe };
    });
  }

  return {
    /**
     * Beim allerersten Start: neutrale Beispiel-Konten und -Positionen anlegen (wie früher der
     * Server, aber ohne Banknamen). Danach nie wieder, auch wenn später alles gelöscht wird.
     */
    async richteEin(): Promise<void> {
      await db.transaction("rw", alleTabellen, async () => {
        if (await db.meta.get(META_EINGERICHTET)) return;
        const zeit = jetzt();
        const basis = { createdAt: zeit, updatedAt: zeit, deletedAt: null, aktiv: true, farbe: "blau" };
        if ((await db.konten.count()) === 0) {
          await db.konten.bulkPut([
            { ...basis, id: neueId(), name: "Girokonto", reihenfolge: 0, icon: "wallet", link: "" },
            { ...basis, id: neueId(), name: "Tagesgeldkonto", reihenfolge: 1, icon: "piggy-bank", link: "" },
          ]);
        }
        if ((await db.positionen.count()) === 0) {
          await db.positionen.bulkPut([
            { ...basis, id: neueId(), name: "MSCI World", kuerzel: "ETF, thesaurierend", reihenfolge: 0, icon: "globe", zielAnteil: 70 },
            { ...basis, id: neueId(), name: "Emerging Markets", kuerzel: "ETF, thesaurierend", reihenfolge: 1, icon: "sparkles", zielAnteil: 30 },
          ]);
        }
        await db.meta.bulkPut([
          { schluessel: META_EINGERICHTET, wert: zeit },
          { schluessel: META_SCHEMA, wert: String(SCHEMA_STAND) },
        ]);
      });
    },

    getState,

    /** Zeitpunkt der letzten Änderung auf diesem Gerät (auch Löschungen und Einstellungen); null = noch keine. */
    async letzteAenderung(): Promise<string | null> {
      const zeile = await db.meta.get(META_LETZTE_AENDERUNG);
      return zeile ? zeile.wert : null;
    },

    // ---- Konten

    async createKonto(name: unknown, icon?: unknown): Promise<Konto> {
      const sauber = nichtLeererName(name);
      if (sauber === null) throw new Error("Name ist erforderlich.");
      return db.transaction("rw", alleTabellen, async () => {
        const zeit = jetzt();
        const konten = await aktiveKonten();
        const zeile: KontoZeile = {
          id: neueId(),
          name: sauber,
          aktiv: true,
          reihenfolge: Math.max(-1, ...konten.map((k) => k.reihenfolge)) + 1,
          icon: normalizeKontoIcon(icon || DEFAULT_KONTO_ICON),
          link: "",
          farbe: normalizeFarbe(undefined),
          createdAt: zeit,
          updatedAt: zeit,
          deletedAt: null,
        };
        await db.konten.put(zeile);
        await merkeAenderung(zeit);
        return zuKonto(zeile);
      });
    },

    async updateKonto(id: string, aenderung: KontoAenderung): Promise<Konto> {
      return db.transaction("rw", alleTabellen, async () => {
        const alt = await db.konten.get(id);
        if (!alt || !nichtGeloescht(alt)) throw new Error("Konto nicht gefunden.");
        const zeit = jetzt();
        const { csvFormat: bisherigesFormat, ...rest } = alt;
        const neu: KontoZeile = {
          ...rest,
          ...mitCsvFormat("csvFormat" in aenderung ? aenderung.csvFormat : bisherigesFormat),
          name: nichtLeererName(aenderung.name) ?? alt.name,
          aktiv: typeof aenderung.aktiv === "boolean" ? aenderung.aktiv : alt.aktiv,
          icon: typeof aenderung.icon === "string" ? normalizeKontoIcon(aenderung.icon) : alt.icon,
          link: typeof aenderung.link === "string" ? bereinigeLink(aenderung.link) : alt.link,
          farbe: "farbe" in aenderung ? normalizeFarbe(aenderung.farbe) : alt.farbe,
          reihenfolge:
            typeof aenderung.reihenfolge === "number" && Number.isInteger(aenderung.reihenfolge)
              ? aenderung.reihenfolge
              : alt.reihenfolge,
          updatedAt: zeit,
        };
        await db.konten.put(neu);
        await merkeAenderung(zeit);
        return zuKonto(neu);
      });
    },

    /** Löscht das Konto und seine Kontostände in allen Monaten; das Depot bleibt unberührt. */
    async deleteKonto(id: string): Promise<null> {
      return db.transaction("rw", alleTabellen, async () => {
        const alt = await db.konten.get(id);
        if (!alt || !nichtGeloescht(alt)) throw new Error("Konto nicht gefunden.");
        const zeit = jetzt();
        const marke = { deletedAt: zeit, updatedAt: zeit };
        await db.kontostaende.where("kontoId").equals(id).filter(nichtGeloescht).modify(marke);
        await db.konten.update(id, marke);
        await merkeAenderung(zeit);
        return null;
      });
    },

    // ---- Einstellungen

    async updateDepotLink(link: unknown): Promise<{ depotLink: string }> {
      return db.transaction("rw", alleTabellen, async () => {
        const zeit = jetzt();
        await depotLinkSchreiben(link, zeit);
        await merkeAenderung(zeit);
        return { depotLink: await depotLinkLesen() };
      });
    },

    async updateDepotFarbe(farbe: unknown): Promise<{ depotFarbe: string }> {
      return db.transaction("rw", alleTabellen, async () => {
        const zeit = jetzt();
        await depotFarbeSchreiben(farbe, zeit);
        await merkeAenderung(zeit);
        return { depotFarbe: await depotFarbeLesen() };
      });
    },

    // ---- Positionen

    async createPosition(name: unknown, icon?: unknown): Promise<Position> {
      const sauber = nichtLeererName(name);
      if (sauber === null) throw new Error("Name ist erforderlich.");
      return db.transaction("rw", alleTabellen, async () => {
        const zeit = jetzt();
        const positionen = await aktivePositionen();
        const zeile: PositionZeile = {
          id: neueId(),
          name: sauber,
          kuerzel: "",
          aktiv: true,
          reihenfolge: Math.max(-1, ...positionen.map((p) => p.reihenfolge)) + 1,
          icon: normalizePositionIcon(icon || DEFAULT_POSITION_ICON),
          zielAnteil: null,
          farbe: normalizeFarbe(undefined),
          createdAt: zeit,
          updatedAt: zeit,
          deletedAt: null,
        };
        await db.positionen.put(zeile);
        await merkeAenderung(zeit);
        return zuPosition(zeile);
      });
    },

    async updatePosition(id: string, aenderung: PositionAenderung): Promise<Position> {
      return db.transaction("rw", alleTabellen, async () => {
        const alt = await db.positionen.get(id);
        if (!alt || !nichtGeloescht(alt)) throw new Error("Position nicht gefunden.");
        const zeit = jetzt();
        const neu: PositionZeile = {
          ...alt,
          name: nichtLeererName(aenderung.name) ?? alt.name,
          kuerzel: typeof aenderung.kuerzel === "string" ? aenderung.kuerzel.trim() : alt.kuerzel,
          aktiv: typeof aenderung.aktiv === "boolean" ? aenderung.aktiv : alt.aktiv,
          icon: typeof aenderung.icon === "string" ? normalizePositionIcon(aenderung.icon) : alt.icon,
          zielAnteil: "zielAnteil" in aenderung ? normalizeZielAnteil(aenderung.zielAnteil) : alt.zielAnteil,
          farbe: "farbe" in aenderung ? normalizeFarbe(aenderung.farbe) : alt.farbe,
          reihenfolge:
            typeof aenderung.reihenfolge === "number" && Number.isInteger(aenderung.reihenfolge)
              ? aenderung.reihenfolge
              : alt.reihenfolge,
          updatedAt: zeit,
        };
        await db.positionen.put(neu);
        await merkeAenderung(zeit);
        return zuPosition(neu);
      });
    },

    /** Löscht die Position mit Bestand und Investitionen in allen Monaten; Konten bleiben unberührt. */
    async deletePosition(id: string): Promise<null> {
      return db.transaction("rw", alleTabellen, async () => {
        const alt = await db.positionen.get(id);
        if (!alt || !nichtGeloescht(alt)) throw new Error("Position nicht gefunden.");
        const zeit = jetzt();
        const marke = { deletedAt: zeit, updatedAt: zeit };
        await db.depotstaende.where("positionId").equals(id).filter(nichtGeloescht).modify(marke);
        await db.investitionen.where("positionId").equals(id).filter(nichtGeloescht).modify(marke);
        await db.positionen.update(id, marke);
        await merkeAenderung(zeit);
        return null;
      });
    },

    // ---- Monate

    async createEntry(eingabe: EintragEingabe): Promise<Eintrag> {
      if (typeof eingabe.monat !== "string" || !eingabe.monat) throw new Error("Monat ist erforderlich.");
      const anzeige = eingabe.monat;
      const monat = monatZuSchluessel(anzeige);
      return db.transaction("rw", alleTabellen, async () => {
        if (!istLeer(await monatsZeilen(monat))) throw new Error(`Für ${anzeige} existiert bereits ein Eintrag.`);
        pruefeDepotVollstaendig(eingabe.positionen, null);
        const zeit = jetzt();
        await monatErsetzen(monat, zerlegeWerte(monat, eingabe.konten, eingabe.positionen, { createdAt: zeit, updatedAt: zeit }), zeit);
        await merkeAenderung(zeit);
        return (await eintragLesen(monat)) ?? { monat: anzeige, konten: {}, positionen: {}, updatedAt: zeit };
      });
    },

    async updateEntry(anzeige: string, eingabe: Omit<EintragEingabe, "monat">): Promise<Eintrag> {
      const monat = monatZuSchluessel(anzeige);
      return db.transaction("rw", alleTabellen, async () => {
        if (istLeer(await monatsZeilen(monat))) throw new Error("Eintrag nicht gefunden.");
        pruefeDepotVollstaendig(eingabe.positionen, await eintragLesen(monat));
        const zeit = jetzt();
        await monatErsetzen(monat, zerlegeWerte(monat, eingabe.konten, eingabe.positionen, { createdAt: zeit, updatedAt: zeit }), zeit);
        await merkeAenderung(zeit);
        return (await eintragLesen(monat)) ?? { monat: anzeige, konten: {}, positionen: {}, updatedAt: zeit };
      });
    },

    async deleteEntry(anzeige: string): Promise<null> {
      const monat = monatZuSchluessel(anzeige);
      return db.transaction("rw", alleTabellen, async () => {
        if (istLeer(await monatsZeilen(monat))) throw new Error("Eintrag nicht gefunden.");
        const zeit = jetzt();
        await monatErsetzen(monat, { kontostaende: [], depotstaende: [], investitionen: [] }, zeit);
        await merkeAenderung(zeit);
        return null;
      });
    },

    // ---- Sicherung im bisherigen Format (neues Format folgt in Phase 4)

    /**
     * Ersetzt alle Daten durch den Inhalt einer Sicherung im bisherigen Format (wie POST /api/import).
     * `stand`: Zeitpunkt der Sicherung. Er gilt danach als letzte Änderung auf diesem Gerät, damit
     * dieselbe Datei später nicht als „älter als das Gerät“ gilt. Ohne Angabe: Zeitpunkt des Imports.
     */
    async importState(daten: unknown, stand: string | null = null): Promise<Zustand> {
      if (
        !istObjekt(daten) ||
        !Array.isArray(daten.konten) ||
        !Array.isArray(daten.positionen) ||
        !Array.isArray(daten.entries)
      ) {
        throw new Error("Ungültiges Backup-Format.");
      }
      const { konten, positionen, entries, depotLink, depotFarbe } = daten;
      await db.transaction("rw", alleTabellen, async () => {
        const zeit = jetzt();
        await Promise.all([db.konten.clear(), db.positionen.clear(), db.einstellungen.clear(), ...wertTabellen.map((t) => t.clear())]);
        await depotLinkSchreiben(depotLink || "", zeit);
        await depotFarbeSchreiben(depotFarbe, zeit);

        for (const [i, k] of konten.entries()) {
          if (!istObjekt(k) || typeof k.id !== "string" || typeof k.name !== "string") throw new Error("Ungültiges Backup-Format.");
          await db.konten.put({
            id: k.id, name: k.name, aktiv: !!k.aktiv, reihenfolge: i,
            icon: normalizeKontoIcon(k.icon), link: bereinigeLink(k.link), farbe: normalizeFarbe(k.farbe),
            ...mitCsvFormat(k.csvFormat),
            createdAt: zeit, updatedAt: zeit, deletedAt: null,
          });
        }
        for (const [i, p] of positionen.entries()) {
          if (!istObjekt(p) || typeof p.id !== "string" || typeof p.name !== "string") throw new Error("Ungültiges Backup-Format.");
          await db.positionen.put({
            id: p.id, name: p.name, kuerzel: typeof p.kuerzel === "string" ? p.kuerzel : "", aktiv: !!p.aktiv, reihenfolge: i,
            icon: normalizePositionIcon(p.icon), zielAnteil: normalizeZielAnteil(p.zielAnteil), farbe: normalizeFarbe(p.farbe),
            createdAt: zeit, updatedAt: zeit, deletedAt: null,
          });
        }
        const gesehen = new Set<string>();
        for (const e of entries) {
          if (!istObjekt(e) || typeof e.monat !== "string") throw new Error("Ungültiges Backup-Format.");
          const monat = monatZuSchluessel(e.monat);
          if (gesehen.has(monat)) throw new Error(`Monat doppelt in der Sicherung: ${e.monat}`);
          gesehen.add(monat);
          const stand = typeof e.updatedAt === "string" && e.updatedAt ? e.updatedAt : zeit;
          const zeilen = zerlegeWerte(monat, e.konten, e.positionen, { createdAt: stand, updatedAt: stand });
          await db.kontostaende.bulkPut(zeilen.kontostaende);
          await db.depotstaende.bulkPut(zeilen.depotstaende);
          await db.investitionen.bulkPut(zeilen.investitionen);
        }
        await db.meta.bulkPut([
          { schluessel: META_EINGERICHTET, wert: zeit },
          { schluessel: META_SCHEMA, wert: String(SCHEMA_STAND) },
          { schluessel: META_LETZTE_AENDERUNG, wert: stand || zeit },
        ]);
      });
      return getState();
    },
  };
}

export type Datenschicht = ReturnType<typeof erstelleDatenschicht>;
