import {
  LOCAL_COLLECTOR_DEBUG_KEY,
  LOCAL_UNTRANSLATED_KEY,
  LOCAL_UNTRANSLATED_REPORT_KEY,
  UNTRANSLATED_LIST_MAX,
  UNTRANSLATED_REPORT_MAX_CONTEXT,
  UNTRANSLATED_REPORT_MAX_ENTRIES
} from './constants.mjs';
import { normalizeCoverageSection } from './coverage.mjs';
import { parseGitHubUrl } from './github.mjs';
import { storageGet, storageSet } from './storage.mjs';
import { isSafeMapKey } from './validation.mjs';

const REPORT_DEFAULTS = { [LOCAL_UNTRANSLATED_KEY]: [], [LOCAL_UNTRANSLATED_REPORT_KEY]: {} };

function normalizePositiveCount(value, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  return Math.min(1000000, Math.max(1, Math.floor(num)));
}

function trimCounterObject(input, maxSize = UNTRANSLATED_REPORT_MAX_CONTEXT) {
  const rows = [];
  if (input && typeof input === 'object' && !Array.isArray(input)) {
    for (const [rawKey, rawCount] of Object.entries(input)) {
      const key = String(rawKey || '').trim();
      if (!key || key.length > 2048 || !isSafeMapKey(key)) continue;
      const count = normalizePositiveCount(rawCount, 0);
      if (!count) continue;
      rows.push([key, count]);
    }
  }
  rows.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const out = {};
  for (const [key, count] of rows.slice(0, Math.max(1, maxSize))) {
    out[key] = count;
  }
  return out;
}

function bumpCounter(counter, key, by = 1, maxSize = UNTRANSLATED_REPORT_MAX_CONTEXT) {
  const k = String(key || '').trim();
  if (!k) return trimCounterObject(counter, maxSize);
  const out = { ...(counter && typeof counter === 'object' ? counter : {}) };
  out[k] = (normalizePositiveCount(out[k], 0) || 0) + normalizePositiveCount(by, 1);
  return trimCounterObject(out, maxSize);
}

function normalizeCollectorSource(value) {
  const source = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!source) return 'text';
  if (source.length > 64) return source.slice(0, 64);
  return source;
}

function normalizeCollectorUrl(value) {
  const parsed = parseGitHubUrl(value);
  return parsed ? `${parsed.origin}${parsed.pathname}` : '';
}

function normalizeCollectorSelector(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (raw.length > 140) return raw.slice(0, 140);
  return raw;
}

function normalizeUntranslatedRows(rows) {
  if (!Array.isArray(rows)) return [];
  const merged = new Map();
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    const key = typeof row.key === 'string' ? row.key.trim() : '';
    if (shouldDropUntranslatedNoise(key)) continue;
    const count = normalizePositiveCount(row.count, 1);
    const section = normalizeCoverageSection(row.section);
    const source = normalizeCollectorSource(row.source);
    const url = normalizeCollectorUrl(row.url);
    const selector = normalizeCollectorSelector(row.selector);
    const sig = `${key}\u0000${section}\u0000${source}\u0000${url}\u0000${selector}`;
    const prev = merged.get(sig);
    if (prev) {
      prev.count += count;
      continue;
    }
    merged.set(sig, { key, count, section, source, url, selector });
  }
  return Array.from(merged.values());
}

function sortUntranslatedEntryKeys(entries) {
  const keys = Object.keys(entries || {});
  keys.sort((a, b) => {
    const ea = entries[a] || {};
    const eb = entries[b] || {};
    const countDiff = (eb.count || 0) - (ea.count || 0);
    if (countDiff) return countDiff;
    const lastDiff = String(eb.lastSeenAt || '').localeCompare(String(ea.lastSeenAt || ''));
    if (lastDiff) return lastDiff;
    return a.localeCompare(b);
  });
  return keys;
}

function normalizeUntranslatedReportEntry(entryRaw) {
  const row = entryRaw && typeof entryRaw === 'object' ? entryRaw : {};
  const count = normalizePositiveCount(row.count, 0);
  if (!count) return null;
  return {
    count,
    firstSeenAt: typeof row.firstSeenAt === 'string' ? row.firstSeenAt : '',
    lastSeenAt: typeof row.lastSeenAt === 'string' ? row.lastSeenAt : '',
    sections: trimCounterObject(row.sections),
    sources: trimCounterObject(row.sources),
    urls: trimCounterObject(Object.fromEntries(Object.entries(row.urls || {}).flatMap(([raw, count]) => {
      const url = normalizeCollectorUrl(raw);
      return url ? [[url, count]] : [];
    }))),
    selectors: trimCounterObject(row.selectors)
  };
}

