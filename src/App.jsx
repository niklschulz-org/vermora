import { useEffect, useRef, useState } from "react";
import { Plus, Menu, Settings, Scale, Wallet, TrendingUp } from "lucide-react";
import "./styles/global.css";
import UebersichtTab from "./components/UebersichtTab.jsx";
import KontenTab from "./components/KontenTab.jsx";
import DepotTab from "./components/DepotTab.jsx";
import BestandMaske from "./components/BestandMaske.jsx";
import InvestitionMaske from "./components/InvestitionMaske.jsx";
import VerwaltungModal from "./components/VerwaltungModal.jsx";
import RebalancingModal from "./components/RebalancingModal.jsx";
import { getState, updateEntry, deleteEntry, exportBackup, importBackup } from "./lib/api.js";
import { fmtZeitpunkt, fmtDatumLang } from "./lib/format.js";
import { hatEchtenDepotBestand } from "./lib/berechnungen.js";
import { aktuellePositionenMitBestand } from "./lib/aktuellePositionen.js";
import { letzterTagDesMonats } from "../shared/monat.js";

export default function App() {
  const [tab, setTab] = useState("uebersicht");
  const [state, setState] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [entryModal, setEntryModal] = useState({ open: false, art: null, monat: null });
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [verwaltungOpen, setVerwaltungOpen] = useState(false);
  const [rebalancingOpen, setRebalancingOpen] = useState(false);
  const [pendingImportFile, setPendingImportFile] = useState(null);
  const fileInputRef = useRef(null);
  const addMenuRef = useRef(null);
  const menuRef = useRef(null);

  // Schließt das "+"-Dropdown bei Klick außerhalb.
  useEffect(() => {
    if (!addMenuOpen) return;
    const handleClick = (ev) => {
      if (addMenuRef.current && !addMenuRef.current.contains(ev.target)) setAddMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [addMenuOpen]);

  // Schließt das Menü-Dropdown bei Klick außerhalb.
  useEffect(() => {
    if (!menuOpen) return;
    const handleClick = (ev) => {
      if (menuRef.current && !menuRef.current.contains(ev.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [menuOpen]);

  const refresh = () => getState().then(setState).catch((e) => setLoadError(e.message));

  useEffect(() => {
    refresh();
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

  // Die Monatsübersicht in Konten- und Depot-Tab zeigt jeden Monat, der irgendwo Werte hat (auch nur
  // auf der jeweils anderen Seite) — so lässt sich z. B. ein Monat, der bisher nur Konto-Werte hatte,
  // im Depot-Tab per Bearbeiten-Stift nachträglich um Depot-Werte ergänzen. Headline/Kennzahlen der
  // Tabs beziehen sich dagegen nur auf Monate mit tatsächlichen Werten für ihren eigenen Bereich (siehe
  // kontenHistorie/depotHistorie in KontenTab/DepotTab). Die Übersicht blendet Monate aus, die in
  // beiden Bereichen leer sind, damit ein solcher „leerer" Monat nicht als 0 €-Stand erscheint.
  // depotEntries zählt nur Monate mit echtem Bestand (Anteile+Kurs) — eine reine Investition ohne
  // Bestand ist noch kein verlässlicher Depot-Datenpunkt (siehe hatEchtenDepotBestand).
  const kontenEntries = entries.filter((e) => Object.keys(e.konten || {}).length > 0);
  const depotEntries = entries.filter(hatEchtenDepotBestand);
  const sichtbareEntries = entries.filter(
    (e) => Object.keys(e.konten || {}).length > 0 || Object.keys(e.positionen || {}).length > 0
  );
  // Für das Stand-Datum zählt ein Monat nur mit echten Konten- oder Depot-Bestandsdaten — eine reine
  // Investition (ohne Anteile/Kurs) soll das Datum nicht schon auf sich ziehen.
  const datumsrelevanteEntries = entries.filter((e) => Object.keys(e.konten || {}).length > 0 || hatEchtenDepotBestand(e));
  const relevanteEntries = tab === "konten" ? kontenEntries : tab === "depot" ? depotEntries : datumsrelevanteEntries;
  const standDatum = relevanteEntries.length
    ? fmtDatumLang(letzterTagDesMonats(relevanteEntries[relevanteEntries.length - 1].monat))
    : "–";

  const closeEntryModal = () => setEntryModal({ open: false, art: null, monat: null });
  const handleEntrySaved = () => {
    closeEntryModal();
    refresh();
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
  const openEditEntry = (entry) => setEntryModal({ open: true, art: "bestand", monat: entry.monat });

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
  const handleScopedDelete = async (monat, scope) => {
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
      setActionError(e.message);
    }
  };

  const handleImportPick = (ev) => {
    const file = ev.target.files[0];
    if (file) setPendingImportFile(file);
  };
  const confirmImport = async () => {
    try {
      await importBackup(pendingImportFile);
      setPendingImportFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      refresh();
    } catch (e) {
      setActionError(e.message);
    }
  };
  const cancelImport = () => {
    setPendingImportFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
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
          <button type="button" className="btn-secondary" onClick={exportBackup}>Exportieren</button>
          <button type="button" className="btn-secondary" onClick={() => fileInputRef.current?.click()}>Importieren</button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            style={{ display: "none" }}
            onChange={handleImportPick}
          />
        </div>
        {pendingImportFile && (
          <div className="confirm-inline" style={{ justifyContent: "flex-start", marginTop: 8 }}>
            <span>Import ersetzt alle aktuellen Daten mit „{pendingImportFile.name}“. Fortfahren?</span>
            <button className="confirm-yes" onClick={confirmImport}>Ja</button>
            <button onClick={cancelImport}>Abbrechen</button>
          </div>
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
