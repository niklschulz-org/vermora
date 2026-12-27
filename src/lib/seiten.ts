// Hauptseiten der App und ihre Adresse (Plan 7.2). Die gewählte Seite steht im Teil hinter „#“
// der Adresse (z. B. …/vermora/#depot), damit sie beim Neuladen erhalten bleibt. Dieselbe Liste
// speist die Sidebar auf dem Mac und die Tab-Leiste auf dem iPhone.

// Hauptseiten: Übersicht, Konten, Depot. „Einstellungen“ ist ebenfalls eine eigene Seite, steht in der
// Sidebar aber ganz unten und gehört nicht zu den Hauptseiten. Am iPhone fasst die Seite „Mehr“ zusammen,
// was in der Tab-Leiste keinen eigenen Reiter hat (Werkzeuge, Sicherung, Einstellungen).
export const HAUPTSEITEN = ["uebersicht", "konten", "depot"] as const;
export const SEITEN = [...HAUPTSEITEN, "mehr", "einstellungen"] as const;
/** Reiter der Tab-Leiste am iPhone, von links nach rechts. */
export const TAB_SEITEN = [...HAUPTSEITEN, "mehr"] as const;
export type TabSeite = (typeof TAB_SEITEN)[number];
export type Seite = (typeof SEITEN)[number];

export const SEITEN_TITEL: Record<Seite, string> = {
  uebersicht: "Übersicht",
  konten: "Konten",
  depot: "Depot",
  mehr: "Mehr",
  einstellungen: "Einstellungen",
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

/** Welcher Reiter der Tab-Leiste zu einer Seite gehört; „Einstellungen“ liegt unter „Mehr“. */
export function tabFuerSeite(seite: Seite): TabSeite {
  return seite === "einstellungen" ? "mehr" : seite;
}
