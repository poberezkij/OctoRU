(function (root) {
  "use strict";

  function createCollector({ getSettings, bgSend, protection }) {
    const { norm, isLikelyTechnicalText, detectCoverageSection } = root.OctoRUContent;
    const { isAllowedUiContext, isBlacklistedElement, isRepositoryCardUserContentContext } = protection;

    const MAX_BATCH = 4000;
    const untranslatedPendingRows = new Map();
    let untranslatedFlushTimer = null;
    const coverageTranslatedPending = new Set();
    const coverageUntranslatedPending = new Set();
    let coverageFlushTimer = null;
    const collectorDebugPendingReasons = new Map();
    let collectorDebugFlushTimer = null;

    const COLLECTOR_LANGUAGE_STOPLIST = new Set([
      "b (formal method)",
      "c#",
      "c++",
      "cap'n proto",
      "f#",
      "f*",
      "graphviz (username)",
      "html+ecr",
      "html+eex",
      "html+erb",
      "html+php",
      "html+razor",
      "javascript+erb",
      "netlinx+erb",
      "omnet++ msg",
      "omnet++ ned",
      "objective-c++",
      "q#",
      "ren'py",
      "shell"
    ]);

    function scheduleUntranslatedFlush() {
      if (untranslatedFlushTimer) return;
      untranslatedFlushTimer = setTimeout(async () => {
        untranslatedFlushTimer = null;
        const rows = Array.from(untranslatedPendingRows.values());
        untranslatedPendingRows.clear();
        if (!rows.length) return;
        const items = Array.from(new Set(rows.map((row) => row.key).filter(Boolean)));
        await bgSend({ type: 'ghruReportUntranslated', items, rows });
      }, 800);
    }

    function looksLikeISODateTime(s) {
      return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$/.test(s);
    }
    function looksLikeISODate(s) {
      return /^\d{4}-\d{2}-\d{2}$/.test(s);
    }
    function looksLikeMonthDate(s) {
      return /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2},\s+\d{4}(?:,.*)?$/.test(s);
    }
    function looksLikeMonthYear(s) {
      return /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|May|June|July|August|September|October|November|December)\.?\s+\d{4}$/.test(s);
    }
    function looksLikeMonthRangeWithYear(s) {
      return /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}\s*[-\u2013\u2014]\s*(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|January|February|March|April|May|June|July|August|September|October|November|December)?\s*\d{1,2},\s*\d{4}$/.test(s);
    }
    function looksLikeYearBoundUIPhrase(s) {
      const t = s.trim();
      if (/^Contribution activity in\s+\d{4}$/i.test(t)) return true;
      if (/^Usage\s+\w+,\s+[A-Za-z]{3,9}\s+\d{1,2}\s+\d{4},\s+Gross:/i.test(t)) return true;
      if (/^View details of session .* last accessed [A-Za-z]{3,9}\s+\d{1,2},\s+\d{4}$/i.test(t)) return true;
      return false;
    }
    function containsGMTOffset(s) {
      return /\(\s*GMT\s*[+-]\d{2}:\d{2}\s*\)/i.test(s);
    }
    function looksLikeJSONBlob(s) {
      const t = s.trim();
      return ((t.startsWith("{") && t.endsWith("}")) || (t.startsWith("[") && t.endsWith("]"))) && /":/.test(t);
    }
    function looksLikeSearchQuery(s) {
      const t = s.trim();
      if (/^-?[a-z][a-z0-9_-]*:[^\s]+$/i.test(t)) return true;
      if (/\b(repo|org|user|lang|is|in|sort|label|milestone|author|assignee|comments|reactions):/i.test(t)) return true;
      if ((/\bAND\b|\bOR\b/i.test(t)) && /:/.test(t)) return true;
      return false;
    }
    function looksLikeKeyboardHint(s) {
      const t = s.trim();
      if (/^[a-z]\s+then\s+[a-z]$/i.test(t)) return true;
      if (/^[a-z]\s+then\s+[a-z]\s+then\s+[a-z]$/i.test(t)) return true;
      if (/^[a-z],?\/$/i.test(t)) return true;
      if (/^[a-z]$/i.test(t)) return true;
      return false;
    }
    function looksLikeNoisyTestLabel(s) {
      const t = s.trim();
      if (/\b\d+-\d+\b/.test(t) && /(Repo Details|repository body)/i.test(t)) return true;
      return false;
    }

    function pushCoveragePending(setRef, section, key) {
      if (!section || !key) return;
      if (setRef.size < MAX_BATCH) setRef.add(`${section}\u0000${key}`);
    }

    function unpackCoveragePending(setRef) {
      const out = [];
      for (const item of setRef) {
        const idx = item.indexOf("\u0000");
        if (idx < 1) continue;
        out.push({ section: item.slice(0, idx), key: item.slice(idx + 1) });
      }
      return out;
    }

    function scheduleCoverageFlush() {
      if (coverageFlushTimer) return;
      coverageFlushTimer = setTimeout(async () => {
        coverageFlushTimer = null;
        const translated = unpackCoveragePending(coverageTranslatedPending);
        const untranslatedRows = unpackCoveragePending(coverageUntranslatedPending);
        coverageTranslatedPending.clear();
        coverageUntranslatedPending.clear();
        if (!translated.length && !untranslatedRows.length) return;
        await bgSend({ type: "ghruReportCoverage", translated, untranslated: untranslatedRows });
      }, 1200);
    }

    function bumpCollectorDebug(reason) {
      if (!getSettings().debugCollector) return;
      const key = String(reason || "").trim();
      if (!key) return;
      collectorDebugPendingReasons.set(key, (collectorDebugPendingReasons.get(key) || 0) + 1);
    }

    function scheduleCollectorDebugFlush() {
      if (!getSettings().debugCollector) return;
      if (collectorDebugFlushTimer) return;
      collectorDebugFlushTimer = setTimeout(async () => {
        collectorDebugFlushTimer = null;
        if (!collectorDebugPendingReasons.size) return;

        const reasons = {};
        for (const [k, n] of collectorDebugPendingReasons.entries()) reasons[k] = n;
        collectorDebugPendingReasons.clear();

        await bgSend({
          type: "ghruReportCollectorDebug",
          payload: {
            reasons,
            updatedAt: new Date().toISOString()
          }
        });
      }, 1500);
    }

    function trackCoverageCandidate(rawBase, el, translated) {
      const base = norm(rawBase);
      if (!base) return;
      if (!/[A-Za-z]/.test(base)) return;
      if (/[\u0410-\u042f\u0430-\u044f\u0401\u0451]/.test(base)) return;
      if (!shouldCollectCandidate(base, el, { enforceUiScope: false })) return;
      const section = detectCoverageSection();
      if (translated) {
        pushCoveragePending(coverageTranslatedPending, section, base);
        coverageUntranslatedPending.delete(`${section}\u0000${base}`);
      } else {
        pushCoveragePending(coverageUntranslatedPending, section, base);
      }
      scheduleCoverageFlush();
    }
    function looksLikeAuditHexToken(s) {
      const t = s.trim();
      return /^(?:[A-F0-9]{3,}[:.-]){3,}[A-F0-9]{3,}$/i.test(t);
    }
    function looksLikeCssBlob(s) {
      const t = s.trim();
      if (/\{[^}]*fill\s*:/i.test(t)) return true;
      if (/^\.?[A-Za-z0-9_-]+\s*\{[^}]+\}$/.test(t)) return true;
      return false;
    }
    function looksLikeUserOrRepoToken(s) {
      const t = s.trim();
      if (t.includes(" ")) return false;
      if (/^[A-Z][a-z]+$/.test(t)) return false;
      if (/^(GitHub|Copilot|Dependabot|Codespaces|Actions|Projects|Discussions)$/i.test(t)) return false;
      if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(t)) return true;
      if (/^[A-Z][a-z0-9]+(?:[A-Z][a-z0-9]+)+$/.test(t)) return true;
      if (/^[a-z0-9][a-z0-9_.-]{2,}$/i.test(t)) return true;
      return false;
    }

    function containsUserRepoReference(s) {
      return /[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+/.test(s);
    }

    function containsEmail(s) {
      return /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(s);
    }

    function containsUrlLikeToken(s) {
      return /\bhttps?:\/\/\S+/i.test(s) || /\bwww\.[^\s]+\.[A-Za-z]{2,}\b/i.test(s);
    }

    function containsExplicitUsernameMention(s) {
      const matches = s.match(/@[A-Za-z0-9_.-]{2,}/g) || [];
      if (!matches.length) return false;
      for (const token of matches) {
        const lowered = token.toLowerCase();
        if (lowered === "@mention" || lowered === "@mentions" || lowered === "@mentioning" || lowered === "@username") continue;
        return true;
      }
      return false;
    }

    function looksLikeUserActivityPhrase(s) {
      const t = s.trim();
      if (/^[A-Za-z0-9_.-]{2,}\s+had no activity during this period\.?$/i.test(t)) return true;
      if (/^[A-Za-z0-9_.-]{2,}\s+has no activity yet for this period\.?$/i.test(t)) return true;
      if (/^[A-Za-z0-9_.-]{2,}\s*[\u00B7\u2022]$/.test(t)) return true;
      return false;
    }

    function looksLikeWrappedUserToken(s) {
      const t = s.trim();
      return /^\([A-Za-z0-9_.-]{2,}\)$/.test(t);
    }

    function looksLikeUiFragment(s) {
      const t = s.trim();
      if (/^,\s*or read more about it at our:?$/i.test(t)) return true;
      return false;
    }

    function looksLikeCollectorNoiseToken(s) {
      const t = s.trim();
      if (!t) return true;
      if (/^_document_id$/i.test(t)) return true;
      if (/^\["[A-Za-z0-9_-]+"\]$/.test(t)) return true;
      if (/^(repo,\s*user(?:,\s*workflow)?|repo,user(?:,workflow)?|scope\(s\)|supported secrets)$/i.test(t)) return true;
      if (/^[A-Za-z0-9._%+-]+@USERNAME$/i.test(t)) return true;
      if (/^\{N\}\+[A-Za-z0-9._%+-]+@USERNAME$/i.test(t)) return true;
      return false;
    }

    function looksLikeLanguageTokenNoise(s) {
      const t = norm(s).toLowerCase();
      if (!t) return true;
      if (COLLECTOR_LANGUAGE_STOPLIST.has(t)) return true;
      // Типовые обозначения языков/диалектов: C#, C++, HTML+ERB, Q#, F* и т.п.
      if (/^[a-z0-9][a-z0-9.+#*'_-]*(?:\+\+|#[a-z0-9]*)?(?:\s+[a-z0-9.+#*'_-]+)?$/i.test(t) && /[+#*]/.test(t)) {
        return true;
      }
      return false;
    }

    function normalizeCollectorKey(key) {
      let t = norm(key);
      if (!t) return "";
      t = t.replace(/@([A-Za-z0-9_.-]{2,})/g, "@USERNAME");
      t = t.replace(/\(([A-Za-z0-9_.-]{2,})\)/g, "(USERNAME)");
      t = t.replace(
        /^([A-Za-z0-9_.-]{2,})\s+(had no activity during this period\.?)$/i,
        "USERNAME $2"
      );
      t = t.replace(
        /^([A-Za-z0-9_.-]{2,})\s+(has no activity yet for this period\.?)$/i,
        "USERNAME $2"
      );
      t = t.replace(/^([A-Za-z0-9_.-]{2,})\s*[\u00B7\u2022]$/, "USERNAME \u00B7");
      t = t.replace(/^([A-Za-z0-9_.-]{2,}),\s+Owner\s+\(USERNAME\)$/i, "USERNAME, Owner (USERNAME)");
      t = t.replace(/\b(19|20)\d{2}\b/g, "{YEAR}");
      t = t.replace(/\b\d+\b/g, "{N}");

      return norm(t);
    }

    function shouldCollectCandidate(key, el, options = {}) {
      const enforceUiScope = options.enforceUiScope !== false;
      const trackReason = options.trackReason === true;
      const reject = (reason) => {
        if (trackReason && getSettings().debugCollector) {
          bumpCollectorDebug(reason);
          scheduleCollectorDebugFlush();
        }
        return false;
      };

      if (!key) return reject("empty_key");
      if (enforceUiScope && getSettings().strictUiOnlyMode !== false && !isAllowedUiContext(el)) return reject("outside_ui_scope");
      if (el && isBlacklistedElement(el)) return reject("blacklisted_element");
      if (el && isRepositoryCardUserContentContext(el)) return reject("user_content_context");
      if (el && protection.isRepositoryIdentityText(key, el)) return reject("user_content_context");
      if (/[\u0410-\u042f\u0430-\u044f\u0401\u0451]/.test(key)) return reject("already_russian");
      if (!/[A-Za-z]/.test(key)) return reject("no_latin_letters");

      const t = key.trim();
      if (t.length < 2 || t.length > 240) return reject("invalid_length");
      if (/^\d+$/.test(t)) return reject("digits_only");
      if (/^[\s\W]+$/.test(t)) return reject("non_word_only");
      if (/[<>]/.test(t)) return reject("html_like");
      if (containsEmail(t)) return reject("email");
      if (containsUrlLikeToken(t)) return reject("url");
      if (containsExplicitUsernameMention(t)) return reject("explicit_username");
      if (containsUserRepoReference(t)) return reject("owner_repo_reference");
      if (looksLikeAuditHexToken(t)) return reject("audit_token");
      if (getSettings().collectorRelaxedMode) return true;
      if (/^[,.;:]/.test(t)) return reject("punctuation_prefix");
      if (containsGMTOffset(t)) return reject("gmt_offset");
      const letters = (t.match(/[A-Za-z]/g) || []).length;
      const digits = (t.match(/\d/g) || []).length;
      if (digits > 0 && letters > 0 && digits > letters * 2) return reject("too_many_digits");
      if (looksLikeISODateTime(t) || looksLikeISODate(t) || looksLikeMonthDate(t)) return reject("date_like");
      if (looksLikeMonthYear(t) || looksLikeMonthRangeWithYear(t) || looksLikeYearBoundUIPhrase(t)) return reject("year_bound");
      if (looksLikeJSONBlob(t)) return reject("json_blob");
      if (looksLikeSearchQuery(t)) return reject("search_query");
      if (looksLikeKeyboardHint(t)) return reject("keyboard_hint");
      if (looksLikeNoisyTestLabel(t)) return reject("noisy_test_label");
      if (looksLikeCssBlob(t)) return reject("css_blob");
      if (looksLikeUiFragment(t)) return reject("ui_fragment");
      if (looksLikeCollectorNoiseToken(t)) return reject("collector_noise");
      if (looksLikeLanguageTokenNoise(t)) return reject("language_token");
      if (looksLikeUserOrRepoToken(t)) return reject("user_repo_token");
      if (looksLikeUserActivityPhrase(t)) return reject("user_activity_phrase");
      if (looksLikeWrappedUserToken(t)) return reject("wrapped_user_token");
      if (el) {
        const hc = el.closest?.('[data-hovercard-type],[data-hovercard-url]');
        if (hc) return reject("hovercard_context");

        const a = el.closest?.('a[href]');
        if (a) {
          if (a.hasAttribute('data-hovercard-type') || a.hasAttribute('data-hovercard-url')) return reject("hovercard_anchor");

          const href = (a.getAttribute('href') || '').split(/[?#]/)[0];
          const parts = href.split('/').filter(Boolean);
          if (parts.length === 2 && /^[A-Za-z0-9_.-]+$/.test(parts[0]) && /^[A-Za-z0-9_.-]+$/.test(parts[1])) return reject("owner_repo_link");
          if (a.querySelector('img.avatar, img.avatar-user')) return reject("avatar_anchor");
        }
      }

      return true;
    }

    function getCollectorPageUrl() {
      const origin = String(location?.origin || "");
      const pathname = String(location?.pathname || "");
      if (!origin) return "";
      return `${origin}${pathname || "/"}`;
    }

    function normalizeCollectorSourceLabel(sourceRaw) {
      const source = String(sourceRaw || "text").trim().toLowerCase();
      if (!source) return "text";
      if (source.length > 64) return source.slice(0, 64);
      return source;
    }

    function isSafeSelectorToken(token) {
      return /^[A-Za-z_][A-Za-z0-9_-]{0,48}$/.test(String(token || ""));
    }

    function buildCollectorSelector(el) {
      if (!el || typeof el.closest !== "function") return "";
      const target = el.closest(
        "[data-testid],button,a,input,summary,label,[role],h1,h2,h3,.btn,.Button"
      ) || el;
      if (!target || target.nodeType !== Node.ELEMENT_NODE) return "";

      const testId = String(target.getAttribute?.("data-testid") || "").trim();
      if (testId && /^[A-Za-z0-9_.:-]{1,80}$/.test(testId)) {
        return `[data-testid="${testId}"]`;
      }

      const tag = String(target.tagName || "").toLowerCase();
      let selector = tag || "node";

      const role = String(target.getAttribute?.("role") || "").trim();
      if (role && /^[A-Za-z0-9_-]{1,40}$/.test(role)) {
        selector += `[role="${role}"]`;
      }

      const classList = Array.from(target.classList || [])
        .filter((cls) => isSafeSelectorToken(cls))
        .slice(0, 2);
      if (classList.length) {
        selector += `.${classList.join(".")}`;
      }

      if (selector.length > 140) return selector.slice(0, 140);
      return selector;
    }

    function queueUntranslatedRow(key, el, options = {}) {
      const section = detectCoverageSection();
      const source = normalizeCollectorSourceLabel(options.source);
      const url = getCollectorPageUrl();
      const selector = buildCollectorSelector(el);
      const signature = [key, section, source, url, selector].join("\u0000");
      const prev = untranslatedPendingRows.get(signature);
      if (prev) {
        prev.count += 1;
        return;
      }
      if (untranslatedPendingRows.size >= MAX_BATCH) return;
      untranslatedPendingRows.set(signature, {
        key,
        count: 1,
        section,
        source,
        url,
        selector
      });
    }

    function maybeCollectUntranslated(rawBase, el, options = {}) {
      if (!getSettings().enabled) return;
      if (!getSettings().collectUntranslated) return;
      const raw = norm(rawBase);
      if (!shouldCollectCandidate(raw, el, { ...options, trackReason: getSettings().debugCollector })) return;
      const key = normalizeCollectorKey(raw);
      if (!key) return;
      if (isLikelyTechnicalText(key)) return;
      queueUntranslatedRow(key, el, options);
      scheduleUntranslatedFlush();
    }

    function clearUntranslatedQueue() {
      if (untranslatedFlushTimer) {
        clearTimeout(untranslatedFlushTimer);
        untranslatedFlushTimer = null;
      }
      untranslatedPendingRows.clear();
    }

    function clearCoverageQueue() {
      if (coverageFlushTimer) {
        clearTimeout(coverageFlushTimer);
        coverageFlushTimer = null;
      }
      coverageTranslatedPending.clear();
      coverageUntranslatedPending.clear();
    }

    function clearCollectorDebugQueue() {
      if (collectorDebugFlushTimer) {
        clearTimeout(collectorDebugFlushTimer);
        collectorDebugFlushTimer = null;
      }
      collectorDebugPendingReasons.clear();
    }

    function clear() {
      clearUntranslatedQueue();
      clearCoverageQueue();
      clearCollectorDebugQueue();
    }

    return { trackCoverageCandidate, shouldCollectCandidate, maybeCollectUntranslated, clear };
  }

  const content = root.OctoRUContent ||= {};
  Object.assign(content, { createCollector });
})(globalThis);
