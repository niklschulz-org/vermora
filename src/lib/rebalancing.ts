import type { AktuellePosition } from "./aktuellePositionen.ts";

const EPS = 1e-9;

// Für den Rechner zählen nur Positionen mit Zielanteil und einem Kurs über 0.
type Kandidat = AktuellePosition & { zielAnteil: number; kurs: number };

const istKandidat = (p: AktuellePosition): p is Kandidat =>
  p.zielAnteil !== null && p.zielAnteil > 0 && p.kurs !== null && p.kurs > 0;

export interface RebalancingPosition {
  id: string;
  name: string;
  icon: AktuellePosition["icon"];
  color: string;
  kurs: number;
  zielAnteil: number;
  anteileVorher: number | null;
  wertVorher: number;
  anteilVorherProzent: number;
  kaufAnteile: number;
  kaufWert: number;
  anteileNachher: number | null;
  wertNachher: number;
  anteilNachherProzent: number;
}

export interface RebalancingErgebnis {
  fehler: string | null;
  gesamtVorher: number;
  vNeu?: number;
  restbetrag: number;
  positionen: RebalancingPosition[];
}

// Ermittelt, wie ein Einzahlungsbetrag auf Depot-Positionen mit definiertem Zielanteil aufgeteilt
// werden sollte, um sich der Zielallokation anzunähern — ausschließlich durch Käufe ganzer Anteile,
// nie durch Verkäufe. Generalisiert auf beliebig viele Positionen (nicht nur zwei), da das Datenmodell
// bereits einen freien zielAnteil pro Position vorsieht.
//
// positionen: [{ id, name, icon, color, anteile, kurs, wert, zielAnteil }] — alle aktuellen
// Depot-Positionen (auch solche ohne zielAnteil, für die korrekte Gesamtwert-Basis).
//
// bestand: dieselben Positionen mit dem gespeicherten Wert. Daraus kommt der heutige Anteil; die Käufe
// und der Anteil danach rechnen mit den Werten aus `positionen` (Kurse aus den Eingabefeldern).
export function berechneRebalancing(
  positionen: readonly AktuellePosition[],
  einzahlung: number,
  bestand: readonly AktuellePosition[] = positionen,
): RebalancingErgebnis {
  const bestandGesamt = bestand.reduce((sum, p) => sum + p.wert, 0);
  const anteilHeute = (id: string): number =>
    bestandGesamt > 0 ? ((bestand.find((p) => p.id === id)?.wert ?? 0) / bestandGesamt) * 100 : 0;
  const gesamtVorher = positionen.reduce((sum, p) => sum + p.wert, 0);
  const kandidaten = positionen.filter(istKandidat);

  // Fehlt bei einer Position mit Zielanteil der Kurs, ist auch ihr Wert unbekannt – dann wird gar
  // nicht gerechnet. Die Positionen kommen trotzdem zurück, mit ihrem heutigen Anteil und ohne Kauf.
  const ziele = positionen.filter((p): p is AktuellePosition & { zielAnteil: number } => p.zielAnteil !== null && p.zielAnteil > 0);
  if (ziele.some((p) => !(p.kurs !== null && p.kurs > 0))) {
    return {
      fehler: "Trage für jede Position einen Kurs ein.",
      gesamtVorher: 0,
      restbetrag: 0,
      positionen: ziele.map((p) => ({
        id: p.id,
        name: p.name,
        icon: p.icon,
        color: p.color,
        kurs: p.kurs ?? 0,
        zielAnteil: p.zielAnteil,
        anteileVorher: p.anteile,
        wertVorher: 0,
        anteilVorherProzent: anteilHeute(p.id),
        kaufAnteile: 0,
        kaufWert: 0,
        anteileNachher: p.anteile,
        wertNachher: 0,
        anteilNachherProzent: anteilHeute(p.id),
      })),
    };
  }

  if (kandidaten.length === 0) {
    return { fehler: "Lege für mindestens eine Position einen Zielanteil fest, um den Rechner zu nutzen.", gesamtVorher, restbetrag: 0, positionen: [] };
  }

  // Ruhezustand ohne (ausreichende) Kaufkraft: Kästen für alle Kandidaten werden trotzdem gezeigt,
  // nur eben ohne Kauf — das Popup bekommt so beim Öffnen sofort seine endgültige Höhe und ändert
  // sich beim Tippen der Zahl nicht mehr strukturell, nur die Werte darin aktualisieren sich live.
  const ohneKauf = (): RebalancingPosition[] =>
    kandidaten.map((p) => {
      const anteil = gesamtVorher > 0 ? (p.wert / gesamtVorher) * 100 : 0;
      return {
        id: p.id,
        name: p.name,
        icon: p.icon,
        color: p.color,
        kurs: p.kurs,
        zielAnteil: p.zielAnteil,
        anteileVorher: p.anteile,
        wertVorher: p.wert,
        anteilVorherProzent: anteilHeute(p.id),
        kaufAnteile: 0,
        kaufWert: 0,
        anteileNachher: p.anteile,
        wertNachher: p.wert,
        anteilNachherProzent: anteil,
      };
    });

  const guenstigsterKurs = Math.min(...kandidaten.map((p) => p.kurs));

  if (!(einzahlung > 0)) {
    return { fehler: null, gesamtVorher, vNeu: gesamtVorher, restbetrag: 0, positionen: ohneKauf() };
  }

  if (einzahlung < guenstigsterKurs - EPS) {
    return {
      fehler: "Der verfügbare Betrag reicht nicht aus, um mindestens einen Anteil zu kaufen.",
      gesamtVorher,
      restbetrag: einzahlung,
      positionen: ohneKauf(),
    };
  }

  const vNeu = gesamtVorher + einzahlung;
  const summeZielAnteil = kandidaten.reduce((sum, p) => sum + p.zielAnteil, 0);
  const shortfalls = kandidaten.map((p) => Math.max(0, vNeu * (p.zielAnteil / 100) - p.wert));
  const summeShortfall = shortfalls.reduce((sum, s) => sum + s, 0);

  let idealBuyEuro: number[];
  if (summeShortfall <= EPS) {
    // Niemand liegt unter seinem Ziel (z. B. sehr kleine Einzahlung) — Betrag wird proportional
    // zu den Zielanteilen der Kandidaten verteilt, da laut Vorgabe nicht verkauft werden darf.
    idealBuyEuro = kandidaten.map((p) => einzahlung * (p.zielAnteil / summeZielAnteil));
  } else if (summeShortfall <= einzahlung + EPS) {
    // Alle Lücken lassen sich vollständig schließen — der Überschuss wird proportional zu den
    // Zielanteilen auf die Kandidaten verteilt, um den Broker-Restbetrag zu minimieren.
    const ueberschuss = einzahlung - summeShortfall;
    idealBuyEuro = kandidaten.map((p, i) => (shortfalls[i] ?? 0) + ueberschuss * (p.zielAnteil / summeZielAnteil));
  } else {
    // Budget reicht nicht, um alle Lücken zu schließen: proportional zur jeweiligen Unterdeckung
    // kürzen, statt (wie eine strikte Zwei-Positionen-Priorisierung es täte) eine Position immer
    // vollständig zu bedienen und die andere ggf. leer ausgehen zu lassen.
    idealBuyEuro = shortfalls.map((s) => s * (einzahlung / summeShortfall));
  }

  // Die Listen idealBuyEuro und stueck haben je einen Wert pro Kandidat (gleiche Reihenfolge).
  const stueck = kandidaten.map((p, i) => Math.floor((idealBuyEuro[i] ?? 0) / p.kurs + EPS));
  let rest = einzahlung - kandidaten.reduce((sum, p, i) => sum + (stueck[i] ?? 0) * p.kurs, 0);

  // Restgeld-Optimierung: verbleibendes Budget in ganzen Schritten an die Position vergeben,
  // deren Quote (nach bisherigen Käufen) am stärksten unter ihrem Zielanteil liegt.
  let sicherung = 0;
  while (rest >= guenstigsterKurs - EPS && sicherung < 10000) {
    sicherung += 1;
    let bestIdx = -1;
    let besteAbweichung = Infinity;
    kandidaten.forEach((p, i) => {
      if (p.kurs > rest + EPS) return;
      const wertNachKauf = p.wert + (stueck[i] ?? 0) * p.kurs;
      const abweichung = wertNachKauf / vNeu - p.zielAnteil / 100;
      if (abweichung < besteAbweichung - EPS) {
        besteAbweichung = abweichung;
        bestIdx = i;
      }
    });
    const bester = kandidaten[bestIdx];
    if (!bester) break;
    stueck[bestIdx] = (stueck[bestIdx] ?? 0) + 1;
    rest -= bester.kurs;
  }

  const ergebnisPositionen = kandidaten.map((p, i): RebalancingPosition => {
    const kaufAnteile = stueck[i] ?? 0;
    const kaufWert = kaufAnteile * p.kurs;
    const wertNachher = p.wert + kaufWert;
    return {
      id: p.id,
      name: p.name,
      icon: p.icon,
      color: p.color,
      kurs: p.kurs,
      zielAnteil: p.zielAnteil,
      anteileVorher: p.anteile,
      wertVorher: p.wert,
      anteilVorherProzent: anteilHeute(p.id),
      kaufAnteile,
      kaufWert,
      // Wie bisher `anteile + Kauf`: fehlende Anteile (null) zählen als 0.
      anteileNachher: Number(p.anteile) + kaufAnteile,
      wertNachher,
      anteilNachherProzent: (wertNachher / vNeu) * 100,
    };
  });

  return { fehler: null, gesamtVorher, vNeu, restbetrag: rest, positionen: ergebnisPositionen };
}
