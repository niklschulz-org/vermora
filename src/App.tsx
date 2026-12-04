import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { X } from "lucide-react";
import "./styles/global.css";
import UebersichtTab from "./components/UebersichtTab.tsx";
import KontenTab from "./components/KontenTab.tsx";
import DepotTab from "./components/DepotTab.tsx";
import BestandMaske from "./components/BestandMaske.tsx";
import InvestitionMaske from "./components/InvestitionMaske.tsx";
import VerwaltungModal from "./components/VerwaltungModal.tsx";
import RebalancingModal from "./components/RebalancingModal.tsx";
import ImportVorschau from "./components/ImportVorschau.tsx";
import UpdateHinweis from "./components/UpdateHinweis.tsx";
import Sidebar from "./components/Sidebar.tsx";
import { getState, updateEntry, deleteEntry, exportBackup, pruefeSicherung, importiereSicherung, letzteAenderung } from "./daten/api.ts";
import { importWarnung, type GeleseneSicherung, type ImportWarnung } from "./daten/backup.ts";
import { sichereDauerhaftenSpeicher, istInstalliert, type SpeicherStatus } from "./daten/speicher.ts";
import { fmtZeitpunkt } from "./lib/format.ts";
import { sichtbareMonate, standDatumFuerTab } from "./lib/monatsauswahl.ts";
import { aktuellePositionenMitBestand } from "./lib/aktuellePositionen.ts";
import { SEITEN_TITEL, seiteAusAdresse, adresseFuerSeite, type Seite } from "./lib/seiten.ts";
import type { Zustand } from "./daten/datenschicht.ts";
import type { Eintrag } from "./lib/typen.ts";

interface EintragsMaske {
  open: boolean;
  art: "bestand" | "investition" | null;
  /** Fest zu bearbeitender Monat; `null` = frei wählbar. */
  monat: string | null;
}

