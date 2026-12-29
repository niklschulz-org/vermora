import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";

// Überlagerndes Feld (Popover) für Auswahllisten und das Menü „Neuer Eintrag“. Nutzt die native
// Popover-API des Browsers: Das Feld liegt in der obersten Ebene (wird nie von Karten abgeschnitten),
// Escape und Klick daneben schließen es, der Fokus kehrt zum Knopf zurück. Ein Knopf mit
// `popovertarget` öffnet und schließt es auch per Tastatur und Vorleseprogramm.
// Die Lage wird beim Öffnen aus dem Knopf berechnet: bevorzugt darunter, bei wenig Platz darüber.

interface Props {
  /** Beschriftung des Knopfs für Vorleseprogramme, z. B. „Symbol: Portemonnaie“. */
  beschriftung: string;
  /** Inhalt des Knopfs (aktueller Wert). */
  knopf: ReactNode;
  /** Inhalt des Felds; bekommt eine Funktion zum Schließen. Wird nur gezeichnet, solange das Feld offen ist. */
  children: (schliessen: () => void) => ReactNode;
  /** Gewünschte Breite des Felds in Pixel. */
  breite?: number;
  /** Aussehen des Knopfs; Standard ist das eines Auswahlfelds. */
  knopfKlasse?: string;
  /** Zusätzliche Klasse des Felds. */
  feldKlasse?: string;
  /** Kurzname, den die schmale Seitenleiste beim Darüberfahren zeigt. */
  kurzname?: string;
}

const RAND = 8;
const ABSTAND = 6;
const PLATZ_MIN = 280;

export default function PopupAuswahl({ beschriftung, knopf, children, breite = 320, knopfKlasse = "popup-knopf", feldKlasse, kurzname }: Props) {
  const id = useId();
  const knopfRef = useRef<HTMLButtonElement>(null);
  const feldRef = useRef<HTMLDivElement>(null);
  const [offen, setOffen] = useState(false);

  const schliessen = useCallback(() => feldRef.current?.hidePopover(), []);

  // Vor dem Öffnen die Lage setzen, damit das Feld nie an der falschen Stelle aufblitzt.
  const positioniere = () => {
    const k = knopfRef.current;
    const f = feldRef.current;
    if (!k || !f) return;
    const r = k.getBoundingClientRect();
    const b = Math.min(breite, window.innerWidth - 2 * RAND);
    const unten = window.innerHeight - r.bottom - RAND - ABSTAND;
    const oben = r.top - RAND - ABSTAND;
    f.style.width = `${b}px`;
    f.style.left = `${Math.max(RAND, Math.min(r.left, window.innerWidth - b - RAND))}px`;
    if (unten < PLATZ_MIN && oben > unten) {
      f.style.top = "auto";
      f.style.bottom = `${window.innerHeight - r.top + ABSTAND}px`;
      f.style.maxHeight = `${oben}px`;
    } else {
      f.style.top = `${r.bottom + ABSTAND}px`;
      f.style.bottom = "auto";
      f.style.maxHeight = `${unten}px`;
    }
  };

  // Scrollen der Seite oder Größenänderung lösen das Feld vom Knopf – dann schließen. Ein Feld mit
  // Eingabe rückt stattdessen mit: Schon die Bildschirmtastatur ändert die Größe oder rollt.
  useEffect(() => {
    if (!offen) return;
    const zu = (e: Event) => {
      if (e.target instanceof Node && feldRef.current?.contains(e.target)) return;
      if (feldRef.current?.querySelector("input")) positioniere();
      else feldRef.current?.hidePopover();
    };
    // Mit der Tastatur rückt am iPhone das Blatt hoch, ohne dass sich das Fenster ändert.
    const sicht = window.visualViewport;
    const ruecke = () => { if (feldRef.current?.querySelector("input")) positioniere(); };
    window.addEventListener("resize", zu);
    window.addEventListener("scroll", zu, true);
    sicht?.addEventListener("resize", ruecke);
    return () => {
      sicht?.removeEventListener("resize", ruecke);
      window.removeEventListener("resize", zu);
      window.removeEventListener("scroll", zu, true);
    };
  }, [offen]);

  // Pfeiltasten wandern durch die Einträge. Sonst rollt die Seite, und das Feld schließt sich.
  useEffect(() => {
    if (!offen) return;
    const taste = (e: KeyboardEvent) => {
      const feld = feldRef.current;
      const ziel = e.target;
      if (!feld || !(ziel instanceof HTMLElement) || ziel instanceof HTMLInputElement) return;
      if (ziel !== knopfRef.current && !feld.contains(ziel)) return;
      const eintraege = [...feld.querySelectorAll<HTMLButtonElement>("button:not([disabled])")];
      const hier = eintraege.indexOf(ziel as HTMLButtonElement);
      const gewaehlt = Math.max(0, eintraege.findIndex((b) => b.getAttribute("aria-pressed") === "true"));
      const schritt = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
      let neu: number;
      if (e.key === "Home") neu = 0;
      else if (e.key === "End") neu = eintraege.length - 1;
      else if (schritt) neu = hier < 0 ? gewaehlt : (hier + schritt + eintraege.length) % eintraege.length;
      else return;
      e.preventDefault();
      eintraege[neu]?.focus();
    };
    document.addEventListener("keydown", taste);
    return () => document.removeEventListener("keydown", taste);
  }, [offen]);

  return (
    <>
      <button
        ref={knopfRef}
        type="button"
        className={knopfKlasse}
        data-label={kurzname}
        aria-label={beschriftung}
        aria-haspopup="dialog"
        aria-expanded={offen}
        popoverTarget={id}
      >
        {knopf}
      </button>
      <div
        ref={feldRef}
        id={id}
        popover="auto"
        className={feldKlasse ? `popup-feld ${feldKlasse}` : "popup-feld"}
        onBeforeToggle={(e) => { if (e.newState === "open") positioniere(); }}
        onToggle={(e) => setOffen(e.newState === "open")}
      >
        {offen && children(schliessen)}
      </div>
    </>
  );
}
