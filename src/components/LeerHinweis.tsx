import type { ReactNode } from "react";

/** Karte, die erklärt, warum noch nichts zu sehen ist, und was zu tun ist. */
export default function LeerHinweis({ children }: { children: ReactNode }) {
  return <div className="panel-card karte leer-hinweis">{children}</div>;
}