const meldung = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export default function App() {
  // Gewählte Seite; steht auch in der Adresse (#konten, #depot), damit sie beim Neuladen bleibt.
  const [seite, setSeite] = useState<Seite>(() => seiteAusAdresse(window.location.hash));
  const [state, setState] = useState<Zustand | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [entryModal, setEntryModal] = useState<EintragsMaske>({ open: false, art: null, monat: null });
  const [verwaltungOpen, setVerwaltungOpen] = useState(false);
  const [rebalancingOpen, setRebalancingOpen] = useState(false);
  // Geprüfte, noch nicht eingelesene Sicherung (Vorschau wird angezeigt).
  // Hinweis nach dem Speichern eines Monats, ein Backup zu machen (bis zum Sichern oder Schließen).
  const [backupHinweis, setBackupHinweis] = useState(false);
  const [pendingImport, setPendingImport] = useState<{ dateiname: string; sicherung: GeleseneSicherung; warnung: ImportWarnung | null } | null>(null);
  // Dauerhafter Speicher (Plan 6.3): beim Start erbeten, Anzeige in den Einstellungen.
  const [speicher, setSpeicher] = useState<SpeicherStatus>("unbekannt");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Seite folgt der Adresse, falls diese von außen geändert wird (z. B. Lesezeichen, Zurück).
  useEffect(() => {
    const beiAdresse = () => setSeite(seiteAusAdresse(window.location.hash));
    window.addEventListener("hashchange", beiAdresse);
    return () => window.removeEventListener("hashchange", beiAdresse);
  }, []);

  const refresh = () => getState().then(setState).catch((e: unknown) => setLoadError(meldung(e)));

  useEffect(() => {
    refresh();
    sichereDauerhaftenSpeicher("storage" in navigator ? navigator.storage : undefined).then(setSpeicher);
  }, []);

  // Verhindert, dass der Hauptbildschirm im Hintergrund mitscrollt, während ein Modal offen ist.
  useEffect(() => {
    const modalOffen = entryModal.open || verwaltungOpen || rebalancingOpen;
    document.body.style.overflow = modalOffen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [entryModal.open, verwaltungOpen, rebalancingOpen]);

  if (loadError) {
    return <div className="ledger-root error-screen">Daten konnten nicht geladen werden: {loadError}</div>;
  }
  if (!state) {
    return <div className="ledger-root loading-screen">Lade Daten …</div>;
  }

  const { konten, positionen, entries, updatedAt, depotLink } = state;
  const zeitpunkt = fmtZeitpunkt(updatedAt);
  // Der Rebalancing-Rechner hängt jetzt am globalen Menü statt am Depot-Tab, ist also
  // unabhängig vom aktuell aktiven Tab nutzbar — die Positionsdaten werden hier einmal
  // zentral ermittelt.
  const positionenFuerRebalancing = aktuellePositionenMitBestand(entries, positionen);

  const sichtbareEntries = sichtbareMonate(entries);
  const standDatum = standDatumFuerTab(entries, seite);

  const closeEntryModal = () => setEntryModal({ open: false, art: null, monat: null });
  const handleEntrySaved = () => {
    closeEntryModal();
    refresh();
    setBackupHinweis(true);
  };
  const sichern = async () => {
    await exportBackup();
    setBackupHinweis(false);
  };
  const waehleSeite = (neu: Seite) => {
    setSeite(neu);
    const { pathname, search } = window.location;
    window.history.replaceState(null, "", `${pathname}${search}${adresseFuerSeite(neu)}`);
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
    setActionError("");
    setPendingImport(null);
    try {
      const [sicherung, geraetStand] = await Promise.all([pruefeSicherung(file), letzteAenderung()]);
      setPendingImport({ dateiname: file.name, sicherung, warnung: importWarnung(geraetStand, sicherung.stand) });
    } catch (e) {
      setActionError(`„${file.name}“ lässt sich nicht einlesen: ${meldung(e)}`);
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
    } catch (e) {
      setActionError(meldung(e));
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
        onNeuerBestand={openCreateBestand}
        onNeueInvestition={openCreateInvestition}
        onRebalancing={() => setRebalancingOpen(true)}
        onEinstellungen={() => setVerwaltungOpen(true)}
        onExport={sichern}
        onImport={() => fileInputRef.current?.click()}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json"
        style={{ display: "none" }}
        onChange={handleImportPick}
      />

      <main className="app-inhalt">
        <header className="seiten-kopf">
          <h1>{SEITEN_TITEL[seite]}</h1>
          <div className="seiten-stand">
            Stand {standDatum}
            {zeitpunkt && <span className="zeitpunkt">Zuletzt geändert {zeitpunkt}</span>}
          </div>
        </header>

        <UpdateHinweis eingabeOffen={entryModal.open || verwaltungOpen || rebalancingOpen || pendingImport !== null} />

        {backupHinweis && (
          <div className="backup-hinweis" role="status">
            <span>Gespeichert. Denk an ein Backup, damit deine Daten nicht nur in diesem Browser liegen.</span>
            <button type="button" className="btn-secondary" onClick={sichern}>Jetzt sichern</button>
            <button type="button" className="icon-btn" onClick={() => setBackupHinweis(false)} aria-label="Hinweis schließen">
              <X size={14} />
            </button>
          </div>
        )}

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

        {/* Die Übersicht besteht aus eigenen Karten (Plan 7.3); Konten und Depot folgen in 7.4/7.5. */}
        {seite === "uebersicht" && <UebersichtTab entries={sichtbareEntries} konten={konten} />}
        {seite !== "uebersicht" && <div className="panel-card content-panel">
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
        </div>}
      </main>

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
          onClose={closeEntryModal}
          onSaved={handleEntrySaved}
        />
      )}
      {verwaltungOpen && (
        <VerwaltungModal
          konten={konten}
          positionen={positionen}
          depotLink={depotLink}
          appInfo={{
            version: __APP_VERSION__,
            speicher,
            installiert: istInstalliert(
              window.matchMedia("(display-mode: standalone)").matches,
              "standalone" in navigator ? navigator.standalone : undefined,
            ),
          }}
          onClose={() => setVerwaltungOpen(false)}
          onChanged={refresh}
        />
      )}
      {rebalancingOpen && (
        <RebalancingModal positionen={positionenFuerRebalancing} onClose={() => setRebalancingOpen(false)} />
      )}
    </div>
  );
}
