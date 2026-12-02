export const KONTO_ICON_KEYS = [
  "wallet",
  "piggy-bank",
  "landmark",
  "credit-card",
  "banknote",
  "building-2",
  "coins",
  "euro",
] as const;

export type KontoIconKey = (typeof KONTO_ICON_KEYS)[number];

export const DEFAULT_KONTO_ICON: KontoIconKey = "wallet";

const istKontoIconKey = (icon: unknown): icon is KontoIconKey => KONTO_ICON_KEYS.some((key) => key === icon);

export function normalizeKontoIcon(icon: unknown): KontoIconKey {
  return istKontoIconKey(icon) ? icon : DEFAULT_KONTO_ICON;
}
