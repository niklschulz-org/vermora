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

## Ergänzung: Gefühl wie in fitlog

Am Kopf lässt sich ein Blatt nach unten ziehen; ab 120 px schließt es, auch bei Eingabemasken. Anders als beim Klick daneben ist das eine bewusste Geste, die auf Wunsch gleich wie in fitlog wirkt; die Eingaben sind dann verworfen wie bei „Abbrechen“. Die Knöpfe bleiben unten (kein ✓ im Kopf wie in fitlog). Bei neuen Einträgen und im Rebalancing-Rechner steht dort nur noch die Hauptaktion, weil das ✕ oben schon schließt.

Seit 28.12.2026 gibt es in keinem Fenster mit ✕ unten mehr „Abbrechen“ oder „Schließen“, auch nicht am Mac. Ausnahme: Lösch-Rückfragen behalten „Abbrechen“ als sichere Wahl neben „Löschen“.
