import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { fmtEURFull } from "../lib/format.ts";
import { kontenGesamt, farbeFuerKonto } from "../lib/berechnungen.ts";
import { kontenKennzahlen } from "../lib/kontenKennzahlen.ts";
import { genutzteKontoIds } from "../lib/uebersicht.ts";
import { getKontoIcon } from "../lib/kontoIcons.ts";
import Geldbetrag from "./Geldbetrag.tsx";
import MonatsTabelle, { type Spalte } from "./MonatsTabelle.tsx";
import type { Eintrag, Konto } from "../lib/typen.ts";

interface Props {
  entries: Eintrag[];
  konten: Konto[];
  onEditEntry: (e: Eintrag) => void;
  onDeleteEntry: (monat: string) => void;
}

export default function KontenTab({ entries, konten, onEditEntry, onDeleteEntry }: Props) {
  if (entries.length === 0) {
    return (
      <div className="headline-label" style={{ marginTop: "var(--abstand-5)" }}>
        Noch keine Einträge vorhanden. Trage deinen ersten Monat über den „+“-Button ein.
      </div>
    );
  }

  const kennzahlen = kontenKennzahlen(entries);

  if (kennzahlen === null) {
    return (
      <>
        <div className="headline-label" style={{ marginTop: "var(--abstand-5)" }}>
          Noch keine Konto-Werte erfasst. Über den Stift bei einem Monat unten lassen sich welche nachtragen.
        </div>
        <div className="section-title">Monatsübersicht</div>
        <MonatsTabelle entries={entries} spalten={[]} gesamtFn={kontenGesamt} editable={true} onEdit={onEditEntry} onDelete={onDeleteEntry} />
      </>
    );
  }

  const { last, prevEntry, gesamt, delta, deltaPct, isUp } = kennzahlen;

  const kontoIdsUsed = genutzteKontoIds(entries, konten);
  const kontoNameById = Object.fromEntries(konten.map((k) => [k.id, k.name]));
  const tabellenSpalten: Spalte[] = kontoIdsUsed.map((id) => ({
    id,
    label: kontoNameById[id],
    wert: (e) => e.konten[id],
  }));

  const accounts = konten
    .filter((k) => k.aktiv)
    .map((k) => ({
      key: k.id,
      label: k.name,
      icon: getKontoIcon(k.icon),
      color: farbeFuerKonto(k),
      val: last.konten[k.id] ?? 0,
      prevVal: prevEntry.konten[k.id] ?? 0,
    }));

  return (
    <>
      <div className="headline">
        <div className="headline-value num"><Geldbetrag value={gesamt} /></div>
        <div className={`delta-pill ${isUp ? "delta-up" : "delta-down"}`}>
          {isUp ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
          {fmtEURFull(Math.abs(delta))} ({deltaPct.toFixed(1).replace(".", ",")}%) ggü. Vormonat
        </div>
      </div>
      <div className="headline-label">Kontostand über alle Konten</div>

      <div className="accounts-row">
        {accounts.map((a) => {
          const Icon = a.icon;
          const d = a.val - a.prevVal;
          return (
            <div key={a.key} className="account-card">
              <div className="account-head">
                <Icon size={14} color={a.color} />
                {a.label}
              </div>
              <div className="account-value num"><Geldbetrag value={a.val} /></div>
              <div className="num" style={{ fontSize: "var(--schrift-klein)", color: d >= 0 ? "var(--tanne)" : "var(--rose)" }}>
                {d >= 0 ? "+" : ""}{fmtEURFull(d)} ggü. Vormonat
              </div>
            </div>
          );
        })}
      </div>

      <div className="section-title">Monatsübersicht</div>
      <MonatsTabelle
        entries={entries}
        spalten={tabellenSpalten}
        gesamtFn={kontenGesamt}
        editable={true}
        onEdit={onEditEntry}
        onDelete={onDeleteEntry}
      />
    </>
  );
}
