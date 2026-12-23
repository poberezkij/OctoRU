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
    if (/[\u0410-\u042f\u0430-\u044f\u0401\u0451]/.test(t) && !/^Weekly from \d.+ to \d.+$/i.test(t)) return true;

    const lower = t.toLowerCase();
    if (lower.startsWith("git ") && !/^git lfs usage in archives is billed at the same rate as usage with the client\.?$/.test(lower)) return true;
    if (lower.startsWith("npm ") || lower.startsWith("docker ") || lower.startsWith("yarn ")) return true;
    if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(t)) return true;
    if (/^[0-9a-f]{7,64}$/i.test(t)) return true;
    if (/^(?:https?|ssh|git):\/\/\S+$/i.test(t)) return true;
    if (/^(?:gh[pousr]_|github_pat_)\S+$/i.test(t)) return true;
    if (/[\\/]/.test(t) && /\.(md|txt|js|ts|py|go|rs|java|cpp|c|h|yml|yaml|json)$/i.test(t)) {
      // Star tooltips can end in a repository name such as owner/project.js.
      return !/^(?:Un)?Star [A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/i.test(t);
    }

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
    const overrides = new Map();
    const lookupLimit = 2048;
    let cachedSection;

    function configure(settings) {
      translations = new Map();
      translationsCI = new Map();
      lookups.clear();
      overrides.clear();
      for (const key of settings.overrideKeys || []) {
        const value = settings.customTranslations[key];
        if (typeof value === "string" && !isBrokenTranslationValue(value)) overrides.set(norm(key), value);
      }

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

    function applyDynamicRules(key, section) {
      const getCountTemplate = (template) => lookupExact(template, section);
      return dynamicRules?.(key, { norm, translations, translationsCI, getCountTemplate }) || null;
    }

    function buildTemplateLookupKey(raw, recognizeYears = true) {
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
      if (recognizeYears) {
        t = t.replace(/\b(19|20)\d{2}\b/g, (m) => {
          values.years.push(m);
          return "{YEAR}";
        });
      }
      t = t.replace(/\b\d+\b/g, (m) => {
        values.numbers.push(m);
        return "{N}";
      });

      return { template: norm(t), values };
    }

    function fillTemplateTranslation(templateTranslated, values) {
      if (!templateTranslated) return null;
      const tokens = {
        "{USERNAME}": { items: values.ownerUsernames, index: 0 },
        "{YEAR}": { items: values.years, index: 0 },
        "{N}": { items: values.numbers, index: 0 },
        "@USERNAME": { items: values.usernames, index: 0 },
        "(USERNAME)": { items: values.wrappedUsernames, index: 0 }
      };
      let complete = true;
      const result = templateTranslated.replace(/\{(?:USERNAME|YEAR|N)\}|@USERNAME|\(USERNAME\)/g, (token) => {
        const match = tokens[token];
        const value = match.items[match.index++];
        if (value === undefined) complete = false;
        return value ?? token;
      });
      return complete ? result : null;
    }

    function lookupTemplateTranslation(key) {
      const candidate = buildTemplateLookupKey(key);
      const translated = translateTemplateCandidate(key, candidate);
      if (translated || !candidate.values.years.length) return translated;
      return translateTemplateCandidate(key, buildTemplateLookupKey(key, false));
    }

    function translateTemplateCandidate(key, { template, values }) {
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

    let overridePath;
    let scope;
    function exactOverride(raw) {
      if (!overrides.size) return;
      if (overridePath !== root.location?.pathname) {
        overridePath = root.location.pathname;
        scope = root.OctoRUScopes.section(root.location);
      }
      const key = norm(raw);
      return (scope && overrides.get(root.OctoRUScopes.scopedKey(scope, key))) || overrides.get(key);
    }

    function lookupExact(key, section) {
      for (const candidate of buildContextLookupCandidates(key, section)) {
        const exact = translations.get(candidate) || translationsCI.get(candidate.toLowerCase()) || null;
        if (exact) return exact;
      }
      return null;
    }

    function resolveTranslation(key, section) {
      const exact = lookupExact(key, section);
      if (exact) return exact;
      const dynamic = applyDynamicRules(key, section);
      if (dynamic) return dynamic;
      for (const candidate of buildContextLookupCandidates(key, section)) {
        const templated = lookupTemplateTranslation(candidate);
        if (templated) return templated;
      }
      if (section !== "settings" && !/^We noticed you haven't used Dependabot in a while,/.test(key)) return null;

      // Settings help can arrive as one text node. Only replace it when every sentence is recognized.
      const sentences = key.split(/(?<=[.!?])\s+/);
      if (sentences.length < 2) return null;
      const localized = sentences.map((sentence) => {
        const base = sentence.replace(/[.!?]+$/, "");
        const punct = sentence.slice(base.length);
        if (!base) return punct;
        const translation = lookupExact(sentence, section) || resolveTranslation(base, section);
        return translation && (punct ? translation.replace(/[.!?]+$/, "") + punct : translation);
      });
      return localized.every(Boolean) ? localized.join(" ") : null;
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
      if (punct) {
        const full = norm(core);
        const exact = lookupExact(full, detectCoverageSection());
        if (exact) return { base: full, translation: `${leading}${exact}${trailing}` };
      }
      const translated = lookupTranslation(base);
      if (!translated) return { base, translation: null };
      const rendered = punct ? translated.replace(/[.:\u2026!?]+$/, "") + punct : translated;
      return { base, translation: `${leading}${rendered}${trailing}` };
    }

    return { configure, analyzeText, lookupTranslation, exactOverride };
  }

  const content = root.OctoRUContent ||= {};
  Object.assign(content, { createTranslationEngine, norm, isLikelyTechnicalText, isBrokenTranslationValue });
})(globalThis);
