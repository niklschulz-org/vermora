export const POSITION_ICON_KEYS = [
  "globe",
  "sparkles",
  "trending-up",
  "bar-chart",
  "line-chart",
  "coins",
  "landmark",
  "piggy-bank",
] as const;

export type PositionIconKey = (typeof POSITION_ICON_KEYS)[number];

export const DEFAULT_POSITION_ICON: PositionIconKey = "globe";

const istPositionIconKey = (icon: unknown): icon is PositionIconKey => POSITION_ICON_KEYS.some((key) => key === icon);

export function normalizePositionIcon(icon: unknown): PositionIconKey {
  return istPositionIconKey(icon) ? icon : DEFAULT_POSITION_ICON;
}
