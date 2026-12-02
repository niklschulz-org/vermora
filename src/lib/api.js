async function request(path, options) {
  const res = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options && options.headers) },
  });
  if (!res.ok) {
    let message = `Anfrage fehlgeschlagen (${res.status})`;
    try {
      const body = await res.json();
      if (body && body.error) message = body.error;
    } catch {
      // kein JSON-Body, Standardmeldung verwenden
    }
    throw new Error(message);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const getState = () => request("/api/state");

export const createKonto = (name, icon) =>
  request("/api/konten", { method: "POST", body: JSON.stringify({ name, icon }) });
export const updateKonto = (id, patch) =>
  request(`/api/konten/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(patch) });
export const deleteKonto = (id) =>
  request(`/api/konten/${encodeURIComponent(id)}`, { method: "DELETE" });

export const updateDepotLink = (link) =>
  request("/api/depot-link", { method: "PATCH", body: JSON.stringify({ link }) });

export const createPosition = (name, icon) =>
  request("/api/positionen", { method: "POST", body: JSON.stringify({ name, icon }) });
export const updatePosition = (id, patch) =>
  request(`/api/positionen/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(patch) });
export const deletePosition = (id) =>
  request(`/api/positionen/${encodeURIComponent(id)}`, { method: "DELETE" });

export const createEntry = (entry) =>
  request("/api/entries", { method: "POST", body: JSON.stringify(entry) });
export const updateEntry = (monat, entry) =>
  request(`/api/entries/${encodeURIComponent(monat)}`, { method: "PUT", body: JSON.stringify(entry) });
export const deleteEntry = (monat) =>
  request(`/api/entries/${encodeURIComponent(monat)}`, { method: "DELETE" });

// Löst den nativen Download-Dialog des Browsers aus (Content-Disposition: attachment vom Server).
export const exportBackup = () => {
  window.location.href = "/api/export";
};

// Liest eine vom Nutzer über den nativen Datei-Dialog ausgewählte Datei ein und importiert sie.
export async function importBackup(file) {
  const text = await file.text();
  const data = JSON.parse(text);
  return request("/api/import", { method: "POST", body: JSON.stringify(data) });
}
