import type { ReactNode } from "react";

// Kennzahl in einer Karte: großer Wert, darunter die Beschriftung. Steht in einer `.kennzahl-reihe`.

interface Props {
  wert: ReactNode;
  label: string;
  /** Ton des Werts, z. B. `ton-gut`. */
  ton?: string;
}

export default function Kennzahl({ wert, label, ton }: Props) {
  return (
    <div className="kennzahl-box">
      <div className={ton ? `kennzahl-wert num ${ton}` : "kennzahl-wert num"}>{wert}</div>
      <div className="kennzahl-label">{label}</div>
    </div>
  );
}
