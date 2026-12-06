import type { LucideIcon } from "lucide-react";
import { ICON_OPTIONEN, getIconKomponente } from "./iconKatalog.ts";
import { DEFAULT_KONTO_ICON } from "./kontoIconKeys.ts";

export const KONTO_ICON_OPTIONEN = ICON_OPTIONEN;

export const getKontoIcon = (iconKey: unknown): LucideIcon => getIconKomponente(iconKey, DEFAULT_KONTO_ICON);

export { DEFAULT_KONTO_ICON };
