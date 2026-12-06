import { COVERAGE_SECTION_KEYS, LOCAL_COVERAGE_HISTORY_KEY, LOCAL_COVERAGE_KEY } from './constants.mjs';
import { storageGet, storageSet } from './storage.mjs';

const MAX_HISTORY_DAYS = 60;
const DEFAULTS = { [LOCAL_COVERAGE_KEY]: {}, [LOCAL_COVERAGE_HISTORY_KEY]: [] };

export function normalizeCoverageSection(section) {
  const s = String(section || '').trim().toLowerCase();
  return COVERAGE_SECTION_KEYS.includes(s) ? s : 'other';
}

export function normalizeCoveragePayload(payload) {
  const out = {};
  for (const section of COVERAGE_SECTION_KEYS) {
    out[section] = { translated: [], untranslated: [] };
  }
  if (!payload || typeof payload !== 'object') {
    return { sections: out, updatedAt: '' };
  }

  const sections = payload.sections && typeof payload.sections === 'object' ? payload.sections : {};
  for (const [rawSection, rawValue] of Object.entries(sections)) {
    const section = normalizeCoverageSection(rawSection);
    const value = rawValue && typeof rawValue === 'object' ? rawValue : {};
    const translated = Array.isArray(value.translated) ? value.translated : [];
    const untranslated = Array.isArray(value.untranslated) ? value.untranslated : [];

    const tSet = new Set();
    const uSet = new Set();
    for (const item of translated) {
      if (typeof item !== 'string') continue;
      const v = item.trim();
      if (!v) continue;
      tSet.add(v);
    }
    for (const item of untranslated) {
      if (typeof item !== 'string') continue;
      const v = item.trim();
      if (!v) continue;
      uSet.add(v);
    }
    out[section] = {
      translated: Array.from(tSet).sort(),
      untranslated: Array.from(uSet).sort()
    };
  }

  return {
    sections: out,
    updatedAt: typeof payload.updatedAt === 'string' ? payload.updatedAt : ''
  };
}

export function normalizeCoverageItems(items) {
  if (!Array.isArray(items)) return [];
  const out = [];
  const seen = new Set();
  for (const row of items) {
    if (!row || typeof row !== 'object') continue;
    const key = typeof row.key === 'string' ? row.key.trim() : '';
    if (!key || key.length > 8000) continue;
    const section = normalizeCoverageSection(row.section);
    const sig = `${section}\u0000${key}`;
    if (seen.has(sig)) continue;
    seen.add(sig);
    out.push({ section, key });
  }
  return out;
}

export function mergeCoverage(current, translatedItems, untranslatedItems) {
  const data = normalizeCoveragePayload(current);
  const MAX = 5000;

  for (const section of COVERAGE_SECTION_KEYS) {
    const row = data.sections[section];
    const tSet = new Set(row.translated);
    const uSet = new Set(row.untranslated);

    for (const item of translatedItems) {
      if (item.section !== section) continue;
      tSet.add(item.key);
      uSet.delete(item.key);
    }
    for (const item of untranslatedItems) {
      if (item.section !== section) continue;
      if (!tSet.has(item.key)) uSet.add(item.key);
    }

    const translated = Array.from(tSet).sort();
    const untranslated = Array.from(uSet).sort();
    if (translated.length > MAX) translated.length = MAX;
    if (untranslated.length > MAX) untranslated.length = MAX;
    data.sections[section] = { translated, untranslated };
  }

  data.updatedAt = new Date().toISOString();
  return data;
}

export function buildCoverageSummary(payload) {
  const data = normalizeCoveragePayload(payload);
  const sections = {};
  let totalTranslated = 0;
  let totalUntranslated = 0;

  for (const section of COVERAGE_SECTION_KEYS) {
    const translatedCount = data.sections[section].translated.length;
    const untranslatedCount = data.sections[section].untranslated.length;
    const total = translatedCount + untranslatedCount;
    const percent = total ? Math.round((translatedCount / total) * 100) : 100;
    sections[section] = {
      translatedCount,
      untranslatedCount,
      total,
      percent,
      untranslated: data.sections[section].untranslated
    };
    totalTranslated += translatedCount;
    totalUntranslated += untranslatedCount;
  }

  const total = totalTranslated + totalUntranslated;
  return {
    sections,
    totals: {
      translatedCount: totalTranslated,
      untranslatedCount: totalUntranslated,
      total,
      percent: total ? Math.round((totalTranslated / total) * 100) : 100
    },
    updatedAt: data.updatedAt || ''
  };
}

export function appendCoverageHistory(history, summary) {
  if (!summary.updatedAt || !summary.totals.total) return history;
  const day = summary.updatedAt.slice(0, 10);
  const previousDays = history.filter((entry) => entry.at.slice(0, 10) !== day);
  return [...previousDays, { at: summary.updatedAt, ...summary.totals }].slice(-MAX_HISTORY_DAYS);
}

function readCoverageHistory(value) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (typeof entry?.at !== 'string' || !/^\d{4}-\d\d-\d\dT/.test(entry.at)) return [];
    const { at, translatedCount, untranslatedCount } = entry;
    if (![translatedCount, untranslatedCount].every((count) => Number.isSafeInteger(count) && count >= 0)) return [];
    const total = translatedCount + untranslatedCount;
    if (!total) return [];
    return [{ at, translatedCount, untranslatedCount, total, percent: Math.round(translatedCount / total * 100) }];
  }).slice(-MAX_HISTORY_DAYS);
}

export async function getCoverageSummary() {
  const local = await storageGet('local', DEFAULTS);
  const summary = buildCoverageSummary(local[LOCAL_COVERAGE_KEY]);
  return { ...summary, history: appendCoverageHistory(readCoverageHistory(local[LOCAL_COVERAGE_HISTORY_KEY]), summary) };
}

export async function recordCoverage(translated, untranslated) {
  const translatedItems = normalizeCoverageItems(translated);
  const untranslatedItems = normalizeCoverageItems(untranslated);
  if (!translatedItems.length && !untranslatedItems.length) return;
  const local = await storageGet('local', DEFAULTS);
  const current = local[LOCAL_COVERAGE_KEY];
  const merged = mergeCoverage(current, translatedItems, untranslatedItems);
  const previousHistory = appendCoverageHistory(
    readCoverageHistory(local[LOCAL_COVERAGE_HISTORY_KEY]), buildCoverageSummary(current)
  );
  const history = appendCoverageHistory(previousHistory, buildCoverageSummary(merged));
  await storageSet('local', { [LOCAL_COVERAGE_KEY]: merged, [LOCAL_COVERAGE_HISTORY_KEY]: history });
}

export async function clearCoverage() {
  await storageSet('local', { [LOCAL_COVERAGE_KEY]: normalizeCoveragePayload({}), [LOCAL_COVERAGE_HISTORY_KEY]: [] });
}
