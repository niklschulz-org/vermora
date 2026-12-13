// CSV-Format je Konto (ADR 0013): Welche Spalte ist das Datum, welche der Betrag, und wie
// sind beide geschrieben. Reine Funktionen ohne DOM- und Speicherzugriff.
//
// Grundsatz: lieber abbrechen als falsch rechnen. Kann eine Buchung des Zielmonats nicht gelesen
// werden, gibt es eine Fehlermeldung statt einer unvollständigen Summe.

export const TRENNER = [";", ",", "\t"] as const;
export const DATUMSFOLGEN = ["TMJ", "MTJ", "JMT"] as const;
export const DEZIMALZEICHEN = [",", "."] as const;

export type Trenner = (typeof TRENNER)[number];
/** Reihenfolge im Datum: Tag-Monat-Jahr, Monat-Tag-Jahr, Jahr-Monat-Tag. */
export type Datumsfolge = (typeof DATUMSFOLGEN)[number];
export type Dezimalzeichen = (typeof DEZIMALZEICHEN)[number];

export interface CsvFormat {
  /** Spaltenüberschrift, wie sie in der Datei steht. */
  spalteDatum: string;
  spalteBetrag: string;
  trenner: Trenner;
  datumsfolge: Datumsfolge;
  dezimal: Dezimalzeichen;
}

export interface CsvErgebnis {
  fehler: string | null;
  anzahl: number;
  /** Auf Cent gerundet. */
  saldo: number;
}

// Teilt eine CSV-Zeile in Zellen. Ein Trennzeichen innerhalb von Anführungszeichen gehört zum
// Zellinhalt – so bleibt z. B. "12,50" in einer Datei mit Komma als Trenner ein Betrag, und ein
// Semikolon im Verwendungszweck verschiebt die Spalten nicht. "" in Anführungszeichen steht für ".
function zeileTeilen(zeile: string, trenner: string): string[] {
  const zellen: string[] = [];
  let zelle = "";
  let inAnfuehrung = false;
  for (let i = 0; i < zeile.length; i += 1) {
    const zeichen = zeile[i];
    if (inAnfuehrung) {
      if (zeichen === '"' && zeile[i + 1] === '"') {
        zelle += '"';
        i += 1;
      } else if (zeichen === '"') {
        inAnfuehrung = false;
      } else {
        zelle += zeichen;
      }
    } else if (zeichen === trenner) {
      zellen.push(zelle);
      zelle = "";
    } else if (zeichen === '"' && zelle.trim() === "") {
      // Anführungszeichen zählen nur am Anfang einer Zelle als Beginn eines Textfelds.
      zelle = "";
      inAnfuehrung = true;
    } else {
      zelle += zeichen;
    }
  }
  zellen.push(zelle);
  return zellen;
}

function zelleBereinigen(zelle: string): string {
  return zelle.trim().replace(/^"|"$/g, "").trim();
}

const istEinerVon = <T extends string>(liste: readonly T[], wert: unknown): wert is T =>
  liste.some((x) => x === wert);

/** Prüft ein gespeichertes oder importiertes Format; `null`, wenn es unbrauchbar ist. */
export function normalisiereCsvFormat(wert: unknown): CsvFormat | null {
  if (typeof wert !== "object" || wert === null) return null;
  const { spalteDatum, spalteBetrag, trenner, datumsfolge, dezimal } = wert as Record<string, unknown>;
  if (typeof spalteDatum !== "string" || !spalteDatum.trim()) return null;
  if (typeof spalteBetrag !== "string" || !spalteBetrag.trim()) return null;
  if (!istEinerVon(TRENNER, trenner) || !istEinerVon(DATUMSFOLGEN, datumsfolge) || !istEinerVon(DEZIMALZEICHEN, dezimal)) return null;
  return { spalteDatum: spalteDatum.trim(), spalteBetrag: spalteBetrag.trim(), trenner, datumsfolge, dezimal };
}

