// Hält die Regeln aus docs/design-system.md fest: Gestaltungswerte stehen nur als Tokens in
// src/styles/tokens.css, und die Bildschirmteile bringen keine eigenen Werte mit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const lies = (pfad) => readFileSync(new URL(`../${pfad}`, import.meta.url), 'utf8');
const ohneKommentare = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '');
const stildateien = readdirSync(new URL('../src/styles/', import.meta.url)).filter((n) => n.endsWith('.css'));
const stile = Object.fromEntries(stildateien.map((n) => [n, ohneKommentare(lies(`src/styles/${n}`))]));
const regeln = Object.entries(stile).filter(([n]) => n !== 'tokens.css');
const bildschirmteile = [
  'src/App.tsx',
  ...readdirSync(new URL('../src/components/', import.meta.url)).map((n) => `src/components/${n}`),
];

test('global.css bindet jede Stildatei ein', () => {
  for (const name of stildateien.filter((n) => n !== 'global.css')) {
    assert.ok(stile['global.css'].includes(`@import "./${name}";`), name);
  }
});

test('Farben stehen nur in tokens.css', () => {
  for (const [name, css] of regeln) {
    assert.deepEqual(css.match(/#[0-9a-fA-F]{3,8}\b|\b(rgb|hsl)a?\(/g) ?? [], [], name);
  }
});

test('Schrift, Zeilenhöhe, Sperrung, Ebene und Rundung nur über Tokens', () => {
  const muster = /(?<![\w-])(font-family|font-size|font-weight|line-height|letter-spacing|z-index|border-radius)\s*:\s*([^;}]+)/g;
  for (const [name, css] of regeln) {
    const einzelwerte = [...css.matchAll(muster)]
      .filter(([, , wert]) => !/^(var\(--[\w-]+\)|0|50%|inherit)$/.test(wert.trim()))
      .map(([alles]) => alles.trim());
    assert.deepEqual(einzelwerte, [], name);
  }
});

test('Abstände nur über Tokens', () => {
  const muster = /(?<![\w-])(margin|padding|gap|row-gap|column-gap)(-top|-right|-bottom|-left)?\s*:\s*([^;}]+)/g;
  for (const [name, css] of regeln) {
    const pixel = [...css.matchAll(muster)]
      .filter(([, , , wert]) => /\b([2-9]|\d{2,})px\b/.test(wert))
      .map(([alles]) => alles.trim());
    assert.deepEqual(pixel, [], name);
  }
});

test('Jede benutzte Variable ist definiert', () => {
  const alle = Object.values(stile).join('\n');
  const definiert = new Set([...alle.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
  const benutzt = [...alle.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(benutzt.filter((v) => !definiert.has(v)))], []);
});

test('Bildschirmteile: keine festen Farben, Pixelwerte oder Symbolgrößen', () => {
  for (const pfad of bildschirmteile) {
    const code = lies(pfad);
    assert.deepEqual(code.match(/#[0-9a-fA-F]{6}\b|size=\{\d+\}|(fontSize|fontFamily|fontWeight|margin\w*|padding\w*):\s*["'\d]/g) ?? [], [], pfad);
  }
});
