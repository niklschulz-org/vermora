import { Scale, Download, Upload, Settings, ChevronRight, type LucideIcon } from "lucide-react";
import { SYMBOL } from "../lib/symbolGroessen.ts";
import Karte from "./Karte.tsx";

// Seite „Mehr“ (Plan 7.8): am iPhone der Weg zu allem, was am Mac in der Sidebar unter den Seiten steht.

interface Props {
  onRebalancing: () => void;
  onExport: () => void;
  onImport: () => void;
  onEinstellungen: () => void;
}

function Zeile({ label, Symbol, onClick }: { label: string; Symbol: LucideIcon; onClick: () => void }) {
  return (
    <button type="button" className="mehr-zeile" onClick={onClick}>
      <Symbol size={SYMBOL.gross} aria-hidden="true" />
      <span>{label}</span>
      <ChevronRight size={SYMBOL.gross} aria-hidden="true" />
    </button>
  );
}

export default function MehrSeite({ onRebalancing, onExport, onImport, onEinstellungen }: Props) {
  return (
    <div className="seiten-raster">
      <Karte titel="Werkzeuge">
        <Zeile label="Rebalancing" Symbol={Scale} onClick={onRebalancing} />
      </Karte>
      <Karte titel="Daten und Sicherung">
        <Zeile label="Exportieren" Symbol={Download} onClick={onExport} />
        <Zeile label="Importieren" Symbol={Upload} onClick={onImport} />
      </Karte>
      <Karte titel="App">
        <Zeile label="Einstellungen" Symbol={Settings} onClick={onEinstellungen} />
      </Karte>
    </div>
  );
}
