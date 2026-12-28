import { useEffect, useId, useRef, type FormEvent, type ReactNode } from "react";
import { sichtbereich } from "../lib/sichtbereich.ts";
import { X } from "lucide-react";
import { SYMBOL } from "../lib/symbolGroessen.ts";

// Gemeinsamer Baustein für alle Dialoge (Plan 7.6, ADR 0009):
// - Kopf fest oben, Knöpfe fest unten, nur der Inhalt scrollt („Speichern“ bleibt sichtbar).
// - Escape schließt; Tab bleibt im Dialog; beim Öffnen Fokus ins erste Feld, danach zurück zum
//   Knopf, der den Dialog geöffnet hat.
// - Die Seite dahinter scrollt nicht mit; Vorleseprogramme erkennen Dialog und Titel.
// - Klick neben den Dialog schließt nur, wenn `schliessenBeiKlickDaneben` gesetzt ist – bei
//   Eingabemasken nicht, damit Eingaben nicht versehentlich verloren gehen.
// Am iPhone erscheint derselbe Baustein als Blatt von unten (Plan 7.10, src/styles/iphone.css). Es
// bleibt unten stehen; die Bildschirmtastatur legt sich darüber, und nur der Inhalt rollt weiter.

interface Props {
  titel: ReactNode;
  onClose: () => void;
  children: ReactNode;
  /** Knöpfe in der festen Fußleiste. */
  aktionen?: ReactNode;
  /** Breiteres Fenster (Einstellungen, Rechner). */
  breit?: boolean;
  /** Großes Fenster mit fester Größe für die Werkzeuge (ADR 0010). */
  arbeitsfenster?: boolean;
  schliessenBeiKlickDaneben?: boolean;
  /** Beim Öffnen kein Feld wählen, damit am iPhone nicht sofort die Tastatur aufgeht. */
  ohneFeldFokus?: boolean;
  /** Gesetzt: Der Dialog ist ein Formular, Enter bzw. der Submit-Knopf ruft dies auf. */
  onSubmit?: ((e: FormEvent<HTMLFormElement>) => void) | undefined;
}

const FOKUSSIERBAR =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const sichtbar = (el: HTMLElement) => el.offsetParent !== null || el === document.activeElement;

