// Investitionsverlauf und Kursgewinn (nur erfundene Daten).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { berechnePositionInvestitionsVerlauf } from '../src/lib/investition.ts';
import { eintraege } from './testdaten.js';

const zeile = (monat, wert, investition, kursgewinn, kumInvestition, kumKursgewinn) => ({
  monat, wert, investition, kursgewinn, kumInvestition, kumKursgewinn,
});

test('Position mit Lücken: Kursgewinn wird nachgeholt, Investition zählt sofort', () => {
  assert.deepEqual(berechnePositionInvestitionsVerlauf(eintraege, 'welt'), [
    zeile('Nov 25', 1000, 1000, 0, 1000, 0),
    // Dez 25 ist unvollständig (schwellen nur mit Investition): kein Wert, kein Kursgewinn
    zeile('Dez 25', 1000, 0, 0, 1000, 0),
    // 1260 - 1000 - 200 (Investition seit letzter Messung)
    zeile('Jan 26', 1260, 200, 60, 1200, 60),
    // ohne Bestand: letzter bekannter Wert wird fortgeschrieben, kein Kursgewinn
    zeile('Feb 26', 1260, 0, 0, 1200, 60),
    zeile('Mär 26', 1260, 300, 0, 1500, 60),
    // Nachholung: 1500 - 1260 - 300 (Investition seit letzter Messung)
    zeile('Apr 26', 1500, 0, -60, 1500, 0),
  ]);
});

test('Investition vor dem ersten Bestand', () => {
  assert.deepEqual(berechnePositionInvestitionsVerlauf(eintraege, 'schwellen'), [
    zeile('Nov 25', 0, 0, 0, 0, 0),
    zeile('Dez 25', 0, 500, 0, 500, 0),
    zeile('Jan 26', 600, 0, 100, 500, 100),
    zeile('Feb 26', 600, 0, 0, 500, 100),
    zeile('Mär 26', 600, 0, 0, 500, 100),
    zeile('Apr 26', 600, 0, 0, 500, 100),
  ]);
});

test('Grundregel in Monaten mit Bestand: Wert = kumulierte Investition + kumulierter Kursgewinn', () => {
  // Nur in Monaten mit bekanntem Wert. Dazwischen ist eine neue Investition schon
  // in der Summe enthalten, ihr Wert aber noch nicht gemessen.
  for (const id of ['welt', 'schwellen']) {
    const verlauf = berechnePositionInvestitionsVerlauf(eintraege, id);
    eintraege.forEach((eintrag, i) => {
      const p = eintrag.positionen[id];
      if (!p || p.anteile == null || p.kurs == null) return;
      const z = verlauf[i];
      assert.equal(z.wert, z.kumInvestition + z.kumKursgewinn, `${id} ${z.monat}`);
    });
  }
});

test('Unbekannte Position und leere Liste', () => {
  assert.deepEqual(berechnePositionInvestitionsVerlauf([], 'welt'), []);
  const verlauf = berechnePositionInvestitionsVerlauf(eintraege, 'gibt-es-nicht');
  assert.equal(verlauf.length, eintraege.length);
  assert.ok(verlauf.every((z) => z.wert === 0 && z.kumInvestition === 0 && z.kumKursgewinn === 0));
});
