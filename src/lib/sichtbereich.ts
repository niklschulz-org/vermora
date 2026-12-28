// Wo liegt der sichtbare Bereich, wenn am iPhone die Bildschirmtastatur offen ist? iOS verkleinert
// dann nicht die Seite, sondern nur den sichtbaren Ausschnitt und verschiebt ihn bei tief liegenden
// Feldern nach oben. Ein Fenster muss deshalb beides übernehmen: Lage und Höhe.

// Kleinere Unterschiede (Leisten des Browsers) gelten nicht als Tastatur.
const MINDEST_TASTATUR = 100;

export function sichtbereich(fensterHoehe: number, sichtHoehe: number, sichtOben: number) {
  return fensterHoehe - sichtHoehe < MINDEST_TASTATUR ? null : { oben: sichtOben, hoehe: sichtHoehe };
}
