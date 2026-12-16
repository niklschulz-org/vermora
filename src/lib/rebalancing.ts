import type { AktuellePosition } from "./aktuellePositionen.ts";

const EPS = 1e-9;

// Für den Rechner zählen nur Positionen mit Zielanteil und einem Kurs über 0.
type Kandidat = AktuellePosition & { zielAnteil: number; kurs: number };

const hatZiel = (p: AktuellePosition): p is AktuellePosition & { zielAnteil: number } =>
  p.zielAnteil !== null && p.zielAnteil > 0;

const istKandidat = (p: AktuellePosition): p is Kandidat =>
  hatZiel(p) && p.kurs !== null && p.kurs > 0;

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
// Depot-Positionen. Gerechnet wird nur mit denen, die einen Zielanteil haben (Kurse aus den
// Eingabefeldern); die übrigen zählen weder zum Gesamtwert noch zu den Anteilen (ADR 0011).
//
// bestand: dieselben Positionen mit dem gespeicherten Wert. Er wird nur gebraucht, solange ein Kurs
// fehlt: Dann zeigt „Anteil vorher“ den gespeicherten Stand.
export function berechneRebalancing(
  positionen: readonly AktuellePosition[],
  einzahlung: number,
  bestand: readonly AktuellePosition[] = positionen,
): RebalancingErgebnis {
  const ziele = positionen.filter(hatZiel);
  const zielBestand = bestand.filter(hatZiel);
  const bestandGesamt = zielBestand.reduce((sum, p) => sum + p.wert, 0);
  const anteilGespeichert = (id: string): number =>
    bestandGesamt > 0 ? ((zielBestand.find((p) => p.id === id)?.wert ?? 0) / bestandGesamt) * 100 : 0;
  const gesamtVorher = ziele.reduce((sum, p) => sum + p.wert, 0);
  const anteilVorher = (p: AktuellePosition): number => (gesamtVorher > 0 ? (p.wert / gesamtVorher) * 100 : 0);
  const kandidaten = positionen.filter(istKandidat);

  // Fehlt bei einer Position mit Zielanteil der Kurs, ist auch ihr Wert unbekannt – dann wird gar
  // nicht gerechnet. Die Positionen kommen trotzdem zurück, mit ihrem heutigen Anteil und ohne Kauf.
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
        anteilVorherProzent: anteilGespeichert(p.id),
        kaufAnteile: 0,
        kaufWert: 0,
        anteileNachher: p.anteile,
        wertNachher: 0,
        anteilNachherProzent: anteilGespeichert(p.id),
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
      return {
        id: p.id,
        name: p.name,
        icon: p.icon,
        color: p.color,
        kurs: p.kurs,
        zielAnteil: p.zielAnteil,
        anteileVorher: p.anteile,
        wertVorher: p.wert,
        anteilVorherProzent: anteilVorher(p),
        kaufAnteile: 0,
        kaufWert: 0,
        anteileNachher: p.anteile,
        wertNachher: p.wert,
        anteilNachherProzent: anteilVorher(p),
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

  // Für „Anteil danach“ zählt nur, was wirklich im Depot liegt: der Restbetrag gehört nicht dazu.
  const gesamtNachher = vNeu - rest;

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
      anteilVorherProzent: anteilVorher(p),
      kaufAnteile,
      kaufWert,
      // Wie bisher `anteile + Kauf`: fehlende Anteile (null) zählen als 0.
      anteileNachher: Number(p.anteile) + kaufAnteile,
      wertNachher,
      anteilNachherProzent: (wertNachher / gesamtNachher) * 100,
    };
  });

  return { fehler: null, gesamtVorher, vNeu, restbetrag: rest, positionen: ergebnisPositionen };
}

// Was der Rechner unter dem Ergebnis zeigt und in die Investitionsmaske übergibt: nur Positionen mit Kauf.
export function kaufZusammenfassung(positionen: readonly RebalancingPosition[]): {
  kaeufe: RebalancingPosition[];
  summe: number;
  jePosition: Record<string, number>;
} {
  const kaeufe = positionen.filter((p) => p.kaufAnteile > 0);
  return {
    kaeufe,
    summe: kaeufe.reduce((s, p) => s + p.kaufWert, 0),
    jePosition: Object.fromEntries(kaeufe.map((p): [string, number] => [p.id, p.kaufWert])),
  };
}
