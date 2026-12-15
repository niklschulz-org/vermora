// Zufallsgenerator für die Zufallstests (T2). ERFUNDENE Daten, keine echten (s. CLAUDE.md).
// Mit fester Startzahl: derselbe Aufruf erzeugt immer dieselben Datensätze, ein Fehler ist also
// jederzeit reproduzierbar. Kein Math.random.
import { MONAT_NAMEN } from '../src/lib/monat.ts';

/** Kleiner, schneller Zufallsgenerator (mulberry32): liefert Zahlen im Bereich [0, 1). */
export function zufallsgenerator(startzahl) {
  let a = startzahl >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ganz = (zufall, von, bis) => von + Math.floor(zufall() * (bis - von + 1));
const cent = (zufall, vonCent, bisCent) => ganz(zufall, vonCent, bisCent) / 100;
const wahl = (zufall, liste) => liste[ganz(zufall, 0, liste.length - 1)];

function zufallsKonto(zufall) {
  const r = zufall();
  if (r < 0.12) return null; // ausdrücklich leer gelassen
  if (r < 0.22) return 0; // echte 0
  if (r < 0.3) return cent(zufall, -300000, -1); // überzogen
  return cent(zufall, 0, 2500000);
}

function zufallsInvestition(zufall) {
  const r = zufall();
  if (r < 0.55) return 0;
  if (r < 0.65) return undefined; // Feld fehlt (ältere Einträge)
  if (r < 0.7) return null;
  if (r < 0.85) return cent(zufall, 1, 300000); // Kauf
  return -cent(zufall, 1, 200000); // Verkauf
}

// Zustände einer Position in einem Monat. „halb“ = nur Anteile oder nur Kurs (unvollständig, ADR 0015).
function zufallsPosition(zufall) {
  const investition = zufallsInvestition(zufall);
  const mitInvestition = (anteile, kurs) => {
    const p = { anteile, kurs };
    if (investition !== undefined) p.investition = investition;
    return p;
  };
  const r = zufall();
  if (r < 0.58) return mitInvestition(wahl(zufall, [ganz(zufall, 1, 60), ganz(zufall, 1, 60000) / 1000]), cent(zufall, 100, 60000));
  if (r < 0.66) return mitInvestition(0, cent(zufall, 100, 60000)); // 0 Anteile, Kurs bekannt
  if (r < 0.8) return mitInvestition(null, null); // nur Investition oder ganz leer
  if (r < 0.9) return mitInvestition(ganz(zufall, 1, 60), null); // halb: Kurs fehlt
  return mitInvestition(null, cent(zufall, 100, 60000)); // halb: Anteile fehlen
}

/**
 * Erzeugt einen zufälligen Datensatz: 1 bis 3 Konten, 1 bis 3 Positionen und 1 bis 14 Monate in
 * zeitlicher Reihenfolge (mit Lücken und Jahreswechsel). Rückgabe: { konten, positionen, eintraege }
 * in den Formen, die die Rechenfunktionen erwarten.
 */
export function erzeugeDatensatz(zufall) {
  const kontenAnzahl = ganz(zufall, 1, 3);
  const positionenAnzahl = ganz(zufall, 1, 3);
  const konten = Array.from({ length: kontenAnzahl }, (_, i) => ({
    id: `k${i + 1}`, name: `Konto ${i + 1}`, aktiv: true, icon: 'wallet', farbe: 'blau',
  }));
  const positionen = Array.from({ length: positionenAnzahl }, (_, i) => ({
    id: `p${i + 1}`, name: `Position ${i + 1}`, kuerzel: `P${i + 1}`, aktiv: true, icon: 'globe', farbe: 'blau', zielAnteil: null,
  }));

  const monate = ganz(zufall, 1, 14);
  let index = ganz(zufall, 0, 23); // Monate seit Jan 25
  const eintraege = [];
  for (let m = 0; m < monate; m++) {
    const name = MONAT_NAMEN[index % 12];
    const jahr = 25 + Math.floor(index / 12);
    const kontenWerte = {};
    if (zufall() < 0.85) {
      for (const k of konten) if (zufall() < 0.85) kontenWerte[k.id] = zufallsKonto(zufall);
    }
    const positionenWerte = {};
    for (const p of positionen) if (zufall() < 0.7) positionenWerte[p.id] = zufallsPosition(zufall);
    eintraege.push({ monat: `${name} ${jahr}`, konten: kontenWerte, positionen: positionenWerte });
    index += zufall() < 0.8 ? 1 : ganz(zufall, 2, 3);
  }
  return { konten, positionen, eintraege };
}

/**
 * Verkleinert einen Datensatz, der eine Prüfung verletzt: wirft erst ganze Monate, dann einzelne
 * Konten- und Positionswerte weg, solange die Prüfung weiter fehlschlägt. Das Ergebnis ist der
 * kleinste gefundene Fall und lässt sich leicht von Hand nachrechnen.
 */
export function verkleinere(daten, pruefung) {
  const schlaegtFehl = (d) => {
    try { pruefung(d); return false; } catch { return true; }
  };
  let aktuell = daten;
  let geaendert = true;
  while (geaendert) {
    geaendert = false;
    for (let i = 0; i < aktuell.eintraege.length; i++) {
      const kandidat = { ...aktuell, eintraege: aktuell.eintraege.filter((_, j) => j !== i) };
      if (kandidat.eintraege.length > 0 && schlaegtFehl(kandidat)) { aktuell = kandidat; geaendert = true; break; }
    }
    if (geaendert) continue;
    for (let i = 0; i < aktuell.eintraege.length && !geaendert; i++) {
      for (const bereich of ['konten', 'positionen']) {
        for (const schluessel of Object.keys(aktuell.eintraege[i][bereich])) {
          const kopie = aktuell.eintraege.map((e) => ({ ...e, [bereich]: { ...e[bereich] } }));
          delete kopie[i][bereich][schluessel];
          const kandidat = { ...aktuell, eintraege: kopie };
          if (schlaegtFehl(kandidat)) { aktuell = kandidat; geaendert = true; break; }
        }
        if (geaendert) break;
      }
    }
  }
  return aktuell;
}
