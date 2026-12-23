const settingFields = [
  "enabled", "translateAttributes", "glossaryMode", "collectUntranslated",
  "strictUiOnlyMode", "collectorRelaxedMode", "debugCollector", "adminMode"
];
const numberFormat = new Intl.NumberFormat("ru");
const dateFormat = new Intl.DateTimeFormat("ru", { dateStyle: "short", timeStyle: "short" });

export const byId = (id) => document.getElementById(id);
export const text = (id, value) => { byId(id).textContent = value; };
export const formatNumber = (value) => Number.isFinite(value) ? numberFormat.format(value) : "—";
export const formatPercent = (value) => Number.isFinite(value) ? `${formatNumber(value)}%` : "—";
export const formatDate = (value) => {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime()) ? dateFormat.format(date) : "—";
};
export const prettyJson = (value) => JSON.stringify(value, null, 2);

export async function callBackground(type, payload = {}) {
  const result = await chrome.runtime.sendMessage({ ...payload, type });
  if (!result?.ok) throw new Error(result?.error || "Расширение не ответило");
  return result;
}

export function writeStatus(element, message, state = "") {
  element.textContent = message;
  element.dataset.state = state;
}

// A disabled control loses keyboard focus while the worker is responding.
export function disableUntilReady(element) {
  const focused = document.activeElement === element;
  element.disabled = true;
  return () => {
    element.disabled = false;
    if (focused && document.activeElement === document.body) element.focus({ preventScroll: true });
  };
}

export function renderEnabled(enabled, id = "enabledState") {
  const label = byId(id);
  label.dataset.state = enabled ? "on" : "off";
  label.textContent = enabled ? "Включён" : "Выключен";
}

export function renderMetrics(totals = {}, ids = ["percent", "translatedCount", "untranslatedCount"]) {
  const hasSample = totals.total > 0;
  const bar = byId(`${ids[0]}Bar`);
  if (bar) {
    const value = hasSample && Number.isFinite(totals.percent) ? Math.min(100, Math.max(0, totals.percent)) : 0;
    if (bar.localName === "circle") bar.setAttribute("stroke-dasharray", `${value} 100`);
    else bar.style.width = `${value}%`;
  }
  text(ids[0], formatPercent(hasSample ? totals.percent : undefined));
  text(ids[1], formatNumber(hasSample ? totals.translatedCount : undefined));
  text(ids[2], formatNumber(hasSample ? totals.untranslatedCount : undefined));
}

export async function copyText(content) {
  await navigator.clipboard.writeText(content);
}

export function downloadFile(name, content, mediaType = "application/json") {
  const url = URL.createObjectURL(new Blob([content], { type: `${mediaType};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function readJsonFile(file) {
  if (!file || file.size > 16_000_000) throw new Error("Выберите JSON-файл размером до 16 МБ");
  try {
    return JSON.parse(await file.text());
  } catch {
    throw new Error("Файл не содержит корректный JSON");
  }
}

export function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function validateDictionary(dict) {
  if (!isRecord(dict)) throw new Error('Ожидается JSON-объект вида { "English": "Русский" }');
  const entries = [];
  let size = 0;
  for (const [rawKey, rawValue] of Object.entries(dict)) {
    if (typeof rawValue !== "string") throw new Error(`Значение для «${rawKey}» должно быть строкой`);
    const key = rawKey.trim();
    const value = rawValue.trim();
    if (!key || !value) continue;
    if (["__proto__", "prototype", "constructor"].includes(key)) throw new Error(`Ключ «${key}» не поддерживается`);
    size += key.length + value.length + 1;
    if (size > 2_000_000) throw new Error("Пользовательский словарь слишком большой");
    entries.push([key, value]);
  }
  return Object.fromEntries(entries);
}

export function validateBackup(data) {
  if (data?.format !== "octoru-settings" || data.schemaVersion !== 1 || !isRecord(data.settings)) {
    throw new Error("Файл не является резервной копией настроек OctoRU");
  }
  const entries = settingFields.map((key) => {
    if (typeof data.settings[key] !== "boolean") throw new Error(`В резервной копии отсутствует настройка «${key}»`);
    return [key, data.settings[key]];
  });
  return {
    settings: Object.fromEntries(entries),
    customTranslations: validateDictionary(data.customTranslations)
  };
}
