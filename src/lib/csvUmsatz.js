// Reine, zustandslose CSV-Auswertung für den Girokonto-Umsatzabgleich — bekommt nur den
// bereits im Speicher gehaltenen Dateitext, hält selbst nichts fest und gibt lediglich das
// Rechenergebnis zurück (kein DOM-, kein Storage-Zugriff).

function zelleBereinigen(zelle) {
  return zelle.trim().replace(/^"|"$/g, "").trim();
}

// DKB-Exporte enthalten vor der eigentlichen Tabelle oft mehrere Meta-Zeilen (Kontonummer,
// Zeitraum o. Ä.) — wir suchen daher gezielt nach der Zeile, die beide Pflichtspalten enthält,
// statt blind die erste Zeile als Header zu nehmen. Trennzeichen (";" oder ",") wird dabei je
// Kandidatenzeile mitbestimmt.
function findeHeader(zeilen) {
  for (let i = 0; i < zeilen.length; i += 1) {
    for (const trenner of [";", ","]) {
      const zellen = zeilen[i].split(trenner).map(zelleBereinigen);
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

function parseWertstellung(str) {
  const m = /^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/.exec(str.trim());
  if (!m) return null;
  const monat = Number(m[2]);
  let jahr = Number(m[3]);
  if (jahr < 100) jahr += 2000;
  if (monat < 1 || monat > 12) return null;
  return { monat, jahr };
}

function parseBetrag(str) {
  const bereinigt = str.trim().replace(/€/g, "").trim();
  if (!bereinigt) return NaN;
  const normalisiert = bereinigt.replace(/\./g, "").replace(",", ".");
  return Number(normalisiert);
}

// monatIndex: 0-11, jahr: vierstellig. Liefert { fehler } bei fehlenden Spalten,
// sonst { fehler: null, anzahl, saldo } (saldo auf Cent gerundet).
export function parseCsvUmsatz(text, monatIndex, jahr) {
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
  for (let i = headerIndex + 1; i < zeilen.length; i += 1) {
    const zellen = zeilen[i].split(trenner).map(zelleBereinigen);
    if (zellen.length < minSpalten) continue;
    const datum = parseWertstellung(zellen[idxWertstellung]);
    if (!datum || datum.monat !== zielMonat || datum.jahr !== jahr) continue;
    const betrag = parseBetrag(zellen[idxBetrag]);
    if (Number.isNaN(betrag)) continue;
    anzahl += 1;
    saldo += betrag;
  }

  return { fehler: null, anzahl, saldo: Math.round(saldo * 100) / 100 };
}
