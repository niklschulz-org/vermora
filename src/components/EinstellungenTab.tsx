import { useId } from "react";
import {
  createKonto, updateKonto, deleteKonto,
  createPosition, updatePosition, deletePosition,
  updateDepotLink, updateDepotFarbe,
} from "../daten/api.ts";
import { KONTO_ICON_OPTIONEN, getKontoIcon } from "../lib/kontoIcons.ts";
import { POSITION_ICON_OPTIONEN, getPositionIcon } from "../lib/positionIcons.ts";
import { fehlertext } from "../lib/eingabeHelpers.ts";
import { useState } from "react";
import type { Konto, Position } from "../lib/typen.ts";
import AssetBereich, { type Aenderung } from "./AssetBereich.tsx";
import Karte from "./Karte.tsx";
import MitEinheit from "./MitEinheit.tsx";
import LinkFeld from "./LinkFeld.tsx";
import CsvFormatFeld from "./CsvFormatFeld.tsx";
import FarbAuswahl from "./FarbAuswahl.tsx";

const NAME_NEUES_KONTO = "Neues Konto";
const NAME_NEUE_POSITION = "Neue Position";

function ZielAnteilFeld({ value, onSave }: { value: number | null; onSave: (zielAnteil: string) => void }) {
  const id = useId();
  return (
    <div className="asset-feld">
      <label htmlFor={id}>Zielanteil am Depot</label>
      <div className="asset-feld-zeile">
        <MitEinheit einheit="%">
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
        </MitEinheit>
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
  depotFarbe: string;
  appInfo: AppInfo;
  onChanged: () => void;
}

// Seite „Einstellungen“: Konten, Depot-Positionen und App-Angaben als eigene Karten untereinander.
// Konten und Positionen nutzen denselben Baustein (AssetBereich) mit Liste links und Detail rechts.
export default function EinstellungenTab({ konten, positionen, depotLink, depotFarbe, appInfo, onChanged }: Props) {
  const [depotFehler, setDepotFehler] = useState("");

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

  const changeDepotFarbe = async (farbe: string) => {
    if (farbe === depotFarbe) return;
    try {
      setDepotFehler("");
      await updateDepotFarbe(farbe);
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
        detailFelder={(k, speichere) => (
          <>
            <LinkFeld
              label="Link zum Online-Banking"
              value={k.link}
              placeholder="https://"
              onSave={(link) => { if (link !== (k.link ?? "")) speichere({ link }); }}
            />
            <CsvFormatFeld format={k.csvFormat} onSave={(csvFormat) => speichere({ csvFormat })} />
          </>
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
        kopf={
          <>
            <LinkFeld className="asset-kopf-feld" label="Link zum Broker" value={depotLink} placeholder="https://" onSave={changeDepotLink} />
            <div className="asset-feld asset-kopf-feld asset-kopf-farbe">
              <span className="asset-feld-label">Farbe des Depots</span>
              <FarbAuswahl value={depotFarbe} onChange={(farbe) => void changeDepotFarbe(farbe)} />
              {depotFehler && <div className="form-error">{depotFehler}</div>}
            </div>
          </>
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

      <Karte titel="App">
        <AppBereich info={appInfo} />
      </Karte>
    </div>
  );
}
