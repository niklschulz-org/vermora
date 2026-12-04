import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Reine Browser-App: kein eigener Server mehr, die Daten liegen in IndexedDB (src/daten/).
// Veröffentlicht wird unter https://niklschulz-org.github.io/vermora/ – die fertige App liegt also im
// Unterordner /vermora/. Nur beim Bauen (und damit in `npm run preview`); `npm run dev` bleibt unter /.
// Verweise auf Schrift und Symbole (index.html, CSS) passt Vite dabei selbst an.
export default defineConfig(({ command, isPreview }) => ({
  base: command === "build" || isPreview ? "/vermora/" : "/",
  plugins: [react()],
  server: {
    port: 5173,
  },
}));
