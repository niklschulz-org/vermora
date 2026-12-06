import { ICON_KEYS, normalizeIcon, type IconKey } from "./iconSchluessel.ts";

// Konten und Positionen nutzen dieselbe Auswahl (iconSchluessel.ts); nur das Standard-Symbol unterscheidet sich.
export const POSITION_ICON_KEYS = ICON_KEYS;
export type PositionIconKey = IconKey;

export const DEFAULT_POSITION_ICON: PositionIconKey = "globe";

export const normalizePositionIcon = (icon: unknown): PositionIconKey => normalizeIcon(icon, DEFAULT_POSITION_ICON);
