import { ChevronRight, TrendingUp, Wallet } from "lucide-react";
import Dialog from "./Dialog.tsx";
import { SYMBOL } from "../lib/symbolGroessen.ts";

// „+“ am iPhone: Auswahl „Neuer Bestand“ oder „Neue Investition“ als Blatt von unten (Plan 7.10).

interface Props {
  onClose: () => void;
  onNeuerBestand: () => void;
  onNeueInvestition: () => void;
}

export default function NeuEintragBlatt({ onClose, onNeuerBestand, onNeueInvestition }: Props) {
  const waehle = (aktion: () => void) => () => {
    onClose();
    aktion();
  };
  return (
    <Dialog titel="Neuer Eintrag" onClose={onClose} schliessenBeiKlickDaneben>
      <div className="neu-eintrag-liste">
        <button type="button" onClick={waehle(onNeuerBestand)}>
          <Wallet size={SYMBOL.normal} aria-hidden="true" /><span>Neuer Bestand</span><ChevronRight size={SYMBOL.text} aria-hidden="true" />
        </button>
        <button type="button" onClick={waehle(onNeueInvestition)}>
          <TrendingUp size={SYMBOL.normal} aria-hidden="true" /><span>Neue Investition</span><ChevronRight size={SYMBOL.text} aria-hidden="true" />
        </button>
      </div>
    </Dialog>
  );
}
