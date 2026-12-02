// Erzeugt ERFUNDENE Beispieldaten für Browser-Vergleiche (keine echten Werte).
// Aufruf: node tests/fixtures/erzeuge-beispieldaten.mjs > tests/fixtures/beispieldaten-app.json
const MONATE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const konten = [
  { id: 'giro', name: 'Girokonto Test', aktiv: true, icon: 'wallet', farbe: 'blau', link: '' },
  { id: 'tagesgeld', name: 'Tagesgeld Test', aktiv: true, icon: 'piggy-bank', farbe: 'gelb', link: '' },
  { id: 'karte', name: 'Kreditkarte Test', aktiv: true, icon: 'credit-card', farbe: 'violett', link: '' },
  { id: 'altkonto', name: 'Altkonto Test', aktiv: false, icon: 'landmark', farbe: 'rot', link: '' },
];
const positionen = [
  { id: 'welt', name: 'ETF Welt Test', kuerzel: 'WELT', aktiv: true, icon: 'globe', farbe: 'blau', zielAnteil: 70 },
  { id: 'schwellen', name: 'ETF Schwellen Test', kuerzel: 'SCHW', aktiv: true, icon: 'trending-up', farbe: 'gruen', zielAnteil: 30 },
  { id: 'gold', name: 'Gold Test', kuerzel: 'GOLD', aktiv: true, icon: 'coins', farbe: 'gelb', zielAnteil: null },
];
const entries = [];
for (let i = 0; i < 22; i += 1) {
  const monat = `${MONATE[i % 12]} ${25 + Math.floor(i / 12)}`;
  const k = { giro: 1200 + i * 75.5, karte: -(100 + (i % 4) * 40) };
  // Tagesgeld: lange Nullphase Mär–Jul 25, einzelner Nullmonat Feb 26
  k.tagesgeld = (i >= 2 && i <= 6) || i === 13 ? 0 : 5000 + i * 100;
  if (i <= 5) k.altkonto = 300 - i * 50; // ab Jul 25 kein Wert mehr (Konto deaktiviert)
  const p = {
    welt: { anteile: 20 + i * 2, kurs: Math.round((90 + i * 1.7) * 100) / 100, investition: i === 0 ? 1800 : 180 },
    schwellen: { anteile: 40 + i, kurs: Math.round((25 + (i % 5) * 0.6) * 100) / 100, investition: i === 0 ? 1000 : 25 },
  };
  if (i >= 8) p.gold = { anteile: 2, kurs: 180 + i * 3, investition: i === 8 ? 380 : 0 };
  entries.push({ monat, konten: k, positionen: p, updatedAt: '2026-11-01T10:00:00.000Z' });
}
// Unfertiger letzter Monat: nur eine Investition, noch ohne Bestand und Konten
entries.push({ monat: 'Nov 26', konten: {}, positionen: { welt: { anteile: null, kurs: null, investition: 200 } }, updatedAt: '2026-11-02T10:00:00.000Z' });
process.stdout.write(JSON.stringify({ konten, positionen, entries, depotLink: 'https://example.com/depot' }, null, 2) + '\n');