function normalizeUntranslatedReportPayload(payload) {
  const out = {};
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return { entries: out, updatedAt: '' };
  }

  const entries = payload.entries && typeof payload.entries === 'object' ? payload.entries : {};
  for (const [rawKey, rawEntry] of Object.entries(entries)) {
    const key = String(rawKey || '').trim();
    if (!key) continue;
    if (shouldDropUntranslatedNoise(key)) continue;
    const normalized = normalizeUntranslatedReportEntry(rawEntry);
    if (!normalized) continue;
    out[key] = normalized;
  }

  const sortedKeys = sortUntranslatedEntryKeys(out).slice(0, UNTRANSLATED_REPORT_MAX_ENTRIES);
  const trimmed = {};
  for (const key of sortedKeys) trimmed[key] = out[key];

  return {
    entries: trimmed,
    updatedAt: typeof payload.updatedAt === 'string' ? payload.updatedAt : ''
  };
}

function buildUntranslatedTemplateFromList(list) {
  const out = {};
  const src = Array.isArray(list) ? list : [];
  for (const row of src) {
    if (typeof row !== 'string') continue;
    const key = row.trim();
    if (!key) continue;
    out[key] = '';
  }
  return out;
}

function reportRowsFromLegacyItems(items) {
  const out = [];
  const src = Array.isArray(items) ? items : [];
  for (const item of src) {
    if (typeof item !== 'string') continue;
    const key = item.trim();
    if (!key) continue;
    out.push({
      key,
      count: 1,
      section: 'other',
      source: 'legacy',
      url: '',
      selector: ''
    });
  }
  return normalizeUntranslatedRows(out);
}

function mergeUntranslatedReport(current, rows) {
  const normalizedRows = normalizeUntranslatedRows(rows);
  const data = normalizeUntranslatedReportPayload(current);
  if (!normalizedRows.length) return data;

  const now = new Date().toISOString();
  for (const row of normalizedRows) {
    if (shouldDropUntranslatedNoise(row.key)) continue;
    const existing = Object.hasOwn(data.entries, row.key) ? data.entries[row.key] : {
      count: 0,
      firstSeenAt: now,
      lastSeenAt: now,
      sections: {},
      sources: {},
      urls: {},
      selectors: {}
    };
    existing.count += normalizePositiveCount(row.count, 1);
    if (!existing.firstSeenAt) existing.firstSeenAt = now;
    existing.lastSeenAt = now;
    existing.sections = bumpCounter(existing.sections, row.section, row.count);
    existing.sources = bumpCounter(existing.sources, row.source, row.count);
    if (row.url) existing.urls = bumpCounter(existing.urls, row.url, row.count);
    if (row.selector) existing.selectors = bumpCounter(existing.selectors, row.selector, row.count);
    data.entries[row.key] = existing;
  }

  const sortedKeys = sortUntranslatedEntryKeys(data.entries).slice(0, UNTRANSLATED_REPORT_MAX_ENTRIES);
  const trimmed = {};
  for (const key of sortedKeys) {
    trimmed[key] = normalizeUntranslatedReportEntry(data.entries[key]);
  }
  data.entries = trimmed;
  data.updatedAt = now;
  return data;
}

export function buildUntranslatedReportSummary(payload, limitRaw, filters = {}) {
  const data = normalizeUntranslatedReportPayload(payload);
  const limit = Math.max(1, Math.min(2000, Number(limitRaw) || 400));
  const keys = sortUntranslatedEntryKeys(data.entries);
  const minCount = Number(filters.minCount) || 0;
  const url = normalizeCollectorUrl(filters.url);
  const until = filters.until?.length === 10 ? `${filters.until}T23:59:59.999Z` : filters.until;
  const matching = keys.filter((key) => {
    const row = data.entries[key];
    return row.count >= minCount
      && (!filters.section || Object.hasOwn(row.sections, filters.section))
      && (!filters.source || Object.hasOwn(row.sources, normalizeCollectorSource(filters.source)))
      && (!filters.url || (url && Object.hasOwn(row.urls, url)))
      && (!filters.since || row.lastSeenAt >= filters.since)
      && (!until || row.lastSeenAt <= until);
  });
  const entries = [];

  for (const key of matching.slice(0, limit)) {
    const row = data.entries[key];
    if (!row) continue;
    entries.push({
      key,
      count: row.count,
      firstSeenAt: row.firstSeenAt || '',
      lastSeenAt: row.lastSeenAt || '',
      sections: row.sections || {},
      sources: row.sources || {},
      urls: row.urls || {},
      selectors: row.selectors || {}
    });
  }

  return {
    totalUnique: keys.length,
    filteredCount: matching.length,
    updatedAt: data.updatedAt || '',
    entries,
    template: buildUntranslatedTemplateFromList(matching)
  };
}

