import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Reine Browser-App: kein eigener Server mehr, die Daten liegen in IndexedDB (src/daten/).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
  },
});
