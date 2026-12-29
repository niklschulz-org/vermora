import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Plus, ChevronLeft } from "lucide-react";
import "./styles/global.css";
import UebersichtTab from "./components/UebersichtTab.tsx";
import KontenTab from "./components/KontenTab.tsx";
import DepotTab from "./components/DepotTab.tsx";
import BestandMaske from "./components/BestandMaske.tsx";
import InvestitionMaske from "./components/InvestitionMaske.tsx";
import EinstellungenTab from "./components/EinstellungenTab.tsx";
import RebalancingModal from "./components/RebalancingModal.tsx";
import ImportVorschau from "./components/ImportVorschau.tsx";
import UpdateHinweis from "./components/UpdateHinweis.tsx";
import Sidebar from "./components/Sidebar.tsx";
import TabLeiste from "./components/TabLeiste.tsx";
import MehrSeite from "./components/MehrSeite.tsx";
import NeuEintragBlatt from "./components/NeuEintragBlatt.tsx";
import { nachDemBlatt } from "./components/useBlatt.ts";
import { getState, updateEntry, deleteEntry, exportBackup, pruefeSicherung, importiereSicherung, letzteAenderung } from "./daten/api.ts";
import { importWarnung, type GeleseneSicherung, type ImportWarnung } from "./daten/backup.ts";
import { sichereDauerhaftenSpeicher } from "./daten/speicher.ts";
import { fmtZeitpunkt } from "./lib/format.ts";
import { sichtbareMonate, standDatumFuerTab } from "./lib/monatsauswahl.ts";
import { positionenFuerRebalancing } from "./lib/aktuellePositionen.ts";
import { SEITEN_TITEL, seiteAusAdresse, adresseFuerSeite, type Seite } from "./lib/seiten.ts";
import type { Zustand } from "./daten/datenschicht.ts";
import type { Eintrag } from "./lib/typen.ts";
import { SYMBOL } from "./lib/symbolGroessen.ts";

interface EintragsMaske {
  open: boolean;
  art: "bestand" | "investition" | null;
  /** Fest zu bearbeitender Monat; `null` = frei wählbar. */
  monat: string | null;
  /** Käufe aus dem Rebalancing-Rechner für die Investitionsmaske. */
  vorgabe?: Record<string, number>;
}

