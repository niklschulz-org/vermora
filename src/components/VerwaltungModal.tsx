import { useState, type DragEvent, type ReactNode } from "react";
import {
  Wallet, TrendingUp, X, Link as LinkIcon, ExternalLink, Target, Trash2, AlertTriangle,
  ChevronDown, ChevronUp, GripVertical, Smartphone,
} from "lucide-react";
import {
  createKonto, updateKonto, deleteKonto,
  createPosition, updatePosition, deletePosition,
  updateDepotLink,
} from "../daten/api.ts";
import { KONTO_ICON_OPTIONEN, getKontoIcon, DEFAULT_KONTO_ICON } from "../lib/kontoIcons.ts";
import { POSITION_ICON_OPTIONEN, getPositionIcon, DEFAULT_POSITION_ICON } from "../lib/positionIcons.ts";
import { FARB_OPTIONEN } from "../lib/farben.ts";
import { fehlertext } from "../lib/eingabeHelpers.ts";
import type { LucideIcon } from "lucide-react";
import type { Konto, Position } from "../lib/typen.ts";
import type { SpeicherStatus } from "../daten/speicher.ts";

interface LinkFeldProps {
  value: string | null | undefined;
  placeholder: string;
  onSave: (link: string) => void;
  indent?: boolean;
}

function LinkFeld({ value, placeholder, onSave, indent = true }: LinkFeldProps) {
  return (
    <div className={`verwaltung-detail-row${indent ? "" : " flach"}`}>
      <span className="icon-preview"><LinkIcon size={13} /></span>
      <input
        type="url"
        className="link-input"
        placeholder={placeholder}
        defaultValue={value ?? ""}
        onBlur={(e) => onSave(e.target.value)}
      />
      {value && (
        <a className="icon-btn" href={value} target="_blank" rel="noopener noreferrer" aria-label="Online-Banking öffnen">
          <ExternalLink size={14} />
        </a>
      )}
    </div>
  );
}

function ZielAnteilFeld({ value, onSave }: { value: number | null; onSave: (zielAnteil: string) => void }) {
  return (
    <div className="verwaltung-detail-row">
      <span className="icon-preview"><Target size={13} /></span>
      <input
        type="number"
        min="0"
        max="100"
        step="0.1"
        className="ziel-input"
        placeholder="Zielanteil"
        defaultValue={value ?? ""}
        onBlur={(e) => onSave(e.target.value)}
      />
      <span className="num" style={{ fontSize: "var(--schrift-klein)", color: "var(--ink-soft)" }}>%</span>
      <span className="verwaltung-detail-label">Zielanteil am Depot</span>
    </div>
  );
}

function FarbAuswahl({ value, onSelect }: { value: string; onSelect: (farbe: string) => void }) {
  return (
    <div className="farb-row">
      {FARB_OPTIONEN.map((f) => (
        <button
          key={f.key}
          type="button"
          className={`farb-swatch${value === f.key ? " active" : ""}`}
          style={{ background: f.css }}
          title={f.label}
          aria-label={f.label}
          onClick={() => onSelect(f.key)}
        />
      ))}
    </div>
  );
}

interface LoeschWarnungProps {
  name: string;
  onDelete: () => void;
  onDeactivate: () => void;
  onCancel: () => void;
}

function LoeschWarnung({ name, onDelete, onDeactivate, onCancel }: LoeschWarnungProps) {
  return (
    <div className="loesch-warnung" onClick={(e) => e.stopPropagation()}>
      <div className="loesch-warnung-text">
        <AlertTriangle size={13} />
        „{name}“ und alle zugehörigen Werte werden unwiderruflich aus der Datenbank gelöscht.
      </div>
      <div className="loesch-warnung-actions">
        <button type="button" className="confirm-yes" onClick={onDelete}>Löschen</button>
        <button type="button" onClick={onDeactivate}>Stattdessen deaktivieren</button>
        <button type="button" onClick={onCancel}>Abbrechen</button>
      </div>
    </div>
  );
}

// Gemeinsame Felder von Konto und Position, die eine Zeile der Verwaltung zeigt.
interface VerwaltungEintrag {
  id: string;
  name: string;
  icon: string;
  farbe: string;
  aktiv?: boolean;
  link?: string | null;
}

