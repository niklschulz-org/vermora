import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.tsx";

const wurzel = document.getElementById("root");
if (!wurzel) throw new Error("Element #root fehlt in index.html.");

ReactDOM.createRoot(wurzel).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
