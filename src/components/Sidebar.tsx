import { useEffect, useRef, useState } from "react";
import { Plus, LayoutDashboard, Wallet, TrendingUp, Scale, Settings, Download, Upload, type LucideIcon } from "lucide-react";
import { HAUPTSEITEN, SEITEN_TITEL, type Seite } from "../lib/seiten.ts";
import { SYMBOL } from "../lib/symbolGroessen.ts";

// Sidebar links mit dem Hauptmenü (Plan 7.2, ADR 0009). Im schmalen Mac-Fenster zeigt sie nur die
// Symbole; der Name erscheint dann beim Darüberfahren oder beim Ansteuern mit der Tastatur
// (`data-label`, src/styles/geruest.css) und bleibt für Vorleseprogramme lesbar.
// Die Hauptseiten kommen aus src/lib/seiten.ts – dieselbe Liste speist später die Tab-Leiste am iPhone.

const SEITEN_SYMBOL: Record<Seite, LucideIcon> = {
  uebersicht: LayoutDashboard,
  konten: Wallet,
  depot: TrendingUp,
  einstellungen: Settings,
};

interface Props {
  seite: Seite;
  onSeite: (seite: Seite) => void;
  onNeuerBestand: () => void;
  onNeueInvestition: () => void;
  onRebalancing: () => void;
  onExport: () => void;
  onImport: () => void;
}

interface EintragProps {
  label: string;
  Symbol: LucideIcon;
  onClick: () => void;
  aktiv?: boolean;
}

function SidebarEintrag({ label, Symbol, onClick, aktiv = false }: EintragProps) {
  return (
    <button
      type="button"
      className="sidebar-item"
      data-label={label}
      aria-current={aktiv ? "page" : undefined}
      onClick={onClick}
    >
      <Symbol size={SYMBOL.gross} aria-hidden="true" />
      <span className="sidebar-text">{label}</span>
    </button>
  );
}

export default function Sidebar(props: Props) {
  const { seite, onSeite } = props;
  const [neuOffen, setNeuOffen] = useState(false);
  const neuRef = useRef<HTMLDivElement>(null);

  // Auswahl „Neuer Eintrag“ bei Klick außerhalb oder mit Escape schließen.
  useEffect(() => {
    if (!neuOffen) return;
    const beiKlick = (ev: MouseEvent) => {
      if (neuRef.current && ev.target instanceof Node && !neuRef.current.contains(ev.target)) setNeuOffen(false);
    };
    const beiTaste = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") setNeuOffen(false);
    };
    document.addEventListener("mousedown", beiKlick);
    document.addEventListener("keydown", beiTaste);
    return () => {
      document.removeEventListener("mousedown", beiKlick);
      document.removeEventListener("keydown", beiTaste);
    };
  }, [neuOffen]);

  const waehle = (aktion: () => void) => () => {
    setNeuOffen(false);
    aktion();
  };

  return (
    <nav className="sidebar" aria-label="Hauptmenü">
      <div className="sidebar-marke">
        <img src={`${import.meta.env.BASE_URL}favicon/icon-192.png`} alt="" width={28} height={28} />
        <span className="sidebar-text">Vermora</span>
      </div>

      <div className="add-menu-wrap" ref={neuRef}>
        <button
          type="button"
          className="sidebar-item sidebar-neu"
          data-label="Neuer Eintrag"
          aria-haspopup="true"
          aria-expanded={neuOffen}
          onClick={() => setNeuOffen((o) => !o)}
        >
          <Plus size={SYMBOL.gross} aria-hidden="true" />
          <span className="sidebar-text">Neuer Eintrag</span>
        </button>
        {neuOffen && (
          <div className="add-menu sidebar-menu">
            <button type="button" className="add-menu-item" onClick={waehle(props.onNeuerBestand)}>
              <Wallet size={SYMBOL.text} aria-hidden="true" /> Neuer Bestand
            </button>
            <button type="button" className="add-menu-item" onClick={waehle(props.onNeueInvestition)}>
              <TrendingUp size={SYMBOL.text} aria-hidden="true" /> Neue Investition
            </button>
          </div>
        )}
      </div>

      <div className="sidebar-gruppe">
        {HAUPTSEITEN.map((s) => (
          <SidebarEintrag key={s} label={SEITEN_TITEL[s]} Symbol={SEITEN_SYMBOL[s]} aktiv={s === seite} onClick={() => onSeite(s)} />
        ))}
      </div>

      <div className="sidebar-gruppe">
        <div className="sidebar-gruppe-titel"><span className="sidebar-text">Werkzeuge</span></div>
        <SidebarEintrag label="Rebalancing" Symbol={Scale} onClick={props.onRebalancing} />
      </div>

      <div className="sidebar-gruppe sidebar-fuss">
        <SidebarEintrag label="Exportieren" Symbol={Download} onClick={props.onExport} />
        <SidebarEintrag label="Importieren" Symbol={Upload} onClick={props.onImport} />
        <SidebarEintrag
          label={SEITEN_TITEL.einstellungen}
          Symbol={SEITEN_SYMBOL.einstellungen}
          aktiv={seite === "einstellungen"}
          onClick={() => onSeite("einstellungen")}
        />
      </div>
    </nav>
  );
}
