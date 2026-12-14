import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { dekodiereCsv } from "../lib/csvFormat.ts";

// Eine CSV-Datei annehmen, per Klick oder durch Hineinziehen (CSV-Import und Konfigurator). Die
// Datei wird nur im Browser gelesen; nach dem Verarbeiten hält nichts mehr auf sie.

export const leseCsvDatei = async (file: File): Promise<string> => dekodiereCsv(new Uint8Array(await file.arrayBuffer()));

export function useDateiAblage(verarbeite: (file: File) => Promise<void>) {
  const [zieht, setZieht] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const nimm = async (file: File | undefined) => {
    if (!file) return;
    await verarbeite(file);
    // Zurücksetzen, damit sich dieselbe Datei erneut wählen lässt.
    if (inputRef.current) inputRef.current.value = "";
  };

  return {
    /** true, solange eine Datei über der Fläche gehalten wird. */
    zieht,
    oeffnen: () => inputRef.current?.click(),
    /** Für die Fläche, die eine hineingezogene Datei annimmt. */
    ziehen: {
      onDragOver: (e: DragEvent) => { e.preventDefault(); setZieht(true); },
      // Beim Wechsel auf ein Element innerhalb der Fläche bleibt die Markierung stehen.
      onDragLeave: (e: DragEvent) => {
        if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setZieht(false);
      },
      onDrop: (e: DragEvent) => {
        e.preventDefault();
        setZieht(false);
        void nimm(e.dataTransfer.files?.[0]);
      },
    },
    /** Für das verborgene Dateifeld. */
    feld: {
      ref: inputRef,
      type: "file",
      hidden: true,
      onChange: (e: ChangeEvent<HTMLInputElement>) => void nimm(e.target.files?.[0]),
    },
  };
}
