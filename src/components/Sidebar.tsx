import { Plus, Scale, Download, Upload, type LucideIcon } from "lucide-react";
import { HAUPTSEITEN, SEITEN_TITEL, type Seite } from "../lib/seiten.ts";
import { SYMBOL } from "../lib/symbolGroessen.ts";
import PopupAuswahl from "./PopupAuswahl.tsx";
import NeuEintragEintraege from "./NeuEintragEintraege.tsx";
import { SEITEN_SYMBOL } from "./seitenSymbole.ts";

// Sidebar links mit dem Hauptmenü (Plan 7.2, ADR 0009). Im schmalen Mac-Fenster zeigt sie nur die
// Symbole; der Name erscheint dann beim Darüberfahren oder beim Ansteuern mit der Tastatur
// (`data-label`, src/styles/geruest.css) und bleibt für Vorleseprogramme lesbar.
// Die Hauptseiten kommen aus src/lib/seiten.ts – dieselbe Liste speist die Tab-Leiste am iPhone, die unter 768 px an die Stelle der Sidebar tritt.

interface Props {
  seite: Seite;
  onSeite: (seite: Seite) => void;
  /** Fehlen die Aktionen (Daten nicht geladen), zeigt die Leiste nur die Seiten. */
  aktionen?: {
    onNeuerBestand: () => void;
    onNeueInvestition: () => void;
    onRebalancing: () => void;
    onExport: () => void;
    onImport: () => void;
  };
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
  const { seite, onSeite, aktionen } = props;
  return (
    <nav className="sidebar" aria-label="Hauptmenü">
      <div className="sidebar-marke">
        <img src={`${import.meta.env.BASE_URL}favicon/icon-192.png`} alt="" width={28} height={28} />
        <span className="sidebar-text">Vermora</span>
      </div>

      {aktionen && (
        <PopupAuswahl
          beschriftung="Neuer Eintrag"
          kurzname="Neuer Eintrag"
          breite={190}
          knopfKlasse="sidebar-item sidebar-neu"
          feldKlasse="sidebar-menu"
          knopf={<><Plus size={SYMBOL.gross} aria-hidden="true" /><span className="sidebar-text">Neuer Eintrag</span></>}
        >
          {(schliessen) => (
            <NeuEintragEintraege schliessen={schliessen} onNeuerBestand={aktionen.onNeuerBestand} onNeueInvestition={aktionen.onNeueInvestition} />
          )}
        </PopupAuswahl>
      )}

      <div className="sidebar-gruppe">
        {HAUPTSEITEN.map((s) => (
          <SidebarEintrag key={s} label={SEITEN_TITEL[s]} Symbol={SEITEN_SYMBOL[s]} aktiv={s === seite} onClick={() => onSeite(s)} />
        ))}
      </div>

      {aktionen && (
        <div className="sidebar-gruppe">
          <div className="sidebar-gruppe-titel"><span className="sidebar-text">Werkzeuge</span></div>
          <SidebarEintrag label="Rebalancing" Symbol={Scale} onClick={aktionen.onRebalancing} />
        </div>
      )}

      <div className="sidebar-gruppe sidebar-fuss">
        {aktionen && (
          <>
            <SidebarEintrag label="Exportieren" Symbol={Download} onClick={aktionen.onExport} />
            <SidebarEintrag label="Importieren" Symbol={Upload} onClick={aktionen.onImport} />
          </>
        )}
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
