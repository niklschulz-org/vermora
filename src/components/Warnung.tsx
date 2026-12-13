import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { SYMBOL } from "../lib/symbolGroessen.ts";

/** Gelbe Warnung mit Symbol: Speichern oder Importieren hätte Folgen. */
export default function Warnung({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={className ? `warn-box ${className}` : "warn-box"}>
      <AlertTriangle size={SYMBOL.text} />
      {children}
    </div>
  );
}
