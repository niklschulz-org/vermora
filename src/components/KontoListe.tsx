import type { ReactNode } from "react";
import useIstIPhone from "./useIstIPhone.ts";

/** Kontokarten: am Mac nebeneinander, am iPhone als Zeilen einer gemeinsamen Karte (Plan 7.9). */
export default function KontoListe({ children }: { children: ReactNode }) {
  const iphone = useIstIPhone();
  return <div className={iphone ? "panel-card konto-liste" : "accounts-row"}>{children}</div>;
}
