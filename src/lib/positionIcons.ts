import type { LucideIcon } from "lucide-react";
import { ICON_OPTIONEN, getIconKomponente } from "./iconKatalog.ts";
import { DEFAULT_POSITION_ICON } from "./positionIconKeys.ts";

export const POSITION_ICON_OPTIONEN = ICON_OPTIONEN;

export const getPositionIcon = (iconKey: unknown): LucideIcon => getIconKomponente(iconKey, DEFAULT_POSITION_ICON);

export { DEFAULT_POSITION_ICON };
