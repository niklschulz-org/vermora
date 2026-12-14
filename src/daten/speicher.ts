// Dauerhafter Speicher (Plan 6.3). Ohne ihn darf der Browser die Daten der App bei Platzmangel oder
// nach längerer Nichtnutzung löschen. Die App bittet deshalb beim Start darum; angezeigt wird das
// Ergebnis nicht. Ersetzt kein Backup.

/** "unbekannt" = der Browser gibt keine Auskunft. */
export type SpeicherStatus = "dauerhaft" | "nichtDauerhaft" | "unbekannt";

/** Der Teil von `navigator.storage`, den die App braucht. */
export interface SpeicherVerwaltung {
  persisted(): Promise<boolean>;
  persist(): Promise<boolean>;
}

/** Fragt, ob der Speicher schon dauerhaft ist, und bittet sonst darum. Wirft nie. */
export async function sichereDauerhaftenSpeicher(verwaltung: SpeicherVerwaltung | undefined): Promise<SpeicherStatus> {
  if (!verwaltung) return "unbekannt";
  try {
    if (await verwaltung.persisted()) return "dauerhaft";
    return (await verwaltung.persist()) ? "dauerhaft" : "nichtDauerhaft";
  } catch {
    return "unbekannt";
  }
}