/** Viele Banken liefern Windows-1252 oder UTF-16 statt UTF-8. */
export function dekodiereCsv(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

const inZeilen = (text: string): string[] => text.split(/\r\n|\n|\r/).filter((z) => z.trim() !== "");
const inZellen = (zeile: string, trenner: string): string[] => zeileTeilen(zeile, trenner).map(zelleBereinigen);
const vergleichsName = (name: string): string => name.trim().toLowerCase().replace(/\s+/g, " ");

export function leseDatum(text: string, folge: Datumsfolge): { tag: number; monat: number; jahr: number } | null {
  // Eine angehängte Uhrzeit zählt nicht.
  const nurDatum = text.trim().split(/[ T]/)[0] ?? "";
  const m = /^(\d{1,4})([./-])(\d{1,2})\2(\d{1,4})$/.exec(nurDatum);
  if (!m) return null;
  const [a, b, c] = [m[1] ?? "", m[3] ?? "", m[4] ?? ""];
  const [jahrText, monatText, tagText] = folge === "JMT" ? [a, b, c] : folge === "MTJ" ? [c, a, b] : [c, b, a];
  if (jahrText.length !== 4 && (folge === "JMT" || jahrText.length !== 2)) return null;
  if (tagText.length > 2 || monatText.length > 2) return null;
  const tag = Number(tagText);
  const monat = Number(monatText);
  const jahr = jahrText.length === 2 ? 2000 + Number(jahrText) : Number(jahrText);
  if (monat < 1 || monat > 12 || tag < 1 || tag > 31) return null;
  return { tag, monat, jahr };
}

/** Streng: Ein Betrag, der nicht zum Dezimalzeichen passt, ergibt `null` statt einer falschen Zahl. */
export function leseBetrag(text: string, dezimal: Dezimalzeichen): number | null {
  let s = text.replace(/€|EUR/gi, "").replace(/[\s']/g, "").replace(/−/g, "-");
  let vorzeichen = 1;
  const m = /^([+-]?)(.*?)([+-]?)$/.exec(s);
  if (!m || (m[1] && m[3])) return null;
  if ((m[1] || m[3]) === "-") vorzeichen = -1;
  s = m[2] ?? "";
  const tausender = dezimal === "," ? "\\." : ",";
  const komma = dezimal === "," ? "," : "\\.";
  const muster = new RegExp(`^(\\d{1,3}(${tausender}\\d{3})+|\\d+)(${komma}\\d+)?$`);
  if (!muster.test(s)) return null;
  const ohneTausender = s.split(dezimal === "," ? "." : ",").join("");
  return vorzeichen * Number(ohneTausender.replace(",", "."));
}

export interface CsvTabelle {
  /** Spaltenüberschriften (leere Namen bleiben erhalten, damit die Stellen stimmen). */
  spalten: string[];
  zeilen: string[][];
}

/** Sucht die Kopfzeile mit beiden Spaltennamen; Zeilen davor (Kontonummer, Zeitraum …) zählen nicht. */
export function tabelleFuer(text: string, format: CsvFormat): CsvTabelle | null {
  const zeilen = inZeilen(text);
  const datum = vergleichsName(format.spalteDatum);
  const betrag = vergleichsName(format.spalteBetrag);
  for (const [i, zeile] of zeilen.entries()) {
    const spalten = inZellen(zeile, format.trenner);
    const namen = spalten.map(vergleichsName);
    if (namen.includes(datum) && namen.includes(betrag)) {
      return { spalten, zeilen: zeilen.slice(i + 1).map((z) => inZellen(z, format.trenner)) };
    }
  }
  return null;
}

const spaltenStelle = (spalten: readonly string[], name: string): number =>
  spalten.map(vergleichsName).indexOf(vergleichsName(name));

const fehlerErgebnis = (fehler: string): CsvErgebnis => ({ fehler, anzahl: 0, saldo: 0 });

// monatIndex: 0-11, jahr: vierstellig.
export function parseCsvMitFormat(text: string, format: CsvFormat, monatIndex: number, jahr: number): CsvErgebnis {
  const tabelle = tabelleFuer(text, format);
  if (!tabelle) {
    return fehlerErgebnis(`Die Spalten „${format.spalteDatum}“ und „${format.spalteBetrag}“ wurden nicht gefunden.`);
  }
  const idxDatum = spaltenStelle(tabelle.spalten, format.spalteDatum);
  const idxBetrag = spaltenStelle(tabelle.spalten, format.spalteBetrag);

  let anzahl = 0;
  let saldo = 0;
  let lesbareDaten = 0;
  let unlesbar = 0;
  for (const zellen of tabelle.zeilen) {
    const datum = leseDatum(zellen[idxDatum] ?? "", format.datumsfolge);
    if (!datum) continue;
    lesbareDaten += 1;
    if (datum.monat !== monatIndex + 1 || datum.jahr !== jahr) continue;
    const zelle = zellen[idxBetrag];
    // Eine leere Zelle ist keine Buchung; eine fehlende oder unverständliche ist ein Fehler.
    if (zelle === "") continue;
    const betrag = zelle === undefined ? null : leseBetrag(zelle, format.dezimal);
    if (betrag === null) {
      unlesbar += 1;
      continue;
    }
    anzahl += 1;
    saldo += betrag;
  }

  if (tabelle.zeilen.length > 0 && lesbareDaten === 0) {
    return fehlerErgebnis("Kein Datum in der Datei passt zum eingerichteten Datumsformat.");
  }
  if (unlesbar > 0) {
    return fehlerErgebnis(
      `Bei ${unlesbar} Buchung${unlesbar === 1 ? "" : "en"} dieses Monats ist der Betrag nicht lesbar. Es wurde nichts berechnet.`,
    );
  }
  return { fehler: null, anzahl, saldo: Math.round(saldo * 100) / 100 };
}

export interface Erkennung {
  trenner: Trenner;
  spalten: string[];
  zeilen: string[][];
}

// Die Kopfzeile ist die Zeile, auf die die meisten Zeilen mit gleich vielen Zellen folgen;
// bei mehreren Spalten zählt jede Zeile mehr. Vorspann-Zeilen fallen so von selbst heraus.
export function findeTabelle(text: string, nurTrenner?: Trenner): Erkennung | null {
  const zeilen = inZeilen(text);
  let beste: { index: number; trenner: Trenner; wert: number } | null = null;
  for (const trenner of nurTrenner ? [nurTrenner] : TRENNER) {
    const anzahlen = zeilen.slice(0, 80).map((z) => inZellen(z, trenner).length);
    for (const [i, n] of anzahlen.slice(0, 40).entries()) {
      if (n < 2) continue;
      let folgende = 0;
      while (folgende < 30 && anzahlen[i + 1 + folgende] === n) folgende += 1;
      const wert = folgende * (n - 1);
      if (wert > 0 && (!beste || wert > beste.wert)) beste = { index: i, trenner, wert };
    }
  }
  if (!beste) return null;
  const { index, trenner } = beste;
  const spalten = inZellen(zeilen[index] ?? "", trenner);
  return { trenner, spalten, zeilen: zeilen.slice(index + 1).map((z) => inZellen(z, trenner)) };
}

const DATUM_NAMEN = [/wertstellung|valuta/, /buchungstag|buchungsdatum/, /datum|date/];
const BETRAG_NAMEN = [/^betrag/, /betrag|amount/, /umsatz/];

const werte = (t: Erkennung, spalte: number): string[] =>
  t.zeilen.slice(0, 50).map((z) => z[spalte] ?? "").filter((w) => w !== "");

function findeSpalte(t: Erkennung, muster: readonly RegExp[], passt: (wert: string) => boolean): string {
  for (const m of muster) {
    const name = t.spalten.find((s) => m.test(vergleichsName(s)));
    if (name) return name;
  }
  return (
    t.spalten.find((s, i) => {
      const w = werte(t, i);
      return s !== "" && w.length > 0 && w.every(passt);
    }) ?? ""
  );
}

export function rateDatumsfolge(daten: readonly string[]): Datumsfolge {
  if (daten.some((d) => /^\d{4}[./-]/.test(d))) return "JMT";
  // Nur wenn die zweite Zahl über 12 liegt, steht der Monat vorn. Im Zweifel: Tag zuerst.
  if (daten.some((d) => Number(/^\d{1,2}[./-](\d{1,2})/.exec(d)?.[1] ?? 0) > 12)) return "MTJ";
  return "TMJ";
}

export function rateDezimal(betraege: readonly string[]): Dezimalzeichen {
  const enden = betraege.map((b) => /([.,])\d{1,2}(?!\d)\D*$/.exec(b)?.[1]);
  return enden.filter((e) => e === ".").length > enden.filter((e) => e === ",").length ? "." : ",";
}

/** Vorschlag für ein neues Format; Spalten bleiben leer, wenn nichts passt. */
export function schlageFormatVor(t: Erkennung): CsvFormat {
  const spalteDatum = findeSpalte(t, DATUM_NAMEN, (w) => DATUMSFOLGEN.some((f) => leseDatum(w, f) !== null));
  const spalteBetrag = findeSpalte(t, BETRAG_NAMEN, (w) => /[.,]\d{2}\D*$/.test(w) && (leseBetrag(w, ",") ?? leseBetrag(w, ".")) !== null);
  const spalte = (name: string): string[] => (name ? werte(t, t.spalten.indexOf(name)) : []);
  return {
    spalteDatum,
    spalteBetrag,
    trenner: t.trenner,
    datumsfolge: rateDatumsfolge(spalte(spalteDatum)),
    dezimal: rateDezimal(spalte(spalteBetrag)),
  };
}
