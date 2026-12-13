import { useId, type ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { SYMBOL } from "../lib/symbolGroessen.ts";

// Feld für eine Adresse mit Knopf zum Öffnen (Online-Banking je Konto, Broker fürs Depot).

interface Props {
  label: string;
  value: string | null | undefined;
  placeholder: string;
  onSave: (link: string) => void;
  /** Umgebende Klasse: im Detail `asset-feld`, über Liste und Detail `asset-kopf-feld`. */
  className?: string;
  /** Zusatz unter dem Feld, z. B. eine Fehlermeldung. */
  children?: ReactNode;
}

export default function LinkFeld({ label, value, placeholder, onSave, className = "asset-feld", children }: Props) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id}>{label}</label>
      <div className="asset-feld-zeile">
        <input id={id} type="url" placeholder={placeholder} defaultValue={value ?? ""} onBlur={(e) => onSave(e.target.value)} />
        {value && (
          <a className="icon-btn" href={value} target="_blank" rel="noopener noreferrer" aria-label="Link öffnen">
            <ExternalLink size={SYMBOL.text} />
          </a>
        )}
      </div>
      {children}
    </div>
  );
}
