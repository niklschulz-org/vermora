import { test } from "node:test";
import assert from "node:assert/strict";
import { berechneWertTicks } from "../src/lib/uebersicht.ts";
import { fmtAchse } from "../src/lib/format.ts";

// Erfundene Werte. Sollwerte von Hand: Spanne / 5, aufgerundet auf 1, 2 oder 5 mal eine Zehnerstelle.
const zeilen = (...werte) => werte.map(([a, b]) => ({ monat: "Jan 26", a, b }));
const felder = ["a", "b"];

test("Hilfslinien liegen in glatten Schritten", () => {
  assert.deepEqual(berechneWertTicks(zeilen([7600, 1700]), felder), [0, 2000, 4000, 6000, 8000]);
  assert.deepEqual(berechneWertTicks(zeilen([1900, 0]), felder), [0, 1000, 2000]);
});

test("gestapelt zählt die Summe", () => {
  assert.deepEqual(berechneWertTicks(zeilen([7600, 1700]), felder, true), [0, 2000, 4000, 6000, 8000, 10000]);
});

test("negative Werte werden abgedeckt", () => {
  assert.deepEqual(berechneWertTicks(zeilen([-50, 900]), felder), [-1000, 0, 1000]);
});

test("ohne Werte entsteht trotzdem eine Achse", () => {
  assert.deepEqual(berechneWertTicks([], felder), [0, 1000]);
  assert.deepEqual(berechneWertTicks(zeilen([null, null]), felder), [0, 1000]);
});

test("unter 1.000 wird nicht weiter geteilt", () => {
  assert.deepEqual(berechneWertTicks(zeilen([250, 0]), felder), [0, 1000]);
});

test("Beschriftung in ganzen Tausendern, die Null bleibt leer", () => {
  assert.deepEqual([0, 1000, 8000, 150000, -1000].map(fmtAchse), ["", "1T", "8T", "150T", "-1T"]);
});
