import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { IPHONE } from "./useIstIPhone.ts";

// Wie sich das Blatt am iPhone anfühlt (ADR 0021, Vorbild fitlog): am Kopf nach unten wischen
// schließt, beim Schließen gleitet es hinaus, und die Seite dahinter bleibt stehen.

/** So weit muss gezogen werden, damit das Blatt schließt (wie in fitlog). */
const ZUG_SCHLIESST = 120;
const DAUER = 220;

/** Führt `tue` erst aus, wenn kein Blatt mehr hinausgleitet. Ein Neuaufbau der Seite mitten in der
 * Bewegung lässt sie am iPhone stocken oder abbrechen. */
export function nachDemBlatt(tue: () => void) {
  setTimeout(function pruefe() {
    if (document.querySelector(".modal-overlay.schliesst")) setTimeout(pruefe, 50);
    else tue();
  }, 50);
}

/** Liegt zwischen Ziel und Fenster etwas, das sich selbst rollen lässt? */
function rollbar(ziel: EventTarget | null, grenze: HTMLElement): boolean {
  for (let el = ziel instanceof Element ? ziel : null; el && el !== grenze; el = el.parentElement) {
    if (el.matches("[popover]")) return true;
    const stil = getComputedStyle(el);
    if (/auto|scroll/.test(stil.overflowY) && el.scrollHeight > el.clientHeight) return true;
    if (/auto|scroll/.test(stil.overflowX) && el.scrollWidth > el.clientWidth) return true;
  }
  return false;
}

