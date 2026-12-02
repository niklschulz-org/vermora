import { Globe2, Sparkles, TrendingUp, BarChart3, LineChart, Coins, Landmark, PiggyBank, type LucideIcon } from "lucide-react";
import { POSITION_ICON_KEYS, DEFAULT_POSITION_ICON, normalizePositionIcon, type PositionIconKey } from "../../shared/positionIconKeys.ts";

const ICON_COMPONENTS: Record<PositionIconKey, LucideIcon> = {
  globe: Globe2,
  sparkles: Sparkles,
  "trending-up": TrendingUp,
  "bar-chart": BarChart3,
  "line-chart": LineChart,
  coins: Coins,
  landmark: Landmark,
  "piggy-bank": PiggyBank,
};

const ICON_LABELS: Record<PositionIconKey, string> = {
  globe: "Welt",
  sparkles: "Schwellenländer",
  "trending-up": "Wachstum",
  "bar-chart": "Balkendiagramm",
  "line-chart": "Liniendiagramm",
  coins: "Münzen",
  landmark: "Bank/Institut",
  "piggy-bank": "Sparschwein",
};

export const POSITION_ICON_OPTIONEN = POSITION_ICON_KEYS.map((key) => ({ key, label: ICON_LABELS[key] }));

export function getPositionIcon(iconKey: unknown): LucideIcon {
  return ICON_COMPONENTS[normalizePositionIcon(iconKey)];
}

export { DEFAULT_POSITION_ICON };
