import { useEffect, useRef } from "react";
import { useRegisterSW } from "virtual:pwa-register/react";

// Meldet eine neue Version der App (Plan 6.2). Der Service Worker lädt sie im Hintergrund;
// übernommen wird sie erst, wenn man „Neu laden“ tippt – nie von selbst und nie mitten in einer
// Eingabe: Solange ein Dialog offen ist, bleibt der Hinweis verborgen.

interface Props {
  /** true, solange ein Dialog (Eingabe, Einstellungen, Rechner) offen ist. */
  eingabeOffen: boolean;
}

export default function UpdateHinweis({ eingabeOffen }: Props) {
  const registrierung = useRef<ServiceWorkerRegistration | null>(null);
  const {
    needRefresh: [neueVersion],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_adresse, reg) {
      registrierung.current = reg ?? null;
    },
  });

  // Eine installierte App bleibt oft lange geöffnet: beim Zurückholen nach einer neuen Version fragen.
  useEffect(() => {
    const beimZurueckkehren = () => {
      if (document.visibilityState === "visible") registrierung.current?.update().catch(() => {});
    };
    document.addEventListener("visibilitychange", beimZurueckkehren);
    return () => document.removeEventListener("visibilitychange", beimZurueckkehren);
  }, []);

  if (!neueVersion || eingabeOffen) return null;
  return (
    <div className="backup-hinweis update-hinweis" role="status">
      <span>Eine neue Version von Vermora ist da. Deine Daten bleiben erhalten.</span>
      <button type="button" className="btn-primary" onClick={() => updateServiceWorker(true)}>
        Neu laden
      </button>
    </div>
  );
}
