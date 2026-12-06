import { ICON_KEYS, normalizeIcon, type IconKey } from "./iconSchluessel.ts";

// Konten und Positionen nutzen dieselbe Auswahl (iconSchluessel.ts); nur das Standard-Symbol unterscheidet sich.
export const KONTO_ICON_KEYS = ICON_KEYS;
export type KontoIconKey = IconKey;

export const DEFAULT_KONTO_ICON: KontoIconKey = "wallet";

export const normalizeKontoIcon = (icon: unknown): KontoIconKey => normalizeIcon(icon, DEFAULT_KONTO_ICON);
