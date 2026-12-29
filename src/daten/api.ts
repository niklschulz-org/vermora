import { VermoraDatenbank } from "./datenbank.ts";
import { gibDateiAus } from "./dateiAusgabe.ts";
import { erstelleBackup, geraetAus, leseSicherung, type GeleseneSicherung } from "./backup.ts";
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

/** Zeitpunkt der letzten Änderung auf diesem Gerät; null = noch keine eigene Änderung. */
export const letzteAenderung = () => schicht.letzteAenderung();

export const createKonto = (name: unknown, icon?: unknown) => schicht.createKonto(name, icon);
export const updateKonto = (id: string, patch: KontoAenderung) => schicht.updateKonto(id, patch);
export const deleteKonto = (id: string) => schicht.deleteKonto(id);

export const updateDepotLink = (link: unknown) => schicht.updateDepotLink(link);
export const updateDepotFarbe = (farbe: unknown) => schicht.updateDepotFarbe(farbe);

export const createPosition = (name: unknown, icon?: unknown) => schicht.createPosition(name, icon);
export const updatePosition = (id: string, patch: PositionAenderung) => schicht.updatePosition(id, patch);
export const deletePosition = (id: string) => schicht.deletePosition(id);

export const createEntry = (entry: EintragEingabe) => schicht.createEntry(entry);
export const updateEntry = (monat: string, entry: Omit<EintragEingabe, "monat">) => schicht.updateEntry(monat, entry);
export const deleteEntry = (monat: string) => schicht.deleteEntry(monat);

/** Dateiname wie beim früheren Server-Export (Datum in UTC). */
export const backupDateiname = (jetzt: Date): string => `vermoegen-backup-${jetzt.toISOString().slice(0, 10)}.json`;

function ladeHerunter(datei: File): void {
  const adresse = URL.createObjectURL(datei);
  const link = document.createElement("a");
  link.href = adresse;
  link.download = datei.name;
  document.body.append(link);
  link.click();
  link.remove();
  // Erst freigeben, nachdem der Browser den Download übernommen hat.
  setTimeout(() => URL.revokeObjectURL(adresse), 1000);
}

// Speichert den Gesamtstand als Datei: Kopf nach ADR 0005, darunter die Daten im bisherigen Format.
// `false`: am iPhone abgebrochen, also nicht gesichert.
export async function exportBackup(): Promise<boolean> {
  const daten = await getState();
  const jetzt = new Date();
  const geraet = geraetAus(navigator.userAgent, navigator.maxTouchPoints);
  const backup = erstelleBackup(daten, jetzt.toISOString(), geraet);
  const datei = new File([JSON.stringify(backup)], backupDateiname(jetzt), { type: "application/json" });
  const mitTeilen = geraet === "iPhone" || geraet === "iPad";
  return gibDateiAus(datei, mitTeilen ? navigator : null, ladeHerunter);
}

// Liest eine ausgewählte Datei und prüft sie, ohne etwas zu ändern (für die Vorschau).
export async function pruefeSicherung(datei: Blob): Promise<GeleseneSicherung> {
  return leseSicherung(await datei.text());
}

// Ersetzt alle Daten durch eine geprüfte Sicherung, ganz oder gar nicht (eine Transaktion).
export async function importiereSicherung(sicherung: GeleseneSicherung): Promise<Zustand> {
  await eingerichtet();
  return schicht.importState(sicherung.daten, sicherung.stand);
}
