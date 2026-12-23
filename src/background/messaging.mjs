import { getAuditSettings, getAutoAuditState, startAutoAudit, stopAutoAudit } from './audit.mjs';
import { clearCoverage, getCoverageSummary, recordCoverage } from './coverage.mjs';
import { getDictionarySummary, isValidDictionaryImport, readDictionaries } from './dictionary.mjs';
import { broadcastToGitHubTabs, parseGitHubUrl } from './github.mjs';
import {
  clearCollectorDebug,
  clearUntranslated,
  getCollectorDebug,
  getUntranslatedList,
  getUntranslatedReport,
  pruneUntranslated,
  recordCollectorDebug,
  recordUntranslated
} from './reports.mjs';
import { clearHistory, getHistory, restoreTranslation } from './history.mjs';
import { commitEdit, validEdit } from './inline-edit.mjs';
import { isSettingsPatch, readSettings, saveSettings } from './settings.mjs';
import { isRecord } from './validation.mjs';

const MAX_REPORT_ROWS = 8000;
const MAX_ROW_TEXT = 8000;
const MAX_BATCH_CHARS = 2_000_000;

async function getSettings(sender, role) {
  const [settings, dictionaries] = await Promise.all([
    readSettings(), readDictionaries()
  ]);
  if (role === 'content') {
    return {
      settings: getAuditSettings(sender.tab.id, settings),
      effectiveTranslations: dictionaries.effectiveTranslations,
      overrideKeys: Object.keys(dictionaries.customTranslations)
    };
  }
  return { settings, ...dictionaries };
}

async function getState() {
  const [settings, list, coverage, collectorDebug] = await Promise.all([
    getSettings(null, 'ui'), getUntranslatedList(), getCoverageSummary(), getCollectorDebug()
  ]);
  return { ...settings, untranslatedCount: list.length, coverage, collectorDebug };
}

async function getDashboard() {
  const [settings, dictionary, { totals, updatedAt, history }] = await Promise.all([
    readSettings(), getDictionarySummary(), getCoverageSummary()
  ]);
  return { settings, dictionary, coverage: { totals, updatedAt, history } };
}

function optional(test) {
  return (value) => value === undefined || test(value);
}

function boundedString(max) {
  return (value) => typeof value === 'string' && value.length <= max;
}

function validateRows(rows, validate, getTextLength) {
  if (!Array.isArray(rows) || rows.length > MAX_REPORT_ROWS) return false;
  let size = 0;
  for (const row of rows) {
    if (!validate(row)) return false;
    size += getTextLength(row);
    if (size > MAX_BATCH_CHARS) return false;
  }
  return true;
}

const optionalString = (max) => optional(boundedString(max));
const numeric = (value) => typeof value === 'number' && Number.isFinite(value);
const keyText = boundedString(MAX_ROW_TEXT);
const optionalSection = optionalString(64);
const coverageRows = optional((value) => validateRows(value, (row) => (
  isRecord(row) && keyText(row.key) && optionalSection(row.section)
), (row) => row.key.length));
const untranslatedRows = optional((value) => validateRows(value, (row) => (
  isRecord(row) && keyText(row.key) && optionalSection(row.section) && optional(numeric)(row.count)
  && optionalString(64)(row.source) && optionalString(2048)(row.url) && optionalString(140)(row.selector)
), (row) => row.key.length + (row.url?.length || 0) + (row.selector?.length || 0)));
const legacyRows = optional((value) => validateRows(value, keyText, (key) => key.length));

const validators = {
  ghruInlineEdit: validEdit,
  ghruRestoreTranslation: ({ id, current }) => boundedString(36)(id) && (current === null || boundedString(2_000_000)(current)),
  ghruToggleEnabled: (req) => typeof req.enabled === 'boolean',
  ghruSaveSettings: (req) => (
    (req.settings !== undefined || req.customTranslations !== undefined)
    && optional(isSettingsPatch)(req.settings)
    && optional((flag) => typeof flag === 'boolean')(req.discardHistory)
    && optional(isValidDictionaryImport)(req.customTranslations)
    && optional(isValidDictionaryImport)(req.previousTranslations)
  ),
  ghruSetAdminMode: (req) => typeof req.adminMode === 'boolean',
  ghruGetUntranslatedReport: (req) => optional(numeric)(req.limit) && optional((filters) => (
    isRecord(filters) && optionalString(64)(filters.section) && optionalString(64)(filters.source)
    && optionalString(2048)(filters.url) && optional(numeric)(filters.minCount)
    && optionalString(32)(filters.since) && optionalString(32)(filters.until)
  ))(req.filters),
  ghruReportUntranslated: (req) => legacyRows(req.items) && untranslatedRows(req.rows),
  ghruReportCoverage: (req) => coverageRows(req.translated) && coverageRows(req.untranslated),
  ghruReportCollectorDebug: (req) => isRecord(req.payload) && isRecord(req.payload.reasons)
    && Object.keys(req.payload.reasons).length <= 128,
  ghruStartAutoAudit: (req) => optional((urls) => (
    Array.isArray(urls) && urls.length <= 100 && urls.every(boundedString(2048))
  ))(req.urls) && optional(numeric)(req.dwellMs)
};

