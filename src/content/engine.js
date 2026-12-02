(function (root) {
  "use strict";

  function norm(str) {
    return String(str ?? "")
      .replace(/[\u2018\u2019\u02BC]/g, "'")
      .replace(/[\u201C\u201D]/g, "\"")
      .replace(/([A-Za-z])\?([A-Za-z])/g, "$1'$2")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isLikelyTechnicalText(text) {
    const t = norm(text);
    if (!t) return true;
    if (/[\u0410-\u042f\u0430-\u044f\u0401\u0451]/.test(t)) return true;

    const lower = t.toLowerCase();
    if (lower.startsWith("git ") || lower.startsWith("npm ") || lower.startsWith("docker ") || lower.startsWith("yarn ")) return true;
    if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(t)) return true;
    if (/^[0-9a-f]{7,64}$/i.test(t)) return true;
    if (/^(?:https?|ssh|git):\/\/\S+$/i.test(t)) return true;
    if (/^(?:gh[pousr]_|github_pat_)\S+$/i.test(t)) return true;
    if (/[\\/]/.test(t) && /\.(md|txt|js|ts|py|go|rs|java|cpp|c|h|yml|yaml|json)$/i.test(t)) return true;

    return false;
  }

  function isBrokenTranslationValue(value) {
    const t = norm(value);
    if (!t) return true;
    const qCount = (t.match(/\?/g) || []).length;
    const hasOnlyQuestionNoise = qCount >= 3 && /^[\s?.,:;!'"`(){}\[\]\-_/\\]+$/.test(t);
    if (hasOnlyQuestionNoise) return true;
    return false;
  }

  function createTranslationEngine({ defaults, glossary, dynamicRules, detectCoverageSection }) {
    let translations = new Map();
    let translationsCI = new Map();
    const lookups = new Map();
    const lookupLimit = 2048;
    let cachedSection;

    function configure(settings) {
      translations = new Map();
      translationsCI = new Map();
      lookups.clear();

      // Сначала загружаем встроенный словарь.
      for (const [k, v] of Object.entries(defaults || {})) {
        const key = norm(k);
        if (!key || typeof v !== "string" || isBrokenTranslationValue(v)) continue;
        translations.set(key, v);
        const lowered = key.toLowerCase();
        if (!translationsCI.has(lowered)) translationsCI.set(lowered, v);
      }

      // Затем применяем пользовательский словарь, если значение не битое.
      for (const [k, v] of Object.entries(settings.customTranslations || {})) {
        const key = norm(k);
        if (!key || typeof v !== "string" || isBrokenTranslationValue(v)) continue;
        translations.set(key, v);
        translationsCI.set(key.toLowerCase(), v);
      }

      if (settings.glossaryMode) {
        for (const [k, v] of Object.entries(glossary)) {
          const key = norm(k);
          if (!key || typeof v !== "string" || isBrokenTranslationValue(v)) continue;
          translations.set(key, v);
          translationsCI.set(key.toLowerCase(), v);
        }
      }
    }

    function applyDynamicRules(key) {
      return dynamicRules?.(key, { norm, translations, translationsCI }) || null;
    }

    function buildTemplateLookupKey(raw) {
      const values = {
        numbers: [],
        years: [],
        usernames: [],
        wrappedUsernames: [],
        ownerUsernames: []
      };
      let t = norm(raw);
      if (!t) return { template: "", values };

      t = t.replace(/@([A-Za-z0-9_.-]{2,})/g, (m) => {
        values.usernames.push(m);
        return "@USERNAME";
      });
      t = t.replace(/\(([A-Za-z0-9_.-]{2,})\)/g, (m) => {
        values.wrappedUsernames.push(m);
        return "(USERNAME)";
      });
      t = t.replace(/^([A-Za-z0-9_.-]{2,}),\s+Owner\s+\(USERNAME\)$/i, (m, username) => {
        values.ownerUsernames.push(username);
        return "{USERNAME}, Owner (USERNAME)";
      });
      t = t.replace(/\b(19|20)\d{2}\b/g, (m) => {
        values.years.push(m);
        return "{YEAR}";
      });
      t = t.replace(/\b\d+\b/g, (m) => {
        values.numbers.push(m);
        return "{N}";
      });

      return { template: norm(t), values };
    }

    function fillTemplateTranslation(templateTranslated, values) {
      if (!templateTranslated) return null;
      let iN = 0;
      let iY = 0;
      let iU = 0;
      let iWU = 0;
      let iOU = 0;
      return templateTranslated
        .replace(/\{USERNAME\}/g, () => values.ownerUsernames[iOU++] ?? "{USERNAME}")
        .replace(/\{YEAR\}/g, () => values.years[iY++] ?? "{YEAR}")
        .replace(/\{N\}/g, () => values.numbers[iN++] ?? "{N}")
        .replace(/@USERNAME/g, () => values.usernames[iU++] ?? "@USERNAME")
        .replace(/\(USERNAME\)/g, () => values.wrappedUsernames[iWU++] ?? "(USERNAME)");
    }

    function lookupTemplateTranslation(key) {
      const { template, values } = buildTemplateLookupKey(key);
      if (!template || template === key) return null;
      const tplTranslated = translations.get(template) || translationsCI.get(template.toLowerCase()) || null;
      if (!tplTranslated) return null;
      return fillTemplateTranslation(tplTranslated, values);
    }

    function buildContextLookupCandidates(key, section) {
      return [
        `[${section}] ${key}`,
        `${section}:${key}`,
        key
      ];
    }

    function lookupTranslation(base) {
      const key = norm(base);
      if (!key) return null;
      const section = detectCoverageSection();
      if (cachedSection !== section) {
        cachedSection = section;
        lookups.clear();
      }
      if (lookups.has(key)) return lookups.get(key);
      const value = resolveTranslation(key, section);
      if (lookups.size >= lookupLimit) lookups.delete(lookups.keys().next().value);
      lookups.set(key, value);
      return value;
    }

    function resolveTranslation(key, section) {
      const candidates = buildContextLookupCandidates(key, section);
      for (const candidate of candidates) {
        const exact = translations.get(candidate) || translationsCI.get(candidate.toLowerCase()) || null;
        if (exact) return exact;
      }
      const dynamic = applyDynamicRules(key);
      if (dynamic) return dynamic;
      for (const candidate of candidates) {
        const templated = lookupTemplateTranslation(candidate);
        if (templated) return templated;
      }
      return null;
    }

    function analyzeText(raw) {
      if (raw == null) return { base: "", translation: null };
      const original = String(raw);
      const leading = original.match(/^\s*/)?.[0] ?? "";
      const trailing = original.match(/\s*$/)?.[0] ?? "";
      const core = original.slice(leading.length, original.length - trailing.length);
      if (!core || isLikelyTechnicalText(core)) return { base: "", translation: null };

      const m = core.match(/^([\s\S]*?)([.:\u2026!?]+)?$/);
      const base = norm(m?.[1] ?? core);
      const punct = (m?.[2] ?? "");
      const translated = lookupTranslation(base);
      return { base, translation: translated ? `${leading}${translated}${punct}${trailing}` : null };
    }

    return { configure, analyzeText, lookupTranslation };
  }

  const content = root.OctoRUContent ||= {};
  Object.assign(content, { createTranslationEngine, norm, isLikelyTechnicalText });
})(globalThis);
