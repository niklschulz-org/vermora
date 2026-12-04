import { useState } from "react";
import {
  Wallet, TrendingUp, X, Link as LinkIcon, ExternalLink, Target, Trash2, AlertTriangle,
  ChevronDown, ChevronUp, GripVertical,
} from "lucide-react";
import {
  createKonto, updateKonto, deleteKonto,
  createPosition, updatePosition, deletePosition,
  updateDepotLink,
} from "../daten/api.ts";
import { KONTO_ICON_OPTIONEN, getKontoIcon, DEFAULT_KONTO_ICON } from "../lib/kontoIcons.ts";
import { POSITION_ICON_OPTIONEN, getPositionIcon, DEFAULT_POSITION_ICON } from "../lib/positionIcons.ts";
import { FARB_OPTIONEN } from "../lib/farben.ts";

function LinkFeld({ value, placeholder, onSave, indent = true }) {
  return (
    <div className={`verwaltung-detail-row${indent ? "" : " flach"}`}>
      <span className="icon-preview"><LinkIcon size={13} /></span>
      <input
        type="url"
        className="link-input"
        placeholder={placeholder}
        defaultValue={value}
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

function ZielAnteilFeld({ value, onSave }) {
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
      <span className="num" style={{ fontSize: 11.5, color: "var(--ink-soft)" }}>%</span>
      <span className="verwaltung-detail-label">Zielanteil am Depot</span>
    </div>
  );
}

function FarbAuswahl({ value, onSelect }) {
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

function LoeschWarnung({ name, onDelete, onDeactivate, onCancel }) {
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

function VerwaltungZeile({
  item, iconOptionen, getIcon, expanded, onToggleExpand,
  onRename, onIconChange, onFarbeChange, onToggleAktiv,
  confirmDelete, onDeleteClick, onDelete, onDeactivate, onCancelDelete,
  dragProps,
  detailFeld,
}) {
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

export default function VerwaltungModal({ konten, positionen, depotLink, onClose, onChanged }) {
  const [subTab, setSubTab] = useState("konten");
  const [neuerKonto, setNeuerKonto] = useState("");
  const [neuerKontoIcon, setNeuerKontoIcon] = useState(DEFAULT_KONTO_ICON);
  const [neuePosition, setNeuePosition] = useState("");
  const [neuePositionIcon, setNeuePositionIcon] = useState(DEFAULT_POSITION_ICON);
  const [error, setError] = useState("");
  const [confirmDeleteKonto, setConfirmDeleteKonto] = useState(null);
  const [confirmDeletePosition, setConfirmDeletePosition] = useState(null);
  const [expandedKonto, setExpandedKonto] = useState(null);
  const [expandedPosition, setExpandedPosition] = useState(null);
  const [dragKontoId, setDragKontoId] = useState(null);
  const [dragOverKontoId, setDragOverKontoId] = useState(null);
  const [dragPositionId, setDragPositionId] = useState(null);
  const [dragOverPositionId, setDragOverPositionId] = useState(null);

  const toggleKontoAktiv = async (k) => {
    try {
      await updateKonto(k.id, { aktiv: !k.aktiv });
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };
  const renameKonto = async (k, name) => {
    if (!name.trim() || name === k.name) return;
    try {
      await updateKonto(k.id, { name: name.trim() });
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };
  const changeKontoIcon = async (k, icon) => {
    try {
      await updateKonto(k.id, { icon });
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };
  const changeKontoLink = async (k, link) => {
    if (link === k.link) return;
    try {
      await updateKonto(k.id, { link });
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };
  const changeKontoFarbe = async (k, farbe) => {
    try {
      await updateKonto(k.id, { farbe });
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };
  const handleDeleteKonto = async (k) => {
    try {
      await deleteKonto(k.id);
      setConfirmDeleteKonto(null);
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };
  const handleDeaktivierenStattLoeschenKonto = async (k) => {
    try {
      await updateKonto(k.id, { aktiv: false });
      setConfirmDeleteKonto(null);
      onChanged();
    } catch (e) {
      setError(e.message);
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
      setError(e.message);
    }
  };
  const reorderKonten = async (fromId, toId) => {
    const fromIdx = konten.findIndex((k) => k.id === fromId);
    const toIdx = konten.findIndex((k) => k.id === toId);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
    const reordered = [...konten];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    try {
      await Promise.all(reordered.map((k, i) => updateKonto(k.id, { reihenfolge: i })));
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };

  const changeDepotLink = async (link) => {
    if (link === depotLink) return;
    try {
      await updateDepotLink(link);
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };

  const togglePositionAktiv = async (p) => {
    try {
      await updatePosition(p.id, { aktiv: !p.aktiv });
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };
  const renamePosition = async (p, name) => {
    if (!name.trim() || name === p.name) return;
    try {
      await updatePosition(p.id, { name: name.trim() });
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };
  const changePositionIcon = async (p, icon) => {
    try {
      await updatePosition(p.id, { icon });
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };
  const changePositionZielAnteil = async (p, zielAnteil) => {
    try {
      await updatePosition(p.id, { zielAnteil: zielAnteil === "" ? null : zielAnteil });
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };
  const changePositionFarbe = async (p, farbe) => {
    try {
      await updatePosition(p.id, { farbe });
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };
  const handleDeletePosition = async (p) => {
    try {
      await deletePosition(p.id);
      setConfirmDeletePosition(null);
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };
  const handleDeaktivierenStattLoeschenPosition = async (p) => {
    try {
      await updatePosition(p.id, { aktiv: false });
      setConfirmDeletePosition(null);
      onChanged();
    } catch (e) {
      setError(e.message);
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
      setError(e.message);
    }
  };
  const reorderPositionen = async (fromId, toId) => {
    const fromIdx = positionen.findIndex((p) => p.id === fromId);
    const toIdx = positionen.findIndex((p) => p.id === toId);
    if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return;
    const reordered = [...positionen];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    try {
      await Promise.all(reordered.map((p, i) => updatePosition(p.id, { reihenfolge: i })));
      onChanged();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-card wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <span>Konten &amp; Depot verwalten</span>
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
        </div>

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

            <div className="verwaltung-list" style={{ marginTop: 14 }}>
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
