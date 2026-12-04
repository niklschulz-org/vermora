// Hauptseiten der App und ihre Adresse (Plan 7.2). Die gewählte Seite steht im Teil hinter „#“
// der Adresse (z. B. …/vermora/#depot), damit sie beim Neuladen erhalten bleibt. Dieselbe Liste
// speist die Sidebar auf dem Mac und später die Tab-Leiste auf dem iPhone.

export const SEITEN = ["uebersicht", "konten", "depot"] as const;
export type Seite = (typeof SEITEN)[number];

export const SEITEN_TITEL: Record<Seite, string> = {
  uebersicht: "Übersicht",
  konten: "Konten",
  depot: "Depot",
};

const istSeite = (wert: string): wert is Seite => SEITEN.some((s) => s === wert);

/** Liest die Seite aus `location.hash` („#depot“). Unbekanntes oder Leeres ergibt die Übersicht. */
export function seiteAusAdresse(hash: string): Seite {
  let wert: string;
  try {
    wert = decodeURIComponent(hash.replace(/^#\/?/, "")).trim().toLowerCase();
  } catch {
    return "uebersicht";
  }
  return istSeite(wert) ? wert : "uebersicht";
}

/** Adressteil für eine Seite; die Übersicht als Startseite ohne Zusatz. */
export function adresseFuerSeite(seite: Seite): string {
  return seite === "uebersicht" ? "" : `#${seite}`;
}
