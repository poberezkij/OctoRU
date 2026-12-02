(function (root) {
  "use strict";

  const repositoryHome = /^\/[^/]+\/[^/]+\/?$/i;
  const repositoryCode = /^\/[^/]+\/[^/]+(?:\/tree\/.+)?\/?$/i;
  const repositoryStat = "[class*='insightStats__'] > [class*='insightItem__'] > :is([class*='socialStat__'], a:is([href$='/stargazers'], [href$='/watchers'], [href$='/forks']))";
  const refCounterLink = "a[data-component='Button']:is([href$='/branches'], [href$='/tags'])";
  const commitHistoryLink = "a[data-component='LinkButton'][href*='/commits/']";
  const repositoryCounters = [refCounterLink, commitHistoryLink, repositoryStat];
  const repositoryCounterSelector = repositoryCounters.join(",");

  function createUiProtection(getSettings) {
    const { norm, parseRepoSlugFromHref, RESERVED_GITHUB_PATH_PREFIXES } = root.OctoRUContent;
    let strictUiSelectorCachePath = "";
    let strictUiSelectorCache = "";
    let blacklistedElementCache = new WeakMap();
    let allowedUiContextCache = new WeakMap();
    let repoUserContentContextCache = new WeakMap();
    let repositoryCardCache = new WeakMap();
    let currentRepoPath;
    let currentRepo;

    function clearContextCaches() {
      blacklistedElementCache = new WeakMap();
      allowedUiContextCache = new WeakMap();
      repoUserContentContextCache = new WeakMap();
      repositoryCardCache = new WeakMap();
    }

    const DO_NOT_TRANSLATE_SELECTORS = [
      "[data-no-translate]",
      "[translate='no' i]",
      "pre",
      "code",
      ".blob-code",
      ".blob-wrapper",
      ".react-directory-filename-cell",
      ".js-navigation-item .js-navigation-open:is([href*='/blob/'], [href*='/tree/'])",
      ".js-diff-progressive-container",
      ".js-file",
      ".diff-table",
      "[data-testid='diff-line']",
      "[data-testid='commit-message']",
      "[data-testid='latest-commit-html']",
      ".react-directory-commit-message",
      ".markdown-body",
      ".timeline-comment",
      ".TimelineItem-body",
      ".TimelineItem .comment",
      ".js-timeline-item",
      ".js-comment-container",
      ".js-discussion-comment",
      ".discussion-comment",
      ".discussion-timeline-item",
      ".comment-body",
      ".js-comment-body",
      ".js-issue-body",
      ".js-discussion",
      ".react-issue-comment",
      ".react-issue-body",
      ".js-pull-refresh-on-pjax",
      "[data-testid='issue-body']",
      "[data-testid='pull-request-body']",
      "[data-testid*='comment']",
      "[data-testid*='discussion-post']",
      "[itemprop='description']",
      "[data-testid='repository-description']",
      ".repository-description",
      "a[data-hovercard-type='user']",
      ".gh-header-title",
      ".js-issue-title",
      ".ref-selector-button-text-container",
      "[aria-labelledby^='ref-picker-'] [role='menuitemradio'] [class*='HighlightedText__']",
      ".styled-input-content[aria-hidden='true']",
      ".repository-content .Box .markdown-body",
      "textarea",
      "[contenteditable]:not([contenteditable='false' i])"
    ];
    const DO_NOT_TRANSLATE_SELECTOR_QUERY = DO_NOT_TRANSLATE_SELECTORS.join(",");

    const STRICT_UI_BASE_SELECTORS = [
      "header",
      "nav",
      "footer",
      "form",
      "button",
      "summary",
      "label",
      "legend",
      "h1",
      "h2",
      "h3",
      ".h1",
      ".h2",
      ".h3",
      "[role='heading']",
      "[role='button']",
      "[role='menu']",
      "[role='menuitem']",
      "[role='tab']",
      "[role='tablist']",
      "[role='dialog']",
      "[role='alert']",
      "[role='status']",
      "[role='navigation']",
      ".btn",
      ".Button",
      ".UnderlineNav",
      ".subnav",
      ".paginate-container",
      ".pagination",
      ".blankslate",
      ".blankslate-heading",
      ".flash",
      ".flash-full",
      ".ActionList",
      ".SelectMenu",
      ".HeaderMenu",
      ".AppHeader",
      ".js-header-wrapper",
      "[data-view-component='true'][role='button']"
    ];

    const repositoryOverview = ":is([class*='sidebarSection__'], .Layout-sidebar .BorderGrid)";
    const packagePublishingHelp = "a[href^='https://docs.github.com/'][href*='publishing-a-package']";
    const packageEmptyState = ":is(div, p):has(> " + packagePublishingHelp + ", > p > " + packagePublishingHelp + "):not(:has(a:not(" + packagePublishingHelp + ")))";

    const STRICT_UI_ROUTE_SELECTORS = [
      {
        test: /^\/[^/]+\/[^/]+\/(issues|pulls)(?:\/|$)/i,
        selectors: [
          ".gh-header-meta",
          ".gh-header-actions",
          ".gh-header-show",
          "a[data-component='Button']:is([href$='/issues/new'], [href$='/issues/new/choose'], [href*='/issues/new?'], [href^='/login?return_to='][href$='/issues'])",
          ".table-list-header",
          ".blankslate",
          ".blankslate-heading",
          ".js-issues-search",
          ".js-check-all-container",
          ".paginate-container"
        ]
      },
      {
        test: repositoryCode,
        selectors: [
          ...repositoryCounters,
          "[data-testid='latest-commit'] button[data-testid='checks-status-badge-icon'] + [data-component='Tooltip']",
          `:has(> ${commitHistoryLink}) > [data-component='Tooltip'][role='tooltip']`
        ]
      },
      {
        test: repositoryHome,
        selectors: [
          ".git-clone-help",
          ".git-clone-help .Box-header",
          ".git-clone-help .Box-body",
          ".git-clone-help .Box-title",
          ".git-clone-help .mb-0",
          "a[data-telemetry-action='repo.overview.open_file_search']",
          "a[data-hotkey='t'][href*='/find/']",
          repositoryOverview + " a:is([href^='#readme-'], [href^='#license-' i], [href^='#contributing-'], [href^='#security-'])[href$='-ov-file']",
          ":is([class*='insightLinks__'], .Layout-sidebar .BorderGrid) a[href$='/activity']",
          repositoryOverview + " " + packageEmptyState,
          ".height-full.border.rounded-2.p-4",
          ".height-full.border.rounded-2.p-4 .h4",
          ".height-full.border.rounded-2.p-4 .color-fg-muted"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/discussions(?:\/|$)/i,
        selectors: [
          ".gh-header-actions",
          ".subnav",
          ".discussion-sidebar",
          ".js-discussion-header"
        ]
      },
      {
        test: /^\/settings(?:\/|$)/i,
        selectors: [
          ".settings-content",
          ".settings-main",
          "#user-profile-frame",
          ".menu",
          ".Box-header"
        ]
      },
      {
        test: /^\/notifications(?:\/|$)/i,
        selectors: [
          ".notifications-list",
          ".notifications-mark-all-form",
          ".notifications-v2",
          ".js-notifications-list"
        ]
      }
    ];

    function isBlacklistedElement(el, fresh = false) {
      if (!el) return true;
      if (!fresh && blacklistedElementCache.has(el)) return blacklistedElementCache.get(el);
      const result = !!el.closest(DO_NOT_TRANSLATE_SELECTOR_QUERY);
      blacklistedElementCache.set(el, result);
      return result;
    }

    function getActiveStrictUiSelectors() {
      const path = String(location?.pathname || "/");
      if (path === strictUiSelectorCachePath && strictUiSelectorCache) return strictUiSelectorCache;
      const out = new Set(STRICT_UI_BASE_SELECTORS);
      for (const group of STRICT_UI_ROUTE_SELECTORS) {
        if (group.test.test(path)) {
          for (const selector of group.selectors) out.add(selector);
        }
      }
      strictUiSelectorCachePath = path;
      strictUiSelectorCache = Array.from(out).join(",");
      return strictUiSelectorCache;
    }

    function isAllowedUiContext(el) {
      if (!el?.closest) return false;
      if (getSettings().strictUiOnlyMode === false) return true;
      if (allowedUiContextCache.has(el)) return allowedUiContextCache.get(el);
      const result = !!el.closest(getActiveStrictUiSelectors());
      allowedUiContextCache.set(el, result);
      return result;
    }

    function repositoryStatContainer(el) {
      return repositoryCode.test(location.pathname) ? el?.closest?.(repositoryCounterSelector) : null;
    }

    function repositoryStatCount(raw, el) {
      if (!/^(?:branch(?:es)?|tags?|commits?|stargazers?|stars?|watch(?:ers?|ing)|forks?)$/i.test(norm(raw))) return null;
      return norm(repositoryStatContainer(el)?.querySelector("strong")?.textContent) || null;
    }

    function normalizeRepoIdentityText(raw) {
      return norm(String(raw || ""))
        .replace(/\s+/g, "")
        .replace(/^\/+|\/+$/g, "")
        .toLowerCase();
    }

    function textMatchesRepoSlug(raw, slug) {
      if (!slug) return false;
      const token = normalizeRepoIdentityText(raw);
      if (!token) return false;
      const owner = String(slug.owner || "").toLowerCase();
      const repo = String(slug.repo || "").toLowerCase();
      if (!owner || !repo) return false;
      return token === owner || token === repo || token === `${owner}/${repo}`;
    }

    function isRepositoryIdentityText(raw, el) {
      const token = norm(raw);
      if (!token) return false;

      const currentPath = location.pathname;
      if (currentPath !== currentRepoPath) {
        currentRepoPath = currentPath;
        currentRepo = parseRepoSlugFromHref(currentPath);
      }
      if (textMatchesRepoSlug(token, currentRepo)) return true;

      const link = el?.closest?.("a[href]");
      const linkedRepo = parseRepoSlugFromHref(link?.getAttribute("href"));
      if (textMatchesRepoSlug(token, linkedRepo)) return true;

      return false;
    }

    const SAFE_NON_UI_TRANSLATION_KEYS = new Set([
      "existing forks",
      "create a new fork",
      "fork your own copy of",
      "you don't have any forks of this repository",
      "no description, website, or topics provided",
      "no releases published",
      "no packages published",
      "report repository",
      "readme",
      "activity",
      "branch",
      "branches",
      "tag",
      "tags",
      "commit",
      "commits",
      "public",
      "local",
      "clone",
      "clone using the web url",
      "open with github desktop",
      "download zip",
      "go to file",
      "type / to search",
      "stars",
      "star",
      "watching",
      "forks",
      "fork",
      "releases",
      "packages",
      "read more",
      "view changelog",
      "view changelog →",
      "view changelog ↗",
      "released",
      "your repository",
      "co-star your repository"
    ]);

    function canTranslateOutsideUi(base, el) {
      const key = String(base || "").toLowerCase();
      if (!key) return false;
      const isSafeShortLabel =
        SAFE_NON_UI_TRANSLATION_KEYS.has(key) ||
        /^\d+\s+(stars|forks|watching|branch|branches|tag|tags|commit|commits)$/.test(key);

      // Безопасный UI-контекст выпадающих меню GitHub.
      if (el?.closest?.(".SelectMenu, .SelectMenu-modal, .SelectMenu-list, .SelectMenu-item")) {
        return true;
      }
      if (el?.closest?.("[role='menu'], [role='listbox'], [class*='prc-ActionList']")) {
        return true;
      }
      if (el?.matches?.("input[role='combobox'], input[type='search'], input[type='text']")) {
        if (isSafeShortLabel) return true;
      }

      // Правая колонка репозитория: переводим только заранее разрешенные нейтральные фразы.
      if (el?.closest?.(".Layout-sidebar, .BorderGrid")) {
        if (isSafeShortLabel) return true;
      }
      if (isSafeShortLabel && key.length <= 40) return true;

      return false;
    }

    function looksLikeOwnerRepoPath(href) {
      const path = String(href || "").split(/[?#]/)[0];
      const parts = path.split("/").filter(Boolean);
      if (parts.length !== 2) return false;
      const owner = parts[0].toLowerCase();
      const repo = parts[1].toLowerCase();
      if (RESERVED_GITHUB_PATH_PREFIXES.has(owner)) return false;
      if (repo === "settings" || repo === "issues" || repo === "pulls") return false;
      return /^[A-Za-z0-9_.-]+$/.test(parts[0]) && /^[A-Za-z0-9_.-]+$/.test(parts[1]);
    }

    function hasOwnerRepoLink(scope) {
      if (!scope?.querySelectorAll) return false;
      const links = scope.querySelectorAll("a[href]");
      for (const a of links) {
        if (!looksLikeOwnerRepoPath(a.getAttribute("href"))) continue;
        // Treat as repository card only when visible link text/label looks like owner/repo.
        const linkText = norm(a.textContent || a.getAttribute("aria-label") || "");
        if (/\b[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\b/.test(linkText)) return true;
      }
      return false;
    }

    function isInteractiveUiElementContext(el) {
      if (!el?.closest) return false;
      return !!el.closest(
        "button, summary, [role='button'], [role='menuitem'], [role='tab'], [role='option'], .btn, .Button, nav, header, footer, form, [data-view-component='true'][role='button']"
      );
    }

    function isRepositoryCardUserContentContext(el) {
      if (!el) return false;
      if (repoUserContentContextCache.has(el)) return repoUserContentContextCache.get(el);
      const container = el?.closest?.(
        "article, li, .Box-row, .feed-item, [data-testid*='feed'], [data-testid*='repository']"
      );
      if (!container) {
        repoUserContentContextCache.set(el, false);
        return false;
      }
      if (container.closest?.("form, [data-testid='settings-layout'], .settings-content")) {
        repoUserContentContextCache.set(el, false);
        return false;
      }
      if (!repositoryCardCache.has(container)) {
        repositoryCardCache.set(container, hasOwnerRepoLink(container));
      }
      if (!repositoryCardCache.get(container)) {
        repoUserContentContextCache.set(el, false);
        return false;
      }
      if (isInteractiveUiElementContext(el)) {
        repoUserContentContextCache.set(el, false);
        return false;
      }
      if (el.closest?.("a[href], time, relative-time, [aria-live], [role='status']")) {
        repoUserContentContextCache.set(el, false);
        return false;
      }
      const txt = norm(el.textContent || "");
      if (txt.length < 12) {
        repoUserContentContextCache.set(el, false);
        return false;
      }
      if (txt.length < 28 && !/\s/.test(txt)) {
        repoUserContentContextCache.set(el, false);
        return false;
      }
      if (!/[A-Za-z]/.test(txt)) {
        repoUserContentContextCache.set(el, false);
        return false;
      }
      repoUserContentContextCache.set(el, true);
      return true;
    }

    function hasAllowedDescendant(el) {
      return !!el.querySelector(getActiveStrictUiSelectors());
    }

    return { clearContextCaches, isBlacklistedElement, isAllowedUiContext, hasAllowedDescendant, isRepositoryIdentityText, isRepositoryCardUserContentContext, canTranslateOutsideUi, repositoryStatContainer, repositoryStatCount };
  }

  const content = root.OctoRUContent ||= {};
  Object.assign(content, { createUiProtection });
})(globalThis);
