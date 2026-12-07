(function (root) {
  "use strict";

  const repositoryHome = /^\/[^/]+\/[^/]+\/?$/i;
  const searchRoute = /^\/search(?:\/|$)/i;
  const projectBoardRoute = /^\/(?:orgs|users)\/[^/]+\/projects\/\d+(?:\/|$)/i;
  const discussionListRoute = /^\/[^/]+\/[^/]+\/discussions(?:\/|$)/i;
  const fileBrowseRoute = /^\/[^/]+\/[^/]+\/(?:blob|tree|blame|commits)(?:\/|$)/i;
  const diffRoute = /^\/[^/]+\/[^/]+\/(?:commit|compare|pull\/\d+\/files)(?:\/|$)/i;
  const repositoryReleasePage = /^\/[^/]+\/[^/]+\/releases(?:\/tag\/.+|\/latest)?\/?$/i;
  const releaseCompareDialog = "dialog[data-target='select-panel.dialog']:has(.Overlay-footer a[href$='/tags'])";
  const releaseActionTrigger = "a[href*='/releases/edit/'], .Box-body :is(a[href], button, summary, [role='button']):has(svg.octicon-trash)";
  const releaseAssetSize = "li.Box-row:has(a[href*='/releases/download/']) > div > span.color-fg-muted.text-right:not(:has(relative-time))";
  const legacyDiffControls = ".file-header button[aria-label], .file-header .file-info > .sr-only, .file-header clipboard-copy, thead.sr-only th, .js-expandable-line a.directional-expander, .diff-hunk-cell button[aria-label]";
  const repositoryCode = /^\/[^/]+\/[^/]+(?:\/tree\/.+)?\/?$/i;
  const actionsRoute = /^\/[^/]+\/[^/]+\/actions(?:\/|$)/i;
  const actionsRunRow = "li[class*='listItem__'][class*='ListItem__']:has(> [data-listview-item-title-container='true'] a[href*='/actions/runs/'])";
  const actionsRunDescription = actionsRunRow + " [class*='MainContent__'] > [class*='inner__'] > .color-fg-muted";
  const actionsRunDetail = actionsRunDescription + " > span";
  const actionsRunDuration = actionsRunRow + " [class*='TimingMetadata__'] > span:has(> svg.octicon-stopwatch) > span";
  const actionsRunAction = actionsRunRow + " [class*='ActionBar__'] > button[data-component='IconButton'][aria-haspopup]:has(> svg.octicon-kebab-horizontal)";
  const actionsRunActionTooltip = actionsRunAction + " + [data-component='Tooltip']";
  const actionsDependabotWorkflow = "[data-component='Sidebar.Item'] > a[href$='/actions/workflows/dependabot/dependabot-updates']";
  const actionsSidebarLink = "a[href$='/actions/new'], [data-component='Sidebar'] a:is([href$='/attestations'], [href$='/actions/metrics/usage'], [href$='/actions/metrics/performance']), " + actionsDependabotWorkflow;
  const actionsMetricsRoute = /^\/[^/]+\/[^/]+\/actions\/metrics\/(?:usage|performance)(?:\/|$)/i;
  const actionsRunListRoute = /^\/[^/]+\/[^/]+\/actions(?:\/workflows\/(?:dependabot\/)?[^/]+)?\/?$/i;
  const actionsRefreshControl = "[data-telemetry-action='actions.workflow_runs.open_auto_refresh_menu'], " +
    "[role='menu']:has([data-telemetry-action='actions.workflow_runs.select_auto_refresh'])";
  const actionsPicker = "[data-component='SelectPanel']:has(input[role='combobox']";
  const actionsStatusPicker = actionsPicker + ":is([aria-label='Filter status options'], [aria-label='Фильтр по статусу']))";
  const actionsFilterPicker = actionsPicker + ":is([aria-label^='Filter '][aria-label$=' options'], [aria-label^='Фильтр по ']))";
  const actionsFilterIdentity = actionsFilterPicker + ":not(" + actionsStatusPicker + ") [role='option'] " +
    ":is([data-component='ActionList.Item.Label'], [data-component='ActionList.Description'])";
  const repositoryIssueList = /^\/[^/]+\/[^/]+\/issues\/?$/i;
  const repositoryPullList = /^\/[^/]+\/[^/]+\/pulls(?:\/|$)/i;
  const pullListAuthorOption = "[data-component='SelectPanel']:has(input[role='combobox']:is([aria-label='Filter authors'], [aria-label='Найти авторов'])) [role='option']:not([data-id='no-match-item'])";
  const pullListContent = "#repo-pulls-dashboard-filter [aria-hidden='true'][class*='Box_3__'], [data-listview-item-title-container='true'], " +
    "[data-component='SelectPanel'] [role='option']:is([data-id^='PVT_'], [data-id^='MI_']), " +
    pullListAuthorOption + " :is([data-component='ActionList.Item.Label'], [data-component='ActionList.Description'])";
  const workListViewRoute = /^(?:\/[^/]+\/[^/]+)?\/(?:issues|pulls)(?:\/views(?:\/[^/]+)?)?\/?$/i;
  const repositoryPullListPersonalView = /^\/[^/]+\/[^/]+\/pulls\/(?:(?:assigned|review-requested)\/)?[a-z\d-]+\/?$/i;
  const workListSidebarToggle = "button[data-telemetry-action='shared.sidebar.toggle']";
  const workListViewControl = workListSidebarToggle + ", button:is([data-telemetry-action='dashboard.options_menu.open_menu'], [aria-disabled='true']:has(svg.octicon-gear):is([aria-label='View options'], [aria-label='Параметры представления']))";
  const issueResultsCount = "[data-testid='results-count']";
  const repositorySidebar = ":is(.Layout-sidebar, .BorderGrid, [class*='borderGrid__' i], [class*='sidebarSection__' i], [class*='CodeViewSidebar-module_'][class*='_borderGrid'], [data-testid='repository-sidebar'], [data-testid='repo-sidebar'], [data-testid='repo-about'])";
  const repositoryDetailsDialog = ":is(dialog, [role='dialog']):has(#topicAutocompleteLabel):has(input[maxlength])";
  const repositoryDetailsTrigger = "button[data-telemetry-action='code_view.sidebar.open_edit_about_dialog']";
  const repositoryDetailsControls = repositoryDetailsDialog + " :is(h1, h2, h3, [role='heading'], [data-component='Dialog.Title'], label, legend, input, button, [aria-live='polite'])";
  const repositoryTopicNames = repositoryDetailsDialog + " :is([data-is-remove-btn], [data-component='Token'], [role='option']), [aria-labelledby='topicAutocompleteLabel'] [role='option']";
  const repositoryCodespacesContent = ":is([class*='CodespacesBelowSession'], [class*='CodespacesSkeletonWrapper'], a[href^='https://docs.github.com/'][href*='/codespaces'])";
  const repositoryCodeMenu = ":is([data-component='AnchoredOverlay'], [data-component='Overlay'], [role='dialog']):has(:is([class*='CloneContainer__'], [id^='clone-with-'], [class*='CodespacesBelowSession'], [class*='CodespacesSkeletonWrapper'], [role='tabpanel'] " + repositoryCodespacesContent + "))";
  const codespaceIdentity = ":is([class*='CodespaceName__' i], [data-testid='codespace-name'], [data-testid='codespace-display-name'], a[href^='https://'][href*='.app.github.dev'], a[href^='/codespaces/']:not([href^='/codespaces/new']))";
  const sidebarCounterLink = ":is(" + repositorySidebar + ", [class*='insightStats__']) a:is([href$='/stargazers'], [href$='/watchers'], [href$='/forks'], [href$='/network/members'], [href*='/stargazers?'], [href*='/watchers?'], [href*='/forks?'])";
  const repositoryStat = "[class*='insightStats__'] [class*='socialStat__']";
  const refCounterLink = "a[data-component='Button']:is([href$='/branches'], [href$='/tags'])";
  const commitHistoryLink = "a[data-component='LinkButton'][href*='/commits/']";
  const repositoryCounters = [refCounterLink, commitHistoryLink, sidebarCounterLink, repositoryStat];
  const repositoryCounterSelector = repositoryCounters.join(",");
  const publicProfile = /^\/[^/]+\/?$/i;
  const profileCounter = ".h-card a:is([href$='?tab=followers'], [href$='?tab=following'])";
  const profileTimeline = ".contribution-activity-listing";
  const topicPage = /^\/topics\/[^/]+(?:\/|$)/i;
  const topicRepositoryCard = "main article.color-shadow-small:has(h3 a.text-bold[href])";
  const starListTrigger = "summary, button[aria-haspopup], .starring-container button";
  const primerTooltip = "tool-tip[for][data-view-component='true'], [data-component='Tooltip']";
  const anchoredTooltip = primerTooltip + ", [role='tooltip'][popover][id]";
  const quickControlTrigger = "a[href], button, summary, [role='button']";
  const globalNavigation = ".AppHeader, .js-header-wrapper, header[data-telemetry-action='global.header.region']";
  const quickSearchResult = "[data-testid='quick-search-suggestion']";
  const quickSearchCopilotLink = ":is([href='/copilot'], :has(a[href='/copilot']))";
  const quickSearchSuggestionName = "[class*='suggestionName__']";
  const repositoryActions = "[data-testid='repo-header-actions'], .pagehead-actions";
  const recentPushBanner = ":is([data-component='Flash'][class*='RecentlyTouchedBranches-'], .flash.flash-warn):has(a[href*='/tree/']):has(a:is([href*='/compare/'], [href*='/pull/new/']))";
  const latestCommitSummary = "[data-testid='latest-commit'] [data-testid='latest-commit-html']";
  const fileCommitSummary = "td.react-directory-row-commit-cell .react-directory-commit-message";
  const latestCommitIdentity = ":is([data-testid='latest-commit'] [data-testid='author-avatar'] a[href*='/commits?author='], [data-testid='latest-commit-details'] a[href*='/commit/'])";
  const commitHovercardAttribution = "div:has(> [data-hydro-view*='commit-hovercard-hover']) div:has(> a.commit-author[data-hovercard-type='user']):has(> relative-time)";
  const repositoryHovercard = "div:has(> [data-hydro-view*='repository-hovercard-hover'])";
  const repositoryHovercardUi = repositoryHovercard + " > .flex-items-baseline > .Label, " +
    repositoryHovercard + " > .color-fg-muted > .d-inline-block:has(> relative-time)";
  const conversationRoute = /^\/[^/]+\/[^/]+\/(?:(?:issues|pull|discussions)\/\d+|commit\/[\da-f]+)(?:\/|$)/i;
  const repositoryFileEditControl = ".react-blob-header-edit-and-raw-actions :is(a[href], button):has(svg.octicon-pencil)";
  const reactionControl = ".js-comment-header-reaction-button, .js-comment-header-reaction-button :is(button, summary), " +
    ".js-reaction-popover-container > summary, button[class*='ReactionViewerAnchorButton__'], " +
    ":is(.timeline-comment, .js-comment, .comment-reactions, .feed-item, [data-testid*='feed-card']) button[data-component='IconButton']:has(> svg.octicon-smiley)";
  const commentContent = ".markdown-body, .comment-body, .js-comment-body, .js-issue-body, [data-no-translate], [translate='no' i], [contenteditable]:not([contenteditable='false' i]), pre, code, kbd, textarea";
  const dashboardRoute = /^\/(?:(?:dashboard|feed)\/?)?$/i;
  const dashboardHeading = "h1, h2, h3, h4, h5, h6, [role='heading'], [data-component='Heading'], [class*='heading' i], strong";
  const changelogLinks = "a:is([href^='https://github.blog/changelog'], [href^='https://blog.github.com/changelog'], [href^='//github.blog/changelog'], [href^='//blog.github.com/changelog'])";
  const dashboardOverviewLinks = "a:is([href^='/issues'], [href^='/pulls'], [href^='https://github.com/issues'], [href^='https://github.com/pulls'])";
  const dashboardItemLinks = "a:is([href*='/issues/'], [href*='/pull/'], [href*='/releases/tag/'])";
  const dashboardFilter = "button:is([aria-label='Issue options' i], [aria-label='Pull request options' i], [aria-label='Параметры задач'], [aria-label='Параметры запросов на слияние'], [aria-haspopup='menu'], :has(svg.octicon-filter))";
  const dashboardContentBoundary = "body, main, [role='main']";
  const dashboardReleaseStatus = /(?:^|\s)(?:published|опубликовано)\s+(\d[\d,]*)\s+(?:releases?|релиз(?:а|ов)?)(?![\p{L}\p{N}])/iu;
  const dashboardFeedFilter = ":is([data-component='AnchoredOverlay'], [data-component='Overlay'], [role='dialog'], [role='menu'], dialog, details-dialog):has(input[type='checkbox'], [role='checkbox'], [role='menuitemcheckbox'])";
  const dashboardFeedFilterIntro = /Activity you want to see on your feed|Активность, которую вы хотите видеть в своей ленте/i;
  const dashboardPopularTitle = /^(?:Popular projects among|Популярные проекты среди)\s*(?:people you follow|тех, на кого вы подписаны)$/i;
  const dashboardFeedCard = "feed-item, .feed-item, .js-feed-item-component, [data-testid*='feed-item'], [data-testid*='feed-card']";
  const dashboardReleaseCta = "a.Link--primary.text-bold.d-block:is(.pt-2, .tmp-pt-2)[data-view-component='true'][data-hydro-click]";
  const dashboardFeedOptionsControl = ":is(button, summary, [role='button']):is([aria-label='Feed item options' i], [aria-label='Параметры записи в ленте'], [data-testid='feed-item-options'], :has(svg.octicon-kebab-horizontal, svg.octicon-ellipsis))";
  const dashboardCard = "article, " + dashboardFeedCard;
  const dashboardChangelogHeading = /^(?:Latest from our changelog|Последние записи в журнале изменений)$/i;
  const notificationTip = ":is(p, .color-fg-muted):has(> svg.octicon-light-bulb)";
  const notificationReadFilter = "a:is([href*='is%3Aread' i], [href*='is:read'])";
  const notificationRange = ":is(.text-small, .f6, [data-component='Text']):has(+ .BtnGroup, + [data-component='ButtonGroup'])";
  const insightsRoute = /^\/[^/]+\/[^/]+\/(?:pulse|graphs|community|network|forks)(?:\/|$)/i;
  const pulseRoute = /^\/[^/]+\/[^/]+\/pulse(?:\/|$)/i;
  const pulseCounters = "[class*='summaryBox__'], [class*='conversationListHeading__']";

  function createUiProtection(getSettings) {
    const { norm, parseRepoSlugFromHref, RESERVED_GITHUB_PATH_PREFIXES } = root.OctoRUContent;
    let strictUiSelectorCachePath = "";
    let strictUiSelectorCache = "";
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

    const DO_NOT_TRANSLATE_SELECTORS = [
      "[data-no-translate]",
      "[translate='no' i]",
      "pre",
      "code",
      "kbd",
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
      "[data-testid='issue-title']",
      "[data-testid='issue-listitem-title-link']",
      "[data-testid='listitem-title-link']",
      "[data-testid='author-filter-link']",
      "[class*='markdownTitle__']",
      "a[data-component='BranchName']",
      recentPushBanner + " a[href*='/tree/']",
      ".commit-ref > a",
      "file-tree [role='treeitem'] > :is(a, button).ActionList-content",
      ".file-header a.Truncate-text",
      ".check-page-commit-message-container",
      ".js-check-suites-sidebar :is(a.SideNav-subItem, summary a[href*='/actions/runs/'])",
      ".Box-body [data-turbo-frame='repo-content-turbo-frame'] h1.d-inline",
      ".Box-body h2 > a[href*='/releases/tag/']",
      "section[data-release-anchor] > h2.sr-only, .Box-body [data-turbo-frame='repo-content-turbo-frame'] span.d-inline > a[href*='/releases/tag/']",
      releaseCompareDialog + " [role='option']",
      "a[href*='/releases/download/']",
      "a[href*='/actions/workflows/']:not(" + actionsDependabotWorkflow + ")",
      "a[data-component='NavList.Item'][href*='/actions/runs/'][href*='/job/']",
      "a[class*='anchor__'][href*='/actions/runs/']",
      ".PageHeader-title .markdown-title",
      "[data-target='streaming-graph-job.name']",
      "#check-step-header-title",
      ".CheckStep-titleName",
      "a[href*='/security/advisories/GHSA-']",
      "[data-testid='push-link'] [class*='truncate__']",
      "a[id^='project_'][href*='/projects/']",
      "#wiki-wrapper .gh-header h1",
      ".markdown-body",
      ".timeline-comment",
      `.TimelineItem-body:not(${profileTimeline} .TimelineItem-body)`,
      `${profileTimeline} a:is(.markdown-title, [data-hovercard-type='pull_request'], [data-hovercard-type='issue'])`,
      ".TimelineItem .comment",
      ".js-timeline-item",
      ".js-comment-container",
      ".js-discussion-comment",
      ".discussion-comment",
      ".discussion-timeline-item",
      ".comment-body",
      ".js-comment-body",
      ".js-issue-body",
      ".js-discussion:not(.gist-content .js-discussion)",
      ".gist-content [id^='gistcomment-']",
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
      ".vcard-fullname",
      ".vcard-username",
      ".user-profile-bio",
      "[data-testid='featured-item'] :is(h3, p)",
      "[data-testid='non-featured-item'] :is(h3, p)",
      "a[data-hovercard-type='user']:not(" + latestCommitIdentity + ")",
      ".gh-header-title",
      ".js-issue-title",
      ".ref-selector-button-text-container",
      "[aria-labelledby^='ref-picker-'] [role='menuitemradio'] [class*='HighlightedText__']",
      "[data-component='SelectPanel'] [role='option'][data-id^='list-']",
      ".styled-input-content[aria-hidden='true']",
      "[data-testid='quick-search-input-overlay']",
      `${quickSearchResult}:not(${quickSearchCopilotLink}) ${quickSearchSuggestionName}`,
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
      commitHovercardAttribution,
      repositoryHovercardUi,
      globalNavigation,
      `${quickSearchResult} [class*='actionLabel__']`,
      `${quickSearchResult}${quickSearchCopilotLink} ${quickSearchSuggestionName}`,
      "[data-view-component='true'][role='button']"
    ];

    const packagePublishingHelp = "a[href^='https://docs.github.com/'][href*='publishing-a-package']";
    const packageEmptyState = ":is(div, p):has(> " + packagePublishingHelp + ", > p > " + packagePublishingHelp + "):not(:has(a:not(" + packagePublishingHelp + ")))";

    const STRICT_UI_ROUTE_SELECTORS = [
      {
        test: dashboardRoute,
        selectors: [changelogLinks, dashboardOverviewLinks]
      },
      {
        test: /^\/login\/?$/i,
        selectors: [".authentication-login-footer-links"]
      },
      {
        test: /^\/(?:pricing|features\/(?:actions|copilot)|security\/advanced-security)\/?$/i,
        selectors: [
          "main a[class*='Primer_Brand__Button-module__Button']",
          "main a[class*='Primer_Brand__InlineLink-module__InlineLink']",
          "main [class*='Primer_Brand__Text-module__Text']",
          "main h4[class*='Primer_Brand__Heading-module__Heading']"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/(?:issues|pulls?)(?:\/|$)/i,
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
          "div[id$='-list-view-metadata']",
          "#repo-pulls-dashboard-filter",
          "[data-testid='issue-viewer-metadata-pane'] [class*='developmentHelpText__']",
          "[data-testid='sticky-sidebar'] [data-testid^='sidebar-'] [class*='emptyText__']",
          "#partial-discussion-sidebar .js-issue-labels:not(:has(a, button))",
          ".paginate-container"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/pull\/\d+(?:\/|$)/i,
        selectors: [
          "[data-component='PageHeader.Description'] .fgColor-muted",
          "[data-component='PH_Navigation'] .sr-only",
          "aside.js-check-suites-sidebar",
          ".CheckRunContainer",
          "file-tree [role='tree']",
          ".js-diff-entry-loader .js-skip-tagsearch",
          ".file-header .file-info > .sr-only",
          "#partial-discussion-sidebar .participation .discussion-sidebar-heading"
        ]
      },
      {
        test: repositoryPullList,
        selectors: [
          "[data-testid='header-title'], [data-component='Blankslate.Heading'], [data-component='Blankslate.Description']",
          "[data-component='SelectPanel'] input[role='combobox']",
          "[class*='sidebar__'] a[href*='/pulls/']"
        ]
      },
      {
        test: repositoryIssueList,
        selectors: [
          "div:has(> span > relative-time[data-testid='issue-activity-timestamp'])",
          "[data-testid='updated-at']",
          "[data-component='Blankslate.Description']",
          "a[href*='searching-issues-and-pull-requests'], a[href*='filtering-and-searching-issues-and-pull-requests']",
          "[data-component='SelectPanel'] input[role='combobox']",
          issueResultsCount
        ]
      },
      {
        test: /^\/issues\/?$/i,
        selectors: ["[data-component='Blankslate.Description']"]
      },
      {
        test: repositoryCode,
        selectors: [
          ...repositoryCounters,
          recentPushBanner,
          "thead[class*='OverviewHeaderRow__']",
          ":is([class*='FileResultsList__'], [class*='FilesSearchBox__']) input",
          "[data-telemetry-action='repo.overview.open_file_search']",
          "input:is([aria-controls='file-results-list'], [aria-label='Go to file' i], [placeholder='Go to file' i], [aria-label='Перейти к файлу'], [placeholder='Перейти к файлу'])",
          "a[data-hotkey='t'][href*='/find/']",
          repositorySidebar + " a:is([href='#readme' i], [href='#license' i], [href='#contributing' i], [href='#security' i], [href$='-ov-file' i]:is([href^='#readme-' i], [href^='#license-' i], [href^='#contributing-' i], [href^='#security-' i]))",
          repositorySidebar + " a:is([href$='#readme-ov-file' i], [href$='#license-ov-file' i], [href$='#contributing-ov-file' i], [href$='#security-ov-file' i], [href$='#coc-ov-file' i], [href$='#MIT-1-ov-file' i], [href^='/contact/report-content'])",
          repositorySidebar + " a[href*='/blob/']:is([href$='/README.md' i], [href$='/LICENSE' i], [href$='/CODE_OF_CONDUCT.md' i], [href$='/CONTRIBUTING.md' i], [href$='/SECURITY.md' i])",
          repositorySidebar + " a[href$='/activity']",
          "[class*='insightLinks__'] a[href$='/activity']",
          repositorySidebar + " a[href$='/releases']",
          "[class*='moreLink__'] > a[href$='/releases']",
          repositorySidebar + " a[href*='/releases/tag/'] :is([data-component='Label'], .Label, relative-time)",
          repositorySidebar + " [class*='emptyState__']",
          repositorySidebar + " [class*='SidebarPackages-module_'][class*='_emptyState']:has(a[href$='/packages'])",
          repositorySidebar + " " + packageEmptyState,
          "[data-testid='repo-header-actions'] a[data-testid='notifications-sign-in-button']",
          "[data-testid='repo-header-actions'] a[data-testid='fork-button']",
          repositoryCodeMenu,
          repositoryDetailsTrigger,
          repositoryDetailsControls,
          ".get-repo :is(.dropdown-menu, details-dialog), .js-clone-options",
          "[class*='insightStats__'] h3[data-component='Heading']",
          latestCommitSummary,
          fileCommitSummary,
          latestCommitIdentity,
          ":is([data-testid='latest-commit'], [data-testid='latest-commit-details']) relative-time",
          "[data-testid='latest-commit'] button[data-testid='checks-status-badge-icon'] + [data-component='Tooltip']",
          "button[data-testid='latest-commit-details-toggle'] + [data-component='Tooltip']",
          "button[data-telemetry-action='repo.overview.open_more_actions_menu'] + [data-component='Tooltip']",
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
          ".js-discussion-header",
          "#discussion_bucket .State, #partial-discussion-sidebar .discussion-sidebar-heading",
          "#partial-discussion-sidebar .participation .discussion-sidebar-heading"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/(?:releases|tags)(?:\/|$)/i,
        selectors: [
          "a:is([href$='/releases/new'], [href*='/releases/new?'])",
          "a[href$='/releases/latest'] > .Label",
          "a[href*='/archive/refs/tags/']",
          releaseAssetSize,
          ".Box-body .d-flex.flex-row.flex-wrap > div:has(relative-time)",
          "section[aria-label][role], section[aria-label]:has(relative-time)"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/branches(?:\/|$)/i,
        selectors: [
          "thead[data-component='Table.Head']",
          "search[class*='FilterBar__']",
          "[class*='TableFooter__'] a[href*='/branches/']"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/commits(?:\/|$)/i,
        selectors: [
          "[data-testid='commit-row-item'] [class*='CommitAttributionContainer__'] > span"
        ]
      },
      {
        test: actionsRoute,
        selectors: [
          "aside[class*='Sidebar__'][aria-label]",
          "[data-component='PageHeader.Description']",
          "[data-component='PageLayout.Content'] search",
          "[data-component='PageLayout.Content'] [role='toolbar']",
          "h4[class*='jobsHeading__']",
          ".js-socket-channel[role='region'] .p-md-1.d-flex.flex-wrap > div > span",
          ".CheckRun-log-title .js-socket-channel",
          actionsRunDetail,
          actionsRunDuration,
          actionsRunActionTooltip,
          actionsSidebarLink
        ]
      },
      {
        test: actionsMetricsRoute,
        selectors: [
          ":is(main, [role='main'], [data-component='PageLayout.Content'], .Layout-main) p",
          "[data-component='Text']:has(relative-time)",
          ".Box, [data-component='Card'], [class*='MetricCard'], [class*='metricCard'], [class*='summaryCard']",
          "table th, table td, [role='columnheader'], [role='cell']",
          "[data-component='PageHeader.Description']",
          "input[placeholder='Search or filter'], [class*='QueryBuilder']"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/security(?:\/|$)/i,
        selectors: [
          ".Box-row",
          ":is(main, [role='main']) p",
          ".text-center.color-fg-muted",
          "a.Link--secondary[href^='https://github.com/orgs/community']",
          "[data-component='NavList']",
          "[data-component='Flash']",
          "[data-component='AnchoredOverlay'] :is(input, [role='tab'])"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/security\/(?:dependabot|code-scanning|secret-scanning)\/?$/i,
        selectors: [
          "[data-component='PageHeader.Description'], .Subhead-description, span:has(> relative-time)",
          "[data-component^='Blankslate'], [class*='Blankslate-' i]",
          "a[href*='?q=is%3Aopen' i], a[href*='?q=is%3Aclosed' i], a[href*='?q=is:open' i], a[href*='?q=is:closed' i]",
          "[data-component='AnchoredOverlay'], [data-component='SelectPanel']"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/security\/advisories(?:\/|$)/i,
        selectors: [
          "#advisories .Subhead-description",
          "input[data-target='repository-advisories-filter.searchInput']",
          "#advisories span.Label[class*='Label--']"
        ]
      },
      {
        test: insightsRoute,
        selectors: [
          "[data-component='PageHeader.Description']",
          "[class*='ChartCardDescriptionText__']",
          "[class*='ChartCardTitleHeading__']",
          "svg :is(.highcharts-axis-title, .highcharts-axis-labels text, .highcharts-legend-item text)",
          ".highcharts-tooltip",
          ".community-checklist",
          "[class*='summaryBox__']",
          "[class*='conversationListHeading__']",
          "a.markdown-title + p.color-fg-muted",
          "p.info",
          "a[data-insights-navigation='true']:is([href$='/network/members'], [href$='/forks'])",
          "span[data-view-component='true']:has(> relative-time)",
          "table th",
          "[role='columnheader']",
          "[class*='ChartCard'] :is([class*='Subtitle'], [class*='Summary'], [class*='Count'])",
          "[data-component='ProgressBar.Item'][role='progressbar']",
          ".Box-row .position-absolute[data-component='Link']",
          ".Box-row > .col-12 > .mt-2",
          "a[href='#closed-issues'], a[href='#opened-issues'], a[href='#merged-pull-requests'], a[href='#opened-pull-requests']",
          "section:has(h3#unresolved-conversations) > p",
          ".graph-loading p",
          "#dependents .table-list-filters .states > a[href*='dependent_type=']"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/network\/updates\/?$/i,
        selectors: [".Box-header", ":is(p, div.color-fg-muted):has(> a[href*='dependabot'])"]
      },
      {
        test: /^\/[^/]+\/[^/]+\/activity\/?$/i,
        selectors: [
          "a[href*='/activity?sort=']",
          "span[data-testid='action-text']",
          "[data-testid='push-labels'] > [data-component='Label']"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/projects\/?$/i,
        selectors: [
          "aside[class*='Sidebar__'][aria-label]",
          "[data-component='FormControl'] input[data-component='input']",
          "[data-testid='open-projects-tab'], [data-testid='closed-projects-tab']",
          "ul.list-style-none:has(a[data-testid='open-projects-tab'])",
          "[data-component='Blankslate.Description']",
          "a[href*='/projects?'][href*='query=']",
          "a[href*='statusUpdateId='] > span.Label"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/(?:issues\/views|milestones)(?:\/|$)/i,
        selectors: [
          "[data-component='Blankslate']",
          "[data-testid='open-milestone-tab'], [data-testid='closed-milestone-tab']",
          "a[href$='/milestones/new'], a[href*='/issues/views/new']"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/labels\/?$/i,
        selectors: [
          "[class*='labelRowDescriptionItemDescription__']",
          "a:is([href$='/labels?archived=false'], [href$='/labels?archived=true'])"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/wiki(?:\/|$)/i,
        selectors: [
          "#wiki-wrapper .gh-header-meta a[href$='/_history']",
          "#wiki-clone-url"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/settings(?:\/|$)/i,
        selectors: [
          ":is(main, [role='main']) p",
          ".Box-row",
          ".Box-header",
          ".form-checkbox",
          ".Subhead-description",
          ".Subhead + p",
          ".blankslate-description",
          "[data-component='Blankslate.Description']",
          "[data-component='Blankslate.Action']",
          "[data-component='Flash']",
          ":is(main, [role='main']) :is(input[type='search'], [role='search'])",
          "[data-component='FormControl.Caption']",
          "[data-component='ActionList.Item'][role='menuitemradio']",
          "[data-component='ActionList.Description']",
          "[data-component='ToggleSwitch']",
          "[class*='ToggleSwitch-StatusLabel']",
          "[data-component='Label']"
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
        test: /^\/[^/]+\/[^/]+\/settings\/secrets\/(?:actions|agents|codespaces|dependabot)(?:\/|$)/i,
        selectors: [
          "a[data-component='Button']:is([href*='/settings/secrets/'], [href$='/settings/environments'])"
        ]
      },
      {
        test: /^\/notifications(?:\/|$)/i,
        selectors: [
          ".notifications-list",
          ".notifications-mark-all-form",
          ".notifications-v2",
          ".js-notifications-list",
          "[data-component='Pagination'], [aria-label='Pagination']",
          "[data-component='ActionList.Item'][role='menuitemradio']",
          "p:has(a[href*='com.github.android'])",
          notificationTip,
          notificationRange,
          ":is(p, small, [data-testid='notification-metadata']):has(> relative-time)"
        ]
      },
      {
        test: /^\/(?:explore|topics|trending|collections)(?:\/|$)/i,
        selectors: [
          "main .p-responsive.text-center > p",
          "main li:has(> relative-time)"
        ]
      },
      {
        test: /^\/search(?:\/|$)/i,
        selectors: [
          "[data-testid='desktop-filters'] [data-component='ActionList.Item']",
          "a[class*='stargazersLink__'][href$='/stargazers']",
          "a[class*='ctaLink__'][href='https://github.com/sponsors/explore']"
        ]
      },
      {
        test: /^\/marketplace(?:\/|$)/i,
        selectors: [
          "[data-component='Sidebar.Footer'] a[href='/marketplace/new']",
          "#marketplace-search-filter-input",
          "[class*='header-content__'] > p"
        ]
      },
      {
        test: /^\/orgs\/[^/]+(?:\/repositories|\/people)(?:\/|$)/i,
        selectors: ["#repos-list-filter-input"]
      },
      {
        test: /^\/open-source\/sponsors\/?$/i,
        selectors: [
          "section[class*='Hero-actions'] a[href^='https://github.com/sponsors/']",
          "[data-testid='river-stack-item'] a[href^='https://docs.github.com/en/billing/']"
        ]
      },
      {
        test: fileBrowseRoute,
        selectors: [
          "#repos-split-pane-content [data-testid='screen-reader-heading']",
          "[data-testid='directory-content'] thead th",
          "[data-testid='up-tree']",
          ":is(#repos-file-tree-sidebar, #repos-sticky-header) :is(input[role='combobox'], [data-component='PageLayout.DragHandle'], [data-testid='screen-reader-heading'], [data-component='SegmentedControl'])",
          repositoryFileEditControl,
          "[data-testid='blob-size'], [data-testid='checks-status-badge-button'], [data-testid='commit-note-title']",
          "[data-component='Stack'] div:has(> a[href*='/blob/']) > span.no-wrap"
        ]
      },
      {
        test: diffRoute,
        selectors: [
          legacyDiffControls,
          ".compare-show-header .Subhead-description",
          "input[data-target='diff-layout.fileTreePathFilter'], #diff-file-tree-filter input, #diff_file_tree [role='tree']",
          "segmented-control .SegmentedControl, span.State[title^='Status:']",
          ".js-expand-all-difflines-button, .js-expand-full-wrapper",
          "[role='grid'][aria-label^='Diff for:'], #comments .h4, [class*='commitFilesChangedContainer__'] > p"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/(?:releases|tags)(?:\/|$)/i,
        selectors: [
          "aside[aria-label='Releases and tags navigation'], nav[data-component='Sidebar.Main'][aria-label]",
          ".hidden-text-expander tool-tip[for^='toggle-commit-']",
          "clipboard-copy[aria-label^='Copy to clipboard digest for '], li.Box-row .color-fg-muted.text-right",
          ".Box-body div:has(> a[href*='/compare/'])"
        ]
      },
      {
        test: repositoryReleasePage,
        selectors: [
          releaseActionTrigger,
          releaseCompareDialog + " :is(.Overlay-title, .Overlay-footer a[href$='/tags'], [role='listbox'][aria-label])"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/wiki(?:\/|$)/i,
        selectors: ["#wiki-pages-box-heading", "#wiki-wrapper .gh-header-meta"]
      },
      {
        test: searchRoute,
        selectors: [
          ".search-results-page [data-component='PageLayout.DragHandle']",
          ".search-results-page :is([class*='inlineDisplay__'], [class*='signInContainer__'])",
          ".search-results-page [class*='headerContent__'] > :is(h3, p)",
          ".search-results-page [data-testid='desktop-filters'] [data-component='ActionList.TrailingVisual']",
          ".search-results-page [class*='container__']:has(> [class*='proTipLabel__'])"
        ]
      },
      {
        test: repositoryIssueList,
        selectors: [
          "[role='search'][class*='FilterField__']",
          "[data-component='Banner.Content'], [data-component='Banner.Title']",
          "li[class*='listItem__'][aria-label], li[class*='unreadBorder__'] span.sr-only",
          "a[data-component='Button'][href*='issues/new'], a[data-component='Button'][href^='/login?return_to='][href*='issues']"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/issues\/\d+(?:\/|$)/i,
        selectors: ["[data-testid='issue-header']", "[class*='signedOutBanner__']", "a[data-component='Button'][href*='issues/new']"]
      },
      {
        test: discussionListRoute,
        selectors: [".blankslate .blankslate-description", ".color-fg-muted:has(> a[href*='/discussions/categories/'])", "h2:has(> .sr-only)"]
      },
      {
        test: projectBoardRoute,
        selectors: [
          "[role='region']:is([aria-label='View filters'], [aria-label='Фильтры представления'])",
          ".board-view-column-card .sr-only",
          "[class*='trailingVisual__'] .sr-only"
        ]
      },
      {
        test: /^\/[^/]+\/[^/]+\/actions(?:\/|$)/i,
        selectors: [
          "[role='group'][aria-label='Workflow runs results']",
          "li[class*='ListItem__'][class*='listItem__'][aria-label]",
          ".js-updatable-content.js-socket-channel[role='region'][aria-label]"
        ]
      },
      {
        test: actionsRunListRoute,
        selectors: [actionsRefreshControl, actionsFilterPicker]
      },
      {
        test: /^\/explore\/?$/i,
        selectors: ["main .Box:has(.Box-title a[href='/trending/developers']) :is(.Box-header [aria-label], a[href='/trending/developers'])"]
      },
      {
        test: /^\/trending(?:\/|$)/i,
        selectors: ["main article span.d-inline-block.float-sm-right"]
      },
      {
        test: topicPage,
        selectors: ["main h2.h4.mb-2", "svg.octicon-people[aria-label]",
          topicRepositoryCard + " ul.color-fg-muted > li:has(> relative-time)",
          topicRepositoryCard + " :is(.starring-container, .BtnGroup) :is(summary, button[aria-haspopup])"]
      },
      {
        test: /^\/marketplace(?:\/|$)/i,
        selectors: [
          "aside[class*='sidebar__'][aria-label]",
          "nav[data-component='Sidebar.Main'][aria-label]",
          "[data-component='Sidebar.Item'] a[href^='/marketplace?']",
          "a[data-component='Link'] [data-component='ActionList.Item.Label']"
        ]
      },
      {
        test: /^\/sponsors\/explore\/?$/i,
        selectors: ["main .p-responsive.text-center > p", "#sponsors-featured-accounts-header", "#sponsors-featured-accounts-refresh-button"]
      },
      {
        test: /^\/open-source\/sponsors\/?$/i,
        selectors: ["main [class*='ButtonGroup'] a[href^='https://github.com/sponsors/']"]
      },
      {
        test: /^\/orgs\/[^/]+\/repositories\/?$/i,
        selectors: ["search[class*='FilterBar__'][aria-label]", "#repos-list-filter[aria-label]", "[data-component='SegmentedControl'][aria-label]"]
      },
      {
        test: /^\/features\/(?:copilot|codespaces)\/?$/i,
        selectors: [
          "main [class*='Hero-actions'] a, main summary > h4",
          "main a[class*='ActionMenu-button'], main button[class*='MinimalVideoPlayer-control']",
          "main a[class*='Primer_Brand__Button-module__Button']:is([href='/codespaces'], [href^='/enterprise/contact?'])"
        ]
      },
      {
        test: publicProfile,
        selectors: [
          profileCounter,
          ":is(.h-card, .user-profile-sticky-bar) .user-following-container :is(a.btn, button, input[type='submit'])",
          ".h-card .vcard-detail:has(> svg.octicon-rocket) > span:has(> relative-time)",
          "#user-profile-frame :is(#user-projects-list, .user-projects-list) .blankslate-heading",
          "#user-profile-frame :is(#package-results, .package-results) .container-lg > .text-center > p.color-fg-muted",
          "#user-profile-frame .package-grid .Box:has(a[href^='https://docs.github.com/packages/working-with-a-github-packages-registry/']) p.color-fg-muted",
          "#user-starred-repos :is(.blankslate > h3, .f6.color-fg-muted:has(> relative-time))",
          ":is(#user-repositories-list, #user-starred-repos) .starring-container :is(summary, button)",
          "[data-achievement-slug]",
          ".ContributionCalendar-label",
          ".d-flex:has(> [id^='contribution-graph-legend-level-']) > span",
          ":is(dialog, details-dialog, [role='dialog']) :is(p, input[placeholder], .color-fg-muted, [class*='remaining'])",
          `${profileTimeline} :is(h4, time, .Label, .color-fg-muted)`,
          ".js-yearly-contributions a[href^='#year-link-']",
          ".js-calendar-graph a[href^='https://docs.github.com/']",
          "a.js-year-link",
          ".org-repos .Box-footer a[href^='/orgs/']",
          ".org-repos a:is([href$='/stargazers'], [href$='/forks'], [href$='/issues'], [href$='/pulls'])",
          ".tmp-px-md-0 h4.f4",
          ".tmp-px-md-0 a.Link:is([href^='/sponsors/'], [href^='/orgs/'][href$='/people'], [href='https://docs.github.com'])"
        ]
      }
    ];

    function isBlacklistedElement(el, fresh = false) {
      if (!el) return true;
      if (!fresh && blacklistedElementCache.has(el)) return blacklistedElementCache.get(el);
      const result = (!!el.closest(DO_NOT_TRANSLATE_SELECTOR_QUERY) && !isCommentReactionTooltip(el) && !isLegacyDiffControl(el) &&
        !isGistRevisionHeading(el) && !isNotificationCleanupAction(el)) ||
        (repositoryCode.test(location.pathname) && (!!el.closest(repositoryTopicNames) ||
          (!!el.closest(codespaceIdentity) && !!el.closest(repositoryCodeMenu)))) ||
        (searchRoute.test(location.pathname) && !!el.closest(".search-title, .search-match, [class*='topicLabel__']")) ||
        (projectBoardRoute.test(location.pathname) && !!el.closest("[class*='SanitizedHtml'], [data-component='TabNav.Link'], [class*='IssueLabelToken__']")) ||
        (discussionListRoute.test(location.pathname) && !!el.closest("a[href*='/discussions/categories/'], a.markdown-title")) ||
        (/^\/notifications(?:\/|$)/i.test(location.pathname) &&
          !!el.closest(".notification-list-item-title, .notification-list-item-link :is(.text-bold, .markdown-title), [data-testid='notification-title']")) ||
        (isRepositoryIssueListPage() && !!el.closest("[data-component='SelectPanel'] [role='option'][data-id^='LA_'] [data-component='ActionList.Item.Label'], [data-component='SelectPanel'] [role='option']:is([data-id^='U_'], [data-id^='PVT_'], [data-id^='MI_'])")) ||
        (isRepositoryPullListPage() && !!el.closest(pullListContent)) ||
        (/^\/[^/]+\/[^/]+\/labels\/?$/i.test(location.pathname) &&
          !!el.closest("[class*='labelRowTitleLink__'], [class*='labelRowToken__'], [data-listview-item-title-container='true']")) ||
        (/^\/[^/]+\/[^/]+\/settings\/installations\/?$/i.test(location.pathname) &&
          !!el.closest(".Box-row :is(h3, h4, strong, a[href^='/apps/'], .color-fg-muted a[href])")) ||
        (actionsRunListRoute.test(location.pathname) && !!el.closest(actionsFilterIdentity)) ||
        (actionsRoute.test(location.pathname) && !!el.closest(actionsRunDescription + " > :is(strong, a[href])")) ||
        (isActionsMetricsPage() &&
          !!el.closest("tbody :is(th, td:first-child), [role='row'] > :is([role='rowheader'], [role='cell']:first-child)"));
      blacklistedElementCache.set(el, result);
      return result;
    }

    function isNotificationCleanupTip(el) {
      if (!/^\/notifications(?:\/|$)/i.test(location.pathname)) return false;
      const filter = el.closest(notificationTip)?.querySelector(notificationReadFilter);
      return filter?.origin === location.origin && filter.pathname === "/notifications" &&
        norm(filter.textContent) === "is:read" && new URLSearchParams(filter.search).get("query") === "is:read";
    }

    function isNotificationCleanupAction(el) {
      return el.matches("kbd, code") && /^(?:Done|Готово)$/.test(norm(el.textContent)) &&
        !el.matches("[data-no-translate], [translate='no' i]") && !el.parentElement?.closest(DO_NOT_TRANSLATE_SELECTOR_QUERY) &&
        isNotificationCleanupTip(el);
    }

    function getActiveStrictUiSelectors() {
      const path = String(location?.pathname || "/");
      if (path === strictUiSelectorCachePath && strictUiSelectorCache) return strictUiSelectorCache;
      const out = new Set(STRICT_UI_BASE_SELECTORS);
      if (location.hostname === "gist.github.com") {
        out.add(".gist-banner .lead, .Header-link[href^='https://github.com'], .gist-content .render-notice, .gist-content .file-header a[href*='/raw/'], .gist-content h2.gh-header-title, .pagehead-actions a[aria-label], ul.flex-order-2 a.Link--muted, div.note.m-0:has(relative-time), div.color-fg-muted.f6:has(relative-time), segmented-control .SegmentedControl, " + legacyDiffControls);
      }
      for (const group of STRICT_UI_ROUTE_SELECTORS) {
        if (group.test.test(path)) {
          for (const selector of group.selectors) out.add(selector);
        }
      }
      strictUiSelectorCachePath = path;
      strictUiSelectorCache = Array.from(out).join(",");
      return strictUiSelectorCache;
    }

    function findDashboardPanel(key, links, matchesLink, matchesPanel) {
      if (dashboardPanelCache.has(key)) return dashboardPanelCache.get(key);
      for (const link of document.querySelectorAll(links)) {
        if (!matchesLink(link) || link.closest(`${globalNavigation}, nav, .markdown-body`)) continue;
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
      if (!link?.matches(changelogLinks) || link.protocol !== "https:" || link.port || link.username || link.password ||
          !["github.blog", "blog.github.com"].includes(link.hostname)) return null;
      if (/^\/changelog\/?$/.test(link.pathname)) return "index";
      return link.pathname.startsWith("/changelog/") ? "official" : null;
    }

    function isDashboardChangelog(el) {
      return isDashboardPage() && !!getDashboardChangelogPanel()?.contains(el);
    }

    function getDashboardChangelogPanel() {
      if (dashboardPanelCache.has("changelog")) return dashboardPanelCache.get("changelog");
      const articleLinks = Array.from(document.querySelectorAll(changelogLinks)).filter((link) =>
        changelogLinkKind(link) === "official" && !link.closest(commentContent));
      const hasHeading = (panel) => Array.from(panel.querySelectorAll(dashboardHeading + ", div, span")).some((heading) =>
        !heading.closest("a, " + commentContent) && dashboardChangelogHeading.test(norm(heading.textContent)));
      const hasIndex = (panel) => Array.from(panel.querySelectorAll(changelogLinks)).some((link) =>
        !link.closest(commentContent) && changelogLinkKind(link) === "index");

      let result = articleLinks.map((link) => link.closest(".dashboard-changelog")).find((panel) =>
        panel && (hasHeading(panel) || hasIndex(panel))) || null;
      for (const link of articleLinks) {
        if (result) break;
        for (let panel = link.parentElement; panel && !panel.matches(dashboardContentBoundary); panel = panel.parentElement) {
          if (panel.closest(dashboardFeedCard)) break;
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
      const panel = findDashboardPanel(kind, dashboardOverviewLinks,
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
      if (!trigger?.matches(reactionControl) || trigger.closest(commentContent)) return false;
      const path = location.pathname;
      return conversationRoute.test(path) || repositoryReleasePage.test(path) ||
        (isDashboardPage() && !!trigger.closest(dashboardCard));
    }

    function isRepositoryFileEditTrigger(trigger) {
      return fileBrowseRoute.test(location.pathname) && !!trigger?.matches(repositoryFileEditControl) &&
        !trigger.closest(commentContent);
    }

    function isStarListControl(trigger) {
      if (!trigger?.matches(starListTrigger) || trigger.closest(commentContent)) return false;
      const path = location.pathname;
      if (publicProfile.test(path)) return !!trigger.closest("#user-repositories-list, #user-starred-repos");
      if (topicPage.test(path)) return !!trigger.closest(topicRepositoryCard) && !!trigger.closest(".starring-container, .BtnGroup");
      return repositoryCode.test(path) && !!trigger.closest(repositoryActions) &&
        (trigger.matches("[data-testid='star-dropdown-button']") || !!trigger.closest(".starring-container"));
    }

    function isDashboardFeedOptionsTrigger(trigger) {
      return isDashboardPage() && !!trigger?.matches(dashboardFeedOptionsControl) &&
        !!trigger.closest(dashboardCard) && !trigger.closest(commentContent);
    }

    function isWorkListViewTrigger(trigger) {
      const path = location.pathname;
      return (workListViewRoute.test(path) || repositoryPullListPersonalView.test(path)) &&
        !!trigger?.matches(workListViewControl + ", ul[aria-describedby]:has(" + workListSidebarToggle + ")");
    }

    function isQuickControlTrigger(trigger) {
      return !!trigger?.matches(quickControlTrigger) && (isCommentReactionControl(trigger) ||
        (!isBlacklistedElement(trigger) && (isDashboardWorkControl(trigger) || isDashboardFeedOptionsTrigger(trigger) ||
          isStarListControl(trigger) || isWorkListViewTrigger(trigger) || isRepositoryFileEditTrigger(trigger) ||
          isRepositoryCodespacesControl(trigger) || isReleaseActionTrigger(trigger) || !!trigger.closest(globalNavigation) ||
          (repositoryCode.test(location.pathname) && !!trigger.closest(repositoryActions)))));
    }

    function isReleaseActionTrigger(trigger) {
      return repositoryReleasePage.test(location.pathname) && !!trigger?.matches(releaseActionTrigger);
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
      if (tooltip.matches(primerTooltip)) return hasTooltipTrigger(tooltip, isQuickControlTrigger);
      return hasTooltipTrigger(tooltip, (trigger) =>
        isWorkListViewTrigger(trigger) || isCommentReactionControl(trigger) || isRepositoryFileEditTrigger(trigger) || isStarListControl(trigger));
    }

    function isWorkListViewControl(el) {
      const tooltip = el.closest(anchoredTooltip);
      return isWorkListViewTrigger(el.closest(workListViewControl)) || (!!tooltip && hasTooltipTrigger(tooltip, isWorkListViewTrigger));
    }

    function isDashboardFeedOptions(el) {
      const tooltip = el.closest(primerTooltip);
      return isDashboardFeedOptionsTrigger(el) || (!!tooltip && hasTooltipTrigger(tooltip, isDashboardFeedOptionsTrigger));
    }

    function isRepositoryReleaseAction(el) {
      if (!repositoryReleasePage.test(location.pathname)) return false;
      if (isReleaseActionTrigger(el)) return true;
      const tooltip = el.closest(primerTooltip);
      return !!tooltip && hasTooltipTrigger(tooltip, isReleaseActionTrigger);
    }

    function isReleaseAssetSize(el) {
      return repositoryReleasePage.test(location.pathname) && el.matches(releaseAssetSize);
    }

    function isCommentReactionTooltip(el) {
      const tooltip = el.closest(anchoredTooltip);
      return !!tooltip && !el.closest(commentContent) && hasTooltipTrigger(tooltip, isCommentReactionControl);
    }

    function commentReactionTooltips(el) {
      const path = location.pathname;
      if ((!conversationRoute.test(path) && !repositoryReleasePage.test(path) && !isDashboardPage()) || el.closest(commentContent)) return [];
      return Array.from(el.querySelectorAll(anchoredTooltip)).filter(isCommentReactionTooltip);
    }

    function isGistRevisionHeading(el) {
      return location.hostname === "gist.github.com" && /\/revisions\/?$/.test(location.pathname) &&
        el.matches(".gist-content h2.gh-header-title");
    }

    function includesLegacyDiff() {
      return diffRoute.test(location.pathname) || location.hostname === "gist.github.com";
    }

    function isLegacyDiffControl(el) {
      return includesLegacyDiff() && !!el.closest(legacyDiffControls) && !el.closest(commentContent);
    }

    function legacyDiffUiWithin(el) {
      if (!includesLegacyDiff() || el.closest(commentContent)) return [];
      return Array.from(el.querySelectorAll(legacyDiffControls)).filter(isLegacyDiffControl);
    }

    function isAllowedUiContext(el) {
      if (!el?.closest) return false;
      if (getSettings().strictUiOnlyMode === false) return true;
      if (allowedUiContextCache.has(el)) return allowedUiContextCache.get(el);
      const result = !!el.closest(getActiveStrictUiSelectors()) || isAnchoredQuickControlTooltip(el) ||
        isDashboardChangelog(el) || isDashboardWorkList(el, "issues") || isDashboardWorkList(el, "pulls") ||
        !!dashboardReleaseCount(el) || isDashboardReleaseReadMore(el) || isDashboardFeedFilter(el) || isDashboardPopularTitle(el);
      allowedUiContextCache.set(el, result);
      return result;
    }

    function repositoryStatContainer(el) {
      if (isRepositoryIssueListPage()) return el?.closest?.(issueResultsCount) || null;
      if (pulseRoute.test(location.pathname)) return el?.closest?.(pulseCounters) || null;
      if (repositoryCode.test(location.pathname)) return el?.closest?.(repositoryCounterSelector) || null;
      return publicProfile.test(location.pathname) ? el?.closest?.(profileCounter) : null;
    }

    function repositoryStatCount(raw, el, node) {
      if (isRepositoryIssueListPage() && /^results?$/i.test(norm(raw))) {
        return norm(el.closest(issueResultsCount)?.textContent).match(/^[\d,.]+/)?.[0] || null;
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
      if (el.closest(repositoryHovercardUi) || dashboardReleaseCount(el) || isDashboardPopularTitle(el) || isDashboardReleaseReadMore(el) ||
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
      return !!el.querySelector(getActiveStrictUiSelectors()) ||
        Array.from(el.querySelectorAll(anchoredTooltip)).some(isAnchoredQuickControlTooltip) ||
        (isDashboardPage() && (
          el.contains(getDashboardChangelogPanel()) ||
          Array.from(el.querySelectorAll(dashboardFeedFilter)).some(isDashboardFeedFilter) ||
          Array.from(el.querySelectorAll("svg.octicon-flame")).some(isDashboardPopularTitle) ||
          Array.from(el.querySelectorAll(dashboardItemLinks)).some((link) => dashboardItemKind(link) === "releases")
        ));
    }

    function actionsRunUiPart(el) {
      if (!actionsRoute.test(location.pathname)) return null;
      if (el.matches(actionsRunDetail)) return "description";
      if (el.closest(actionsRunDuration)) return "duration";
      if (el.closest(actionsRunActionTooltip) || el.matches(actionsRunAction)) return "action";
      if (el.closest(actionsSidebarLink)) return "sidebar";
      return null;
    }

    function isActionsMetricsPage() {
      return actionsMetricsRoute.test(location.pathname);
    }

    function getActionsRunFilterScope(el) {
      if (!actionsRunListRoute.test(location.pathname)) return null;
      if (el.closest(actionsRefreshControl)) return "refresh";
      return el.closest(actionsFilterPicker) ? "picker" : null;
    }

    function isRepositoryIssueListPage() {
      return repositoryIssueList.test(location.pathname);
    }

    function isRepositoryPullListPage() {
      return repositoryPullList.test(location.pathname);
    }

    function isRepositoryCodespacesControl(trigger) {
      if (!repositoryCode.test(location.pathname) || !trigger?.matches(":is(button, [role='button']):is([aria-haspopup='menu'], [aria-haspopup='true'], :has(svg.octicon-kebab-horizontal, svg.octicon-ellipsis))")) return false;
      const panel = trigger.closest("[role='tabpanel']");
      return !!panel?.closest(repositoryCodeMenu) && !!panel.querySelector(repositoryCodespacesContent);
    }

    function isRepositoryDetailsUi(el) {
      return repositoryCode.test(location.pathname) && !!el.closest(repositoryDetailsTrigger + ", " + repositoryDetailsControls);
    }

    function isRepositoryCodeMenu(el) {
      if (!repositoryCode.test(location.pathname)) return false;
      if (el.closest(repositoryCodeMenu)) return true;
      const tooltip = el.closest(primerTooltip);
      if (tooltip) return hasTooltipTrigger(tooltip, isRepositoryCodespacesControl);
      const menu = el.closest("[role='menu'][aria-labelledby]");
      if (!menu) return false;
      // Primer labels an icon menu with either the anchor or its tooltip.
      return norm(menu.getAttribute("aria-labelledby")).split(" ").some((id) => {
        const label = document.getElementById(id);
        return isRepositoryCodespacesControl(label) ||
          (!!label?.matches(primerTooltip) && hasTooltipTrigger(label, isRepositoryCodespacesControl));
      });
    }

    function isRecentPushBanner(el) {
      return repositoryCode.test(location.pathname) && !!el.closest(recentPushBanner);
    }

    function isLatestCommitIdentity(el) {
      return repositoryCode.test(location.pathname) && !!el?.closest(latestCommitIdentity);
    }

    function getRepositoryCommitSummary(el) {
      if (!repositoryCode.test(location.pathname)) return null;
      const summary = el?.closest?.(latestCommitSummary + ", " + fileCommitSummary);
      return summary && !summary.parentElement?.closest(DO_NOT_TRANSLATE_SELECTOR_QUERY) ? summary : null;
    }

    function isCommitHovercardAttribution(el) {
      return !!el?.matches(commitHovercardAttribution);
    }

    function isDashboardPage() {
      return dashboardRoute.test(location.pathname);
    }

    return { clearContextCaches, isBlacklistedElement, isAllowedUiContext, hasAllowedDescendant, isRepositoryIdentityText, isRepositoryCardUserContentContext, canTranslateOutsideUi, repositoryStatContainer, repositoryStatCount, actionsRunUiPart, isActionsMetricsPage, getActionsRunFilterScope, isRepositoryIssueListPage, isRepositoryPullListPage, isWorkListViewControl, isNotificationCleanupTip, isDashboardPage, isDashboardChangelog, dashboardChangelogEntry, dashboardReleaseCount, isDashboardFeedFilter, isDashboardPopularTitle, isDashboardFeedOptions, isDashboardWorkList, commentReactionTooltips, legacyDiffUiWithin, isRepositoryCodeMenu, isRepositoryDetailsUi, isRepositoryAgentsTab, isRecentPushBanner, isLatestCommitIdentity, getRepositoryCommitSummary, isCommitHovercardAttribution, isRepositoryReleaseAction, isReleaseAssetSize };
  }

  const content = root.OctoRUContent ||= {};
  Object.assign(content, { createUiProtection });
})(globalThis);
