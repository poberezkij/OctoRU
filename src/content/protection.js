(function (root) {
  "use strict";

  const selectors = root.OctoRUContent.selectors;

  const workListViewRoute = /^(?:\/[^/]+\/[^/]+)?\/(?:issues|pulls)(?:\/views(?:\/[^/]+)?)?\/?$/i;
  const repositoryPullListPersonalView = /^\/[^/]+\/[^/]+\/pulls\/(?:(?:assigned|review-requested)\/)?[a-z\d-]+\/?$/i;
  const workListViewControl = selectors.workListSidebarToggle + ", button:is([data-telemetry-action='dashboard.options_menu.open_menu'], [aria-disabled='true']:has(svg.octicon-gear):is([aria-label='View options'], [aria-label='Параметры представления']))";
  const repositoryTopicNames = selectors.repositoryDetailsDialog + " :is([data-is-remove-btn], [data-component='Token'], [role='option']), [aria-labelledby='topicAutocompleteLabel'] [role='option']";
  const codespaceIdentity = ":is([class*='CodespaceName__' i], [data-testid='codespace-name'], [data-testid='codespace-display-name'], a[href^='https://'][href*='.app.github.dev'], a[href^='/codespaces/']:not([href^='/codespaces/new']))";
  const repositoryCounterSelector = selectors.repositoryCounters.join(",");
  const starListTrigger = "summary, button[aria-haspopup], .starring-container button";
  const anchoredTooltip = selectors.primerTooltip + ", [role='tooltip'][popover][id]";
  const quickControlTrigger = "a[href], button, summary, [role='button']";
  const repositoryActions = "[data-testid='repo-header-actions'], .pagehead-actions";
  const conversationRoute = /^\/[^/]+\/[^/]+\/(?:(?:issues|pull|discussions)\/\d+|commit\/[\da-f]+)(?:\/|$)/i;
  const commentContent = ".markdown-body, .comment-body, .js-comment-body, .js-issue-body, [data-no-translate], [translate='no' i], [contenteditable]:not([contenteditable='false' i]), pre, code, kbd, textarea";
  const dashboardHeading = "h1, h2, h3, h4, h5, h6, [role='heading'], [data-component='Heading'], [class*='heading' i], strong";
  const dashboardItemLinks = "a:is([href*='/issues/'], [href*='/pull/'], [href*='/releases/tag/'])";
  const dashboardFilter = "button:is([aria-label='Issue options' i], [aria-label='Pull request options' i], [aria-label='Параметры задач'], [aria-label='Параметры запросов на слияние'], [aria-haspopup='menu'], :has(svg.octicon-filter))";
  const dashboardContentBoundary = "body, main, [role='main']";
  const dashboardReleaseStatus = /(?:^|\s)(?:published|опубликовано)\s+(\d[\d,]*)\s+(?:releases?|релиз(?:а|ов)?)(?![\p{L}\p{N}])/iu;
  const dashboardFeedFilter = ":is([data-component='AnchoredOverlay'], [data-component='Overlay'], [role='dialog'], [role='menu'], dialog, details-dialog):has(input[type='checkbox'], [role='checkbox'], [role='menuitemcheckbox'])";
  const dashboardFeedFilterIntro = /Activity you want to see on your feed|Активность, которую вы хотите видеть в своей ленте/i;
  const dashboardPopularTitle = /^(?:Popular projects among|Популярные проекты среди)\s*(?:people you follow|тех, на кого вы подписаны)$/i;
  const dashboardReleaseCta = "a.Link--primary.text-bold.d-block:is(.pt-2, .tmp-pt-2)[data-view-component='true'][data-hydro-click]";
  const dashboardFeedOptionsControl = ":is(button, summary, [role='button']):is([aria-label='Feed item options' i], [aria-label='Параметры записи в ленте'], [data-testid='feed-item-options'], :has(svg.octicon-kebab-horizontal, svg.octicon-ellipsis))";
  const dashboardCard = "article, " + selectors.dashboardFeedCard;
  const dashboardChangelogHeading = /^(?:Latest from our changelog|Последние записи в журнале изменений)$/i;
  const notificationReadFilter = "a:is([href*='is%3Aread' i], [href*='is:read'])";
  const pulseRoute = /^\/[^/]+\/[^/]+\/pulse(?:\/|$)/i;
  const pulseCounters = "[class*='summaryBox__'], [class*='conversationListHeading__']";

  function createUiProtection(getSettings) {
    const { norm, parseRepoSlugFromHref, RESERVED_GITHUB_PATH_PREFIXES } = root.OctoRUContent;
    let blacklistedElementCache = new WeakMap();
    let allowedUiContextCache = new WeakMap();
    let repoUserContentContextCache = new WeakMap();
    let repositoryCardCache = new WeakMap();
    const dashboardPanelCache = new Map();
    let currentRepoPath;
    let currentRepo;

    function clearContextCaches() {
      blacklistedElementCache = new WeakMap();
      allowedUiContextCache = new WeakMap();
      repoUserContentContextCache = new WeakMap();
      repositoryCardCache = new WeakMap();
      dashboardPanelCache.clear();
    }

    function isBlacklistedElement(el, fresh = false) {
      if (!el) return true;
      if (!fresh && blacklistedElementCache.has(el)) return blacklistedElementCache.get(el);
      const result = (!!el.closest(selectors.DO_NOT_TRANSLATE_SELECTOR_QUERY) && !isCommentReactionTooltip(el) && !isLegacyDiffControl(el) &&
        !isGistRevisionHeading(el) && !isNotificationCleanupAction(el)) ||
        (selectors.repositoryCode.test(location.pathname) && (!!el.closest(repositoryTopicNames) ||
          (!!el.closest(codespaceIdentity) && !!el.closest(selectors.repositoryCodeMenu)))) ||
        (selectors.searchRoute.test(location.pathname) && !!el.closest(".search-title, .search-match, [class*='topicLabel__']")) ||
        (selectors.projectBoardRoute.test(location.pathname) && !!el.closest("[class*='SanitizedHtml'], [data-component='TabNav.Link'], [class*='IssueLabelToken__']")) ||
        (selectors.discussionListRoute.test(location.pathname) && !!el.closest("a[href*='/discussions/categories/'], a.markdown-title")) ||
        (/^\/notifications(?:\/|$)/i.test(location.pathname) &&
          !!el.closest(".notification-list-item-title, .notification-list-item-link :is(.text-bold, .markdown-title), [data-testid='notification-title']")) ||
        (isRepositoryIssueListPage() && !!el.closest("[data-component='SelectPanel'] [role='option'][data-id^='LA_'] [data-component='ActionList.Item.Label'], [data-component='SelectPanel'] [role='option']:is([data-id^='U_'], [data-id^='PVT_'], [data-id^='MI_'])")) ||
        (isRepositoryPullListPage() && !!el.closest(selectors.pullListContent)) ||
        (/^\/[^/]+\/[^/]+\/labels\/?$/i.test(location.pathname) &&
          !!el.closest("[class*='labelRowTitleLink__'], [class*='labelRowToken__'], [data-listview-item-title-container='true']")) ||
        (/^\/[^/]+\/[^/]+\/settings\/installations\/?$/i.test(location.pathname) &&
          !!el.closest(".Box-row :is(h3, h4, strong, a[href^='/apps/'], .color-fg-muted a[href])")) ||
        (selectors.actionsRunListRoute.test(location.pathname) && !!el.closest(selectors.actionsFilterIdentity)) ||
        (selectors.actionsRoute.test(location.pathname) && !!el.closest(selectors.actionsRunDescription + " > :is(strong, a[href])")) ||
        (isActionsMetricsPage() &&
          !!el.closest("tbody :is(th, td:first-child), [role='row'] > :is([role='rowheader'], [role='cell']:first-child)"));
      blacklistedElementCache.set(el, result);
      return result;
    }

    function isNotificationCleanupTip(el) {
      if (!/^\/notifications(?:\/|$)/i.test(location.pathname)) return false;
      const filter = el.closest(selectors.notificationTip)?.querySelector(notificationReadFilter);
      return filter?.origin === location.origin && filter.pathname === "/notifications" &&
        norm(filter.textContent) === "is:read" && new URLSearchParams(filter.search).get("query") === "is:read";
    }

    function isNotificationCleanupAction(el) {
      return el.matches("kbd, code") && /^(?:Done|Готово)$/.test(norm(el.textContent)) &&
        !el.matches("[data-no-translate], [translate='no' i]") && !el.parentElement?.closest(selectors.DO_NOT_TRANSLATE_SELECTOR_QUERY) &&
        isNotificationCleanupTip(el);
    }

    function findDashboardPanel(key, links, matchesLink, matchesPanel) {
      if (dashboardPanelCache.has(key)) return dashboardPanelCache.get(key);
      for (const link of document.querySelectorAll(links)) {
        if (!matchesLink(link) || link.closest(`${selectors.globalNavigation}, nav, .markdown-body`)) continue;
        for (let panel = link.parentElement; panel && !panel.matches(dashboardContentBoundary); panel = panel.parentElement) {
          if (matchesPanel(panel)) {
            dashboardPanelCache.set(key, panel);
            return panel;
          }
        }
      }
      dashboardPanelCache.set(key, null);
      return null;
    }

    function changelogLinkKind(link) {
      if (!link?.matches(selectors.changelogLinks) || link.protocol !== "https:" || link.port || link.username || link.password ||
          !["github.blog", "blog.github.com"].includes(link.hostname)) return null;
      if (/^\/changelog\/?$/.test(link.pathname)) return "index";
      return link.pathname.startsWith("/changelog/") ? "official" : null;
    }

    function isDashboardChangelog(el) {
      return isDashboardPage() && !!getDashboardChangelogPanel()?.contains(el);
    }

    function getDashboardChangelogPanel() {
      if (dashboardPanelCache.has("changelog")) return dashboardPanelCache.get("changelog");
      const articleLinks = Array.from(document.querySelectorAll(selectors.changelogLinks)).filter((link) =>
        changelogLinkKind(link) === "official" && !link.closest(commentContent));
      const hasHeading = (panel) => Array.from(panel.querySelectorAll(dashboardHeading + ", div, span")).some((heading) =>
        !heading.closest("a, " + commentContent) && dashboardChangelogHeading.test(norm(heading.textContent)));
      const hasIndex = (panel) => Array.from(panel.querySelectorAll(selectors.changelogLinks)).some((link) =>
        !link.closest(commentContent) && changelogLinkKind(link) === "index");

      let result = articleLinks.map((link) => link.closest(".dashboard-changelog")).find((panel) =>
        panel && (hasHeading(panel) || hasIndex(panel))) || null;
      for (const link of articleLinks) {
        if (result) break;
        for (let panel = link.parentElement; panel && !panel.matches(dashboardContentBoundary); panel = panel.parentElement) {
          if (panel.closest(selectors.dashboardFeedCard)) break;
          if (hasHeading(panel) ||
            (!panel.closest(dashboardCard) && panel.matches("aside, [class*='changelog' i]") && hasIndex(panel))) {
            result = panel;
            break;
          }
        }
      }
      dashboardPanelCache.set("changelog", result);
      return result;
    }

    function dashboardChangelogEntry(el) {
      const link = el.closest("a[href]");
      const kind = changelogLinkKind(link);
      if (!link || kind === "index") return null;
      return kind || "other";
    }

    function isDashboardWorkList(el, kind) {
      if (!isDashboardPage()) return false;
      const issues = kind === "issues";
      const headings = issues ? ["Issues", "Задачи"] : ["Pull requests", "Запросы на слияние"];
      const headingOrFilter = (panel) => panel.querySelector(dashboardFilter) ||
        Array.from(panel.querySelectorAll(dashboardHeading)).some((heading) => headings.includes(norm(heading.textContent)));
      const panel = findDashboardPanel(kind, selectors.dashboardOverviewLinks,
        (link) => link.origin === location.origin && link.pathname.replace(/\/$/, "") === `/${kind}`,
        (candidate) => headingOrFilter(candidate) && (
          Array.from(candidate.querySelectorAll(dashboardItemLinks)).some((link) => {
            const item = dashboardItemKind(link);
            return item === kind;
          }) || (!issues && /No pull requests found, try a different filter|Запросы на слияние не найдены/i.test(candidate.textContent))));
      return !!panel?.contains(el);
    }

    function dashboardItemKind(link) {
      if (!link?.matches(dashboardItemLinks) || link.origin !== location.origin) return null;
      const item = link.pathname.match(/^\/[^/]+\/[^/]+\/(issues\/\d+|pull\/\d+|releases\/tag\/.+)\/?$/i)?.[1];
      if (!item) return null;
      return item.startsWith("pull/") ? "pulls" : item.split("/")[0];
    }

    function isDashboardWorkControl(trigger) {
      return trigger.matches("button, [role='button']") &&
        (isDashboardWorkList(trigger, "pulls") || isDashboardWorkList(trigger, "issues"));
    }

    function dashboardReleaseCount(el) {
      if (!isDashboardPage() || el.closest(commentContent)) return null;
      for (let row = el; row && !row.matches(dashboardContentBoundary); row = row.parentElement) {
        if (row.matches(dashboardCard)) return null;
        const status = norm(row.textContent).match(dashboardReleaseStatus);
        if (!status) continue;
        if (row.querySelector(dashboardItemLinks)) return null;
        if (Array.from(row.querySelectorAll("a[href]")).some(isDashboardRepositoryLink)) return status[1];
      }
      return null;
    }

    function isDashboardTrackedReleaseCta(control) {
      if (!control.matches(dashboardReleaseCta)) return false;
      try {
        const event = JSON.parse(control.getAttribute("data-hydro-click"));
        return event?.event_type === "feeds.feed_click" && event.payload?.click_target === "release_link" &&
          event.payload?.feed_card?.card_type === "RELEASE";
      } catch {
        return false;
      }
    }

    function isDashboardReleaseReadMore(el) {
      if (!isDashboardPage()) return false;
      const control = el.closest("a[href], button, [role='button']");
      if (!control || control.closest(commentContent + ", " + dashboardHeading) ||
          !["Read more", "Читать далее"].includes(norm(control.textContent))) return false;
      const releaseLink = dashboardItemKind(control) === "releases";
      if (control.matches("a[href]") && !releaseLink) return false;
      if (releaseLink && isDashboardTrackedReleaseCta(control)) return true;
      const card = control.closest(dashboardCard);
      const container = card || control.parentElement?.parentElement;
      if (!container || container.matches(dashboardContentBoundary)) return false;
      const hasNotes = !releaseLink && !!card?.querySelector(".markdown-body");
      return Array.from(container.querySelectorAll(dashboardItemLinks)).some((link) => {
        if (link === control || dashboardItemKind(link) !== "releases" || link.closest(commentContent)) return false;
        const headingLink = !!link.closest(dashboardHeading);
        if (!releaseLink) return hasNotes && headingLink;
        if (link.pathname !== control.pathname) return false;
        return headingLink || (!!card && !!norm(link.textContent) &&
          !!(link.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING));
      });
    }

    function isDashboardFeedFilter(el) {
      const panel = isDashboardPage() && el.closest(dashboardFeedFilter);
      return !!panel && dashboardFeedFilterIntro.test(norm(panel.textContent));
    }

    function isDashboardPopularTitle(el) {
      if (!isDashboardPage() || el.closest(commentContent)) return false;
      const header = el.closest(":has(> svg.octicon-flame)");
      return !!header && dashboardPopularTitle.test(norm(header.textContent));
    }

    function isCommentReactionControl(trigger) {
      if (!trigger?.matches(selectors.reactionControl) || trigger.closest(commentContent)) return false;
      const path = location.pathname;
      return conversationRoute.test(path) || selectors.repositoryReleasePage.test(path) ||
        (isDashboardPage() && !!trigger.closest(dashboardCard));
    }

    function isRepositoryFileEditTrigger(trigger) {
      return selectors.fileBrowseRoute.test(location.pathname) && !!trigger?.matches(selectors.repositoryFileEditControl) &&
        !trigger.closest(commentContent);
    }

    function isStarListControl(trigger) {
      if (!trigger?.matches(starListTrigger) || trigger.closest(commentContent)) return false;
      const path = location.pathname;
      if (selectors.publicProfile.test(path)) return !!trigger.closest("#user-repositories-list, #user-starred-repos");
      if (selectors.topicPage.test(path)) return !!trigger.closest(selectors.topicRepositoryCard) && !!trigger.closest(".starring-container, .BtnGroup");
      return selectors.repositoryCode.test(path) && !!trigger.closest(repositoryActions) &&
        (trigger.matches("[data-testid='star-dropdown-button']") || !!trigger.closest(".starring-container"));
    }

    function isDashboardFeedOptionsTrigger(trigger) {
      return isDashboardPage() && !!trigger?.matches(dashboardFeedOptionsControl) &&
        !!trigger.closest(dashboardCard) && !trigger.closest(commentContent);
    }

    function isWorkListViewTrigger(trigger) {
      const path = location.pathname;
      return (workListViewRoute.test(path) || repositoryPullListPersonalView.test(path)) &&
        !!trigger?.matches(workListViewControl + ", ul[aria-describedby]:has(" + selectors.workListSidebarToggle + ")");
    }

    function isQuickControlTrigger(trigger) {
      return !!trigger?.matches(quickControlTrigger) && (isCommentReactionControl(trigger) ||
        (!isBlacklistedElement(trigger) && (isDashboardWorkControl(trigger) || isDashboardFeedOptionsTrigger(trigger) ||
          isStarListControl(trigger) || isWorkListViewTrigger(trigger) || isRepositoryFileEditTrigger(trigger) ||
          isRepositoryCodespacesControl(trigger) || isReleaseActionTrigger(trigger) || !!trigger.closest(selectors.globalNavigation) ||
          (selectors.repositoryCode.test(location.pathname) && !!trigger.closest(repositoryActions)))));
    }

    function isReleaseActionTrigger(trigger) {
      return selectors.repositoryReleasePage.test(location.pathname) && !!trigger?.matches(selectors.releaseActionTrigger);
    }

    function hasTooltipTrigger(tooltip, isTrigger) {
      if (tooltip.localName === "tool-tip") {
        return isTrigger(document.getElementById(tooltip.getAttribute("for")));
      }
      if (isTrigger(tooltip.previousElementSibling)) return true;
      // Primer can attach the accessible label to a nested child when a tooltip includes a shortcut.
      const ids = [tooltip.id, ...Array.from(tooltip.querySelectorAll("[id]"), (child) => child.id)].filter(Boolean);
      return ids.some((id) => {
        const reference = CSS.escape(id);
        return Array.from(document.querySelectorAll(
          `[aria-labelledby~="${reference}"], [aria-describedby~="${reference}"]`
        )).some(isTrigger);
      });
    }

    function isAnchoredQuickControlTooltip(el) {
      const tooltip = el.closest(anchoredTooltip);
      if (!tooltip) return false;
      if (tooltip.matches(selectors.primerTooltip)) return hasTooltipTrigger(tooltip, isQuickControlTrigger);
      return hasTooltipTrigger(tooltip, (trigger) =>
        isWorkListViewTrigger(trigger) || isCommentReactionControl(trigger) || isRepositoryFileEditTrigger(trigger) || isStarListControl(trigger));
    }

    function isWorkListViewControl(el) {
      const tooltip = el.closest(anchoredTooltip);
      return isWorkListViewTrigger(el.closest(workListViewControl)) || (!!tooltip && hasTooltipTrigger(tooltip, isWorkListViewTrigger));
    }

    function isDashboardFeedOptions(el) {
      const tooltip = el.closest(selectors.primerTooltip);
      return isDashboardFeedOptionsTrigger(el) || (!!tooltip && hasTooltipTrigger(tooltip, isDashboardFeedOptionsTrigger));
    }

    function isRepositoryReleaseAction(el) {
      if (!selectors.repositoryReleasePage.test(location.pathname)) return false;
      if (isReleaseActionTrigger(el)) return true;
      const tooltip = el.closest(selectors.primerTooltip);
      return !!tooltip && hasTooltipTrigger(tooltip, isReleaseActionTrigger);
    }

    function isReleaseAssetSize(el) {
      return selectors.repositoryReleasePage.test(location.pathname) && el.matches(selectors.releaseAssetSize);
    }

    function isCommentReactionTooltip(el) {
      const tooltip = el.closest(anchoredTooltip);
      return !!tooltip && !el.closest(commentContent) && hasTooltipTrigger(tooltip, isCommentReactionControl);
    }

    function commentReactionTooltips(el) {
      const path = location.pathname;
      if ((!conversationRoute.test(path) && !selectors.repositoryReleasePage.test(path) && !isDashboardPage()) || el.closest(commentContent)) return [];
      return Array.from(el.querySelectorAll(anchoredTooltip)).filter(isCommentReactionTooltip);
    }

    function isGistRevisionHeading(el) {
      return location.hostname === "gist.github.com" && /\/revisions\/?$/.test(location.pathname) &&
        el.matches(".gist-content h2.gh-header-title");
    }

    function includesLegacyDiff() {
      return selectors.diffRoute.test(location.pathname) || location.hostname === "gist.github.com";
    }

    function isLegacyDiffControl(el) {
      return includesLegacyDiff() && !!el.closest(selectors.legacyDiffControls) && !el.closest(commentContent);
    }

    function legacyDiffUiWithin(el) {
      if (!includesLegacyDiff() || el.closest(commentContent)) return [];
      return Array.from(el.querySelectorAll(selectors.legacyDiffControls)).filter(isLegacyDiffControl);
    }

    function isAllowedUiContext(el) {
      if (!el?.closest) return false;
      if (getSettings().strictUiOnlyMode === false) return true;
      if (allowedUiContextCache.has(el)) return allowedUiContextCache.get(el);
      const result = !!el.closest(selectors.getActiveStrictUiSelectors()) || isAnchoredQuickControlTooltip(el) ||
        isDashboardChangelog(el) || isDashboardWorkList(el, "issues") || isDashboardWorkList(el, "pulls") ||
        !!dashboardReleaseCount(el) || isDashboardReleaseReadMore(el) || isDashboardFeedFilter(el) || isDashboardPopularTitle(el);
      allowedUiContextCache.set(el, result);
      return result;
    }

    function repositoryStatContainer(el) {
      if (isRepositoryIssueListPage()) return el?.closest?.(selectors.issueResultsCount) || null;
      if (pulseRoute.test(location.pathname)) return el?.closest?.(pulseCounters) || null;
      if (selectors.repositoryCode.test(location.pathname)) return el?.closest?.(repositoryCounterSelector) || null;
      return selectors.publicProfile.test(location.pathname) ? el?.closest?.(selectors.profileCounter) : null;
    }

    function repositoryStatCount(raw, el, node) {
      if (isRepositoryIssueListPage() && /^results?$/i.test(norm(raw))) {
        return norm(el.closest(selectors.issueResultsCount)?.textContent).match(/^[\d,.]+/)?.[0] || null;
      }
      if (pulseRoute.test(location.pathname) && el.closest(pulseCounters) &&
        /^(?:additions?|deletions?|releases? published(?: by)?|pull requests? (?:merged|opened)(?: by)?|issues? (?:closed|opened)(?: by)?|person|people)$/i.test(norm(raw))) {
        let counter = node?.previousSibling || (el.matches("strong") ? el.previousSibling : null);
        while (counter && (counter.nodeType === Node.COMMENT_NODE || (counter.nodeType === Node.TEXT_NODE && !norm(counter.nodeValue)))) {
          counter = counter.previousSibling;
        }
        return counter?.nodeName === "STRONG" ? norm(counter.textContent).replace(/\s+/g, "") : null;
      }
      if (!/^(?:branch(?:es)?|tags?|commits?|stargazers?|stars?|watch(?:ers?|ing)|forks?|followers?|following)$/i.test(norm(raw))) return null;
      return norm(repositoryStatContainer(el)?.querySelector("strong, .text-bold, .Counter, [data-component='CounterLabel']")?.textContent) || null;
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

    function isRepositoryAgentsTab(el) {
      const link = el?.closest?.("a[data-tab-item='agents'][data-turbo-frame='repo-content-turbo-frame'][href]");
      return link?.origin === location.origin && (link.matches("[role='menuitem']") ||
        !!link.closest(":is(nav, [role='navigation']):is([aria-label='Repository' i], [aria-label='Репозиторий'])"));
    }

    function isRepositoryIdentityText(raw, el) {
      const token = norm(raw);
      if (!token) return false;
      if (token === "Agents" && isRepositoryAgentsTab(el)) return false;

      const currentPath = location.pathname;
      if (currentPath !== currentRepoPath) {
        currentRepoPath = currentPath;
        currentRepo = parseRepoSlugFromHref(currentPath);
      }
      if (textMatchesRepoSlug(token, currentRepo)) return true;

      const link = el?.closest?.("a[href]");
      if (isLatestCommitIdentity(el) && token === norm(link?.textContent)) return true;
      if (isDashboardPage() && dashboardItemKind(link) && !isDashboardReleaseReadMore(el)) return true;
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

    function isDashboardRepositoryLink(link) {
      if (link.origin !== location.origin || !looksLikeOwnerRepoPath(link.pathname)) return false;
      const slug = link.pathname.replace(/^\/|\/$/g, "");
      const label = norm(link.textContent || link.getAttribute("aria-label")).replace(/\s*\/\s*/g, "/");
      return label.toLowerCase() === slug.toLowerCase();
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
      if (el.closest(selectors.repositoryHovercardUi) || dashboardReleaseCount(el) || isDashboardPopularTitle(el) || isDashboardReleaseReadMore(el) ||
        (isDashboardWorkList(el, "issues") && el.matches(":has(relative-time, time)"))) return false;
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
      return !!el.querySelector(selectors.getActiveStrictUiSelectors()) ||
        Array.from(el.querySelectorAll(anchoredTooltip)).some(isAnchoredQuickControlTooltip) ||
        (isDashboardPage() && (
          el.contains(getDashboardChangelogPanel()) ||
          Array.from(el.querySelectorAll(dashboardFeedFilter)).some(isDashboardFeedFilter) ||
          Array.from(el.querySelectorAll("svg.octicon-flame")).some(isDashboardPopularTitle) ||
          Array.from(el.querySelectorAll(dashboardItemLinks)).some((link) => dashboardItemKind(link) === "releases")
        ));
    }

    function actionsRunUiPart(el) {
      if (!selectors.actionsRoute.test(location.pathname)) return null;
      if (el.matches(selectors.actionsRunDetail)) return "description";
      if (el.closest(selectors.actionsRunDuration)) return "duration";
      if (el.closest(selectors.actionsRunActionTooltip) || el.matches(selectors.actionsRunAction)) return "action";
      if (el.closest(selectors.actionsSidebarLink)) return "sidebar";
      return null;
    }

    function isActionsMetricsPage() {
      return selectors.actionsMetricsRoute.test(location.pathname);
    }

    function getActionsRunFilterScope(el) {
      if (!selectors.actionsRunListRoute.test(location.pathname)) return null;
      if (el.closest(selectors.actionsRefreshControl)) return "refresh";
      return el.closest(selectors.actionsFilterPicker) ? "picker" : null;
    }

    function isRepositoryIssueListPage() {
      return selectors.repositoryIssueList.test(location.pathname);
    }

    function isRepositoryPullListPage() {
      return selectors.repositoryPullList.test(location.pathname);
    }

    function isRepositoryCodespacesControl(trigger) {
      if (!selectors.repositoryCode.test(location.pathname) || !trigger?.matches(":is(button, [role='button']):is([aria-haspopup='menu'], [aria-haspopup='true'], :has(svg.octicon-kebab-horizontal, svg.octicon-ellipsis))")) return false;
      const panel = trigger.closest("[role='tabpanel']");
      return !!panel?.closest(selectors.repositoryCodeMenu) && !!panel.querySelector(selectors.repositoryCodespacesContent);
    }

    function isRepositoryDetailsUi(el) {
      return selectors.repositoryCode.test(location.pathname) && !!el.closest(selectors.repositoryDetailsTrigger + ", " + selectors.repositoryDetailsControls);
    }

    function isRepositoryCodeMenu(el) {
      if (!selectors.repositoryCode.test(location.pathname)) return false;
      if (el.closest(selectors.repositoryCodeMenu)) return true;
      const tooltip = el.closest(selectors.primerTooltip);
      if (tooltip) return hasTooltipTrigger(tooltip, isRepositoryCodespacesControl);
      const menu = el.closest("[role='menu'][aria-labelledby]");
      if (!menu) return false;
      // Primer labels an icon menu with either the anchor or its tooltip.
      return norm(menu.getAttribute("aria-labelledby")).split(" ").some((id) => {
        const label = document.getElementById(id);
        return isRepositoryCodespacesControl(label) ||
          (!!label?.matches(selectors.primerTooltip) && hasTooltipTrigger(label, isRepositoryCodespacesControl));
      });
    }

    function isRecentPushBanner(el) {
      return selectors.repositoryCode.test(location.pathname) && !!el.closest(selectors.recentPushBanner);
    }

    function isLatestCommitIdentity(el) {
      return selectors.repositoryCode.test(location.pathname) && !!el?.closest(selectors.latestCommitIdentity);
    }

    function getRepositoryCommitSummary(el) {
      if (!selectors.repositoryCode.test(location.pathname)) return null;
      const summary = el?.closest?.(selectors.latestCommitSummary + ", " + selectors.fileCommitSummary);
      return summary && !summary.parentElement?.closest(selectors.DO_NOT_TRANSLATE_SELECTOR_QUERY) ? summary : null;
    }

    function isCommitHovercardAttribution(el) {
      return !!el?.matches(selectors.commitHovercardAttribution);
    }

    function isDashboardPage() {
      return selectors.dashboardRoute.test(location.pathname);
    }

    return {
      clearContextCaches, isBlacklistedElement, isAllowedUiContext, hasAllowedDescendant,
      isRepositoryIdentityText, isRepositoryCardUserContentContext, canTranslateOutsideUi,
      repositoryStatContainer, repositoryStatCount, actionsRunUiPart, isActionsMetricsPage,
      getActionsRunFilterScope, isRepositoryIssueListPage, isRepositoryPullListPage,
      isWorkListViewControl, isNotificationCleanupTip, isDashboardPage, isDashboardChangelog,
      dashboardChangelogEntry, dashboardReleaseCount, isDashboardFeedFilter,
      isDashboardPopularTitle, isDashboardFeedOptions, isDashboardWorkList, commentReactionTooltips,
      legacyDiffUiWithin, isRepositoryCodeMenu, isRepositoryDetailsUi, isRepositoryAgentsTab,
      isRecentPushBanner, isLatestCommitIdentity, getRepositoryCommitSummary,
      isCommitHovercardAttribution, isRepositoryReleaseAction, isReleaseAssetSize
    };
  }

  const content = root.OctoRUContent ||= {};
  Object.assign(content, { createUiProtection });
})(globalThis);
