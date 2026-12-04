import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Plus, Menu, Settings, Scale, Wallet, TrendingUp, X } from "lucide-react";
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
import { getState, updateEntry, deleteEntry, exportBackup, pruefeSicherung, importiereSicherung, letzteAenderung } from "./daten/api.ts";
import { importWarnung, type GeleseneSicherung, type ImportWarnung } from "./daten/backup.ts";
import { sichereDauerhaftenSpeicher, istInstalliert, type SpeicherStatus } from "./daten/speicher.ts";
import { fmtZeitpunkt } from "./lib/format.ts";
import { sichtbareMonate, standDatumFuerTab } from "./lib/monatsauswahl.ts";
import { aktuellePositionenMitBestand } from "./lib/aktuellePositionen.ts";
import type { Zustand } from "./daten/datenschicht.ts";
import type { Eintrag } from "./lib/typen.ts";

interface EintragsMaske {
  open: boolean;
  art: "bestand" | "investition" | null;
  /** Fest zu bearbeitender Monat; `null` = frei wählbar. */
  monat: string | null;
}

const meldung = (e: unknown): string => (e instanceof Error ? e.message : String(e));

// Schließt ein Dropdown bei Klick außerhalb seines Bereichs.
const klickAusserhalb = (bereich: HTMLElement | null, ev: MouseEvent): boolean =>
  bereich !== null && ev.target instanceof Node && !bereich.contains(ev.target);

