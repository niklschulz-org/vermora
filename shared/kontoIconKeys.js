export const KONTO_ICON_KEYS = [
  "wallet",
  "piggy-bank",
  "landmark",
  "credit-card",
  "banknote",
  "building-2",
  "coins",
  "euro",
];

export const DEFAULT_KONTO_ICON = "wallet";

export function normalizeKontoIcon(icon) {
  return KONTO_ICON_KEYS.includes(icon) ? icon : DEFAULT_KONTO_ICON;
}
