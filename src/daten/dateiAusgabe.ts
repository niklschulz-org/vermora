// Gibt eine erzeugte Datei an die Nutzerperson ab: am iPhone über das Teilen-Menü (ADR 0005), sonst
// als Download.

export interface Teiler {
  canShare?: (inhalt: { files: File[] }) => boolean;
  share?: (inhalt: { files: File[] }) => Promise<void>;
}

/** `false`: Das Teilen-Menü wurde geschlossen, ohne die Datei abzulegen. */
export async function gibDateiAus(datei: File, teiler: Teiler | null, ladeHerunter: (datei: File) => void): Promise<boolean> {
  if (teiler?.share && teiler.canShare?.({ files: [datei] })) {
    try {
      await teiler.share({ files: [datei] });
      return true;
    } catch (fehler) {
      if (fehler instanceof Error && fehler.name === "AbortError") return false;
      // Verweigert das Gerät das Teilen, bleibt der Download.
    }
  }
  ladeHerunter(datei);
  return true;
}