const meldung = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export default function App() {
  // Gewählte Seite; steht auch in der Adresse (#konten, #depot), damit sie beim Neuladen bleibt.
  const [seite, setSeite] = useState<Seite>(() => seiteAusAdresse(window.location.hash));
  const [state, setState] = useState<Zustand | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  // Ergebnis des letzten Imports; steht dort, wo importiert wurde, bis zum Seitenwechsel oder neuen Import.
  const [importMeldung, setImportMeldung] = useState<{ ok: boolean; text: string } | null>(null);
  const [entryModal, setEntryModal] = useState<EintragsMaske>({ open: false, art: null, monat: null });
  const [rebalancingOpen, setRebalancingOpen] = useState(false);
  const [neuBlatt, setNeuBlatt] = useState(false);
  // Geprüfte, noch nicht eingelesene Sicherung (Vorschau wird angezeigt).
  const [pendingImport, setPendingImport] = useState<{ dateiname: string; sicherung: GeleseneSicherung; warnung: ImportWarnung | null } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inhaltRef = useRef<HTMLElement>(null);
  // Am Mac scrollt das Fenster, am iPhone nur der Inhaltsbereich (src/styles/iphone.css).
  const nachOben = () => {
    window.scrollTo(0, 0);
    inhaltRef.current?.scrollTo(0, 0);
  };

  // Seite folgt der Adresse, falls diese von außen geändert wird (z. B. Lesezeichen, Zurück).
  useEffect(() => {
    const beiAdresse = () => {
      setSeite(seiteAusAdresse(window.location.hash));
      setImportMeldung(null);
      nachOben();
    };
    window.addEventListener("hashchange", beiAdresse);
    return () => window.removeEventListener("hashchange", beiAdresse);
  }, []);

  const refresh = () => getState().then(setState).catch((e: unknown) => setLoadError(meldung(e)));

  useEffect(() => {
    refresh();
    // Dauerhafter Speicher (Plan 6.3): beim Start erbeten; das Ergebnis wird nicht angezeigt.
    void sichereDauerhaftenSpeicher("storage" in navigator ? navigator.storage : undefined);
  }, []);

  const waehleSeite = (neu: Seite) => {
    setSeite(neu);
    setImportMeldung(null);
    // Eine neu geöffnete Seite beginnt immer ganz oben, nicht an der Scroll-Position der vorigen.
    nachOben();
    const { pathname, search } = window.location;
    window.history.replaceState(null, "", `${pathname}${search}${adresseFuerSeite(neu)}`);
  };
  // Ohne Daten bleibt das Gerüst mit Kopf und Leiste stehen; an die Stelle des Inhalts treten Meldung
  // und „Neu laden“. Eintragen, Rechner und Sicherung fehlen, weil sich nichts speichern ließe.
  if (loadError) {
    return (
      <div className="ledger-root app-shell">
        <Sidebar seite={seite} onSeite={waehleSeite} />
        <main className="app-inhalt" ref={inhaltRef}>
          <header className="seiten-kopf">
            <div className="seiten-titel">
              <h1>{SEITEN_TITEL[seite]}</h1>
            </div>
          </header>
          <div className="ladefehler">
            <div className="save-error" role="alert">Daten konnten nicht geladen werden.</div>
            <div className="ladefehler-grund">{loadError}</div>
            <button type="button" className="btn-primary" onClick={() => window.location.reload()}>Neu laden</button>
          </div>
        </main>
        <TabLeiste seite={seite} onSeite={waehleSeite} />
      </div>
    );
  }
  if (!state) {
    return <div className="ledger-root loading-screen">Lade Daten …</div>;
  }

  const { konten, positionen, entries, updatedAt, depotLink, depotFarbe } = state;
  const zeitpunkt = fmtZeitpunkt(updatedAt);
  // Der Rebalancing-Rechner hängt jetzt am globalen Menü statt am Depot-Tab, ist also
  // unabhängig vom aktuell aktiven Tab nutzbar — die Positionsdaten werden hier einmal
  // zentral ermittelt.
  const rebalancingPositionen = positionenFuerRebalancing(entries, positionen);

  const sichtbareEntries = sichtbareMonate(entries);
  const standDatum = standDatumFuerTab(entries, seite);

  const closeEntryModal = () => setEntryModal({ open: false, art: null, monat: null });
  const handleEntrySaved = () => {
    closeEntryModal();
    nachDemBlatt(() => void refresh());
  };
  const openCreateBestand = () => setEntryModal({ open: true, art: "bestand", monat: null });
  const openCreateInvestition = () => setEntryModal({ open: true, art: "investition", monat: null });
  // Der Bearbeiten-Stift in Konten-/Depot-Tab bearbeitet immer den Bestand (Konten + Depot-
  // Anteile/Kurs) für den jeweiligen Monat — für die Investition gibt es keinen eigenen Stift,
  // die läuft ausschließlich über den "+"-Button (dort mit freier Monatswahl inkl. Vorbefüllung).
  const openEditEntry = (entry: Eintrag) => setEntryModal({ open: true, art: "bestand", monat: entry.monat });


  // Löschen ist strikt auf den jeweiligen Tab und Monat beschränkt: aus dem Konten-Tab wird nur der
  // Konten-Teil des Monats geleert (Depot-Werte desselben Monats sowie alle anderen Monate bleiben
  // unangetastet) und umgekehrt — die jeweils andere Seite wird von dieser Aktion nie verändert. Ist
  // die andere Seite bereits leer (z. B. weil sie zuvor unabhängig davon schon gelöscht wurde), bleibt
  // vom Monat nichts mehr übrig; der leere Eintrag wird dann komplett entfernt, statt als 0 €-Geisterzeile
  // liegen zu bleiben.
  const handleScopedDelete = async (monat: string, scope: "konten" | "positionen") => {
    try {
      const entry = entries.find((e) => e.monat === monat);
      if (!entry) return;
      const neueKonten = scope === "konten" ? {} : entry.konten;
      const neuePositionen = scope === "positionen" ? {} : entry.positionen;
      const bleibtLeer = Object.keys(neueKonten).length === 0 && Object.keys(neuePositionen).length === 0;
      if (bleibtLeer) {
        await deleteEntry(monat);
      } else {
        await updateEntry(monat, { konten: neueKonten, positionen: neuePositionen });
      }
      refresh();
    } catch (e) {
      setActionError(meldung(e));
    }
  };

  const dateiauswahlLeeren = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
  };
  // Prüft die Datei sofort und zeigt die Vorschau; eine ungültige Datei wird gar nicht erst angeboten.
  const handleImportPick = async (ev: ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    setImportMeldung(null);
    setPendingImport(null);
    try {
      const [sicherung, geraetStand] = await Promise.all([pruefeSicherung(file), letzteAenderung()]);
      setPendingImport({ dateiname: file.name, sicherung, warnung: importWarnung(geraetStand, sicherung.stand) });
    } catch (e) {
      setImportMeldung({ ok: false, text: `„${file.name}“ lässt sich nicht einlesen: ${meldung(e)}` });
      dateiauswahlLeeren();
    }
  };
  const confirmImport = async () => {
    if (!pendingImport) return;
    try {
      await importiereSicherung(pendingImport.sicherung);
      setPendingImport(null);
      dateiauswahlLeeren();
      refresh();
      setImportMeldung({ ok: true, text: `„${pendingImport.dateiname}“ wurde importiert.` });
    } catch (e) {
      // Die Vorschau schließen, sonst läge die Meldung verdeckt dahinter.
      cancelImport();
      setImportMeldung({ ok: false, text: meldung(e) });
    }
  };
  const cancelImport = () => {
    setPendingImport(null);
    dateiauswahlLeeren();
  };

  return (
    <div className="ledger-root app-shell">
      <Sidebar
        seite={seite}
        onSeite={waehleSeite}
        aktionen={{
          onNeuerBestand: openCreateBestand,
          onNeueInvestition: openCreateInvestition,
          onRebalancing: () => setRebalancingOpen(true),
          onExport: exportBackup,
          onImport: () => fileInputRef.current?.click(),
        }}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        hidden
        onChange={handleImportPick}
      />

      <main className="app-inhalt" ref={inhaltRef}>
        <header className="seiten-kopf">
          {seite === "einstellungen" && (
            <button type="button" className="kopf-zurueck" onClick={() => waehleSeite("mehr")} aria-label="Zurück zu Mehr">
              <ChevronLeft size={SYMBOL.leiste} />
            </button>
          )}
          <div className="seiten-titel">
            <h1>{SEITEN_TITEL[seite]}</h1>
            {seite !== "einstellungen" && seite !== "mehr" && (
              <div className="seiten-stand">
                Stand {standDatum}
                {zeitpunkt && <span className="zeitpunkt">Zuletzt geändert {zeitpunkt}</span>}
              </div>
            )}
          </div>
          {seite !== "einstellungen" && seite !== "mehr" && (
            <button type="button" className="kopf-neu" aria-label="Neuer Eintrag" aria-haspopup="dialog" onClick={() => setNeuBlatt(true)}>
              <Plus size={SYMBOL.leiste} aria-hidden="true" />
            </button>
          )}
        </header>

        {neuBlatt && (
          <NeuEintragBlatt onClose={() => setNeuBlatt(false)} onNeuerBestand={openCreateBestand} onNeueInvestition={openCreateInvestition} />
        )}

        <UpdateHinweis eingabeOffen={entryModal.open || rebalancingOpen || pendingImport !== null} />

        {pendingImport && (
          <ImportVorschau
            dateiname={pendingImport.dateiname}
            sicherung={pendingImport.sicherung}
            warnung={pendingImport.warnung}
            onSichern={exportBackup}
            onBestaetigen={confirmImport}
            onAbbrechen={cancelImport}
          />
        )}
        {actionError && <div className="save-error">{actionError}</div>}
        {importMeldung && (
          <div className={importMeldung.ok ? "save-ok" : "save-error"} role={importMeldung.ok ? "status" : "alert"}>{importMeldung.text}</div>
        )}

        {/* Alle Seiten bestehen aus eigenen Karten (Plan 7.3–7.5). */}
        {seite === "uebersicht" && <UebersichtTab entries={sichtbareEntries} konten={konten} depotFarbe={depotFarbe} />}
        {seite === "konten" && (
          <KontenTab
            entries={sichtbareEntries}
            konten={konten}
            onEditEntry={openEditEntry}
            onDeleteEntry={(monat) => handleScopedDelete(monat, "konten")}
          />
        )}
        {seite === "depot" && (
          <DepotTab
            entries={sichtbareEntries}
            positionen={positionen}
            onEditEntry={openEditEntry}
            onDeleteEntry={(monat) => handleScopedDelete(monat, "positionen")}
          />
        )}
        {seite === "mehr" && (
          <MehrSeite
            onRebalancing={() => setRebalancingOpen(true)}
            onExport={exportBackup}
            onImport={() => fileInputRef.current?.click()}
            onEinstellungen={() => waehleSeite("einstellungen")}
          />
        )}
        {seite === "einstellungen" && (
          <EinstellungenTab
            konten={konten}
            positionen={positionen}
            depotLink={depotLink}
            depotFarbe={depotFarbe}
            appInfo={{ version: __APP_VERSION__ }}
            onChanged={refresh}
          />
        )}
      </main>
      <TabLeiste seite={seite} onSeite={waehleSeite} />

      {entryModal.open && entryModal.art === "bestand" && (
        <BestandMaske
          konten={konten}
          positionen={positionen}
          entries={entries}
          lockedMonat={entryModal.monat}
          onClose={closeEntryModal}
          onSaved={handleEntrySaved}
        />
      )}
      {entryModal.open && entryModal.art === "investition" && (
        <InvestitionMaske
          positionen={positionen}
          entries={entries}
          lockedMonat={entryModal.monat}
          vorgabe={entryModal.vorgabe}
          onClose={closeEntryModal}
          onSaved={handleEntrySaved}
        />
      )}
      {rebalancingOpen && (
        <RebalancingModal
          positionen={rebalancingPositionen}
          onClose={() => setRebalancingOpen(false)}
          onUebernehmen={(vorgabe) => {
            setRebalancingOpen(false);
            setEntryModal({ open: true, art: "investition", monat: null, vorgabe });
          }}
        />
      )}
    </div>
  );
}
