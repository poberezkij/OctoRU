import {
  LOCAL_COLLECTOR_DEBUG_KEY,
  LOCAL_UNTRANSLATED_KEY,
  LOCAL_UNTRANSLATED_REPORT_KEY,
  UNTRANSLATED_LIST_MAX
} from './constants.mjs';
import { storageGet, storageSet } from './storage.mjs';
import {
  normalizeUntranslatedRows,
  normalizeUntranslatedReportPayload,
  reportRowsFromLegacyItems,
  mergeUntranslatedReport,
  buildUntranslatedReportSummary,
  normalizeCollectorDebugPayload,
  mergeCollectorDebug,
  shouldDropUntranslatedNoise
} from './report-model.mjs';

const REPORT_DEFAULTS = { [LOCAL_UNTRANSLATED_KEY]: [], [LOCAL_UNTRANSLATED_REPORT_KEY]: {} };

export async function getUntranslatedList() {
  const local = await storageGet('local', { [LOCAL_UNTRANSLATED_KEY]: [] });
  return Array.isArray(local[LOCAL_UNTRANSLATED_KEY]) ? local[LOCAL_UNTRANSLATED_KEY] : [];
}

export async function getUntranslatedReport(limit, filters) {
  const local = await storageGet('local', REPORT_DEFAULTS);
  const legacy = local[LOCAL_UNTRANSLATED_KEY];
  let report = normalizeUntranslatedReportPayload(local[LOCAL_UNTRANSLATED_REPORT_KEY]);
  if (!Object.keys(report.entries).length && Array.isArray(legacy) && legacy.length) {
    report = mergeUntranslatedReport(report, reportRowsFromLegacyItems(legacy));
    await storageSet('local', { [LOCAL_UNTRANSLATED_REPORT_KEY]: report });
  }
  return buildUntranslatedReportSummary(report, limit, filters);
}

export async function clearUntranslated() {
  await storageSet('local', {
    [LOCAL_UNTRANSLATED_KEY]: [],
    [LOCAL_UNTRANSLATED_REPORT_KEY]: normalizeUntranslatedReportPayload({})
  });
}

export async function pruneUntranslated() {
  const local = await storageGet('local', REPORT_DEFAULTS);
  const current = Array.isArray(local[LOCAL_UNTRANSLATED_KEY]) ? local[LOCAL_UNTRANSLATED_KEY] : [];
  const report = normalizeUntranslatedReportPayload(local[LOCAL_UNTRANSLATED_REPORT_KEY]);
  const next = current.filter((key) => typeof key === 'string' && !shouldDropUntranslatedNoise(key));
  const nextSet = new Set(next);
  const entries = Object.fromEntries(Object.entries(report.entries).filter(([key]) => nextSet.has(key)));
  await storageSet('local', {
    [LOCAL_UNTRANSLATED_KEY]: next,
    [LOCAL_UNTRANSLATED_REPORT_KEY]: { entries, updatedAt: new Date().toISOString() }
  });
  return { before: current.length, after: next.length, removed: current.length - next.length };
}

export async function recordUntranslated(items, rows) {
  const normalizedRows = normalizeUntranslatedRows(rows);
  const rowKeys = new Set(normalizedRows.map(({ key }) => key));
  const legacyOnly = Array.isArray(items)
    ? items.filter((item) => typeof item === 'string' && !rowKeys.has(item.trim()))
    : [];
  const updates = [...normalizedRows, ...reportRowsFromLegacyItems(legacyOnly)];
  if (!updates.length) return {};

  const local = await storageGet('local', REPORT_DEFAULTS);
  const current = Array.isArray(local[LOCAL_UNTRANSLATED_KEY]) ? local[LOCAL_UNTRANSLATED_KEY] : [];
  const list = [...new Set([...current, ...updates.map(({ key }) => key)])].sort().slice(0, UNTRANSLATED_LIST_MAX);
  const report = mergeUntranslatedReport(local[LOCAL_UNTRANSLATED_REPORT_KEY], updates);
  await storageSet('local', { [LOCAL_UNTRANSLATED_KEY]: list, [LOCAL_UNTRANSLATED_REPORT_KEY]: report });
  return { count: list.length, reportUnique: Object.keys(report.entries).length };
}

export async function getCollectorDebug() {
  const local = await storageGet('local', { [LOCAL_COLLECTOR_DEBUG_KEY]: {} });
  return normalizeCollectorDebugPayload(local[LOCAL_COLLECTOR_DEBUG_KEY]);
}

export async function clearCollectorDebug() {
  await storageSet('local', { [LOCAL_COLLECTOR_DEBUG_KEY]: normalizeCollectorDebugPayload({}) });
}

export async function recordCollectorDebug(payload) {
  const local = await storageGet('local', { [LOCAL_COLLECTOR_DEBUG_KEY]: {} });
  const merged = mergeCollectorDebug(local[LOCAL_COLLECTOR_DEBUG_KEY], payload);
  await storageSet('local', { [LOCAL_COLLECTOR_DEBUG_KEY]: merged });
}

export async function removeLegacyDiagnosticSamples() {
  const local = await storageGet('local', { [LOCAL_COLLECTOR_DEBUG_KEY]: {} });
  const current = local[LOCAL_COLLECTOR_DEBUG_KEY];
  if (current?.samples && Object.keys(current.samples).length) {
    await storageSet('local', { [LOCAL_COLLECTOR_DEBUG_KEY]: normalizeCollectorDebugPayload(current) });
  }
}
