export const POSITION_ICON_KEYS = [
  "globe",
  "sparkles",
  "trending-up",
  "bar-chart",
  "line-chart",
  "coins",
  "landmark",
  "piggy-bank",
];

export const DEFAULT_POSITION_ICON = "globe";

export function normalizePositionIcon(icon) {
  return POSITION_ICON_KEYS.includes(icon) ? icon : DEFAULT_POSITION_ICON;
}
