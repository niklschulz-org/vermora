import { Wallet, PiggyBank, Landmark, CreditCard, Banknote, Building2, Coins, Euro, type LucideIcon } from "lucide-react";
import { KONTO_ICON_KEYS, DEFAULT_KONTO_ICON, normalizeKontoIcon, type KontoIconKey } from "../../shared/kontoIconKeys.ts";

const ICON_COMPONENTS: Record<KontoIconKey, LucideIcon> = {
  wallet: Wallet,
  "piggy-bank": PiggyBank,
  landmark: Landmark,
  "credit-card": CreditCard,
  banknote: Banknote,
  "building-2": Building2,
  coins: Coins,
  euro: Euro,
};

const ICON_LABELS: Record<KontoIconKey, string> = {
  wallet: "Portemonnaie",
  "piggy-bank": "Sparschwein",
  landmark: "Bank/Institut",
  "credit-card": "Kreditkarte",
  banknote: "Banknote",
  "building-2": "Gebäude",
  coins: "Münzen",
  euro: "Euro",
};

export const KONTO_ICON_OPTIONEN = KONTO_ICON_KEYS.map((key) => ({ key, label: ICON_LABELS[key] }));

export function getKontoIcon(iconKey: unknown): LucideIcon {
  return ICON_COMPONENTS[normalizeKontoIcon(iconKey)];
}

export { DEFAULT_KONTO_ICON };