const handlers = {
  ghruInlineEdit: commitEdit,
  ghruGetHistory: getHistory,
  ghruClearHistory: clearHistory,
  ghruRestoreTranslation: async (req) => {
    await saveSettings(undefined, await restoreTranslation(req));
  },
  ghruGetSettings: (req, sender, role) => getSettings(sender, role),
  ghruGetState: getState,
  ghruGetDashboard: getDashboard,
  ghruToggleEnabled: async ({ enabled }) => {
    await saveSettings({ enabled });
    return { enabled };
  },
  ghruSaveSettings: async ({ settings, customTranslations, previousTranslations, discardHistory }) => {
    if (previousTranslations) {
      const current = (await readDictionaries()).customTranslations;
      if (Object.keys(current).length !== Object.keys(previousTranslations).length ||
          Object.keys(current).some((key) => current[key] !== previousTranslations[key])) {
        throw new Error('Словарь изменён в другой вкладке. Скопируйте свои правки и обновите страницу настроек.');
      }
    }
    await saveSettings(settings, customTranslations, discardHistory);
    return {};
  },
  ghruSetAdminMode: async ({ adminMode }) => {
    await saveSettings({ adminMode });
    return { adminMode };
  },
  ghruGetUntranslated: async () => ({ list: await getUntranslatedList() }),
  ghruGetUntranslatedReport: async ({ limit, filters }) => ({ report: await getUntranslatedReport(limit, filters) }),
  ghruGetCoverage: async () => ({ coverage: await getCoverageSummary() }),
  ghruGetCollectorDebug: async () => ({ debug: await getCollectorDebug() }),
  ghruClearUntranslated: clearUntranslated,
  ghruPruneUntranslated: pruneUntranslated,
  ghruClearCoverage: clearCoverage,
  ghruClearCollectorDebug: clearCollectorDebug,
  ghruReportUntranslated: ({ items, rows }) => recordUntranslated(items, rows),
  ghruReportCoverage: ({ translated, untranslated }) => recordCoverage(translated, untranslated),
  ghruReportCollectorDebug: ({ payload }) => recordCollectorDebug(payload),
  ghruPersistBundledDict: async (req, sender, role, refreshDictionary) => {
    const changed = await refreshDictionary();
    if (changed) broadcastToGitHubTabs({ type: 'ghruReload' });
    return { changed };
  },
  ghruGetAutoAuditState: async () => ({ state: await getAutoAuditState() }),
  ghruStartAutoAudit: ({ urls, dwellMs }) => startAutoAudit(urls, dwellMs),
  ghruStopAutoAudit: async () => ({ state: await stopAutoAudit() })
};

const CONTENT_MESSAGES = new Set([
  'ghruGetSettings', 'ghruInlineEdit', 'ghruReportUntranslated', 'ghruReportCoverage', 'ghruReportCollectorDebug'
]);
const UI_MESSAGES = new Set(Object.keys(handlers).filter((type) => type !== 'ghruInlineEdit' && !type.startsWith('ghruReport')));

function getSenderRole(sender, extensionId) {
  if (sender?.id !== extensionId || typeof sender.url !== 'string') return null;
  let url;
  try {
    url = new URL(sender.url);
  } catch {
    return null;
  }
  if (url.protocol === 'chrome-extension:' && url.hostname === extensionId) return 'ui';
  if (sender.frameId === 0 && Number.isInteger(sender.tab?.id) && parseGitHubUrl(sender.url)) return 'content';
  return null;
}

export function authorizeMessage(req, sender, extensionId) {
  if (!isRecord(req) || typeof req.type !== 'string' || !Object.hasOwn(handlers, req.type)) {
    return { error: 'unknown_message' };
  }
  const role = getSenderRole(sender, extensionId);
  const allowed = role === 'ui' ? UI_MESSAGES : role === 'content' ? CONTENT_MESSAGES : null;
  if (!allowed?.has(req.type)) {
    return { error: 'forbidden_message' };
  }
  if (validators[req.type] && !validators[req.type](req)) return { error: 'invalid_message' };
  return { role };
}

export function registerMessages({ ensureReady, refreshDictionary, enqueue }) {
  chrome.runtime.onMessage.addListener((req, sender, respond) => {
    const { role, error } = authorizeMessage(req, sender, chrome.runtime.id);
    if (error) {
      respond({ ok: false, error });
      return false;
    }
    enqueue(async () => {
      await ensureReady();
      return handlers[req.type](req, sender, role, refreshDictionary);
    }).then((result) => respond({ ok: true, ...result }), (failure) => {
      console.warn('OctoRU background operation failed', req.type, failure?.message);
      respond({ ok: false, error: failure?.message || 'operation_failed' });
    });
    return true;
  });
}
