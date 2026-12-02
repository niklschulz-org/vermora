// ERFUNDENE Testdaten – keine echten Werte (s. CLAUDE.md).
// Format wie in der heutigen App: ein Eintrag je Monat, Konten als
// { kontoId: betrag | null }, Positionen als { positionId: { anteile, kurs, investition } }.
//
// Enthaltene Sonderfälle:
// - "Nov 25": deaktiviertes Konto (altkonto) hat hier noch einen Wert
// - "Dez 25": Konto mit Wert 0, Position nur mit Investition (ohne Anteile/Kurs), Kommabetrag
// - "Jan 26": Jahreswechsel, negativer Kontostand
// - "Feb 26": unfertiger Monat – nur ein Konto erfasst, kein Depot
// - "Mär 26": reine Investition ohne Bestand und ohne Konten
// - "Apr 26": Depot wieder mit Bestand; eine Position fehlt ganz

export const konten = [
  { id: 'giro', name: 'Girokonto Test', aktiv: true, icon: 'wallet', farbe: 'blau', link: null },
  { id: 'tagesgeld', name: 'Tagesgeld Test', aktiv: true, icon: 'piggy-bank', farbe: 'gelb', link: null },
  { id: 'altkonto', name: 'Altkonto Test', aktiv: false, icon: 'landmark', farbe: 'rot', link: null },
];

export const positionen = [
  { id: 'welt', name: 'ETF Welt Test', kuerzel: 'WELT', icon: 'globe', farbe: 'blau', zielAnteil: 70 },
  { id: 'schwellen', name: 'ETF Schwellenländer Test', kuerzel: 'SCHW', icon: 'gibt-es-nicht', farbe: 'gruen', zielAnteil: 30 },
];

export const eintraege = [
  {
    monat: 'Nov 25',
    konten: { giro: 1000, tagesgeld: 5000, altkonto: 200 },
    positionen: { welt: { anteile: 10, kurs: 100, investition: 1000 } },
  },
  {
    monat: 'Dez 25',
    konten: { giro: 1500.5, tagesgeld: 0 },
    positionen: {
      welt: { anteile: 10, kurs: 110, investition: 0 },
      schwellen: { anteile: null, kurs: null, investition: 500 },
    },
  },
  {
    monat: 'Jan 26',
    konten: { giro: -50, tagesgeld: 4000 },
    positionen: {
      welt: { anteile: 12, kurs: 105, investition: 200 },
      schwellen: { anteile: 20, kurs: 30, investition: 0 },
    },
  },
  {
    monat: 'Feb 26',
    konten: { giro: 800 },
    positionen: {},
  },
  {
    monat: 'Mär 26',
    konten: {},
    positionen: { welt: { anteile: null, kurs: null, investition: 300 } },
  },
  {
    monat: 'Apr 26',
    konten: { giro: 900, tagesgeld: 4100 },
    positionen: { welt: { anteile: 15, kurs: 100, investition: 0 } },
  },
];
