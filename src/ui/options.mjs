import { DEFAULT_SETTINGS } from "../shared/settings.mjs";
import {
  byId, callBackground, copyText, disableUntilReady, downloadFile, formatDate, formatNumber,
  prettyJson, readJsonFile, renderEnabled, text, validateBackup, validateDictionary, writeStatus
} from "./client.mjs";
import { createHistory } from "./history.mjs";
import { createNavigation } from "./navigation.mjs";
import {
  formatCoverageReport, formatUntranslatedReport, renderAuditHistory, renderCollectorDebug,
  renderCoverage, renderCoverageSummary, renderUntranslated
} from "./analytics.mjs";

const translationFields = ["translateAttributes", "strictUiOnlyMode"];
const collectorFields = ["collectUntranslated", "collectorRelaxedMode", "debugCollector"];
const version = chrome.runtime.getManifest().version;
const status = byId("status");
const dictionaryInput = byId("customTranslations");
let savedDraft = "";
const reportFilters = byId("reportFilters");
let storedSettings = null;
let lastAuditHistory = [];
let auditPoll = null;
let reportState;
let appliedReportFilters;
let reportRead = 0;
let statusTimer;

function notify(message, type = "ok") {
  clearTimeout(statusTimer);
  writeStatus(status, message, type);
  if (type === "ok") statusTimer = setTimeout(() => writeStatus(status, ""), 4000);
}

function notifyError(error) {
  notify(error.message || "Не удалось выполнить действие", "error");
}

function confirmAction(message, label) {
  const dialog = byId("confirmDialog");
  text("confirmText", message);
  text("confirmSubmit", label);
  dialog.returnValue = "cancel";
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue === "confirm"), { once: true });
  });
}

function bindAction(id, task) {
  const button = byId(id);
  button.addEventListener("click", async () => {
    // Keep the dialog opener focusable so Escape can return to it.
    if (button.getAttribute("aria-disabled") === "true") return;
    button.setAttribute("aria-disabled", "true");
    try {
      await task();
    } catch (error) {
      notifyError(error);
    } finally {
      button.removeAttribute("aria-disabled");
    }
  });
}

function showSettings() {
  const { enabled, strictUiOnlyMode, adminMode } = storedSettings;
  const toggle = byId("enabled");
  toggle.checked = enabled;
  renderEnabled(enabled);
  text("strictState", strictUiOnlyMode ? "Только интерфейс" : "Строгий режим выключен");
  byId("strictState").hidden = false;
  byId("adminMode").checked = adminMode;
  navigation.setAdvanced(adminMode);
}

function fillSettings(settings, dictionary) {
  storedSettings = { ...DEFAULT_SETTINGS, ...settings };
  for (const key of [...translationFields, ...collectorFields]) byId(key).checked = storedSettings[key];
  savedDraft = prettyJson(dictionary || {});
  dictionaryInput.value = savedDraft;
  text("customDraftStatus", "");
  for (const id of ["enabled", "adminMode", "translationSettings", "collectorSettings", "customEditor"]) byId(id).disabled = false;
  showSettings();
}

async function loadSettings() {
  const { settings, customTranslations } = await callBackground("ghruGetSettings");
  fillSettings(settings, customTranslations);
}

async function loadDashboard() {
  const { dictionary, coverage, settings } = await callBackground("ghruGetDashboard");
  renderCoverageSummary(coverage);
  text("dictionaryVersion", dictionary.version || "—");
  text("homeBundled", formatNumber(dictionary.bundledCount));
  text("homeCustom", formatNumber(dictionary.customCount));
  for (const key of ["bundledCount", "customCount", "effectiveCount"]) text(key, formatNumber(dictionary[key]));
  text("workerStatus", "Доступен");
  text("diagnosticsDictionary", dictionary.version || "Данные о версии отсутствуют");
  return { dictionary, coverage, settings };
}

async function refreshDashboard() {
  try {
    return await loadDashboard();
  } catch (error) {
    text("workerStatus", "Недоступен");
    text("homeCoverageInfo", "Не удалось получить статистику");
    text("coverageInfo", "Не удалось получить статистику");
    throw error;
  }
}

