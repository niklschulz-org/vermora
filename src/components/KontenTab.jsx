import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { fmtEURFull } from "../lib/format.js";
import { kontenGesamt, farbeFuerKonto } from "../lib/berechnungen.js";
import { getKontoIcon } from "../lib/kontoIcons.js";
import Geldbetrag from "./Geldbetrag.jsx";
import MonatsTabelle from "./MonatsTabelle.jsx";

export default function KontenTab({ entries, konten, onEditEntry, onDeleteEntry }) {
  if (entries.length === 0) {
    return (
      <div className="headline-label" style={{ marginTop: 20 }}>
        Noch keine Einträge vorhanden. Trage deinen ersten Monat über den „+“-Button ein.
      </div>
    );
  }

  // Headline/Kennzahlen beziehen sich nur auf Monate mit tatsächlichen Konto-Werten (auch wenn die
  // Monatsübersicht unten alle sichtbaren Monate zeigt, inkl. reiner Depot-Monate).
  const kontenHistorie = entries.filter((e) => Object.keys(e.konten || {}).length > 0);

  if (kontenHistorie.length === 0) {
    return (
      <>
        <div className="headline-label" style={{ marginTop: 20 }}>
          Noch keine Konto-Werte erfasst. Über den Stift bei einem Monat unten lassen sich welche nachtragen.
        </div>
        <div className="section-title">Monatsübersicht</div>
        <MonatsTabelle entries={entries} spalten={[]} gesamtFn={kontenGesamt} editable={true} onEdit={onEditEntry} onDelete={onDeleteEntry} />
      </>
    );
  }

  const last = kontenHistorie[kontenHistorie.length - 1];
  const prevEntry = kontenHistorie[kontenHistorie.length - 2] || last;
  const gesamt = kontenGesamt(last);
  const prevGesamt = kontenGesamt(prevEntry);
  const delta = gesamt - prevGesamt;
  const deltaPct = prevGesamt ? (delta / prevGesamt) * 100 : 0;
  const isUp = delta >= 0;

  const kontoIdsUsed = konten.filter((k) => entries.some((e) => e.konten[k.id] !== undefined)).map((k) => k.id);
  const kontoNameById = Object.fromEntries(konten.map((k) => [k.id, k.name]));
  const tabellenSpalten = kontoIdsUsed.map((id) => ({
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
              <div className="num" style={{ fontSize: 11, color: d >= 0 ? "var(--tanne)" : "var(--rose)" }}>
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
