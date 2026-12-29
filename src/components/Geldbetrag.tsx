import { fmtEURFull } from "../lib/format.ts";

// Zeigt einen Euro-Betrag mit 2 Nachkommastellen, wobei die Nachkommastellen
// am Mac kleiner dargestellt werden als der Rest der Zahl; am iPhone gleich groß (iphone.css).
export default function Geldbetrag({ value }: { value: number }) {
  const formatted = fmtEURFull(value);
  const match = formatted.match(/^(.*)(,\d{2})(.*)$/);
  if (!match) return formatted;
  const [, ganzzahl, kommaUndNachkommastellen, rest] = match;
  return (
    <>
      {ganzzahl}
      <span className="nachkommastellen">{kommaUndNachkommastellen}</span>
      {rest}
    </>
  );
}
