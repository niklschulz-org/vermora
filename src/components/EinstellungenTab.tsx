import { useId } from "react";
import { ExternalLink } from "lucide-react";
import {
  createKonto, updateKonto, deleteKonto,
  createPosition, updatePosition, deletePosition,
  updateDepotLink,
} from "../daten/api.ts";
import { KONTO_ICON_OPTIONEN, getKontoIcon } from "../lib/kontoIcons.ts";
import { POSITION_ICON_OPTIONEN, getPositionIcon } from "../lib/positionIcons.ts";
import { fehlertext } from "../lib/eingabeHelpers.ts";
import { fmtPct } from "../lib/format.ts";
import { useState } from "react";
import type { Konto, Position } from "../lib/typen.ts";
import AssetBereich, { type Aenderung } from "./AssetBereich.tsx";

const NAME_NEUES_KONTO = "Neues Konto";
const NAME_NEUE_POSITION = "Neue Position";

interface LinkFeldProps {
  label: string;
  value: string | null | undefined;
  placeholder: string;
  onSave: (link: string) => void;
}

function LinkFeld({ label, value, placeholder, onSave }: LinkFeldProps) {
  const id = useId();
  return (
    <div className="asset-feld">
      <label htmlFor={id}>{label}</label>
      <div className="asset-feld-zeile">
        <input
          id={id}
          type="url"
          placeholder={placeholder}
          defaultValue={value ?? ""}
          onBlur={(e) => onSave(e.target.value)}
        />
        {value && (
          <a className="icon-btn" href={value} target="_blank" rel="noopener noreferrer" aria-label="Link öffnen">
            <ExternalLink size={14} />
          </a>
        )}
      </div>
    </div>
  );
}

function ZielAnteilFeld({ value, onSave }: { value: number | null; onSave: (zielAnteil: string) => void }) {
  const id = useId();
  return (
    <div className="asset-feld">
      <label htmlFor={id}>Zielanteil am Depot</label>
      <div className="asset-feld-zeile">
        <input
          id={id}
          type="number"
          min="0"
          max="100"
          step="0.1"
          className="ziel-input"
          placeholder="Kein Ziel"
          defaultValue={value ?? ""}
          onBlur={(e) => onSave(e.target.value)}
        />
        <span className="num asset-einheit">%</span>
      </div>
    </div>
  );
}

/** Angaben für die Karte „App“. */
export interface AppInfo {
  version: string;
}

function AppBereich({ info }: { info: AppInfo }) {
  return (
    <div className="app-info">
      <dl>
        <dt>Version</dt>
        <dd>{info.version}</dd>
      </dl>
    </div>
  );
}

interface Props {
  konten: Konto[];
  positionen: Position[];
  depotLink: string;
  appInfo: AppInfo;
  onChanged: () => void;
}

// Seite „Einstellungen“: Konten, Depot-Positionen und App-Angaben als eigene Karten untereinander.
// Konten und Positionen nutzen denselben Baustein (AssetBereich) mit Liste links und Detail rechts.
export default function EinstellungenTab({ konten, positionen, depotLink, appInfo, onChanged }: Props) {
  const [depotFehler, setDepotFehler] = useState("");
  const depotLinkId = useId();

  const kontoAendern = async (k: Konto, a: Aenderung) => {
    await updateKonto(k.id, a);
    onChanged();
  };
  const positionAendern = async (p: Position, a: Aenderung) => {
    await updatePosition(p.id, a);
    onChanged();
  };

  const changeDepotLink = async (link: string) => {
    if (link === depotLink) return;
    try {
      setDepotFehler("");
      await updateDepotLink(link);
      onChanged();
    } catch (e) {
      setDepotFehler(fehlertext(e));
    }
  };

  return (
    <div className="seiten-raster">
      <AssetBereich
        titel="Konten"
        art="Konto"
        items={konten.map((k) => ({ ...k, aktiv: k.aktiv }))}
        iconOptionen={KONTO_ICON_OPTIONEN}
        getIcon={getKontoIcon}
        untertitel={(k) => (k.link ? "Online-Banking verknüpft" : "Ohne Link")}
        detailFelder={(k, speichere) => (
          <LinkFeld
            label="Link zum Online-Banking"
            value={k.link}
            placeholder="https://"
            onSave={(link) => { if (link !== (k.link ?? "")) speichere({ link }); }}
          />
        )}
        onNeu={async () => {
          const k = await createKonto(NAME_NEUES_KONTO);
          onChanged();
          return k.id;
        }}
        onAendern={kontoAendern}
        onLoeschen={async (k) => {
          await deleteKonto(k.id);
          onChanged();
        }}
        onReihenfolge={async (ids) => {
          await Promise.all(ids.map((id, i) => updateKonto(id, { reihenfolge: i })));
          onChanged();
        }}
      />

      <AssetBereich
        titel="Depot"
        art="Position"
        items={positionen.map((p) => ({ ...p, aktiv: p.aktiv !== false }))}
        iconOptionen={POSITION_ICON_OPTIONEN}
        getIcon={getPositionIcon}
        untertitel={(p) => (p.zielAnteil !== null ? `Ziel ${fmtPct(p.zielAnteil)}` : "Kein Ziel")}
        kopf={
          <div className="asset-kopf-feld">
            <label htmlFor={depotLinkId}>Link zum Online-Banking (Depot)</label>
            <div className="asset-feld-zeile">
              <input
                id={depotLinkId}
                type="url"
                placeholder="https://"
                defaultValue={depotLink}
                onBlur={(e) => changeDepotLink(e.target.value)}
              />
              {depotLink && (
                <a className="icon-btn" href={depotLink} target="_blank" rel="noopener noreferrer" aria-label="Link öffnen">
                  <ExternalLink size={14} />
                </a>
              )}
            </div>
            {depotFehler && <div className="form-error">{depotFehler}</div>}
          </div>
        }
        detailFelder={(p, speichere) => (
          <ZielAnteilFeld value={p.zielAnteil} onSave={(zielAnteil) => { if (zielAnteil !== String(p.zielAnteil ?? "")) speichere({ zielAnteil }); }} />
        )}
        onNeu={async () => {
          const p = await createPosition(NAME_NEUE_POSITION);
          onChanged();
          return p.id;
        }}
        onAendern={positionAendern}
        onLoeschen={async (p) => {
          await deletePosition(p.id);
          onChanged();
        }}
        onReihenfolge={async (ids) => {
          await Promise.all(ids.map((id, i) => updatePosition(id, { reihenfolge: i })));
          onChanged();
        }}
      />

      <section className="panel-card karte">
        <h2 className="karten-titel">App</h2>
        <AppBereich info={appInfo} />
      </section>
    </div>
  );
}
