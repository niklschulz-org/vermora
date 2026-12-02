const EPS = 1e-9;

// Ermittelt, wie ein Einzahlungsbetrag auf Depot-Positionen mit definiertem Zielanteil aufgeteilt
// werden sollte, um sich der Zielallokation anzunähern — ausschließlich durch Käufe ganzer Anteile,
// nie durch Verkäufe. Generalisiert auf beliebig viele Positionen (nicht nur zwei), da das Datenmodell
// bereits einen freien zielAnteil pro Position vorsieht.
//
// positionen: [{ id, name, icon, color, anteile, kurs, wert, zielAnteil }] — alle aktuellen
// Depot-Positionen (auch solche ohne zielAnteil, für die korrekte Gesamtwert-Basis).
export function berechneRebalancing(positionen, einzahlung) {
  const gesamtVorher = positionen.reduce((sum, p) => sum + p.wert, 0);
  const kandidaten = positionen.filter((p) => p.zielAnteil !== null && p.zielAnteil > 0 && p.kurs > 0);

  if (kandidaten.length === 0) {
    return { fehler: "Lege für mindestens eine Position einen Zielanteil fest, um den Rechner zu nutzen.", gesamtVorher, restbetrag: 0, positionen: [] };
  }

  // Ruhezustand ohne (ausreichende) Kaufkraft: Kästen für alle Kandidaten werden trotzdem gezeigt,
  // nur eben ohne Kauf — das Popup bekommt so beim Öffnen sofort seine endgültige Höhe und ändert
  // sich beim Tippen der Zahl nicht mehr strukturell, nur die Werte darin aktualisieren sich live.
  const ohneKauf = () =>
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
        anteilVorherProzent: anteil,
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
      fehler: "Der Einzahlungsbetrag reicht nicht aus, um mindestens einen Anteil zu kaufen.",
      gesamtVorher,
      restbetrag: einzahlung,
      positionen: ohneKauf(),
    };
  }

  const vNeu = gesamtVorher + einzahlung;
  const summeZielAnteil = kandidaten.reduce((sum, p) => sum + p.zielAnteil, 0);
  const shortfalls = kandidaten.map((p) => Math.max(0, vNeu * (p.zielAnteil / 100) - p.wert));
  const summeShortfall = shortfalls.reduce((sum, s) => sum + s, 0);

  let idealBuyEuro;
  if (summeShortfall <= EPS) {
    // Niemand liegt unter seinem Ziel (z. B. sehr kleine Einzahlung) — Betrag wird proportional
    // zu den Zielanteilen der Kandidaten verteilt, da laut Vorgabe nicht verkauft werden darf.
    idealBuyEuro = kandidaten.map((p) => einzahlung * (p.zielAnteil / summeZielAnteil));
  } else if (summeShortfall <= einzahlung + EPS) {
    // Alle Lücken lassen sich vollständig schließen — der Überschuss wird proportional zu den
    // Zielanteilen auf die Kandidaten verteilt, um den Broker-Restbetrag zu minimieren.
    const ueberschuss = einzahlung - summeShortfall;
    idealBuyEuro = shortfalls.map((s, i) => s + ueberschuss * (kandidaten[i].zielAnteil / summeZielAnteil));
  } else {
    // Budget reicht nicht, um alle Lücken zu schließen: proportional zur jeweiligen Unterdeckung
    // kürzen, statt (wie eine strikte Zwei-Positionen-Priorisierung es täte) eine Position immer
    // vollständig zu bedienen und die andere ggf. leer ausgehen zu lassen.
    idealBuyEuro = shortfalls.map((s) => s * (einzahlung / summeShortfall));
  }

  const stueck = kandidaten.map((p, i) => Math.floor(idealBuyEuro[i] / p.kurs + EPS));
  let rest = einzahlung - stueck.reduce((sum, k, i) => sum + k * kandidaten[i].kurs, 0);

  // Restgeld-Optimierung: verbleibendes Budget in ganzen Schritten an die Position vergeben,
  // deren Quote (nach bisherigen Käufen) am stärksten unter ihrem Zielanteil liegt.
  let sicherung = 0;
  while (rest >= guenstigsterKurs - EPS && sicherung < 10000) {
    sicherung += 1;
    let bestIdx = -1;
    let besteAbweichung = Infinity;
    kandidaten.forEach((p, i) => {
      if (p.kurs > rest + EPS) return;
      const wertNachKauf = p.wert + stueck[i] * p.kurs;
      const abweichung = wertNachKauf / vNeu - p.zielAnteil / 100;
      if (abweichung < besteAbweichung - EPS) {
        besteAbweichung = abweichung;
        bestIdx = i;
      }
    });
    if (bestIdx === -1) break;
    stueck[bestIdx] += 1;
    rest -= kandidaten[bestIdx].kurs;
  }

  const ergebnisPositionen = kandidaten.map((p, i) => {
    const kaufWert = stueck[i] * p.kurs;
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
      anteilVorherProzent: gesamtVorher > 0 ? (p.wert / gesamtVorher) * 100 : 0,
      kaufAnteile: stueck[i],
      kaufWert,
      anteileNachher: p.anteile + stueck[i],
      wertNachher,
      anteilNachherProzent: (wertNachher / vNeu) * 100,
    };
  });

  return { fehler: null, gesamtVorher, vNeu, restbetrag: rest, positionen: ergebnisPositionen };
}