async function loadCoverage() {
  const { coverage } = await callBackground("ghruGetCoverage");
  renderCoverage(coverage);
  return coverage;
}

async function loadCollectorDebug() {
  const { debug } = await callBackground("ghruGetCollectorDebug");
  renderCollectorDebug(debug);
}

function getFilters() {
  const values = new FormData(reportFilters);
  const filters = {};
  for (const [key, raw] of values) {
    const value = raw.trim();
    if (value) filters[key] = key === "minCount" ? Number(value) : value;
  }
  if (filters.since && filters.until && filters.since > filters.until) {
    throw new Error("Конечная дата должна быть не раньше начальной");
  }
  return filters;
}

async function loadUntranslated(filters = getFilters()) {
  const request = ++reportRead;
  const { report } = await callBackground("ghruGetUntranslatedReport", { limit: 150, filters });
  if (request !== reportRead) return;
  appliedReportFilters = filters;
  reportState = report;
  renderUntranslated(report);
}

async function getDisplayedReport() {
  if (reportState) return reportState;
  const { report } = await callBackground("ghruGetUntranslatedReport", { limit: 150, filters: getFilters() });
  return report;
}

async function getExportReport() {
  const filters = appliedReportFilters || getFilters();
  const { report } = await callBackground("ghruGetUntranslatedReport", { limit: 2000, filters });
  return report;
}

async function updateAudit() {
  const { state } = await callBackground("ghruGetAutoAuditState");
  const start = byId("startAutoAudit");
  const stop = byId("stopAutoAudit");
  const progress = byId("auditProgress");
  lastAuditHistory = state.history || [];
  renderAuditHistory(lastAuditHistory, byId("auditStatusFilter").value);
  start.disabled = state.running;
  stop.disabled = !state.running;
  progress.hidden = !state.running;
  if (state.running) {
    progress.max = state.total || 1;
    progress.value = state.currentIndex || 0;
    text("autoAuditStatus", `Выполняется · ${progress.value} из ${state.total || 0}`);
  } else {
    text("autoAuditStatus", "Сейчас проверки нет.");
  }
  clearTimeout(auditPoll);
  if (state.running && location.hash === "#audit" && storedSettings?.adminMode) {
    auditPoll = setTimeout(() => { void updateAudit().catch(notifyError); }, 2000);
  }
}

const historyPanel = createHistory({
  confirmAction, notify, notifyError,
  hasDraft: () => dictionaryInput.value !== savedDraft
});

const navigation = createNavigation((page) => {
  clearTimeout(auditPoll);
  clearTimeout(statusTimer);
  writeStatus(status, "");
  if (page === "dictionary") void historyPanel.refresh();
  if (page === "coverage") void loadCoverage().catch(notifyError);
  if (page === "audit") void Promise.all([updateAudit(), loadUntranslated()]).catch(notifyError);
  if (page === "diagnostics" && storedSettings?.adminMode) void loadCollectorDebug().catch(notifyError);
});

function switchSetting(id, type, key) {
  const input = byId(id);
  input.addEventListener("change", async () => {
    const restore = disableUntilReady(input);
    try {
      const response = await callBackground(type, { [key]: input.checked });
      storedSettings[key] = response[key];
      showSettings();
      writeStatus(status, "");
      text("switchStatus", `${input.getAttribute("aria-label")}: ${input.checked ? "включён" : "выключен"}`);
    } catch (error) {
      input.checked = storedSettings[key];
      notifyError(error);
    } finally {
      restore();
    }
  });
}

function saveFields(id, fields) {
  bindAction(id, async () => {
    const settings = Object.fromEntries(fields.filter((key) => {
      return storedSettings.adminMode || !byId(key).closest("[data-advanced]");
    }).map((key) => [key, byId(key).checked]));
    await callBackground("ghruSaveSettings", { settings });
    Object.assign(storedSettings, settings);
    showSettings();
    notify("Настройки сохранены");
  });
}

function parseDictionary() {
  const raw = dictionaryInput.value.trim();
  if (!raw) return {};
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error("Проверьте синтаксис JSON в редакторе");
  }
  return validateDictionary(value);
}

