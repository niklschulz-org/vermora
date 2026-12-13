import { Dexie, type Table } from "dexie";
import type { CsvFormat } from "../lib/csvFormat.ts";

// Aufbau der Datenbank im Browser (IndexedDB über Dexie), nach ADR 0004 und ADR 0006:
// eine Zeile je Wert, Monate als "JJJJ-MM", Zeitstempel und Löschmarke in allen fachlichen Tabellen.
// Die Oberfläche greift nie direkt hierauf zu, sondern nur über die Datenschicht (datenschicht.ts).

/** Gemeinsame Felder aller fachlichen Tabellen. `deletedAt` gesetzt = gelöscht (Löschmarke). */
export interface Zeitstempel {
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface KontoZeile extends Zeitstempel {
  id: string;
  name: string;
  aktiv: boolean;
  reihenfolge: number;
  icon: string;
  farbe: string;
  link: string;
  /** Fehlt = noch nicht eingerichtet. Kein Suchfeld, daher ohne neue Schema-Version. */
  csvFormat?: CsvFormat;
}

export interface PositionZeile extends Zeitstempel {
  id: string;
  name: string;
  kuerzel: string;
  aktiv: boolean;
  reihenfolge: number;
  icon: string;
  farbe: string;
  /** Zielanteil in Prozent; `null` = kein Ziel. */
  zielAnteil: number | null;
}

/** Kontostand eines Kontos in einem Monat. `betrag: null` = bewusst leer gelassen. */
export interface KontostandZeile extends Zeitstempel {
  /** Monat + Konto, z. B. "2026-06|giro". */
  id: string;
  monat: string;
  kontoId: string;
  betrag: number | null;
}

/** Depotbestand einer Position in einem Monat. */
export interface DepotstandZeile extends Zeitstempel {
  id: string;
  monat: string;
  positionId: string;
  anteile: number | null;
  kurs: number | null;
}

/** Investierter Betrag einer Position in einem Monat. */
export interface InvestitionZeile extends Zeitstempel {
  id: string;
  monat: string;
  positionId: string;
  betrag: number | null;
}

export interface EinstellungZeile extends Zeitstempel {
  schluessel: string;
  wert: string;
}

/** Nur lokal, wird nie exportiert: z. B. Zeitpunkt der letzten Änderung, Schema-Stand. */
export interface MetaZeile {
  schluessel: string;
  wert: string;
}

export const SCHEMA_STAND = 1;

export class VermoraDatenbank extends Dexie {
  // `declare`: Dexie legt die Tabellen selbst an; ein normales Klassenfeld würde sie überschreiben.
  declare konten: Table<KontoZeile, string>;
  declare positionen: Table<PositionZeile, string>;
  declare kontostaende: Table<KontostandZeile, string>;
  declare depotstaende: Table<DepotstandZeile, string>;
  declare investitionen: Table<InvestitionZeile, string>;
  declare einstellungen: Table<EinstellungZeile, string>;
  declare meta: Table<MetaZeile, string>;

  constructor(name: string) {
    super(name);
    // Erstes Feld = Schlüssel, weitere = Suchfelder. Wird der Aufbau später geändert, kommt eine
    // neue version(2) mit Umwandlung dazu; version(1) bleibt dann unverändert stehen.
    this.version(SCHEMA_STAND).stores({
      konten: "id",
      positionen: "id",
      kontostaende: "id, monat, kontoId",
      depotstaende: "id, monat, positionId",
      investitionen: "id, monat, positionId",
      einstellungen: "schluessel",
      meta: "schluessel",
    });
  }
}
