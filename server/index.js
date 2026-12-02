import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import apiRouter from "./routes.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, "..", "dist");
const PORT = process.env.PORT || 3000;
const HOST = "127.0.0.1";

const app = express();
app.use(express.json());
app.use("/api", apiRouter);
app.use(express.static(DIST_DIR));
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(DIST_DIR, "index.html"));
});

app.listen(PORT, HOST, () => {
  console.log(`Vermögensdashboard läuft auf http://${HOST}:${PORT}`);
});