async function saveDictionary(dictionary) {
  const submitted = dictionaryInput.value;
  await callBackground("ghruSaveSettings", { customTranslations: dictionary, previousTranslations: JSON.parse(savedDraft) });
  savedDraft = prettyJson(dictionary);
  if (dictionaryInput.value === submitted) {
    dictionaryInput.value = savedDraft;
    text("customDraftStatus", "Переводы сохранены.");
  } else {
    updateDraftStatus();
  }
  await refreshDashboard();
}

function updateDraftStatus() {
  const message = dictionaryInput.value === savedDraft ? "" : "Есть несохранённые изменения.";
  if (byId("customDraftStatus").textContent !== message) text("customDraftStatus", message);
}

function bindFile(actionId, inputId, task) {
  const input = byId(inputId);
  byId(actionId).addEventListener("click", () => input.click());
  input.addEventListener("change", async () => {
    const file = input.files[0];
    input.value = "";
    if (!file) return;
    try {
      await task(await readJsonFile(file));
    } catch (error) {
      notifyError(error);
    }
  });
}

async function clipboard(value) {
  await copyText(value);
  notify("Скопировано");
}

function bindClear(id, type, prompt, refresh) {
  bindAction(id, async () => {
    if (!await confirmAction(prompt, "Очистить")) return;
    await callBackground(type);
    await refresh();
    notify("Данные очищены");
  });
}

text("extensionVersion", `v${version}`);
text("sideVersion", `v${version}`);
text("diagnosticsVersion", `v${version}`);
switchSetting("enabled", "ghruToggleEnabled", "enabled");
switchSetting("adminMode", "ghruSetAdminMode", "adminMode");
saveFields("save", translationFields);
saveFields("saveCollector", collectorFields);

chrome.storage.onChanged.addListener((changes, area) => {
  const update = changes.ghru_user_custom_dict_v1;
  if (area !== "local" || !update || !savedDraft) return;
  if (dictionaryInput.value === savedDraft) {
    savedDraft = prettyJson(update.newValue || {});
    dictionaryInput.value = savedDraft;
    text("customDraftStatus", "Словарь обновлён.");
  }
  void refreshDashboard().catch(notifyError);
});

dictionaryInput.addEventListener("input", updateDraftStatus);
bindAction("saveDictionary", async () => {
  const dictionary = parseDictionary();
  if (!Object.keys(dictionary).length && savedDraft !== "{}" &&
      !await confirmAction("Пустой словарь удалит все сохранённые пользовательские переводы.", "Очистить")) return;
  await saveDictionary(dictionary);
  notify(dictionaryInput.value === savedDraft ? "Переводы сохранены" : "Предыдущая версия сохранена. Новые правки остались в редакторе.");
});
bindFile("importDictionary", "dictionaryFile", async (data) => {
  const dictionary = validateDictionary(data);
  if (dictionaryInput.value !== savedDraft &&
      !await confirmAction("Заменить несохранённые правки переводами из файла?", "Заменить")) return;
  dictionaryInput.value = prettyJson(dictionary);
  text("customDraftStatus", `Загружено записей: ${formatNumber(Object.keys(dictionary).length)}. Нажмите «Сохранить переводы», чтобы применить.`);
});
bindAction("exportDictionary", () => downloadFile("OctoRU-translations.json", prettyJson(parseDictionary())));
bindAction("clearDictionary", async () => {
  if (!await confirmAction("Удалить все свои переводы и очистить редактор? Последние правки останутся в истории словаря.", "Очистить")) return;
  await saveDictionary({});
  notify("Пользовательский словарь очищен");
});
bindAction("persistBundled", async () => {
  const { changed } = await callBackground("ghruPersistBundledDict");
  await refreshDashboard();
  notify(changed ? "Локальный словарь обновлён" : "Локальный словарь уже актуален");
});

bindAction("refreshCoverage", loadCoverage);
bindAction("copyCoverage", async () => clipboard(formatCoverageReport(await loadCoverage())));
bindAction("copyCoverageSection", async () => clipboard(formatCoverageReport(await loadCoverage(), byId("coverageSectionSelect").value)));
bindAction("exportCoverage", async () => downloadFile("OctoRU-coverage.json", prettyJson(await loadCoverage())));

