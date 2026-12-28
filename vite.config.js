import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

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

// Versionsanzeige in den Einstellungen: Version aus package.json und kurzer Git-Stand
// (auf GitHub aus dem Ablauf, lokal aus dem Repo).
function appVersion() {
  const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
  // Gezählt wird fortlaufend (ADR 0022); npm verlangt drei Stellen, angezeigt wird nur die erste.
  const nummer = version.split(".")[0];
  let stand = process.env.GITHUB_SHA?.slice(0, 7) ?? "";
  if (!stand) {
    try {
      stand = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
    } catch {
      stand = "";
    }
  }
  return stand ? `${nummer} · ${stand}` : nummer;
}

// Installierbare App mit Offline-Betrieb (Plan Phase 6): Manifest und Service Worker.
// - Der Service Worker legt beim ersten Laden alle Dateien der App auf dem Gerät ab.
// - Neue Versionen werden nur angekündigt ("prompt"); neu geladen wird erst auf Tippen
//   (src/components/UpdateHinweis.tsx), nie mitten in einer Eingabe.
// - Nur beim Bauen; `npm run dev` bleibt ohne Service Worker.
const installierbar = VitePWA({
  registerType: "prompt",
  injectRegister: false,
  manifest: {
    name: "Vermora",
    short_name: "Vermora",
    description: "Persönliches Vermögensdashboard: Kontostände, Depot und Investitionen Monat für Monat.",
    lang: "de",
    start_url: "/vermora/",
    scope: "/vermora/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#F8FAFC",
    icons: [
      { src: "favicon/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "favicon/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  },
  workbox: {
    globPatterns: ["**/*.{js,css,html,woff2,png,txt}"],
    cleanupOutdatedCaches: true,
  },
});

export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/vermora/" : "/",
  define: {
    __APP_VERSION__: JSON.stringify(appVersion()),
  },
  plugins: [react(), schutzregel, installierbar],
  server: {
    port: 5173,
  },
}));
