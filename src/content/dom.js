(function (root) {
  "use strict";

  const {
    localizeDefaultIssueType, localizeSearchHelp, localizePullListUi,
    localizeDashboardIssueMetadata, localizeSecurityAlertUi, localizeNotificationRow,
    localizeActionsRunUi, localizeActionsMetric, localizeActionsRunFilter
  } = root.OctoRUContent.localizers;

  const translatableAttributes = [
    "aria-label", "title", "placeholder", "value", "data-confirm", "data-confirm-text"
  ];
  const refPickerFooterText = "[aria-labelledby^='ref-picker-'] [class*='ViewAllRefsActionText__']";
  const repositorySettingsPath = /^\/[^/]+\/[^/]+\/settings(?:\/|$)/i;
  const repositoryReleasesPath = /^\/[^/]+\/[^/]+\/releases\/?$/i;
  const repositoryMilestonesPath = /^\/[^/]+\/[^/]+\/milestones\/?$/i;
  const repositorySecurityAlertPath = /^\/[^/]+\/[^/]+\/security\/(dependabot|code-scanning|secret-scanning)\/?$/i;
  const emptyReleases = ".blankslate:has(> p > a[href^='https://docs.github.com/'][href$='/about-releases'])";
  const headerSearchPrompt = ".AppHeader :is(qbsearch-input, .AppHeader-search-whenRegular, .AppHeader-globalSearch), header[data-telemetry-action='global.header.region'] [data-testid='top-nav-center']";
  const dashboardChangelogHeadlines = new Set([
    "Per-model token breakdown in the AI usage REST API",
    "Billing usage report API limited to the past 24 months",
    "Usage reports now include a user ID column",
    "pull_request_target enforcement begins December 2",
    "Billing contact email verification is now available",
    "New GitHub Apps and OAuth apps require expiring user tokens",
    "Copilot usage metrics API adds user pull request activity",
    "GitHub Copilot in VS Code, November 2026 releases"
  ]);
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

    function translateAuditUi(raw, el, source) {
      const text = norm(raw);
      const path = location.pathname;
      if (source === "text" && text === "Joined" && el.matches(".h-card .vcard-detail:has(> svg.octicon-rocket) > span:has(> relative-time)")) {
        return engine.lookupTranslation("[profile_registration] Joined");
      }
      if (source === "text" && /^\/[^/]+\/?$/.test(path) && el.matches("#user-starred-repos .blankslate > h3")) {
        const emptyStars = text.match(/^([\w-]+) doesn't have any starred repositories yet(\.)?$/);
        if (emptyStars) {
          const label = engine.lookupTranslation("[profile_stars] doesn't have any starred repositories yet");
          if (label) return `У ${emptyStars[1]} ${label}${emptyStars[2] || ""}`;
        }
      }
      const actionsFilterScope = protection.getActionsRunFilterScope(el);
      if (actionsFilterScope) {
        const localized = localizeActionsRunFilter(text, actionsFilterScope, engine);
        if (localized) return localized;
      }
      const alertView = path.match(repositorySecurityAlertPath)?.[1].toLowerCase();
      if (alertView) {
        const localized = localizeSecurityAlertUi(text, el, source, alertView, engine, relativeTime);
        if (localized) return localized;
      }
      if (text === "Agents" && protection.isRepositoryAgentsTab(el)) {
        return engine.lookupTranslation("[repo_tab] Agents");
      }
      if (source === "text" && repositoryReleasesPath.test(path) && el.closest(emptyReleases)) {
        return engine.lookupTranslation("[releases_empty] " + text);
      }
      if (source === "text" && protection.isReleaseAssetSize(el)) {
        return engine.analyzeText("[release_asset] " + text).translation;
      }
      if (source === "text" && repositoryMilestonesPath.test(path) &&
          el.closest("[role='menuitemradio'][data-telemetry-action^='issues.milestones_sort.sort_']")) {
        const localized = engine.lookupTranslation("[milestone_sort] " + text);
        if (localized) return localized;
      }
      if (/^(?:text|attr:(?:aria-label|title))$/.test(source) && protection.isRepositoryReleaseAction(el)) {
        const action = raw.trim().match(/^(Edit|Delete):\s+(.+)$/s);
        if (action) {
          const label = engine.lookupTranslation(action[1]);
          if (label) return label + ": " + action[2];
        }
      }
      if (source === "text" && text === "authored" && protection.isCommitHovercardAttribution(el)) {
        return engine.lookupTranslation("[commit_hovercard] authored");
      }
      if (source === "text" && el.matches("relative-time") && protection.isCommitHovercardAttribution(el.parentElement)) {
        return relativeTime.translateRelativeTimeFallback(text);
      }
      if (source === "text" && protection.isRecentPushBanner(el)) {
        const message = text.match(/^had recent pushes(?: (.+))?$/i);
        if (!message) return relativeTime.translateRelativeTimeFallback(text);
        const label = engine.lookupTranslation("[repo_recent_push] had recent pushes");
        if (!message[1]) return label;
        const timestamp = relativeTime.translateRelativeTimeFallback(message[1]);
        if (label && timestamp) return label + " " + timestamp;
      }
      if (source === "attr:aria-label" && protection.isLatestCommitIdentity(el)) {
        const author = text.match(/^commits by ([\w-]+(?:\[bot\])?)$/i);
        if (author) {
          const label = engine.lookupTranslation("[repo_latest_commit] commits by");
          if (label) return label + " " + author[1];
        }
        const commit = text.match(/^Commit ([a-f\d]{7,40})$/i);
        if (commit) {
          const label = engine.lookupTranslation("Commit");
          if (label) return label + " " + commit[1];
        }
      }
      if (protection.isRepositoryCodeMenu(el)) {
        const localized = engine.analyzeText("[repo_code] " + text).translation;
        if (localized) return localized;
      }
      if (protection.isRepositoryDetailsUi(el)) {
        const localized = engine.lookupTranslation("[repo_details] " + text);
        if (localized) return localized;
      }
      if (protection.isDashboardPage()) {
        if (protection.isDashboardFeedFilter(el) || protection.isDashboardPopularTitle(el) ||
            (text === "Feed item options" && protection.isDashboardFeedOptions(el))) {
          const localized = engine.lookupTranslation("[dashboard_feed] " + text);
          if (localized) return localized;
        }
        if (source === "text") {
          const match = text.match(/^((?:(?:published|опубликовано) )?(?:\d[\d,]* )?releases?|published(?: \d[\d,]*)?)(\s*·)?$/iu);
          const count = match && protection.dashboardReleaseCount(el);
          const translation = count && engine.analyzeText("[dashboard] published " + count + " releases").translation;
          if (translation) {
            const [verb, , noun] = translation.split(" ");
            const label = match[1].replace(/\b(?:published|releases?)\b/gi, (word) => /^published$/i.test(word) ? verb : noun);
            return label + (match[2] || "");
          }
        }
      }
      if (source === "text" && /^\/notifications(?:\/|$)/i.test(path)) {
        if (protection.isNotificationCleanupTip(el)) {
          const localized = engine.analyzeText("[notification_cleanup_tip] " + text).translation;
          if (localized) return localized;
        }
        const localized = localizeNotificationRow(text, el, engine, norm);
        if (localized) return localized;
      }
      if (/^\/search\/?$/i.test(path) && el.closest(".search-results-page")) {
        if (source === "text" && el.matches("h1.sr-only")) {
          const summary = raw.trim().match(/^(repositories|code|issues|pull requests|users|commits|topics|wikis|discussions|packages) Search Results · (.+)$/i);
          if (summary) {
            const type = engine.lookupTranslation(summary[1]);
            const heading = engine.lookupTranslation("[search] Search Results");
            if (type && heading) return [heading, type, summary[2]].join(" · ");
          }
        }
        if (el.closest("[data-testid='desktop-filters'], [class*='headerContent__'], [class*='proTipLabel__'], [class*='container__']:has(> [class*='proTipLabel__'])")) {
          return engine.analyzeText("[search] " + text).translation;
        }
      }
      if (/^View options(?: \(update available\))?$/.test(text) && protection.isWorkListViewControl(el)) {
        return engine.lookupTranslation("[issues] " + text);
      }
      if (source === "text" && (protection.isRepositoryIssueListPage() || /^\/issues\/?$/i.test(path))) {
        const localized = localizeSearchHelp(text, el, engine);
        if (localized) return localized;
      }
      if (protection.isRepositoryPullListPage()) {
        const localized = localizePullListUi(text, el, source, engine, norm);
        if (localized) return localized;
      }
      if (protection.isRepositoryIssueListPage()) {
        if (source === "text" && text === "Unread" && el.matches("li[class*='unreadBorder__'] span.sr-only")) {
          return engine.lookupTranslation("[issue_row] Unread");
        }
        if (source === "text" && text === "for" && el.closest("[data-component='Banner.Content'] li")) {
          return engine.lookupTranslation("[filter_error] for");
        }
      }
      if (source === "attr:aria-label" && /^\/[^/]+\/[^/]+\/(?:issues|pulls)\/?$/i.test(path) && el.matches("li[class*='listItem__']")) {
        const suffix = ". More information available below.";
        if (raw.trimEnd().endsWith(suffix)) {
          const hint = engine.lookupTranslation("[list_row] More information available below");
          if (hint) return raw.trimEnd().slice(0, -suffix.length) + ". " + hint + ".";
        }
      }
      if (el.closest("[data-component='ActionList.Item.Label']") && /^\/(?:orgs|users)\/[^/]+\/projects\/\d+(?:\/|$)/i.test(path)) {
        const setting = engine.lookupTranslation("[project_board] " + text);
        if (setting) return setting;
      }
      if (/^\/trending(?:\/|$)/i.test(path) && el.matches("main article span.d-inline-block.float-sm-right")) {
        const stars = text.match(/^(\d[\d,]*) stars? (today|this week|this month)$/i);
        const template = stars && engine.lookupTranslation("{N} stars " + stars[2].toLowerCase());
        if (template) return template.replace("{N}", stars[1]);
      }
      if (text === "Pages" && source === "text" && /\/wiki(?:\/|$)/i.test(path) && el.closest("#wiki-pages-box-heading")) {
        return engine.lookupTranslation("[wiki_sidebar] Pages");
      }
      if (text === "Raw" && location.hostname === "gist.github.com" && el.closest(".gist-content .file-header a[href*='/raw/']")) {
        return engine.lookupTranslation("[gist] Raw");
      }
      const actionsRunPart = protection.actionsRunUiPart(el);
      if (actionsRunPart) {
        const localized = localizeActionsRunUi(text, el, source, engine, actionsRunPart);
        if (localized) return localized;
      }
      if (source === "attr:aria-label" && /^\/[^/]+\/[^/]+\/actions(?:\/|$)/i.test(path) && el.matches("li[class*='ListItem__'][class*='listItem__']")) {
        const run = raw.trim().match(/^(completed successfully|failed|cancelled|skipped|in progress|queued): Run (\d+) of (.+)$/i);
        if (run) {
          const state = engine.lookupTranslation("[workflow_run] " + run[1].toLowerCase());
          if (state) return state + ". Запуск " + run[2] + " · " + run[3];
        }
      }
      if (source === "text" && /\/releases(?:\/|$)/i.test(path) && el.closest(".Box-body div:has(> a[href*='/compare/'])")) {
        const comparison = text.match(/^to (\S+) since this release$/);
        if (comparison) return "в ветке " + comparison[1] + " после этого релиза";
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
          const time = entry !== "other" && relativeTime.translateRelativeTimeFallback(text);
          if (time) {
            localized ||= time;
          } else if (entry) {
            if (entry !== "official" || !dashboardChangelogHeadlines.has(text)) return null;
            localized = engine.lookupTranslation(`[dashboard_changelog] ${text}`);
          }
        }
        if (source === "text" && !localized && protection.isDashboardWorkList(el, "issues")) {
          localized = el.closest("time, relative-time") ? relativeTime.translateRelativeTimeFallback(text) :
            localizeDashboardIssueMetadata(text, engine, relativeTime);
        }
        if (localized) {
          base ||= text;
          translation = raw.replace(/\S(?:.*\S)?/s, () => localized);
        }
      }
      if (isUi && !count) {
        const localized = translateAuditUi(raw, el, source);
        if (localized) {
          base ||= norm(raw);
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
      // Exact personal labels win over page-specific wording and the glossary.
      const override = isUi && !prefix && engine.exactOverride(raw);
      if (override) translation = raw.replace(/\S(?:.*\S)?/s, () => override);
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
        if (!override && source === "text" && /^(branches|tags)$/i.test(base) && el.closest(refPickerFooterText)) {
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
      writeTextTranslation(node, original, translated, count);
    }

    function writeTextTranslation(node, original, translated, count = null) {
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
        writeAttributeTranslation(el, attr, original, translation.trim());
      }
    }

    function writeAttributeTranslation(el, attr, original, translated) {
      if (original === translated) return;
      const changes = attributeChanges.get(el) || new Map();
      changes.set(attr, { original, translated });
      attributeChanges.set(el, changes);
      el.setAttribute(attr, translated);
    }

    function repositoryPathForCommitLink(link) {
      if (link.origin !== location.origin) return null;
      const repoPath = location.pathname.split("/").slice(0, 3).join("/").toLowerCase();
      const commitRepo = link.pathname.match(/^(.+)\/commit\/[a-f\d]{7,40}$/i)?.[1];
      return commitRepo?.toLowerCase() === repoPath ? repoPath : null;
    }

    function translateLatestMergeSummary(summary) {
      const links = Array.from(summary.children);
      if (links.length !== 3 || !links.every((link) =>
        link.matches("a[href]") && link.origin === location.origin &&
        link.childNodes.length === 1 && link.firstChild.nodeType === Node.TEXT_NODE)) return;

      const [commit, pull, branch] = links;
      const prefix = "Merge pull request";
      const sourceBranch = norm(branch.textContent);
      const number = norm(pull.textContent).match(/^#(\d+)$/)?.[1];
      const repoPath = repositoryPathForCommitLink(commit);
      if (!number || norm(commit.textContent) !== prefix || !/^from [^/\s]+\/\S+$/.test(sourceBranch) ||
          norm(summary.textContent) !== prefix + " #" + number + " " + sourceBranch ||
          !commit.matches("[data-hovercard-type='commit']") || !branch.matches("[data-hovercard-type='commit']") ||
          !pull.matches("[data-hovercard-type='pull_request']") ||
          !repoPath ||
          pull.pathname.toLowerCase() !== repoPath + "/pull/" + number || commit.href !== branch.href) return;

      const label = engine.lookupTranslation("[repo_latest_commit] Merge pull request");
      const from = engine.lookupTranslation("[repo_latest_commit] from");
      if (!label || !from) return;
      const start = commit.firstChild;
      const end = branch.firstChild;
      writeTextTranslation(start, start.nodeValue, start.nodeValue.replace(prefix, () => label));
      writeTextTranslation(end, end.nodeValue, end.nodeValue.replace(/^(\s*)from(?=\s)/, (_, space) => space + from));
    }

    function translateFileMergeSummary(summary) {
      const link = summary.firstElementChild;
      if (summary.children.length !== 1 || !link?.matches("a[data-pjax='true'][title][href]") ||
          link.childNodes.length !== 1 || link.firstChild.nodeType !== Node.TEXT_NODE ||
          !repositoryPathForCommitLink(link)) return;

      const title = link.getAttribute("title");
      const merge = title.match(/^Merge branch '(\S+)' into (\S+)$/);
      if (!merge) return;
      const [, from, into] = merge;
      const prefix = `Merge branch '${from}' into `;
      const node = link.firstChild;
      const visible = node.nodeValue;
      if (!visible.startsWith(prefix)) return;
      const visibleBranch = visible.slice(prefix.length);
      // GitHub may render a shortened subject while keeping the full subject in title.
      if (visibleBranch.endsWith("…") ? !into.startsWith(visibleBranch.slice(0, -1)) : visibleBranch !== into) return;

      const label = engine.lookupTranslation("[repo_file_commit] Merge branch");
      const direction = engine.lookupTranslation("[repo_file_commit] into");
      if (!label || !direction) return;
      const localized = `${label} «${from}» ${direction} `;
      writeTextTranslation(node, visible, localized + visibleBranch);
      if (getSettings().translateAttributes) writeAttributeTranslation(link, "title", title, localized + into);
    }

    function translateProtectedControls(el, repairContext) {
      const summary = protection.getRepositoryCommitSummary(el);
      if (summary) {
        if (repairContext) revertSubtree(summary);
        if (summary.matches("[data-testid='latest-commit-html']")) translateLatestMergeSummary(summary);
        else translateFileMergeSummary(summary);
        return;
      }
      if (repairContext) revertSubtree(el);
      // Only revisit interface controls embedded within protected comments and diffs.
      for (const control of [...protection.commentReactionTooltips(el), ...protection.legacyDiffUiWithin(el)]) {
        translateSubtree(control, { repairContext });
      }
    }

    function translateSubtree(el, { repairContext = false } = {}) {
      if (!el || el.nodeType !== Node.ELEMENT_NODE) return;
      if (protection.isBlacklistedElement(el)) {
        translateProtectedControls(el, repairContext);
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
            translateProtectedControls(node, repairContext);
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

    function originalFor(node, attr) {
      if (attr) return isOwnAttribute(node, attr) ? attributeChanges.get(node).get(attr).original : null;
      if (!isOwnText(node)) return null;
      const change = textChanges.get(node);
      return change.count ? null : change.original;
    }

    return { originalFor, translatableAttributes, translateSubtree, revertSubtree, isOwnText, isOwnAttribute };
  }

  const content = root.OctoRUContent ||= {};
  Object.assign(content, { createDomTranslator });
})(globalThis);
