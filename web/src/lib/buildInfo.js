/**
 * Build metadata injected by Vite at build/dev-server start (see vite.config.js).
 * The fallbacks keep the module importable from tooling that doesn't run the
 * Vite `define` pass (e.g. a plain node REPL or a test runner).
 */

/* global __APP_VERSION__, __BUILD_TIME__ */

export const APP_VERSION =
  typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "0.0.0";

export const BUILD_TIME =
  typeof __BUILD_TIME__ !== "undefined" ? __BUILD_TIME__ : new Date().toISOString();

export const BUILD_MODE = import.meta.env.DEV ? "dev" : "prod";

const pad = (n) => String(n).padStart(2, "0");

/** `2026-08-01 14:03` — sortable, locale-independent, fits the navbar. */
export function formatBuildTime(iso = BUILD_TIME) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "3 jam lalu" — relative age of the running build, for the About page. */
export function buildAge(iso = BUILD_TIME) {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 0) return "-";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "baru saja";
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  return `${Math.floor(hours / 24)} hari lalu`;
}
