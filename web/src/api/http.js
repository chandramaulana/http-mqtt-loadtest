async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.message || data?.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  listDevices: (tag) => request(`/devices${tag ? `?tag=${encodeURIComponent(tag)}` : ""}`),
  createDevice: (body) => request("/devices", { method: "POST", body: JSON.stringify(body) }),
  updateDevice: (id, body) => request(`/devices/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteDevice: (id) => request(`/devices/${id}`, { method: "DELETE" }),
  generateDevices: (body) => request("/devices/generate", { method: "POST", body: JSON.stringify(body) }),

  runStatus: () => request("/runs/status"),
  lastRunConfig: () => request("/runs/config/last"),
  startRun: (body) => request("/runs", { method: "POST", body: JSON.stringify(body) }),
  pauseRun: () => request("/runs/pause", { method: "POST" }),
  resumeRun: () => request("/runs/resume", { method: "POST" }),
  stopRun: () => request("/runs/stop", { method: "POST" }),

  listReports: () => request("/reports"),
  getReport: (id) => request(`/reports/${id}`),
  deleteReport: (id) => request(`/reports/${id}`, { method: "DELETE" }),
  exportUrl: (id, format, part) =>
    `/api/reports/${id}/export?format=${format}${part ? `&part=${part}` : ""}`,
};
