import { LayoutDashboard, Wallet, TrendingUp, Ellipsis, Settings, type LucideIcon } from "lucide-react";
import type { Seite } from "../lib/seiten.ts";

/** Symbol je Seite, gemeinsam für Sidebar (Mac) und Tab-Leiste (iPhone). */
export const SEITEN_SYMBOL: Record<Seite, LucideIcon> = {
  uebersicht: LayoutDashboard,
  konten: Wallet,
  depot: TrendingUp,
  mehr: Ellipsis,
  einstellungen: Settings,
};
