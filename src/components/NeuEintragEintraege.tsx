import { Wallet, TrendingUp } from "lucide-react";
import { SYMBOL } from "../lib/symbolGroessen.ts";

// Die zwei Einträge des Menüs „Neuer Eintrag“: in der Sidebar (Mac). Am iPhone: NeuEintragBlatt.

interface Props {
  schliessen: () => void;
  onNeuerBestand: () => void;
  onNeueInvestition: () => void;
}

export default function NeuEintragEintraege({ schliessen, onNeuerBestand, onNeueInvestition }: Props) {
  const waehle = (aktion: () => void) => () => {
    schliessen();
    aktion();
  };
  return (
    <>
      <button type="button" className="add-menu-item" onClick={waehle(onNeuerBestand)}>
        <Wallet size={SYMBOL.text} aria-hidden="true" /> Neuer Bestand
      </button>
      <button type="button" className="add-menu-item" onClick={waehle(onNeueInvestition)}>
        <TrendingUp size={SYMBOL.text} aria-hidden="true" /> Neue Investition
      </button>
    </>
  );
}
