import { VermoraDatenbank } from "./datenbank.ts";
import { erstelleDatenschicht, type EintragEingabe, type KontoAenderung, type PositionAenderung, type Zustand } from "./datenschicht.ts";

// Anschluss der Oberfläche an die Datenschicht im Browser. Ersetzt das frühere src/lib/api.js
// (Server-Verbindung) mit denselben Befehlen, damit die Bildschirmteile unverändert bleiben.
//
// Entwicklung und fertige App nutzen getrennte Datenbanken: Testdaten aus `npm run dev` landen nie
// im Speicher der echten App (und umgekehrt), auch wenn beide im selben Browser laufen.
export const DATENBANK_NAME = import.meta.env.DEV ? "vermora-dev" : "vermora";

const schicht = erstelleDatenschicht(new VermoraDatenbank(DATENBANK_NAME));

// Beispieldaten beim allerersten Start; danach passiert hier nichts mehr.
let einrichtung: Promise<void> | null = null;
const eingerichtet = (): Promise<void> => (einrichtung ??= schicht.richteEin());

export async function getState(): Promise<Zustand> {
  await eingerichtet();
  return schicht.getState();
}

export const createKonto = (name: unknown, icon?: unknown) => schicht.createKonto(name, icon);
export const updateKonto = (id: string, patch: KontoAenderung) => schicht.updateKonto(id, patch);
export const deleteKonto = (id: string) => schicht.deleteKonto(id);

export const updateDepotLink = (link: unknown) => schicht.updateDepotLink(link);

export const createPosition = (name: unknown, icon?: unknown) => schicht.createPosition(name, icon);
export const updatePosition = (id: string, patch: PositionAenderung) => schicht.updatePosition(id, patch);
export const deletePosition = (id: string) => schicht.deletePosition(id);

export const createEntry = (entry: EintragEingabe) => schicht.createEntry(entry);
export const updateEntry = (monat: string, entry: Omit<EintragEingabe, "monat">) => schicht.updateEntry(monat, entry);
export const deleteEntry = (monat: string) => schicht.deleteEntry(monat);

/** Dateiname wie beim früheren Server-Export (Datum in UTC). */
export const backupDateiname = (jetzt: Date): string => `vermoegen-backup-${jetzt.toISOString().slice(0, 10)}.json`;

// Speichert den Gesamtstand als Datei, im selben Format wie bisher der Server.
export async function exportBackup(): Promise<void> {
  const daten = await getState();
  const datei = new Blob([JSON.stringify(daten)], { type: "application/json" });
  const adresse = URL.createObjectURL(datei);
  const link = document.createElement("a");
  link.href = adresse;
  link.download = backupDateiname(new Date());
  document.body.append(link);
  link.click();
  link.remove();
  // Erst freigeben, nachdem der Browser den Download übernommen hat.
  setTimeout(() => URL.revokeObjectURL(adresse), 1000);
}

// Liest eine über den Datei-Dialog ausgewählte Sicherung ein und ersetzt damit alle Daten.
export async function importBackup(datei: Blob): Promise<Zustand> {
  await eingerichtet();
  const text = await datei.text();
  const daten: unknown = JSON.parse(text);
  return schicht.importState(daten);
}
