# 0021 – iPhone: Fenster als Blätter von unten

**Status:** Gültig

## Kontext

Am iPhone schwebten die Fenster wie am Mac in der Mitte, und die Verwaltung zeigte Liste und Formular untereinander. Vorlage ist ein abgestimmter Entwurf (Plan 7.10).

## Entscheidung

- Alle Fenster nutzen weiter den Baustein `Dialog`; unter 768 px erscheint er als Blatt von unten (`iphone.css`). Bei offener Tastatur bleibt das Blatt samt Knöpfen unten stehen und die Tastatur liegt darüber; der Inhalt lässt sich um den verdeckten Teil weiter rollen. Verschiebt iOS den sichtbaren Ausschnitt (`visualViewport`), folgt das Blatt.
- „+“ öffnet ein Blatt statt eines Menüs; die Rückfrage beim Löschen eines Monats ist ein Blatt, das sagt, was verschwindet und was bleibt.
- In den Einstellungen steht nur die Liste; die Details öffnen sich als Blatt. Gespeichert wird wie am Mac sofort, deshalb gibt es nur „Fertig“ und kein „Abbrechen“.
- Am Mac bleibt alles wie vorher.

## Folgen

- Wie sich die Tastatur verhält und das Sortieren mit dem Finger funktioniert, lässt sich nur am echten iPhone prüfen.