export default function Dialog({ titel, onClose, children, aktionen, breit = false, arbeitsfenster = false, schliessenBeiKlickDaneben = false, ohneFeldFokus = false, onSubmit }: Props) {
  const titelId = useId();
  const karteRef = useRef<HTMLElement | null>(null);
  const inhaltRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sicht = window.visualViewport;
    if (!sicht) return;
    let bild = 0;
    // Oberkante der Tastatur, gemessen vom Fenster aus: Das beginnt oben am sichtbaren Ausschnitt.
    // (iOS zählt Positionen bei verschobenem Ausschnitt anders als andere Browser.)
    const tastaturKante = () => (overlayRef.current?.getBoundingClientRect().top ?? 0) + sicht.height;
    // Das gewählte Feld samt Nachbarzeile sichtbar halten: iOS lässt die Pfeile der Tastatur nur zu
    // Feldern springen, die zu sehen sind.
    const rolleZumFeld = () => {
      cancelAnimationFrame(bild);
      bild = requestAnimationFrame(() => {
        const inhalt = inhaltRef.current;
        const feld = document.activeElement;
        if (!overlayRef.current?.classList.contains("mit-tastatur")) return;
        if (!inhalt || !(feld instanceof HTMLElement) || !inhalt.contains(feld)) return;
        const oben = inhalt.getBoundingClientRect().top;
        // Sichtbar ist der Inhalt nur bis zur Tastatur.
        const unten = Math.min(inhalt.getBoundingClientRect().bottom, tastaturKante());
        const rahmen = { top: oben, bottom: unten, height: unten - oben };
        const platz = feld.getBoundingClientRect();
        const nachbarzeile = 96;
        const luft = Math.max(0, Math.min(nachbarzeile, (rahmen.height - platz.height) / 2));
        if (platz.bottom + luft > rahmen.bottom) inhalt.scrollTop += platz.bottom + luft - rahmen.bottom;
        else if (platz.top - luft < rahmen.top) inhalt.scrollTop -= rahmen.top - platz.top + luft;
      });
    };
    const passe = () => {
      const overlay = overlayRef.current;
      if (!overlay) return;
      const lage = sichtbereich(window.innerHeight, sicht.height, sicht.offsetTop);
      overlay.classList.toggle("mit-tastatur", lage !== null);
      overlay.style.setProperty("--sicht-oben", `${lage?.oben ?? 0}px`);
      // So viel vom Inhalt liegt hinter der Tastatur: Um diese Höhe lässt er sich weiter rollen.
      const inhalt = inhaltRef.current;
      const verdeckt = lage && inhalt ? Math.max(0, inhalt.getBoundingClientRect().bottom - tastaturKante()) : 0;
      overlay.style.setProperty("--verdeckt", `${verdeckt}px`);
      if (lage) rolleZumFeld();
    };
    passe();
    sicht.addEventListener("resize", passe);
    sicht.addEventListener("scroll", passe);
    const overlay = overlayRef.current;
    overlay?.addEventListener("focusin", rolleZumFeld);
    return () => {
      cancelAnimationFrame(bild);
      sicht.removeEventListener("resize", passe);
      sicht.removeEventListener("scroll", passe);
      overlay?.removeEventListener("focusin", rolleZumFeld);
    };
  }, []);
  // Aktuelle Schließen-Funktion, ohne dass die Effekte bei jedem Neuzeichnen neu starten.
  const schliessen = useRef(onClose);
  schliessen.current = onClose;

  useEffect(() => {
    const vorher = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const karte = karteRef.current;

    // Fokus ins erste Feld des Inhalts, sofern nicht schon ein Feld (autoFocus) gewählt ist.
    if (karte && !karte.contains(document.activeElement)) {
      const ziele = !ohneFeldFokus && inhaltRef.current ? [...inhaltRef.current.querySelectorAll<HTMLElement>(FOKUSSIERBAR)].filter(sichtbar) : [];
      (ziele[0] ?? karte).focus();
    }

    const beiTaste = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        // Eine offene Auswahlliste schließt der Browser selbst; der Dialog bleibt dann stehen.
        if (karte?.querySelector(":popover-open")) return;
        ev.preventDefault();
        schliessen.current();
        return;
      }
      if (ev.key !== "Tab" || !karte) return;
      const ziele = [...karte.querySelectorAll<HTMLElement>(FOKUSSIERBAR)].filter(sichtbar);
      const erstes = ziele[0];
      const letztes = ziele[ziele.length - 1];
      if (!erstes || !letztes) return;
      const aktiv = document.activeElement;
      if (ev.shiftKey && (aktiv === erstes || !karte.contains(aktiv))) {
        ev.preventDefault();
        letztes.focus();
      } else if (!ev.shiftKey && (aktiv === letztes || !karte.contains(aktiv))) {
        ev.preventDefault();
        erstes.focus();
      }
    };
    document.addEventListener("keydown", beiTaste);

    // Seite dahinter nicht mitscrollen lassen.
    const overflowVorher = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", beiTaste);
      document.body.style.overflow = overflowVorher;
      if (vorher && vorher.isConnected) vorher.focus();
    };
  }, []);

  const inhalt = (
    <>
      <div className="modal-head">
        <span id={titelId}>{titel}</span>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Schließen">
          <X size={SYMBOL.normal} />
        </button>
      </div>
      <div className="dialog-inhalt" ref={inhaltRef}>{children}</div>
      {aktionen && <div className="modal-actions">{aktionen}</div>}
    </>
  );

  const merke = (el: HTMLElement | null) => {
    karteRef.current = el;
  };
  const gemeinsam = {
    className: `modal-card${breit ? " wide" : ""}${arbeitsfenster ? " arbeit" : ""}`,
    role: "dialog",
    "aria-modal": true,
    "aria-labelledby": titelId,
    tabIndex: -1,
  };

  return (
    <div
      ref={overlayRef}
      className={`modal-overlay${arbeitsfenster ? " arbeit-overlay" : ""}`}
      onMouseDown={(ev) => {
        if (schliessenBeiKlickDaneben && ev.target === ev.currentTarget) onClose();
      }}
    >
      {onSubmit ? (
        <form ref={merke} {...gemeinsam} onSubmit={onSubmit}>{inhalt}</form>
      ) : (
        <div ref={merke} {...gemeinsam}>{inhalt}</div>
      )}
    </div>
  );
}