export default function App() {
  const [tab, setTab] = useState("uebersicht");
  const [state, setState] = useState<Zustand | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [entryModal, setEntryModal] = useState<EintragsMaske>({ open: false, art: null, monat: null });
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [verwaltungOpen, setVerwaltungOpen] = useState(false);
  const [rebalancingOpen, setRebalancingOpen] = useState(false);
  // Geprüfte, noch nicht eingelesene Sicherung (Vorschau wird angezeigt).
  // Hinweis nach dem Speichern eines Monats, ein Backup zu machen (bis zum Sichern oder Schließen).
  const [backupHinweis, setBackupHinweis] = useState(false);
  const [pendingImport, setPendingImport] = useState<{ dateiname: string; sicherung: GeleseneSicherung; warnung: ImportWarnung | null } | null>(null);
  // Dauerhafter Speicher (Plan 6.3): beim Start erbeten, Anzeige in den Einstellungen.
  const [speicher, setSpeicher] = useState<SpeicherStatus>("unbekannt");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const addMenuRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Schließt das "+"-Dropdown bei Klick außerhalb.
  useEffect(() => {
    if (!addMenuOpen) return;
    const handleClick = (ev: MouseEvent) => {
      if (klickAusserhalb(addMenuRef.current, ev)) setAddMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [addMenuOpen]);

  // Schließt das Menü-Dropdown bei Klick außerhalb.
  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (ev: MouseEvent) => {
      if (klickAusserhalb(menuRef.current, ev)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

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
  const standDatum = standDatumFuerTab(entries, tab);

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
  const openCreateBestand = () => {
    setEntryModal({ open: true, art: "bestand", monat: null });
    setAddMenuOpen(false);
  };
  const openCreateInvestition = () => {
    setEntryModal({ open: true, art: "investition", monat: null });
    setAddMenuOpen(false);
  };
  // Der Bearbeiten-Stift in Konten-/Depot-Tab bearbeitet immer den Bestand (Konten + Depot-
  // Anteile/Kurs) für den jeweiligen Monat — für die Investition gibt es keinen eigenen Stift,
  // die läuft ausschließlich über den "+"-Button (dort mit freier Monatswahl inkl. Vorbefüllung).
  const openEditEntry = (entry: Eintrag) => setEntryModal({ open: true, art: "bestand", monat: entry.monat });

  const openRebalancing = () => {
    setRebalancingOpen(true);
    setMenuOpen(false);
  };
  const openVerwaltung = () => {
    setVerwaltungOpen(true);
    setMenuOpen(false);
  };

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
    <div className="ledger-root">
      <div className="panel-card head-panel">
        <div className="eyebrow">
          <span>Vermögensübersicht</span>
          <span className="eyebrow-right">
            Stand {standDatum}
            {zeitpunkt && <span className="zeitpunkt">Zuletzt geändert {zeitpunkt}</span>}
          </span>
        </div>

        <div className="tabs-row">
          <div className="tabs">
            <button className={`tab-btn ${tab === "uebersicht" ? "active" : ""}`} onClick={() => setTab("uebersicht")}>
              Übersicht
            </button>
            <button className={`tab-btn ${tab === "konten" ? "active" : ""}`} onClick={() => setTab("konten")}>
              Konten
            </button>
            <button className={`tab-btn ${tab === "depot" ? "active" : ""}`} onClick={() => setTab("depot")}>
              Depot
            </button>
          </div>
          <div className="header-actions">
            <div className="add-menu-wrap" ref={menuRef}>
              <button
                className="add-btn secondary"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Menü"
                aria-haspopup="true"
                aria-expanded={menuOpen}
              >
                <Menu size={15} />
              </button>
              {menuOpen && (
                <div className="add-menu">
                  <button type="button" className="add-menu-item" onClick={openRebalancing}>
                    <Scale size={14} /> Rebalancing-Rechner
                  </button>
                  <button type="button" className="add-menu-item" onClick={openVerwaltung}>
                    <Settings size={14} /> Einstellungen
                  </button>
                </div>
              )}
            </div>
            <div className="add-menu-wrap" ref={addMenuRef}>
              <button
                className="add-btn"
                onClick={() => setAddMenuOpen((o) => !o)}
                aria-label="Neuen Eintrag hinzufügen"
                aria-haspopup="true"
                aria-expanded={addMenuOpen}
              >
                <Plus size={15} />
              </button>
              {addMenuOpen && (
                <div className="add-menu">
                  <button type="button" className="add-menu-item" onClick={openCreateBestand}>
                    <Wallet size={14} /> Neuer Bestand
                  </button>
                  <button type="button" className="add-menu-item" onClick={openCreateInvestition}>
                    <TrendingUp size={14} /> Neue Investition
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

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

      <div className="panel-card content-panel">
        {tab === "uebersicht" && <UebersichtTab entries={sichtbareEntries} konten={konten} />}
        {tab === "konten" && (
          <KontenTab
            entries={sichtbareEntries}
            konten={konten}
            onEditEntry={openEditEntry}
            onDeleteEntry={(monat) => handleScopedDelete(monat, "konten")}
          />
        )}
        {tab === "depot" && (
          <DepotTab
            entries={sichtbareEntries}
            positionen={positionen}
            onEditEntry={openEditEntry}
            onDeleteEntry={(monat) => handleScopedDelete(monat, "positionen")}
          />
        )}

        {actionError && <div className="save-error">{actionError}</div>}

        <div className="footnote">
          Über den „+“-Button trägst du „Neuer Bestand“ (Konten + Depot-Anteile/Kurs) und „Neue Investition“
          (Depot-Käufe) getrennt ein — wähl dort einen bestehenden Monat, um ihn zu bearbeiten. Bestehende
          Bestandswerte bearbeitest oder löschst du auch direkt in der Monatsübersicht im Tab Konten bzw. Depot
          — die Übersicht selbst ist nur lesend. Konten und Depot-Positionen (Namen, Icons, Links) verwaltest du
          über Menü → Einstellungen — deaktivierte Konten bleiben in der Historie sichtbar, werden aber bei neuen
          Monaten nicht mehr abgefragt. Den Rebalancing-Rechner findest du ebenfalls im Menü.
        </div>

        <div className="footer-actions">
          <button type="button" className="btn-secondary" onClick={sichern}>Exportieren</button>
          <button type="button" className="btn-secondary" onClick={() => fileInputRef.current?.click()}>Importieren</button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: "none" }}
            onChange={handleImportPick}
          />
        </div>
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
      </div>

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
