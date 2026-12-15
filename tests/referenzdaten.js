// REFERENZDATENSATZ – ERFUNDENE Werte, keine echten Daten (s. CLAUDE.md).
// Beschrieben und mit Rechenweg in docs/referenzdatensatz.md. Format wie in der App: ein Eintrag je
// Monat, Konten als { kontoId: betrag | null }, Positionen als { positionId: { anteile, kurs, investition } }.
//
// Sonderfälle: Kauf vor dem ersten Bestand (Sep 25), Konto mit 0 / mit „kein Wert“ / ohne Eintrag / inaktiv,
// Position, die später dazukommt, Cent-Kurse, Jahreswechsel, negativer Kontostand, Monat nur mit Konten,
// Monat nur mit Investition, Verkauf (negative Investition), unvollständiges Depot (Jun 26),
// leere Position (nur Investition) neben einem Depotstand (Nov 25 und, als neuester Monat, Aug 26).

const p = (anteile, kurs, investition = 0) => ({ anteile, kurs, investition });

export const konten = [
  { id: 'giro', name: 'Girokonto Test', aktiv: true, icon: 'wallet', farbe: 'blau', link: '' },
  { id: 'tagesgeld', name: 'Tagesgeld Test', aktiv: true, icon: 'piggy-bank', farbe: 'gelb', link: '' },
  { id: 'altkonto', name: 'Altkonto Test', aktiv: false, icon: 'landmark', farbe: 'rot', link: '' },
];

export const positionen = [
  { id: 'welt', name: 'ETF Welt Test', kuerzel: 'WELT', aktiv: true, icon: 'globe', farbe: 'blau', zielAnteil: 70 },
  { id: 'schwellen', name: 'ETF Schwellen Test', kuerzel: 'SCHW', aktiv: true, icon: 'sparkles', farbe: 'gruen', zielAnteil: 30 },
];

export const eintraege = [
  { monat: 'Sep 25', konten: { giro: 1000, tagesgeld: 5000, altkonto: 200 }, positionen: { welt: p(null, null, 1000) } },
  { monat: 'Okt 25', konten: { giro: 1200, tagesgeld: 5000, altkonto: 0 }, positionen: { welt: p(10, 100) } },
  { monat: 'Nov 25', konten: { giro: 900.5, tagesgeld: 5000, altkonto: null }, positionen: { welt: p(10, 104.5), schwellen: p(null, null, 500) } },
  { monat: 'Dez 25', konten: { giro: 1500.25, tagesgeld: 5500 }, positionen: { welt: p(12, 105.37, 210), schwellen: p(8, 62.5) } },
  { monat: 'Jan 26', konten: { giro: -50, tagesgeld: 6000 }, positionen: { welt: p(12, 110), schwellen: p(8, 60) } },
  { monat: 'Feb 26', konten: { giro: 300, tagesgeld: 6000 }, positionen: {} },
  { monat: 'Mär 26', konten: {}, positionen: { welt: p(null, null, 300) } },
  { monat: 'Apr 26', konten: { giro: 800, tagesgeld: 6000 }, positionen: { welt: p(14, 112), schwellen: p(8, 61) } },
  { monat: 'Mai 26', konten: { giro: 1300, tagesgeld: 6000 }, positionen: { welt: p(10, 115, -460), schwellen: p(8, 63) } },
  { monat: 'Jun 26', konten: { giro: 1400, tagesgeld: 6000 }, positionen: { welt: p(10, null), schwellen: p(8, 64) } },
  { monat: 'Jul 26', konten: { giro: 1500, tagesgeld: 6100 }, positionen: { welt: p(10, 118), schwellen: p(8, 64) } },
  { monat: 'Aug 26', konten: { giro: 1600, tagesgeld: 6100 }, positionen: { welt: p(10, 120), schwellen: p(null, null, 40) } },
];
