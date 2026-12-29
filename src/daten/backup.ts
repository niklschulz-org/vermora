import { monatLang, monatSortKey, monatZuSchluessel } from "../lib/monat.ts";
import type { Zustand } from "./datenschicht.ts";

// Backup-Datei nach ADR 0005: ein Kopf mit App-Kennung, Formatversion, Zeitpunkt und Gerät, darunter
// die Daten im bisherigen Format (wie getState). Gelesen werden außerdem Dateien im alten Format ohne
// Kopf (Export der bisherigen Mac-App und der App vor Phase 4). Hier wird nur geprüft und
// zusammengefasst; geschrieben wird erst nach Bestätigung, in einer Transaktion (importState).

export const BACKUP_APP = "vermora";
export const BACKUP_FORMAT_VERSION = 1;

export interface BackupDatei {
  app: typeof BACKUP_APP;
  formatVersion: number;
  /** Zeitpunkt des Exports als ISO-Text. */
  exportedAt: string;
  /** Grobe Geräteangabe, z. B. "Mac" oder "iPhone". */
  geraet: string;
  data: Zustand;
}

/** Was vor dem Import angezeigt wird. Monate im Anzeigeformat, z. B. "Jun 26". */
export interface Vorschau {
  anzahlMonate: number;
  ersterMonat: string | null;
  letzterMonat: string | null;
  konten: string[];
  positionen: string[];
}

export interface GeleseneSicherung {
  /** "alt" = Datei ohne Kopf (bisheriges Exportformat). */
  format: "neu" | "alt";
  exportedAt: string | null;
  geraet: string | null;
  /**
   * Stand der Daten in der Datei: Exportzeitpunkt, bei alten Dateien die letzte Änderung eines Monats
   * (`updatedAt`); `null` = unbekannt.
   */
  stand: string | null;
  /** Daten im bisherigen Format, bereit für importState. */
  daten: Record<string, unknown>;
  vorschau: Vorschau;
}

const UNGUELTIG = "Die Sicherung ist beschädigt oder unvollständig.";

function istObjekt(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function erstelleBackup(daten: Zustand, exportedAt: string, geraet: string): BackupDatei {
  return { app: BACKUP_APP, formatVersion: BACKUP_FORMAT_VERSION, exportedAt, geraet, data: daten };
}

// Nur grob und ohne Gerätenamen oder Kennungen: reicht, um Sicherungen von Mac und iPhone zu unterscheiden.
// iPads melden sich in Safari wie ein Mac, haben aber einen Touchscreen.
export function geraetAus(userAgent: string, beruehrungspunkte: number): string {
  if (/iPhone/.test(userAgent)) return "iPhone";
  if (/iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && beruehrungspunkte > 1)) return "iPad";
  if (/Macintosh/.test(userAgent)) return "Mac";
  return "Unbekanntes Gerät";
}

// Liest den Inhalt einer Backup-Datei und prüft ihn so gründlich wie der Import selbst,
// damit Fehler schon vor der Bestätigung auffallen. Wirft einen Fehler mit verständlicher Meldung.
export function leseSicherung(text: string): GeleseneSicherung {
  let inhalt: unknown;
  try {
    inhalt = JSON.parse(text);
  } catch {
    throw new Error("Die Datei ist keine lesbare Sicherung.");
  }
  if (!istObjekt(inhalt)) throw new Error(UNGUELTIG);

  if ("app" in inhalt) {
    if (inhalt.app !== BACKUP_APP) throw new Error("Diese Datei stammt nicht aus Vermora.");
    const version = inhalt.formatVersion;
    if (typeof version !== "number" || !Number.isInteger(version) || version < 1) throw new Error(UNGUELTIG);
    if (version > BACKUP_FORMAT_VERSION) {
      throw new Error("Diese Sicherung stammt aus einer neueren Version von Vermora. Bitte zuerst die App aktualisieren.");
    }
    const daten = inhalt.data;
    if (!istObjekt(daten)) throw new Error(UNGUELTIG);
    const exportedAt = gueltigerZeitpunkt(inhalt.exportedAt);
    return {
      format: "neu",
      exportedAt,
      geraet: typeof inhalt.geraet === "string" ? inhalt.geraet : null,
      stand: exportedAt ?? gueltigerZeitpunkt(daten.updatedAt),
      daten,
      vorschau: vorschauFuer(daten),
    };
  }

  return {
    format: "alt", exportedAt: null, geraet: null, stand: gueltigerZeitpunkt(inhalt.updatedAt),
    daten: inhalt, vorschau: vorschauFuer(inhalt),
  };
}

// Nur echte Zeitangaben gelten; alles andere zählt als „unbekannt“.
function gueltigerZeitpunkt(wert: unknown): string | null {
  return typeof wert === "string" && !Number.isNaN(Date.parse(wert)) ? wert : null;
}

/**
 * Warnung vor dem Import: Wurde auf diesem Gerät nach dem Stand der Datei noch etwas geändert,
 * gingen diese Änderungen verloren. Ohne eigene Änderungen auf dem Gerät gibt es keine Warnung.
 */
export type ImportWarnung =
  | { art: "geraetNeuer"; geraetStand: string; dateiStand: string }
  | { art: "dateiOhneZeit"; geraetStand: string };

export function importWarnung(geraetStand: string | null, dateiStand: string | null): ImportWarnung | null {
  if (geraetStand === null) return null;
  if (dateiStand === null) return { art: "dateiOhneZeit", geraetStand };
  return Date.parse(geraetStand) > Date.parse(dateiStand) ? { art: "geraetNeuer", geraetStand, dateiStand } : null;
}

// Gleiche Prüfregeln wie importState: Listen vorhanden, Namen und IDs als Text, Monate lesbar und einmalig.
function vorschauFuer(daten: Record<string, unknown>): Vorschau {
  const { konten, positionen, entries } = daten;
  if (!Array.isArray(konten) || !Array.isArray(positionen) || !Array.isArray(entries)) throw new Error(UNGUELTIG);

  const namen = (liste: unknown[]): string[] =>
    liste.map((x) => {
      if (!istObjekt(x) || typeof x.id !== "string" || typeof x.name !== "string") throw new Error(UNGUELTIG);
      return x.name;
    });

  const monate: string[] = [];
  const gesehen = new Set<string>();
  for (const e of entries) {
    if (!istObjekt(e) || typeof e.monat !== "string") throw new Error(UNGUELTIG);
    const schluessel = monatZuSchluessel(e.monat);
    if (gesehen.has(schluessel)) throw new Error(`${monatLang(e.monat)} kommt in der Sicherung doppelt vor.`);
    gesehen.add(schluessel);
    monate.push(e.monat);
  }
  monate.sort((a, b) => monatSortKey(a) - monatSortKey(b));

  return {
    anzahlMonate: monate.length,
    ersterMonat: monate[0] ?? null,
    letzterMonat: monate.at(-1) ?? null,
    konten: namen(konten),
    positionen: namen(positionen),
  };
}