interface ZiehenProps {
  isDragOver: boolean;
  onDragStart: () => void;
  onDragOver: (e: DragEvent<HTMLDivElement>) => void;
  onDragLeave: () => void;
  onDrop: (e: DragEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
}

interface VerwaltungZeileProps {
  item: VerwaltungEintrag;
  iconOptionen: readonly { key: string; label: string }[];
  getIcon: (key: unknown) => LucideIcon;
  expanded: boolean;
  onToggleExpand: () => void;
  onRename: (name: string) => void;
  onIconChange: (icon: string) => void;
  onFarbeChange: (farbe: string) => void;
  onToggleAktiv: () => void;
  confirmDelete: boolean;
  onDeleteClick: () => void;
  onDelete: () => void;
  onDeactivate: () => void;
  onCancelDelete: () => void;
  dragProps: ZiehenProps;
  detailFeld: ReactNode;
}

function VerwaltungZeile({
  item, iconOptionen, getIcon, expanded, onToggleExpand,
  onRename, onIconChange, onFarbeChange, onToggleAktiv,
  confirmDelete, onDeleteClick, onDelete, onDeactivate, onCancelDelete,
  dragProps,
  detailFeld,
}: VerwaltungZeileProps) {
  const Icon = getIcon(item.icon);
  return (
    <div
      className={`verwaltung-item${expanded ? " expanded" : ""}${dragProps.isDragOver ? " drag-over" : ""}`}
      draggable
      onDragStart={dragProps.onDragStart}
      onDragOver={dragProps.onDragOver}
      onDragLeave={dragProps.onDragLeave}
      onDrop={dragProps.onDrop}
      onDragEnd={dragProps.onDragEnd}
    >
      <div className="verwaltung-row-collapsed" onClick={onToggleExpand}>
        <span className="drag-handle" title="Ziehen zum Sortieren" onClick={(e) => e.stopPropagation()}>
          <GripVertical size={14} />
        </span>
        <span className="icon-preview"><Icon size={14} /></span>
        <span className="verwaltung-name">{item.name}</span>
        <span className="link-indicator" title={item.link ? "Link hinterlegt" : undefined}>
          {item.link && <LinkIcon size={12} />}
        </span>
        <span className={`status-badge${item.aktiv ? " aktiv" : " inaktiv"}`}>
          {item.aktiv ? "Aktiv" : "Inaktiv"}
        </span>
        <button
          type="button"
          className="icon-btn danger"
          aria-label="Löschen"
          onClick={(e) => { e.stopPropagation(); onDeleteClick(); }}
        >
          <Trash2 size={14} />
        </button>
        <span className="chevron-btn" aria-hidden="true">
          {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
        </span>
      </div>

      {expanded && (
        <div className="verwaltung-expand" onClick={(e) => e.stopPropagation()}>
          <div className="verwaltung-expand-row">
            <select className="icon-select" value={item.icon} onChange={(e) => onIconChange(e.target.value)}>
              {iconOptionen.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
            </select>
            <input
              type="text"
              className="verwaltung-name-input"
              defaultValue={item.name}
              onBlur={(e) => onRename(e.target.value)}
            />
          </div>
          {detailFeld}
          <FarbAuswahl value={item.farbe} onSelect={onFarbeChange} />
          <label className="aktiv-toggle expand-aktiv">
            <input type="checkbox" checked={item.aktiv} onChange={onToggleAktiv} />
            Aktiv
          </label>
        </div>
      )}

      {confirmDelete && (
        <LoeschWarnung
          name={item.name}
          onDelete={onDelete}
          onDeactivate={onDeactivate}
          onCancel={onCancelDelete}
        />
      )}
    </div>
  );
}

/** Angaben für den Bereich „App“ (Plan 6.2/6.3). */
export interface AppInfo {
  version: string;
  speicher: SpeicherStatus;
  installiert: boolean;
}

const SPEICHER_TEXT: Record<SpeicherStatus, { titel: string; text: string }> = {
  dauerhaft: {
    titel: "Dauerhaft",
    text: "Der Browser löscht die Daten nicht von sich aus.",
  },
  nichtDauerhaft: {
    titel: "Nicht dauerhaft",
    text: "Bei Platzmangel oder längerer Nichtnutzung darf der Browser die Daten löschen. Als installierte App wird der Speicher meist dauerhaft.",
  },
  unbekannt: {
    titel: "Unbekannt",
    text: "Dieser Browser gibt keine Auskunft darüber, ob die Daten dauerhaft gespeichert sind.",
  },
};

function AppBereich({ info }: { info: AppInfo }) {
  const speicher = SPEICHER_TEXT[info.speicher];
  return (
    <div className="vw-panel app-info">
      <dl>
        <dt>Version</dt>
        <dd>{info.version}</dd>
        <dt>Geöffnet als</dt>
        <dd>{info.installiert ? "Installierte App" : "Seite im Browser"}</dd>
        <dt>Speicher</dt>
        <dd>
          <strong>{speicher.titel}.</strong> {speicher.text}
        </dd>
      </dl>
      <p className="app-info-hinweis">
        Deine Daten liegen nur auf diesem Gerät. Dauerhafter Speicher ersetzt kein Backup – sichere regelmäßig über „Exportieren“.
      </p>
    </div>
  );
}

interface Props {
  konten: Konto[];
  positionen: Position[];
  depotLink: string;
  appInfo: AppInfo;
  onClose: () => void;
  onChanged: () => void;
}

export default function VerwaltungModal({ konten, positionen, depotLink, appInfo, onClose, onChanged }: Props) {
  const [subTab, setSubTab] = useState<"konten" | "depot" | "app">("konten");
  const [neuerKonto, setNeuerKonto] = useState("");
  const [neuerKontoIcon, setNeuerKontoIcon] = useState<string>(DEFAULT_KONTO_ICON);
  const [neuePosition, setNeuePosition] = useState("");
  const [neuePositionIcon, setNeuePositionIcon] = useState<string>(DEFAULT_POSITION_ICON);
  const [error, setError] = useState("");
  const [confirmDeleteKonto, setConfirmDeleteKonto] = useState<string | null>(null);
  const [confirmDeletePosition, setConfirmDeletePosition] = useState<string | null>(null);
  const [expandedKonto, setExpandedKonto] = useState<string | null>(null);
  const [expandedPosition, setExpandedPosition] = useState<string | null>(null);
  const [dragKontoId, setDragKontoId] = useState<string | null>(null);
  const [dragOverKontoId, setDragOverKontoId] = useState<string | null>(null);
  const [dragPositionId, setDragPositionId] = useState<string | null>(null);
  const [dragOverPositionId, setDragOverPositionId] = useState<string | null>(null);

  const toggleKontoAktiv = async (k: Konto) => {
    try {
      await updateKonto(k.id, { aktiv: !k.aktiv });
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const renameKonto = async (k: Konto, name: string) => {
    if (!name.trim() || name === k.name) return;
    try {
      await updateKonto(k.id, { name: name.trim() });
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const changeKontoIcon = async (k: Konto, icon: string) => {
    try {
      await updateKonto(k.id, { icon });
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const changeKontoLink = async (k: Konto, link: string) => {
    if (link === k.link) return;
    try {
      await updateKonto(k.id, { link });
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const changeKontoFarbe = async (k: Konto, farbe: string) => {
    try {
      await updateKonto(k.id, { farbe });
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const handleDeleteKonto = async (k: Konto) => {
    try {
      await deleteKonto(k.id);
      setConfirmDeleteKonto(null);
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const handleDeaktivierenStattLoeschenKonto = async (k: Konto) => {
    try {
      await updateKonto(k.id, { aktiv: false });
      setConfirmDeleteKonto(null);
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const addKonto = async () => {
    if (!neuerKonto.trim()) return;
    try {
      await createKonto(neuerKonto.trim(), neuerKontoIcon);
      setNeuerKonto("");
      setNeuerKontoIcon(DEFAULT_KONTO_ICON);
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const reorderKonten = async (fromId: string, toId: string) => {
    const fromIdx = konten.findIndex((k) => k.id === fromId);
    const toIdx = konten.findIndex((k) => k.id === toId);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
    const reordered = [...konten];
    const [moved] = reordered.splice(fromIdx, 1);
    if (!moved) return;
    reordered.splice(toIdx, 0, moved);
    try {
      await Promise.all(reordered.map((k, i) => updateKonto(k.id, { reihenfolge: i })));
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };

  const changeDepotLink = async (link: string) => {
    if (link === depotLink) return;
    try {
      await updateDepotLink(link);
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };

  const togglePositionAktiv = async (p: Position) => {
    try {
      await updatePosition(p.id, { aktiv: !p.aktiv });
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const renamePosition = async (p: Position, name: string) => {
    if (!name.trim() || name === p.name) return;
    try {
      await updatePosition(p.id, { name: name.trim() });
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const changePositionIcon = async (p: Position, icon: string) => {
    try {
      await updatePosition(p.id, { icon });
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const changePositionZielAnteil = async (p: Position, zielAnteil: string) => {
    try {
      await updatePosition(p.id, { zielAnteil: zielAnteil === "" ? null : zielAnteil });
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const changePositionFarbe = async (p: Position, farbe: string) => {
    try {
      await updatePosition(p.id, { farbe });
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const handleDeletePosition = async (p: Position) => {
    try {
      await deletePosition(p.id);
      setConfirmDeletePosition(null);
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const handleDeaktivierenStattLoeschenPosition = async (p: Position) => {
    try {
      await updatePosition(p.id, { aktiv: false });
      setConfirmDeletePosition(null);
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const addPosition = async () => {
    if (!neuePosition.trim()) return;
    try {
      await createPosition(neuePosition.trim(), neuePositionIcon);
      setNeuePosition("");
      setNeuePositionIcon(DEFAULT_POSITION_ICON);
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };
  const reorderPositionen = async (fromId: string, toId: string) => {
    const fromIdx = positionen.findIndex((p) => p.id === fromId);
    const toIdx = positionen.findIndex((p) => p.id === toId);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
    const reordered = [...positionen];
    const [moved] = reordered.splice(fromIdx, 1);
    if (!moved) return;
    reordered.splice(toIdx, 0, moved);
    try {
      await Promise.all(reordered.map((p, i) => updatePosition(p.id, { reihenfolge: i })));
      onChanged();
    } catch (e) {
      setError(fehlertext(e));
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>Einstellungen</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Schließen">
            <X size={16} />
          </button>
        </div>

        <div className="vw-subtabs">
          <button type="button" className={`vw-subtab${subTab === "konten" ? " active" : ""}`} onClick={() => setSubTab("konten")}>
            <Wallet size={13} /> Konten
          </button>
          <button type="button" className={`vw-subtab${subTab === "depot" ? " active" : ""}`} onClick={() => setSubTab("depot")}>
            <TrendingUp size={13} /> Depot
          </button>
          <button type="button" className={`vw-subtab${subTab === "app" ? " active" : ""}`} onClick={() => setSubTab("app")}>
            <Smartphone size={13} /> App
          </button>
        </div>

        {subTab === "app" && <AppBereich info={appInfo} />}

        {subTab === "konten" && (
          <div className="vw-panel">
            <div className="verwaltung-list">
              {konten.map((k) => (
                <VerwaltungZeile
                  key={k.id}
                  item={k}
                  iconOptionen={KONTO_ICON_OPTIONEN}
                  getIcon={getKontoIcon}
                  expanded={expandedKonto === k.id}
                  onToggleExpand={() => setExpandedKonto(expandedKonto === k.id ? null : k.id)}
                  onRename={(name) => renameKonto(k, name)}
                  onIconChange={(icon) => changeKontoIcon(k, icon)}
                  onFarbeChange={(farbe) => changeKontoFarbe(k, farbe)}
                  onToggleAktiv={() => toggleKontoAktiv(k)}
                  confirmDelete={confirmDeleteKonto === k.id}
                  onDeleteClick={() => setConfirmDeleteKonto(k.id)}
                  onDelete={() => handleDeleteKonto(k)}
                  onDeactivate={() => handleDeaktivierenStattLoeschenKonto(k)}
                  onCancelDelete={() => setConfirmDeleteKonto(null)}
                  detailFeld={<LinkFeld value={k.link} placeholder="Link zum Online-Banking" onSave={(link) => changeKontoLink(k, link)} indent={false} />}
                  dragProps={{
                    isDragOver: dragOverKontoId === k.id,
                    onDragStart: () => setDragKontoId(k.id),
                    onDragOver: (e) => { e.preventDefault(); setDragOverKontoId(k.id); },
                    onDragLeave: () => setDragOverKontoId((cur) => (cur === k.id ? null : cur)),
                    onDrop: (e) => {
                      e.preventDefault();
                      if (dragKontoId && dragKontoId !== k.id) reorderKonten(dragKontoId, k.id);
                      setDragKontoId(null);
                      setDragOverKontoId(null);
                    },
                    onDragEnd: () => { setDragKontoId(null); setDragOverKontoId(null); },
                  }}
                />
              ))}
            </div>
            {konten.length > 1 && (
              <div className="drag-hint">
                <GripVertical size={12} /> Ziehe Einträge am Griff, um die Reihenfolge zu ändern.
              </div>
            )}
            <div className="verwaltung-add">
              <span className="icon-preview">{(() => { const Icon = getKontoIcon(neuerKontoIcon); return <Icon size={14} />; })()}</span>
              <select className="icon-select verwaltung-add-icon" value={neuerKontoIcon} onChange={(e) => setNeuerKontoIcon(e.target.value)}>
                {KONTO_ICON_OPTIONEN.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
              </select>
              <input
                type="text"
                placeholder="Neues Konto, z. B. Trade Republic"
                value={neuerKonto}
                onChange={(e) => setNeuerKonto(e.target.value)}
              />
              <button type="button" onClick={addKonto}>Hinzufügen</button>
            </div>
          </div>
        )}

        {subTab === "depot" && (
          <div className="vw-panel">
            <LinkFeld value={depotLink} placeholder="Link zum Online-Banking (Depot)" onSave={changeDepotLink} indent={false} />

            <div className="verwaltung-list" style={{ marginTop: "var(--abstand-4)" }}>
              {positionen.map((p) => (
                <VerwaltungZeile
                  key={p.id}
                  item={p}
                  iconOptionen={POSITION_ICON_OPTIONEN}
                  getIcon={getPositionIcon}
                  expanded={expandedPosition === p.id}
                  onToggleExpand={() => setExpandedPosition(expandedPosition === p.id ? null : p.id)}
                  onRename={(name) => renamePosition(p, name)}
                  onIconChange={(icon) => changePositionIcon(p, icon)}
                  onFarbeChange={(farbe) => changePositionFarbe(p, farbe)}
                  onToggleAktiv={() => togglePositionAktiv(p)}
                  confirmDelete={confirmDeletePosition === p.id}
                  onDeleteClick={() => setConfirmDeletePosition(p.id)}
                  onDelete={() => handleDeletePosition(p)}
                  onDeactivate={() => handleDeaktivierenStattLoeschenPosition(p)}
                  onCancelDelete={() => setConfirmDeletePosition(null)}
                  detailFeld={<ZielAnteilFeld value={p.zielAnteil} onSave={(zielAnteil) => changePositionZielAnteil(p, zielAnteil)} />}
                  dragProps={{
                    isDragOver: dragOverPositionId === p.id,
                    onDragStart: () => setDragPositionId(p.id),
                    onDragOver: (e) => { e.preventDefault(); setDragOverPositionId(p.id); },
                    onDragLeave: () => setDragOverPositionId((cur) => (cur === p.id ? null : cur)),
                    onDrop: (e) => {
                      e.preventDefault();
                      if (dragPositionId && dragPositionId !== p.id) reorderPositionen(dragPositionId, p.id);
                      setDragPositionId(null);
                      setDragOverPositionId(null);
                    },
                    onDragEnd: () => { setDragPositionId(null); setDragOverPositionId(null); },
                  }}
                />
              ))}
            </div>
            {positionen.length > 1 && (
              <div className="drag-hint">
                <GripVertical size={12} /> Ziehe Einträge am Griff, um die Reihenfolge zu ändern.
              </div>
            )}
            <div className="verwaltung-add">
              <span className="icon-preview">{(() => { const Icon = getPositionIcon(neuePositionIcon); return <Icon size={14} />; })()}</span>
              <select className="icon-select verwaltung-add-icon" value={neuePositionIcon} onChange={(e) => setNeuePositionIcon(e.target.value)}>
                {POSITION_ICON_OPTIONEN.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
              </select>
              <input
                type="text"
                placeholder="Neue Position, z. B. Krypto"
                value={neuePosition}
                onChange={(e) => setNeuePosition(e.target.value)}
              />
              <button type="button" onClick={addPosition}>Hinzufügen</button>
            </div>
          </div>
        )}

        {error && <div className="form-error">{error}</div>}

        <div className="modal-actions">
          <button type="button" className="btn-primary" onClick={onClose}>Fertig</button>
        </div>
      </div>
    </div>
  );
}
