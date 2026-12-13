// Zentrale Datentypen der heutigen App (Format des alten Servers, s. ADR 0006 für das Zielmodell).
//
// Grundregel: „kein Wert“ ist etwas anderes als 0. Fehlende Werte sind `null` (ausdrücklich
// leer gelassen) oder fehlen ganz (Schlüssel nicht vorhanden) – nie 0.

/** Monat im Anzeigeformat, z. B. "Jun 26". */
export type Monat = string;

/** Kontostand eines Kontos in einem Monat; `null` = kein Wert. */
export type Kontostand = number | null;

/** Depotwerte einer Position in einem Monat. Anteile/Kurs `null` = nicht erfasst. */
export interface PositionsWert {
  anteile: number | null;
  kurs: number | null;
  /** Investierter Betrag in diesem Monat; fehlt oder `null` bei älteren Einträgen = 0. */
  investition?: number | null;
}

/** Ein Monat mit allen erfassten Werten. Ein fehlender Schlüssel heißt: nicht erfasst. */
export interface Eintrag {
  monat: Monat;
  konten: Record<string, Kontostand>;
  positionen: Record<string, PositionsWert>;
  updatedAt?: string;
}

import type { CsvFormat } from "./csvFormat.ts";

export interface Konto {
  id: string;
  name: string;
  aktiv: boolean;
  reihenfolge?: number;
  icon: string;
  farbe: string;
  link?: string | null;
  /** Eigenes CSV-Format (ADR 0013); fehlt = automatische Erkennung. */
  csvFormat?: CsvFormat | null;
}

export interface Position {
  id: string;
  name: string;
  kuerzel: string;
  aktiv?: boolean;
  reihenfolge?: number;
  icon: string;
  farbe: string;
  /** Zielanteil in Prozent; `null` = kein Ziel festgelegt. */
  zielAnteil: number | null;
}
