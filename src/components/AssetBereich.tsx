import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type Announcements, type DragEndEvent, type ScreenReaderInstructions } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronRight, GripVertical, Plus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { resolveFarbe } from "../lib/farben.ts";
import { fehlertext } from "../lib/eingabeHelpers.ts";
import type { CsvFormat } from "../lib/csvFormat.ts";
import Dialog from "./Dialog.tsx";
import Avatar from "./Avatar.tsx";
import IconAuswahl from "./IconAuswahl.tsx";
import FarbAuswahl from "./FarbAuswahl.tsx";
import Karte from "./Karte.tsx";
import useIstIPhone from "./useIstIPhone.ts";
import { SYMBOL } from "../lib/symbolGroessen.ts";

// Liste und Detail für Konten bzw. Positionen (Einstellungen). Links die Einträge mit Griff zum
// Sortieren (Maus, Finger und Tastatur über dnd-kit), rechts alles zum gewählten Eintrag. Die Zeile
// „Neu“ legt sofort einen Eintrag an. Löschen steht nur im Detail und fragt nach. Auf schmalen
// Karten stehen Liste und Detail untereinander (Container Query, src/styles/einstellungen.css).
// Am iPhone steht nur die Liste da; die Details öffnen sich als Blatt (Plan 7.10).

export interface AssetEintrag {
  id: string;
  name: string;
  icon: string;
  farbe: string;
  aktiv: boolean;
}

/** Änderung an einem Eintrag; `link` und `csvFormat` gelten nur für Konten, `zielAnteil` (Text, leer = kein Ziel) nur für Positionen. */
export interface Aenderung {
  name?: string;
  icon?: string;
  farbe?: string;
  aktiv?: boolean;
  link?: string;
  csvFormat?: CsvFormat | null;
  zielAnteil?: string;
}

interface Props<T extends AssetEintrag> {
  titel: string;
  /** Für Beschriftungen: „Konto“, „Position“. */
  art: string;
  items: T[];
  iconOptionen: readonly { key: string; label: string; suche: string }[];
  getIcon: (key: unknown) => LucideIcon;
  /** Weitere Felder im Detail (Link, Zielanteil). */
  detailFelder: (item: T, speichere: (aenderung: Aenderung) => void) => ReactNode;
  /** Felder über Liste und Detail, z. B. der Depot-Link. */
  kopf?: ReactNode;
  onNeu: () => Promise<string>;
  onAendern: (item: T, aenderung: Aenderung) => Promise<void>;
  onLoeschen: (item: T) => Promise<void>;
  /** Alle IDs in der neuen Reihenfolge. */
  onReihenfolge: (ids: string[]) => Promise<void>;
}

const ANWEISUNG: ScreenReaderInstructions = {
  draggable: "Zum Verschieben die Leertaste drücken, mit den Pfeiltasten bewegen, mit der Leertaste ablegen, mit Escape abbrechen.",
};

interface ZeileProps {
  item: AssetEintrag;
  Symbol: LucideIcon;
  gewaehlt: boolean;
  onWaehlen: () => void;
  sortierbar: boolean;
}

function Zeile({ item, Symbol, gewaehlt, onWaehlen, sortierbar }: ZeileProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled: !sortierbar,
  });
  // Nur senkrecht verschieben.
  const stil = { transform: CSS.Transform.toString(transform ? { ...transform, x: 0 } : null), transition };
  return (
    <div
      ref={setNodeRef}
      style={stil}
      className={`asset-zeile${gewaehlt ? " gewaehlt" : ""}${item.aktiv ? "" : " inaktiv"}${isDragging ? " zieht" : ""}`}
    >
      {sortierbar ? (
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="asset-griff"
          aria-label={`${item.name} verschieben`}
          {...attributes}
          {...listeners}
        >
          <GripVertical size={SYMBOL.normal} aria-hidden="true" />
        </button>
      ) : (
        <span className="asset-griff leer" aria-hidden="true" />
      )}
      <button type="button" className="asset-zeile-haupt" aria-current={gewaehlt ? "true" : undefined} onClick={onWaehlen}>
        <Avatar Symbol={Symbol} farbe={resolveFarbe(item.farbe)} />
        <span className="asset-zeile-text">
          <span className="asset-zeile-name">{item.name}</span>
        </span>
        <ChevronRight size={SYMBOL.text} aria-hidden="true" className="asset-weiter" />
      </button>
    </div>
  );
}

