import { useState } from "react";
import { TAB_SEITEN, SEITEN_TITEL, tabFuerSeite, type Seite } from "../lib/seiten.ts";
import { SYMBOL } from "../lib/symbolGroessen.ts";
import { SEITEN_SYMBOL } from "./seitenSymbole.ts";

// Schwebende Glas-Leiste am unteren Rand, nur am iPhone (Plan 7.8, ADR 0018). Ein Zeiger liegt hinter
// dem aktiven Reiter; beim Wechsel läuft die vordere Kante voraus und die hintere folgt, dadurch
// streckt er sich kurz (src/styles/iphone.css).

export default function TabLeiste({ seite, onSeite }: { seite: Seite; onSeite: (seite: Seite) => void }) {
  const aktiv = tabFuerSeite(seite);
  const index = TAB_SEITEN.indexOf(aktiv);
  const [verlauf, setVerlauf] = useState({ index, nachRechts: true });
  if (verlauf.index !== index) setVerlauf({ index, nachRechts: index > verlauf.index });

  return (
    <>
      <div className="kopf-verlauf" aria-hidden="true" />
      <div className="tab-verlauf" aria-hidden="true" />
      <nav className="tab-leiste" aria-label="Hauptmenü" data-tab={index}>
        <div className={`tab-zeiger ${verlauf.nachRechts ? "nach-rechts" : "nach-links"}`} aria-hidden="true" />
        {TAB_SEITEN.map((s) => {
          const Symbol = SEITEN_SYMBOL[s];
          return (
            <button key={s} type="button" className="tab-reiter" aria-current={s === aktiv ? "page" : undefined} onClick={() => onSeite(s)}>
              <Symbol size={SYMBOL.leiste} strokeWidth={1.75} aria-hidden="true" />
              {SEITEN_TITEL[s]}
            </button>
          );
        })}
      </nav>
    </>
  );
}
