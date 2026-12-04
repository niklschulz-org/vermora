import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Reine Browser-App: kein eigener Server mehr, die Daten liegen in IndexedDB (src/daten/).
// Veröffentlicht wird unter https://niklschulz-org.github.io/vermora/ – die fertige App liegt also im
// Unterordner /vermora/. Nur beim Bauen (und damit in `npm run preview`); `npm run dev` bleibt unter /.
// Verweise auf Schrift und Symbole (index.html, CSS) passt Vite dabei selbst an.

// Schutzregel (Content-Security-Policy, ADR 0007): Die App lädt nur eigene Dateien und verbindet sich
// mit keiner fremden Adresse. GitHub Pages erlaubt keine eigenen Kopfzeilen, daher als <meta> in der
// Startseite – nur beim Bauen, weil `npm run dev` für das Neuladen eingebetteten Code braucht.
export const SCHUTZREGEL = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "worker-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

const schutzregel = {
  name: "vermora-schutzregel",
  apply: "build",
  transformIndexHtml() {
    return [
      { tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: SCHUTZREGEL }, injectTo: "head-prepend" },
      // Beim Öffnen von Links nicht verraten, von welcher Seite man kommt.
      { tag: "meta", attrs: { name: "referrer", content: "no-referrer" }, injectTo: "head-prepend" },
    ];
  },
};

export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/vermora/" : "/",
  plugins: [react(), schutzregel],
  server: {
    port: 5173,
  },
}));