export function normalizeCollectorDebugPayload(payload) {
  const map = {};
  if (!payload || typeof payload !== 'object') {
    return { reasons: map, samples: {}, updatedAt: '' };
  }

  const reasons = payload.reasons && typeof payload.reasons === 'object' ? payload.reasons : {};
  for (const [reason, countRaw] of Object.entries(reasons)) {
    const reasonKey = String(reason || '').trim();
    if (!/^[a-z][a-z0-9_]{0,63}$/.test(reasonKey) || !isSafeMapKey(reasonKey)) continue;
    const count = normalizePositiveCount(countRaw);
    if (!count) continue;
    map[reasonKey] = count;
    if (Object.keys(map).length >= 64) break;
  }

  return {
    reasons: map,
    samples: {},
    updatedAt: typeof payload.updatedAt === 'string' ? payload.updatedAt : ''
  };
}

function mergeCollectorDebug(current, incoming) {
  const now = new Date().toISOString();
  const left = normalizeCollectorDebugPayload(current);
  const right = normalizeCollectorDebugPayload(incoming);
  const reasons = { ...left.reasons };
  for (const [reason, count] of Object.entries(right.reasons)) {
    reasons[reason] = normalizePositiveCount((reasons[reason] || 0) + count);
  }

  return normalizeCollectorDebugPayload({ reasons, updatedAt: now });
}

function shouldDropUntranslatedNoise(key) {
  const t = String(key || '').trim();
  if (!t || !isSafeMapKey(t)) return true;

  if (t.length < 2) return true;

  // Keep long natural text (including Marketplace/Models descriptions),
  // but drop clearly technical blobs and tokens.
  if (t.length > 8000) return true;

  if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(t)) return true;
  if (/^[\W_]+$/u.test(t)) return true;
  if (/^\p{Extended_Pictographic}+$/u.test(t)) return true;

  // Placeholders and synthetic collector tokens.
  if (/^\{[A-Z_][A-Z0-9_]*\}$/i.test(t)) return true;
  if (/^\(\s*\{[A-Z_][A-Z0-9_]*\}\s*\)$/i.test(t)) return true;
  if ((t.match(/\{[A-Z_][A-Z0-9_]*\}/gi) || []).length >= 4 && t.length < 120) return true;

  // HTML/CSS/serialized payload noise.
  if (/<\/?[a-z][\s\S]*>/i.test(t)) return true;
  if (/data:image\/[a-z0-9+.-]+;base64,/i.test(t)) return true;
  if (/(^|[;{])\s*[.#]?[A-Za-z0-9_-]+\s*\{[^}]*:[^}]*\}/.test(t)) return true;
  if (/^(\{|\[)[\s\S]*(:|\"|\])[\s\S]*(\}|\])$/.test(t) && /\"[A-Za-z0-9_.-]+\"\s*:/.test(t)) return true;

  // Random ids, hashes, long opaque tokens.
  if (/^[A-F0-9]{16,}$/i.test(t)) return true;
  if (/^[A-Za-z0-9+/=_-]{24,}$/.test(t) && !/\s/.test(t)) return true;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t)) return true;

  // Query syntax and repository refs are not translation targets.
  if (/\b(?:repo|org|user|is|state|sort|lang|created):/i.test(t)) return true;
  if (/\b[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\b/.test(t)) return true;
  if (/@[A-Za-z0-9_.-]{2,}/.test(t)) return true;

  // Single-token technical crumbs.
  if (/^\S+$/.test(t) && /[+#*=]/.test(t) && t.length < 80) return true;

  return false;
}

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
