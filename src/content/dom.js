(function (root) {
  "use strict";

  const translatableAttributes = [
    "aria-label", "title", "placeholder", "value", "data-confirm", "data-confirm-text"
  ];
  const refPickerFooterText = "[aria-labelledby^='ref-picker-'] [class*='ViewAllRefsActionText__']";
  const repositorySettingsPath = /^\/[^/]+\/[^/]+\/settings(?:\/|$)/i;
  const headerSearchPrompt = ".AppHeader :is(qbsearch-input, .AppHeader-search-whenRegular, .AppHeader-globalSearch), header[data-telemetry-action='global.header.region'] [data-testid='top-nav-center']";
  const dashboardChangelogHeadlines = new Set([
    "Per-model token breakdown in the AI usage REST API",
    "Billing usage report API limited to the past 24 months",
    "Usage reports now include a user ID column",
    "pull_request_target enforcement begins December 2"
  ]);
  const defaultIssueTypes = [
    ["Task", "A specific piece of work"],
    ["Bug", "An unexpected problem or behavior"],
    ["Feature", "A request, idea, or new functionality"]
  ];

  function localizeDefaultIssueType(raw, option, engine, norm) {
    const label = norm(option.querySelector("[data-component='ActionList.Item.Label']")?.textContent);
    const description = norm(option.querySelector("[data-component='ActionList.Description']")?.textContent);
    const lookup = (key) => engine.lookupTranslation(`[issue_type] ${key}`);
    const defaults = defaultIssueTypes.find(([name, help]) =>
      [name, lookup(name)].includes(label) && [help, lookup(help)].includes(description));
    const key = defaults?.find((value) => value === norm(raw));
    return key ? lookup(key) : null;
  }

  function localizeActionsMetric(raw, el, source, engine, norm) {
    const text = norm(raw);
    const lookup = (key) => engine.lookupTranslation(`[actions_metrics] ${key}`);
    if (text === "to" && (el.closest("p") || el).querySelectorAll("relative-time, time").length >= 2) return lookup("to");

    const range = text.match(/^Showing data from (.+) to (.+)$/i);
    if (range) {
      const label = engine.lookupTranslation("Showing data from");
      const connector = lookup("to");
      if (label && connector) return `${label} ${range[1]} ${connector} ${range[2]}`;
    }

    const periodLabel = text.match(/^Period:\s+(.+)$/i);
    const period = lookup(periodLabel?.[1] || text);
    if (period && text !== "to") {
      const label = periodLabel && engine.lookupTranslation("Period");
      return label ? `${label}: ${period}` : period;
    }

    const caption = text.match(/^(.+?) (for .+)$/i);
    if (caption) {
      const metric = lookup(caption[1]);
      const time = lookup(caption[2]);
      if (metric && time) return `${metric} ${time}`;
    }

    if (source !== "text" || el.closest("a, form, [role='menu'], [role='dialog']")) return null;
    const duration = text.match(/^(?:(\d+)d\s*)?(?:(\d+)h\s*)?(?:(\d+)m\s*)?(?:(\d+)s)?$/);
    if (!duration) return null;
    const units = ["дн.", "ч", "мин", "с"];
    return duration.slice(1).map((value, index) => value && `${value} ${units[index]}`).filter(Boolean).join(" ") || null;
  }

  function createDomTranslator({ getSettings, engine, protection, collector, relativeTime }) {
    const { norm } = root.OctoRUContent;
    const textChanges = new WeakMap();
    const attributeChanges = new WeakMap();

    function isOwnText(node) {
      const change = textChanges.get(node);
      return !!change && node.nodeValue === change.translated;
    }

    function isOwnAttribute(el, attr) {
      const change = attributeChanges.get(el)?.get(attr);
      return !!change && el.getAttribute(attr) === change.translated;
    }

    function settingsFragment(source, el) {
      if (source === "data." && /\/settings\/secrets\/(?:actions|agents)(?:\/|$)/i.test(location.pathname)) {
        return "[settings_secrets_data] data.";
      }
      if (!/^(?:environment\.|for|repositories\.)$/.test(source)) return null;
      const paragraph = el.closest("p");
      if (source === "environment." && norm(paragraph?.querySelector("code")?.textContent) === "copilot") {
        return "[settings_mcp_code_after] environment.";
      }
      if (source !== "environment." && paragraph?.querySelector("a[href*='codeql.github.com']")) {
        return `[settings_codeql] ${source}`;
      }
      return null;
    }

    function translateCandidate(raw, el, source, count = null) {
      const isUi = protection.isAllowedUiContext(el);
      if (!isUi && !getSettings().collectUntranslated) return null;
      if (protection.isRepositoryIdentityText(raw, el)) return null;

      const prefix = count ? count + " " : "";
      let { base, translation } = engine.analyzeText(prefix ? prefix + norm(raw) : raw);
      if (isUi && protection.isDashboardPage()) {
        const text = norm(raw);
        let localized = engine.analyzeText(`[dashboard] ${text}`).translation;
        if (source === "text" && protection.isDashboardChangelog(el)) {
          const entry = protection.dashboardChangelogEntry(el);
          if (entry) {
            if (entry !== "official" || !dashboardChangelogHeadlines.has(text)) return null;
            localized = engine.lookupTranslation(`[dashboard_changelog] ${text}`);
          } else {
            localized ||= relativeTime.translateRelativeTimeFallback(text);
          }
        }
        if (localized) {
          base ||= text;
          translation = raw.replace(/\S(?:.*\S)?/s, () => localized);
        }
      }
      const typeOption = protection.isRepositoryIssueListPage() && el.closest("[role='option'][data-id^='IT_']");
      if (typeOption && source === "text") {
        const localized = localizeDefaultIssueType(raw, typeOption, engine, norm);
        if (!localized) return null;
        translation = raw.replace(/\S(?:.*\S)?/s, () => localized);
      }
      if (!translation && isUi && protection.isActionsMetricsPage()) {
        const localized = localizeActionsMetric(raw, el, source, engine, norm);
        if (localized) {
          base ||= norm(raw);
          translation = raw.replace(/\S(?:.*\S)?/s, () => localized);
        }
      }
      if (isUi && source === "text" && (!translation || repositorySettingsPath.test(location.pathname))) {
        const text = norm(raw);
        let localized;
        if (repositorySettingsPath.test(location.pathname)) {
          const fragment = settingsFragment(text, el);
          if (fragment) localized = engine.lookupTranslation(fragment);
        } else if (/\/graphs\/traffic\/?$/i.test(location.pathname) && el.closest("svg .highcharts-xaxis-labels")) {
          const date = text.match(/^(0?[1-9]|1[0-2])\/(0?[1-9]|[12]\d|3[01])$/);
          if (date) localized = `${date[2].padStart(2, "0")}.${date[1].padStart(2, "0")}`;
        } else if (text === "to" && /\/graphs\/contributors\/?$/i.test(location.pathname) && el.closest("[class*='ChartCardDescriptionText__']")) {
          localized = "по";
        } else if (text === "by" && /\/pulse(?:\/|$)/i.test(location.pathname) && el.closest("[class*='conversationListHeading__']")) {
          localized = "·";
        } else if (/\/pulse(?:\/|$)/i.test(location.pathname) && el.closest("[class*='summaryBox__']")) {
          const target = text.match(/^to (\S+) and$/i);
          const branch = text.match(/^On (\S+),$/i);
          if (target) localized = `в ${target[1]} и`;
          if (branch) localized = `В ветке ${branch[1]}`;
          if (text === "and" && el.closest("a.lines-changed, a[href*='/compare/']")) localized = engine.lookupTranslation("[repo_home] and");
        } else if (/\/graphs\/code-frequency\/?$/i.test(location.pathname) && el.closest("svg .highcharts-yaxis-labels")) {
          const thousands = text.match(/^([-−]?\d+(?:\.\d+)?)k$/i);
          if (thousands) localized = `${thousands[1].replace(".", ",")} тыс.`;
        }
        if (localized) {
          base ||= text;
          translation = raw.replace(/\S(?:.*\S)?/s, () => localized);
        }
      }
      if (!base) return null;
      if (isUi && source === "text" && base === "More" && el.parentElement?.querySelector(":scope > #contribution-graph-legend-level-0")) {
        const label = engine.lookupTranslation("[profile_calendar] More");
        if (label) translation = raw.replace(base, () => label);
      }
      if (isUi && source === "text" && base === "Add" && /\/security\/dependabot(?:\/|$)/i.test(location.pathname) &&
        Array.from(el.querySelectorAll("a")).some((link) => norm(link.textContent) === "-has:patch")) {
        const label = engine.lookupTranslation("[dependabot_tip] Add");
        if (label) translation = raw.replace(base, () => label);
      }
      if (source === "text" && norm(raw).toLowerCase() === "type") {
        const prompt = el.closest("button, [role='button'], [data-target='qbsearch-input.inputButtonText']");
        if (prompt?.closest(headerSearchPrompt) &&
          Array.from(prompt.querySelectorAll("kbd")).some((key) => norm(key.textContent) === "/")) {
          const action = engine.lookupTranslation("[header_search] Type");
          if (action) translation = raw.replace(base, () => action);
        }
      }
      if (translation) {
        if (!isUi && !protection.canTranslateOutsideUi(base, el)) return null;
        if (prefix) {
          // Keep the number in its original element and only replace the adjacent label.
          if (!translation.startsWith(prefix)) return null;
          collector.trackCoverageCandidate(base, el, true);
          return raw.replace(norm(raw), translation.slice(prefix.length));
        }
        collector.trackCoverageCandidate(base, el, true);
        // GitHub renders "View all " and "branches"/"tags" as separate text nodes here.
        if (source === "text" && /^(branches|tags)$/i.test(base) && el.closest(refPickerFooterText)) {
          return translation.replace(/^(\s*)(\p{Lu})/u, (_, space, first) => space + first.toLowerCase());
        }
        return translation;
      }

      if (getSettings().collectUntranslated) {
        collector.trackCoverageCandidate(base, el, false);
        collector.maybeCollectUntranslated(base, el, { enforceUiScope: isUi, source });
      }
      return null;
    }

    function translateText(node) {
      const el = node.parentElement;
      if (!el || !node.nodeValue.trim()) return;
      if (protection.isRepositoryCardUserContentContext(el)) {
        revertText(node);
        return;
      }
      const previous = textChanges.get(node);
      const isTranslated = previous?.translated === node.nodeValue;
      if (isTranslated && !previous.count) {
        const raw = previous.original;
        if ((dashboardChangelogHeadlines.has(norm(raw)) &&
            (!protection.isDashboardChangelog(el) || protection.dashboardChangelogEntry(el) !== "official")) ||
          protection.isRepositoryIdentityText(raw, el) ||
          (!protection.isAllowedUiContext(el) && !translateCandidate(raw, el, "text"))) {
          revertText(node);
        }
        return;
      }
      const original = isTranslated ? previous.original : node.nodeValue;
      const count = protection.repositoryStatCount(original, el, node);
      const translated = translateCandidate(original, el, "text", count);
      if (translated == null || translated === original) {
        revertText(node);
        return;
      }
      textChanges.set(node, { original, translated, count });
      if (node.nodeValue !== translated) node.nodeValue = translated;
    }

    function canWriteAttribute(el, attr) {
      if (attr !== "value") return true;
      if (el.tagName !== "INPUT" || el.hasAttribute("name")) return false;
      return /^(button|submit|reset)$/i.test(el.getAttribute("type") || "");
    }

    function translateAttributes(el) {
      if (!getSettings().translateAttributes || protection.isRepositoryCardUserContentContext(el)) {
        revertAttributes(el);
        return;
      }
      for (const attr of translatableAttributes) {
        if (!el.hasAttribute(attr) || !canWriteAttribute(el, attr)) {
          revertAttribute(el, attr);
          continue;
        }
        if (isOwnAttribute(el, attr)) {
          const raw = attributeChanges.get(el).get(attr).original;
          if (protection.isRepositoryIdentityText(raw, el) ||
            (!protection.isAllowedUiContext(el) && !translateCandidate(raw, el, `attr:${attr}`))) {
            revertAttribute(el, attr);
          }
          continue;
        }
        attributeChanges.get(el)?.delete(attr);
        const original = el.getAttribute(attr);
        const translation = translateCandidate(original, el, `attr:${attr}`);
        if (translation == null) continue;
        const translated = norm(translation);
        if (original === translated) continue;
        const changes = attributeChanges.get(el) || new Map();
        changes.set(attr, { original, translated });
        attributeChanges.set(el, changes);
        el.setAttribute(attr, translated);
      }
    }

    function translateCommentTooltips(el, repairContext) {
      if (repairContext) revertSubtree(el);
      // Comment text is protected, but GitHub also puts its reaction tooltip inside the comment chrome.
      for (const tooltip of protection.commentReactionTooltips(el)) {
        translateSubtree(tooltip, { repairContext });
      }
    }

    function translateSubtree(el, { repairContext = false } = {}) {
      if (!el || el.nodeType !== Node.ELEMENT_NODE) return;
      if (protection.isBlacklistedElement(el)) {
        translateCommentTooltips(el, repairContext);
        return;
      }
      relativeTime.localize(el);
      if (!protection.isAllowedUiContext(el) && !getSettings().collectUntranslated && !protection.hasAllowedDescendant(el)) {
        if (repairContext) revertSubtree(el, false);
        return;
      }
      const walker = document.createTreeWalker(
        el,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
        {
          acceptNode(node) {
            if (node.nodeType !== Node.ELEMENT_NODE || !protection.isBlacklistedElement(node)) {
              return NodeFilter.FILTER_ACCEPT;
            }
            translateCommentTooltips(node, repairContext);
            return NodeFilter.FILTER_REJECT;
          }
        }
      );
      translateAttributes(el);
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeType === Node.ELEMENT_NODE) translateAttributes(node);
        else translateText(node);
      }
    }

    function revertText(node) {
      const change = textChanges.get(node);
      if (!change) return;
      textChanges.delete(node);
      if (node.nodeValue === change.translated) node.nodeValue = change.original;
    }

    function revertAttribute(el, attr) {
      const changes = attributeChanges.get(el);
      const change = changes?.get(attr);
      if (!change) return;
      changes.delete(attr);
      if (el.getAttribute(attr) === change.translated) el.setAttribute(attr, change.original);
    }

    function revertAttributes(el) {
      const changes = attributeChanges.get(el);
      if (!changes) return;
      for (const attr of changes.keys()) revertAttribute(el, attr);
      attributeChanges.delete(el);
    }

    function revertSubtree(el, revertRelativeTime = true) {
      if (!el) return;
      if (revertRelativeTime) relativeTime.revertWithin(el);
      revertAttributes(el);
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeType === Node.ELEMENT_NODE) revertAttributes(node);
        else revertText(node);
      }
    }

    return { translatableAttributes, translateSubtree, revertSubtree, isOwnText, isOwnAttribute };
  }

  const content = root.OctoRUContent ||= {};
  Object.assign(content, { createDomTranslator });
})(globalThis);