export default function AssetBereich<T extends AssetEintrag>(props: Props<T>) {
  const { titel, art, items, iconOptionen, getIcon, detailFelder, kopf, onNeu, onAendern, onLoeschen, onReihenfolge } = props;
  const [auswahlId, setAuswahlId] = useState<string | null>(null);
  const [frischId, setFrischId] = useState<string | null>(null);
  const [inaktivOffen, setInaktivOffen] = useState(false);
  const [loeschenFrage, setLoeschenFrage] = useState(false);
  const [fehler, setFehler] = useState("");
  const [blattOffen, setBlattOffen] = useState(false);
  const iphone = useIstIPhone();
  // Reihenfolge direkt nach dem Loslassen, bis die gespeicherten Daten nachgezogen sind.
  const [lokaleReihenfolge, setLokaleReihenfolge] = useState<string[] | null>(null);
  const detailId = useId();
  const rasterRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setLokaleReihenfolge(null); }, [items]);

  const sensoren = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const aktive = items.filter((i) => i.aktiv);
  const aktiveSortiert = lokaleReihenfolge
    ? [...aktive].sort((a, b) => lokaleReihenfolge.indexOf(a.id) - lokaleReihenfolge.indexOf(b.id))
    : aktive;
  const inaktive = items.filter((i) => !i.aktiv);
  const gewaehlt = items.find((i) => i.id === auswahlId) ?? aktiveSortiert[0] ?? inaktive[0] ?? null;
  const inaktivSichtbar = inaktivOffen || (gewaehlt !== null && !gewaehlt.aktiv);

  // Beim Wechsel wird das Detail neu aufgebaut. Safari berechnet dabei die Karte (Container Query)
  // kurz zu niedrig und scrollt dann nach oben, deshalb behält sie solange ihre Höhe.
  const karte = () => rasterRef.current?.closest<HTMLElement>(".asset-karte");
  const halteHoehe = () => {
    if (iphone) return;
    const element = karte();
    if (element) element.style.minHeight = `${element.offsetHeight}px`;
  };
  const waehle = (id: string) => {
    setBlattOffen(true);
    if (id === gewaehlt?.id) return;
    halteHoehe();
    setAuswahlId(id);
  };
  useLayoutEffect(() => {
    const element = karte();
    if (!element?.style.minHeight) return;
    // Erst das neue Detail ausrechnen lassen, dann die Höhe freigeben.
    void element.offsetHeight;
    element.style.removeProperty("min-height");
  }, [gewaehlt?.id]);

  // Bei einem neuen Eintrag den Namen markieren – erst wenn das Blatt steht: Währenddessen zeichnet
  // iOS die Markierung samt Griffen an der falschen Stelle.
  useEffect(() => {
    const feld = nameRef.current;
    if (!feld || !frischId || gewaehlt?.id !== frischId) return;
    let verworfen = false;
    const fahrt = feld.closest(".modal-card")?.getAnimations() ?? [];
    void Promise.allSettled(fahrt.map((a) => a.finished)).then(() => {
      if (verworfen) return;
      feld.focus();
      feld.select();
    });
    return () => { verworfen = true; };
  }, [frischId, gewaehlt?.id]);

  const ausfuehren = async (aktion: () => Promise<void>) => {
    setFehler("");
    try {
      await aktion();
    } catch (e) {
      setFehler(fehlertext(e));
    }
  };

  const neu = () => ausfuehren(async () => {
    const id = await onNeu();
    halteHoehe();
    setAuswahlId(id);
    setFrischId(id);
    setBlattOffen(true);
  });

  // Vor dem Schließen das Feld verlassen: Erst dabei wird die Eingabe gespeichert.
  const schliesseBlatt = () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    setBlattOffen(false);
    setFrischId(null);
  };

  // Ansagen für Vorleseprogramme beim Sortieren, mit Namen statt interner IDs.
  const nameVon = (id: string | number) => items.find((i) => i.id === String(id))?.name ?? "Eintrag";
  const ansagen: Announcements = {
    onDragStart: ({ active }) => `${nameVon(active.id)} aufgenommen.`,
    onDragOver: ({ active, over }) => (over ? `${nameVon(active.id)} liegt über ${nameVon(over.id)}.` : undefined),
    onDragEnd: ({ active, over }) => (over ? `${nameVon(active.id)} abgelegt bei ${nameVon(over.id)}.` : `${nameVon(active.id)} abgelegt.`),
    onDragCancel: ({ active }) => `Verschieben von ${nameVon(active.id)} abgebrochen.`,
  };

  const nachDragEnde = (e: DragEndEvent) => {
    const { active, over } = e;
    // Die Auswahl bleibt beim bisher gewählten Eintrag, auch wenn er nach oben oder unten wandert.
    if (gewaehlt) setAuswahlId(gewaehlt.id);
    if (!over || active.id === over.id) return;
    const ids = aktiveSortiert.map((i) => i.id);
    const von = ids.indexOf(String(active.id));
    const nach = ids.indexOf(String(over.id));
    if (von === -1 || nach === -1) return;
    const neueAktive = arrayMove(ids, von, nach);
    setLokaleReihenfolge(neueAktive);
    // Inaktive behalten ihren Platz in der Gesamtreihenfolge; nur die aktiven Plätze werden neu belegt.
    let k = 0;
    const gesamt = items.map((i) => (i.aktiv ? (neueAktive[k++] ?? i.id) : i.id));
    void ausfuehren(() => onReihenfolge(gesamt));
  };

  const loeschen = () => ausfuehren(async () => {
    if (!gewaehlt) return;
    await onLoeschen(gewaehlt);
    setLoeschenFrage(false);
    setBlattOffen(false);
    halteHoehe();
    setAuswahlId(null);
  });

  const Symbol = gewaehlt ? getIcon(gewaehlt.icon) : null;

  const detail = gewaehlt && Symbol ? (
      <div className="asset-detail" id={detailId} key={gewaehlt.id}>
        <div className="asset-detail-kopf">
          <Avatar Symbol={Symbol} farbe={resolveFarbe(gewaehlt.farbe)} />
          <span className="asset-detail-titel">{gewaehlt.name}</span>
        </div>

        <div className="asset-feld">
          <label htmlFor={`${detailId}-name`}>Name</label>
          <input
            id={`${detailId}-name`}
            type="text"
            defaultValue={gewaehlt.name}
            ref={nameRef}
            onBlur={(e) => {
              const name = e.target.value.trim();
              if (name && name !== gewaehlt.name) void ausfuehren(() => onAendern(gewaehlt, { name }));
            }}
            onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
          />
        </div>

        <div className="asset-feld-paar">
          <div className="asset-feld">
            <span className="asset-feld-label">Symbol</span>
            <IconAuswahl
              value={gewaehlt.icon}
              onChange={(icon) => void ausfuehren(() => onAendern(gewaehlt, { icon }))}
              optionen={iconOptionen}
              getIcon={getIcon}
            />
          </div>
          <div className="asset-feld">
            <span className="asset-feld-label">Farbe</span>
            <FarbAuswahl
              value={gewaehlt.farbe}
              onChange={(farbe) => void ausfuehren(() => onAendern(gewaehlt, { farbe }))}
            />
          </div>
        </div>

        {detailFelder(gewaehlt, (a) => void ausfuehren(() => onAendern(gewaehlt, a)))}

        <div className="asset-schalter-zeile">
          <span id={`${detailId}-aktiv`}>Aktiv</span>
          <button
            type="button"
            role="switch"
            aria-checked={gewaehlt.aktiv}
            aria-labelledby={`${detailId}-aktiv`}
            className="schalter"
            onClick={() => {
              // Auswahl festhalten: Ohne sie gilt der erste aktive Eintrag, und das Detail spränge dorthin.
              setAuswahlId(gewaehlt.id);
              void ausfuehren(() => onAendern(gewaehlt, { aktiv: !gewaehlt.aktiv }));
            }}
          />
        </div>

        <div className="asset-detail-fuss">
          <button type="button" className="btn-gefahr" onClick={() => setLoeschenFrage(true)}>
            {art} löschen
          </button>
        </div>
      </div>
  ) : null;

  // Die Fenster stehen neben der Karte: In ihr (Container Query) würden sie sich an ihr ausrichten.
  return (
    <>
    <Karte titel={titel} className="asset-karte">
      {kopf}
      <div className="asset-raster" ref={rasterRef}>
        <div className="asset-liste" role="group" aria-label={titel}>
          <DndContext sensors={sensoren} collisionDetection={closestCenter} onDragEnd={nachDragEnde} accessibility={{ announcements: ansagen, screenReaderInstructions: ANWEISUNG }}>
            <SortableContext items={aktiveSortiert.map((i) => i.id)} strategy={verticalListSortingStrategy}>
              {aktiveSortiert.map((item) => (
                <Zeile
                  key={item.id}
                  item={item}
                  Symbol={getIcon(item.icon)}
                  gewaehlt={gewaehlt?.id === item.id}
                  onWaehlen={() => waehle(item.id)}
                  sortierbar
                />
              ))}
            </SortableContext>
          </DndContext>
          <button type="button" className="asset-neu" onClick={neu} aria-label={`Neue${art === "Konto" ? "s" : ""} ${art} anlegen`}>
            <Plus size={SYMBOL.text} aria-hidden="true" />
            <span className="asset-neu-text">Neu</span>
          </button>
          {inaktive.length > 0 && (
            <>
              <button
                type="button"
                className="asset-inaktiv-kopf"
                aria-expanded={inaktivSichtbar}
                onClick={() => setInaktivOffen(!inaktivSichtbar)}
              >
                <ChevronRight size={SYMBOL.text} aria-hidden="true" className={inaktivSichtbar ? "offen" : undefined} />
                <span>Inaktiv ({inaktive.length})</span>
              </button>
              {inaktivSichtbar && inaktive.map((item) => (
                <Zeile
                  key={item.id}
                  item={item}
                  Symbol={getIcon(item.icon)}
                  gewaehlt={gewaehlt?.id === item.id}
                  onWaehlen={() => waehle(item.id)}
                  sortierbar={false}
                />
              ))}
            </>
          )}
        </div>

        {!iphone && (detail ?? (
          <div className="asset-detail leer">Noch keine Einträge. Lege mit „Neu“ einen an.</div>
        ))}
      </div>
      {fehler && <div className="form-error">{fehler}</div>}

    </Karte>
      {iphone && blattOffen && !loeschenFrage && detail && (
        <Dialog
          titel={art}
          onClose={schliesseBlatt}
          aktionen={<button type="button" className="btn-primary" onClick={schliesseBlatt}>Fertig</button>}
        >
          {detail}
          {fehler && <div className="form-error">{fehler}</div>}
        </Dialog>
      )}

      {loeschenFrage && gewaehlt && (
        <Dialog
          titel={`${art} löschen?`}
          onClose={() => setLoeschenFrage(false)}
          schliessenBeiKlickDaneben
          aktionen={
            <>
              <button type="button" className="btn-secondary" onClick={() => setLoeschenFrage(false)}>Abbrechen</button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => void ausfuehren(async () => { await onAendern(gewaehlt, { aktiv: false }); setLoeschenFrage(false); setBlattOffen(false); })}
              >
                Stattdessen deaktivieren
              </button>
              <button type="button" className="btn-gefahr gefuellt" onClick={loeschen}>Löschen</button>
            </>
          }
        >
          <p className="asset-loeschen-text">
            „{gewaehlt.name}“ und alle zugehörigen Werte werden unwiderruflich gelöscht. Deaktivieren behält die Historie.
          </p>
        </Dialog>
      )}
    </>
  );
}
