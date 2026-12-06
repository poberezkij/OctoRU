"use strict";

const routePrefix = /^(?:\[(?:repo_home|issues|pr|settings|other)\]\s+|(?:repo_home|issues|pr|settings|other):)/i;
const literal = (key) => key.replace(routePrefix, "");
const tokenPattern = /\{[A-Z][A-Z0-9_]*\}|@USERNAME|\(USERNAME\)|\b(?:USERNAME|GITHUB_TOKEN)\b/g;
const placeholders = (text) => text.match(tokenPattern) || [];
const legacyTerm = /(?:воркфлоу|пул[-‑ ]?реквест|биллинг|деплой|\bpull requests?\b|\bself-hosted\b)/iu;
const badEncoding = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFD]|[А-Яа-яЁё]\?[А-Яа-яЁё]/u;
const literalCalques = [
  [/\bbranch(?:es)?\b/i, /филиал/iu],
  [/\blabels?\b/i, /этикетк/iu],
  [/\bpush(?:es)?\b/i, /толкну|толкать/iu],
  [/\breleases?\b/i, /освобожд/iu]
];

function findSectionDuplicates(raw) {
  const keys = new Set();
  const duplicates = [];
  // Section objects are flat. Read their property names before JSON.parse drops repeated definitions.
  for (const token of raw.matchAll(/"(?:[^"\\]|\\[\s\S])*"/g)) {
    if (!/^\s*:/.test(raw.slice(token.index + token[0].length))) continue;
    const key = JSON.parse(token[0]).trim();
    if (!key || key.startsWith("//")) continue;
    if (keys.has(key)) duplicates.push({ key, line: raw.slice(0, token.index).split("\n").length });
    keys.add(key);
  }
  return duplicates;
}

function auditTranslations(dictionary, whitelist = {}) {
  const whitelistKeySet = new Set(Object.keys(whitelist).map((key) => key.trim()).filter((key) => !key.startsWith("//")));
  const stats = {
    total: 0, whitelistTerms: whitelistKeySet.size, sameAsSourceRaw: 0, sameAsSourceNeedsReview: 0,
    latinHeavyRaw: 0, latinHeavyNeedsReview: 0, hasAsciiApostrophe: 0, hasPlaceholders: 0,
    longValueOver180: 0, mixedIssueTerms: 0, placeholderMismatch: 0, invalidEncoding: 0,
    extraWhitespace: 0, repeatedPunctuation: 0, legacyTerminology: 0, literalCalque: 0, reviewCandidates: 0
  };
  const samples = {};
  const review = [];

  for (const [rawKey, rawValue] of Object.entries(dictionary)) {
    if (typeof rawValue !== "string" || !rawKey.trim() || rawKey.trim().startsWith("//") || !rawValue.trim()) continue;
    const key = rawKey.trim();
    const value = rawValue.trim();
    const source = literal(key);
    const allowlisted = whitelistKeySet.has(key);
    const flags = [];
    const add = (flag) => { stats[flag]++; flags.push(flag); };
    stats.total++;

    if (source.toLowerCase() === value.toLowerCase()) {
      stats.sameAsSourceRaw++;
      if (!allowlisted) add("sameAsSourceNeedsReview");
    }
    const latin = (value.match(/[A-Za-z]/g) || []).length;
    if (latin >= 4 && latin / Math.max(1, value.length) >= 0.5) {
      stats.latinHeavyRaw++;
      if (!allowlisted) add("latinHeavyNeedsReview");
    }
    if (value.includes("'")) add("hasAsciiApostrophe");
    if (placeholders(source).length || placeholders(value).length) stats.hasPlaceholders++;
    if (value.length > 180) add("longValueOver180");
    if (/\bissue\b/i.test(source) && /пул-реквест|pull request/i.test(value)) add("mixedIssueTerms");
    if (JSON.stringify(placeholders(source)) !== JSON.stringify(placeholders(value))) add("placeholderMismatch");
    if (badEncoding.test(rawKey) || badEncoding.test(rawValue)) add("invalidEncoding");
    if (rawValue !== value || /[ \t]{2,}|\t/.test(value)) add("extraWhitespace");
    if (/([,;:!?])\1/.test(value)) add("repeatedPunctuation");
    if (value.toLowerCase() !== source.toLowerCase() && legacyTerm.test(value)) add("legacyTerminology");
    if (literalCalques.some(([english, russian]) => english.test(source) && russian.test(value))) add("literalCalque");

    if (flags.length) {
      review.push({ key, value, flags });
      for (const flag of flags) {
        samples[flag] ||= [];
        if (samples[flag].length < 30) samples[flag].push({ key, value });
      }
    }
  }
  stats.reviewCandidates = review.length;
  return { stats, samples, review };
}

module.exports = { auditTranslations, findSectionDuplicates };
