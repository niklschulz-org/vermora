// Reine, zustandslose CSV-Auswertung für den Girokonto-Umsatzabgleich — bekommt nur den
// bereits im Speicher gehaltenen Dateitext, hält selbst nichts fest und gibt lediglich das
// Rechenergebnis zurück (kein DOM-, kein Storage-Zugriff).

// Teilt eine CSV-Zeile in Zellen. Ein Trennzeichen innerhalb von Anführungszeichen gehört zum
// Zellinhalt – so bleibt z. B. "12,50" in einer Datei mit Komma als Trenner ein Betrag, und ein
// Semikolon im Verwendungszweck verschiebt die Spalten nicht. "" in Anführungszeichen steht für ".
export function zeileTeilen(zeile: string, trenner: string): string[] {
  const zellen: string[] = [];
  let zelle = "";
  let inAnfuehrung = false;
  for (let i = 0; i < zeile.length; i += 1) {
    const zeichen = zeile[i];
    if (inAnfuehrung) {
      if (zeichen === '"' && zeile[i + 1] === '"') {
        zelle += '"';
        i += 1;
      } else if (zeichen === '"') {
        inAnfuehrung = false;
      } else {
        zelle += zeichen;
      }
    } else if (zeichen === trenner) {
      zellen.push(zelle);
      zelle = "";
    } else if (zeichen === '"' && zelle.trim() === "") {
      // Anführungszeichen zählen nur am Anfang einer Zelle als Beginn eines Textfelds.
      zelle = "";
      inAnfuehrung = true;
    } else {
      zelle += zeichen;
    }
  }
  zellen.push(zelle);
  return zellen;
}

export function zelleBereinigen(zelle: string): string {
  return zelle.trim().replace(/^"|"$/g, "").trim();
}

// DKB-Exporte enthalten vor der eigentlichen Tabelle oft mehrere Meta-Zeilen (Kontonummer,
// Zeitraum o. Ä.) — wir suchen daher gezielt nach der Zeile, die beide Pflichtspalten enthält,
// statt blind die erste Zeile als Header zu nehmen. Trennzeichen (";" oder ",") wird dabei je
// Kandidatenzeile mitbestimmt.
interface Header {
  headerIndex: number;
  trenner: string;
  idxWertstellung: number;
  idxBetrag: number;
}

function findeHeader(zeilen: readonly string[]): Header | null {
  for (const [i, zeile] of zeilen.entries()) {
    for (const trenner of [";", ","]) {
      const zellen = zeileTeilen(zeile, trenner).map(zelleBereinigen);
      const normalisiert = zellen.map((z) => z.toLowerCase().replace(/\s+/g, " "));
      const idxWertstellung = normalisiert.indexOf("wertstellung");
      const idxBetrag = normalisiert.findIndex((z) => z === "betrag (€)" || z === "betrag (eur)");
      if (idxWertstellung !== -1 && idxBetrag !== -1) {
        return { headerIndex: i, trenner, idxWertstellung, idxBetrag };
      }
    }
  }
  return null;
}

function parseWertstellung(str: string): { monat: number; jahr: number } | null {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/.exec(str.trim());
  if (!m) return null;
  const monat = Number(m[2]);
  let jahr = Number(m[3]);
  if (jahr < 100) jahr += 2000;
  if (monat < 1 || monat > 12) return null;
  return { monat, jahr };
}

function parseBetrag(str: string): number {
  const bereinigt = str.trim().replace(/€/g, "").trim();
  if (!bereinigt) return NaN;
  const normalisiert = bereinigt.replace(/\./g, "").replace(",", ".");
  return Number(normalisiert);
}

// monatIndex: 0-11, jahr: vierstellig. Liefert { fehler } bei fehlenden Spalten,
// sonst { fehler: null, anzahl, saldo } (saldo auf Cent gerundet).
export interface CsvErgebnis {
  fehler: string | null;
  anzahl: number;
  saldo: number;
}

export function parseCsvUmsatz(text: string, monatIndex: number, jahr: number): CsvErgebnis {
  const zielMonat = monatIndex + 1;
  const zeilen = text.split(/\r\n|\n|\r/).filter((z) => z.trim() !== "");
  const header = findeHeader(zeilen);

  if (!header) {
    return {
      fehler: "Ungültiges CSV-Format. Spalten 'Wertstellung' und 'Betrag (€)' erforderlich.",
      anzahl: 0,
      saldo: 0,
    };
  }

  const { headerIndex, trenner, idxWertstellung, idxBetrag } = header;
  const minSpalten = Math.max(idxWertstellung, idxBetrag) + 1;

  let anzahl = 0;
  let saldo = 0;
  for (const zeile of zeilen.slice(headerIndex + 1)) {
    const zellen = zeileTeilen(zeile, trenner).map(zelleBereinigen);
    if (zellen.length < minSpalten) continue;
    const wertstellung = zellen[idxWertstellung];
    const betragZelle = zellen[idxBetrag];
    // Kann nach der Spaltenprüfung nicht mehr fehlen.
    if (wertstellung === undefined || betragZelle === undefined) continue;
    const datum = parseWertstellung(wertstellung);
    if (!datum || datum.monat !== zielMonat || datum.jahr !== jahr) continue;
    const betrag = parseBetrag(betragZelle);
    if (Number.isNaN(betrag)) continue;
    anzahl += 1;
    saldo += betrag;
  }

  return { fehler: null, anzahl, saldo: Math.round(saldo * 100) / 100 };
}