export default function useBlatt(overlayRef: RefObject<HTMLDivElement | null>, onClose: () => void) {
  const schliessen = useRef(onClose);
  schliessen.current = onClose;

  useEffect(() => {
    const overlay = overlayRef.current;
    const karte = overlay?.querySelector<HTMLElement>(".modal-card");
    if (!overlay || !karte) return;
    let start: number | null = null;
    let zurueck: ReturnType<typeof setTimeout> | undefined;

    const stelle = (weg: number) => {
      karte.style.transform = weg ? `translateY(${weg}px)` : "";
      overlay.style.setProperty("--zug", String(1 - Math.min(weg / karte.offsetHeight, 1)));
    };
    const beiDruck = (e: PointerEvent) => {
      const ziel = e.target instanceof Element ? e.target : null;
      if (!window.matchMedia(IPHONE).matches || !ziel?.closest(".modal-head") || ziel.closest("button, a, input, select")) return;
      clearTimeout(zurueck);
      start = e.clientY;
      karte.style.transition = "none";
      overlay.classList.remove("federt");
      // Ohne Capture geht es auch, nur kann ein schneller Finger den Kopf verlassen.
      try { karte.setPointerCapture(e.pointerId); } catch { /* kein aktiver Zeiger */ }
    };
    const beiZug = (e: PointerEvent) => {
      if (start !== null) stelle(Math.max(0, e.clientY - start));
    };
    const beiEnde = (e: PointerEvent) => {
      if (start === null) return;
      const weg = e.type === "pointerup" ? e.clientY - start : 0;
      start = null;
      // Weit genug: Das Blatt gleitet von dort weiter hinaus (Abbild unten).
      if (weg > ZUG_SCHLIESST) {
        schliessen.current();
        return;
      }
      karte.style.transition = `transform ${DAUER}ms ease`;
      overlay.classList.add("federt");
      stelle(0);
      zurueck = setTimeout(() => {
        karte.style.transition = "";
        overlay.classList.remove("federt");
      }, DAUER);
    };
    // iOS zieht sonst die Seite hinter dem Blatt mit.
    const beiWischen = (e: TouchEvent) => {
      if (window.matchMedia(IPHONE).matches && e.cancelable && !rollbar(e.target, overlay)) e.preventDefault();
    };

    karte.addEventListener("pointerdown", beiDruck);
    karte.addEventListener("pointermove", beiZug);
    karte.addEventListener("pointerup", beiEnde);
    karte.addEventListener("pointercancel", beiEnde);
    overlay.addEventListener("touchmove", beiWischen, { passive: false });
    return () => {
      clearTimeout(zurueck);
      karte.removeEventListener("pointerdown", beiDruck);
      karte.removeEventListener("pointermove", beiZug);
      karte.removeEventListener("pointerup", beiEnde);
      karte.removeEventListener("pointercancel", beiEnde);
      overlay.removeEventListener("touchmove", beiWischen);
    };
  }, [overlayRef]);

  // Merkt am Blatt, ob Inhalt hinter der Überschrift oder hinter den Knöpfen liegt.
  useEffect(() => {
    const karte = overlayRef.current?.querySelector<HTMLElement>(".modal-card");
    const inhalt = karte?.querySelector<HTMLElement>(".dialog-inhalt");
    if (!karte || !inhalt) return;
    const pruefe = () => {
      const unten = inhalt.getBoundingClientRect().bottom;
      karte.classList.toggle("oben-verdeckt", inhalt.scrollTop > 1);
      karte.classList.toggle("unten-verdeckt", [...inhalt.children].some((kind) => kind.getBoundingClientRect().bottom > unten + 1));
    };
    const groesse = new ResizeObserver(pruefe);
    const beobachte = () => {
      [inhalt, ...inhalt.children].forEach((el) => groesse.observe(el));
      pruefe();
    };
    const aenderung = new MutationObserver(beobachte);
    aenderung.observe(inhalt, { childList: true });
    inhalt.addEventListener("scroll", pruefe, { passive: true });
    beobachte();
    return () => {
      groesse.disconnect();
      aenderung.disconnect();
      inhalt.removeEventListener("scroll", pruefe);
    };
  }, [overlayRef]);

  // Der Dialog ist beim Schließen schon entfernt, deshalb übernimmt ein Abbild ohne Funktion die
  // Bewegung. Folgt direkt ein anderes Blatt („+“ → Formular), bleibt das Abbild still darunter liegen,
  // und das neue legt sich darüber.
  useLayoutEffect(() => {
    const overlay = overlayRef.current;
    // Farben und Schrift gelten nur innerhalb dieses Rahmens; außerhalb wäre das Abbild durchsichtig.
    const rahmen = overlay?.closest(".ledger-root");
    return () => {
      if (!overlay || !rahmen || !window.matchMedia(IPHONE).matches) return;
      const rollstand = overlay.querySelector(".dialog-inhalt")?.scrollTop ?? 0;
      const abbild = overlay.cloneNode(true) as HTMLElement;
      queueMicrotask(() => {
        // Noch da: Der Dialog wurde gar nicht geschlossen (Entwicklungsmodus hängt ihn zweimal ein).
        if (overlay.isConnected) return;
        const nachfolger = document.querySelector(".modal-overlay:not(.schliesst):not(.bleibt)");
        nachfolger?.classList.add("folgt");
        abbild.classList.remove("folgt", "federt");
        abbild.classList.add(nachfolger ? "bleibt" : "schliesst");
        abbild.inert = true;
        abbild.setAttribute("aria-hidden", "true");
        abbild.querySelectorAll("[id], [role]").forEach((el) => { el.removeAttribute("id"); el.removeAttribute("role"); });
        // Ganz vorn in den Rahmen: So liegt es unter jedem offenen Blatt.
        rahmen.prepend(abbild);
        const inhalt = abbild.querySelector(".dialog-inhalt");
        if (inhalt) inhalt.scrollTop = rollstand;
        // Erst entfernen, wenn das Blatt wirklich unten ist: Am iPhone beginnt die Bewegung etwas
        // verzögert, eine feste Frist von ihrer Dauer schnitte das Ende ab.
        abbild.addEventListener("animationend", (e) => { if (e.target !== abbild) abbild.remove(); });
        // Für das still liegende Abbild und bei „Bewegung reduzieren“.
        setTimeout(() => abbild.remove(), DAUER * 3);
      });
    };
  }, [overlayRef]);
}
