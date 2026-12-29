import { useState } from "react";
import { createEntry, updateEntry } from "../daten/api.ts";
import { startMonat, fehlertext } from "../lib/eingabeHelpers.ts";
import type { Eintrag, Kontostand, PositionsWert } from "../lib/typen.ts";

// Gemeinsame Grundlage von „Neuer Bestand“ und „Neue Investition“: Monatswahl, vorhandener Eintrag
// und Speichern. Was erfasst und vorausgefüllt wird, regelt jede Maske selbst.

/** Aktive Einträge und solche, für die der Monat schon einen Wert hat. */
export const feldEintraege = <T extends { id: string; aktiv?: boolean }>(
  eintraege: readonly T[],
  werte: Record<string, unknown> | undefined,
): T[] => eintraege.filter((e) => e.aktiv || werte?.[e.id] !== undefined);

export function useMonatsMaske(entries: readonly Eintrag[], lockedMonat: string | null, onSaved: () => void) {
  const [monatName, setMonatName] = useState(() => startMonat(lockedMonat).name);
  const [jahr, setJahr] = useState(() => startMonat(lockedMonat).jahr);
  const monat = `${monatName} ${jahr}`;
  const istGesperrt = lockedMonat !== null;
  const bestehenderEintrag = entries.find((e) => e.monat === monat) || null;

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const speichere = async (werte: { konten: Record<string, Kontostand>; positionen: Record<string, PositionsWert> }) => {
    setSaving(true);
    try {
      if (bestehenderEintrag) {
        await updateEntry(monat, werte);
      } else {
        await createEntry({ monat, ...werte });
      }
      onSaved();
    } catch (e) {
      setError(fehlertext(e));
    } finally {
      setSaving(false);
    }
  };

  return {
    monatName, jahr, monat, istGesperrt, bestehenderEintrag, error, setError, saving, speichere,
    /** Für `<MonatsWahl>`. */
    monatsWahl: {
      monatName, jahr, gesperrt: istGesperrt,
      // Eine Fehlermeldung gehört zum bisherigen Monat und verschwindet beim Wechsel.
      onChange: (m: string, j: string) => { setMonatName(m); setJahr(j); setError(""); },
    },
  };
}