byId("auditStatusFilter").addEventListener("change", (event) => renderAuditHistory(lastAuditHistory, event.target.value));
byId("startAutoAudit").addEventListener("click", async () => {
  byId("startAutoAudit").disabled = true;
  try {
    await callBackground("ghruStartAutoAudit");
    await updateAudit();
  } catch (error) {
    byId("startAutoAudit").disabled = false;
    notifyError(error);
  }
});
byId("stopAutoAudit").addEventListener("click", async () => {
  byId("stopAutoAudit").disabled = true;
  try {
    await callBackground("ghruStopAutoAudit");
    await updateAudit();
    await loadUntranslated();
  } catch (error) {
    byId("stopAutoAudit").disabled = false;
    notifyError(error);
  }
});
reportFilters.addEventListener("submit", (event) => {
  event.preventDefault();
  void loadUntranslated().catch(notifyError);
});
reportFilters.addEventListener("reset", () => {
  void loadUntranslated({}).catch(notifyError);
});
bindAction("exportUntranslated", async () => downloadFile("OctoRU-untranslated.json", prettyJson(await getExportReport())));
bindAction("copyUntranslatedReport", async () => clipboard(formatUntranslatedReport(await getExportReport())));
bindAction("copyUntranslated", async () => clipboard(prettyJson((await getDisplayedReport()).template || {})));
bindAction("pruneUntranslated", async () => {
  if (!await confirmAction("Удалить из отчёта строки, которые не проходят текущие фильтры сборщика?", "Удалить")) return;
  await callBackground("ghruPruneUntranslated");
  await loadUntranslated();
  notify("Отчёт очищен от неподходящих строк");
});

bindAction("refreshDiagnostics", async () => {
  if (!storedSettings) await loadSettings();
  await refreshDashboard();
  notify("Состояние обновлено");
});
bindAction("refreshCollectorDebug", loadCollectorDebug);
bindAction("exportDiagnostics", async () => {
  const dashboard = await refreshDashboard();
  const { debug } = storedSettings?.adminMode ? await callBackground("ghruGetCollectorDebug") : {};
  const data = {
    version,
    settings: dashboard.settings,
    dictionary: dashboard.dictionary,
    coverage: { totals: dashboard.coverage?.totals, updatedAt: dashboard.coverage?.updatedAt },
    collectorReasons: debug?.reasons
  };
  downloadFile("OctoRU-diagnostics.json", prettyJson(data));
});

bindAction("exportBackup", async () => {
  const { settings, customTranslations } = await callBackground("ghruGetSettings");
  const data = validateBackup({ format: "octoru-settings", schemaVersion: 1, settings, customTranslations });
  downloadFile("OctoRU-backup.json", prettyJson({ format: "octoru-settings", schemaVersion: 1, ...data }));
});
bindFile("restoreBackup", "backupFile", async (data) => {
  const backup = validateBackup(data);
  if (!await confirmAction("Заменить текущие настройки и пользовательские переводы данными из файла?", "Восстановить")) return;
  await callBackground("ghruSaveSettings", backup);
  await Promise.all([loadSettings(), refreshDashboard()]);
  notify("Резервная копия восстановлена");
});
bindAction("reset", async () => {
  if (!await confirmAction("Вернуть настройки перевода к исходным значениям и удалить пользовательские переводы вместе с историей правок?", "Сбросить")) return;
  const { enabled, ...settings } = DEFAULT_SETTINGS;
  await callBackground("ghruSaveSettings", { settings, customTranslations: {}, discardHistory: true });
  await Promise.all([loadSettings(), refreshDashboard()]);
  notify("Настройки сброшены");
});
bindClear("clearCoverage", "ghruClearCoverage", "Очистить собранное покрытие и его историю?", loadCoverage);
bindClear("clearUntranslated", "ghruClearUntranslated", "Удалить отчёт о пропущенных строках?", loadUntranslated);
bindClear("clearCollectorDebug", "ghruClearCollectorDebug", "Очистить сведения о причинах исключения строк?", loadCollectorDebug);

void loadSettings().catch((error) => {
  navigation.setAdvanced(false);
  notifyError(error);
});
void refreshDashboard().catch(notifyError);
