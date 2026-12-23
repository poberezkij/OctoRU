#!/usr/bin/env node
"use strict";

const paths = require("./lib/dictionary-paths");

const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const assert = require("node:assert/strict");
const { routes, findProtectedRoute, createProtectionFixture } = require("../tests/e2e/content-protection.cjs");
const { testBackgroundAudit } = require("../tests/e2e/background-audit.cjs");
const { repositoryBrowseFixtureForPath, testRepositoryBrowse } = require("../tests/e2e/repository-browse.cjs");
const { repositoryToolsFixtureForPath, repositoryToolsRoutes } = require("../tests/e2e/repository-tools.cjs");
const { testPublicSurfaces } = require("../tests/e2e/public-surfaces.cjs");
const { testRepositoryCodePopover } = require("../tests/e2e/repository-code-popover.cjs");
const { testRepositoryActionTooltips } = require("../tests/e2e/repo-action-tooltips.cjs");
const { testGlobalQuickControls } = require("../tests/e2e/global-quick-controls.cjs");
const { repoSidebarFixtureForPath, testRepoSidebarControls } = require("../tests/e2e/repo-sidebar-controls.cjs");
const { testWatchStarControls } = require("../tests/e2e/watch-star-controls.cjs");
const { testRepositorySettingsPermissions } = require("../tests/e2e/repository-settings-permissions.cjs");
const { testRepositorySettingsDetails } = require("../tests/e2e/repository-settings-details.cjs");
const { testRepositorySettingsModeration } = require("../tests/e2e/repository-settings-moderation.cjs");
const { testRepositoryCopilotReview } = require("../tests/e2e/repository-copilot-review.cjs");
const { testRepositoryCopilotSettings } = require("../tests/e2e/repository-copilot-settings.cjs");
const { testRepositoryActionsSettings } = require("../tests/e2e/repository-actions-settings.cjs");
const { testRepositoryActionsRunList } = require("../tests/e2e/actions-run-list.cjs");
const { testRepositorySettingsPlanningPages } = require("../tests/e2e/repository-settings-planning-pages.cjs");
const { testRepositoryAdvancedSecurity } = require("../tests/e2e/repository-advanced-security.cjs");
const { testRepositorySecretsSettings } = require("../tests/e2e/repository-secrets-settings.cjs");
const { testRepositoryDependencyGraph } = require("../tests/e2e/repository-dependency-graph.cjs");
const { testRepositoryNetworkAndForks } = require("../tests/e2e/repository-forks.cjs");
const { testRepositoryActionsMetrics } = require("../tests/e2e/repository-actions-metrics.cjs");
const { testActionsFilters } = require("../tests/e2e/actions-filters.cjs");
const { testRepositoryInsights } = require("../tests/e2e/repository-insights.cjs");
const { testRepositorySecuritySurfaces } = require("../tests/e2e/repository-security-surfaces.cjs");
const { testRepositoryIssueViews } = require("../tests/e2e/repository-issue-views.cjs");
const { testRepositoryIssuesList } = require("../tests/e2e/repository-issues-list.cjs");
const { testRepositoryPullsList } = require("../tests/e2e/repository-pulls-list.cjs");
const { testProfileActivity } = require("../tests/e2e/profile-activity.cjs");
const { testReleaseAndAchievements } = require("../tests/e2e/release-achievements.cjs");
const { testNotificationsInbox } = require("../tests/e2e/notifications-inbox.cjs");
const { testRepositorySurfaceAudit } = require("../tests/e2e/repository-surface-audit.cjs");
const { testDiscoverySurfaceAudit } = require("../tests/e2e/discovery-surface-audit.cjs");
const { testInterfaceAuditSurfaces } = require("../tests/e2e/interface-audit.cjs");
const { testDashboardLocale } = require("../tests/e2e/dashboard-locale.cjs");
const { testDashboardFeedFilters } = require("../tests/e2e/dashboard-feed-filters.cjs");
const { discoveryFixtureForPath, testDiscoveryUi } = require("../tests/e2e/discovery-ui.cjs");

const rootDir = path.resolve(__dirname, "..");
const extensionPath = path.resolve(process.env.OCTORU_EXTENSION_DIR || rootDir);
const baseUrl = "https://github.com";

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

function loadTranslations() {
  const scriptPath = path.resolve(extensionPath, paths.bootstrap);
  const source = fs.readFileSync(scriptPath, "utf8");
  const context = { window: {} };
  vm.runInNewContext(source, context, { filename: scriptPath });
  const bundledPath = path.resolve(extensionPath, paths.dictionary);
  const bundled = JSON.parse(fs.readFileSync(bundledPath, "utf8"));
  return {
    ...(context.window.GHRU_DEFAULT_TRANSLATIONS || {}),
    ...bundled
  };
}

function repoFixtureHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>OctoRU repo smoke</title>
</head>
<body>
  <header>
    <nav aria-label="Global">
      <a id="sign-in" href="/login">Sign in</a>
      <a id="pull-requests" href="/pulls">Pull requests</a>
      <a id="issues" href="/issues">Issues</a>
      <form>
        <input id="search" type="text" placeholder="Search GitHub" aria-label="Search GitHub">
      </form>
      <button id="save" title="Save">Save</button>
    </nav>
  </header>
  <main>
    <div class="UnderlineNav" role="navigation" aria-label="Repository">
      <a id="code-tab" href="/poberezkij/OctoRU">Code</a>
      <a id="actions-tab" href="/poberezkij/OctoRU/actions">Actions</a>
      <a id="security-quality-tab" data-tab-item="security-and-quality" href="/poberezkij/OctoRU/security"><span data-content="Security and quality">Security and quality</span></a>
    </div>
    <div>
      <a id="repo-branches" data-component="Button" href="/poberezkij/OctoRU/branches">
        <span data-component="buttonContent"><span data-component="text"><span><strong>9 </strong>Branches</span></span></span>
      </a>
      <a id="repo-tags" data-component="Button" href="/poberezkij/OctoRU/tags">
        <span data-component="buttonContent"><span data-component="text"><span><strong>11 </strong>Tags</span></span></span>
      </a>
    </div>
    <div>
      <a id="repo-commits" data-component="LinkButton" href="/poberezkij/OctoRU/commits/main/">
        <span data-component="buttonContent"><span data-component="text"><span>21 Commits</span></span></span>
      </a>
      <span id="repo-commits-tooltip" data-component="Tooltip" role="tooltip">21 Commits</span>
    </div>
    <div class="insightStats__fixture">
      <div class="insightItem__fixture"><span id="repo-stars" class="socialStat__fixture"><strong>2</strong> stars</span></div>
      <div class="insightItem__fixture"><span id="repo-watchers" class="socialStat__fixture"><strong>11</strong> watching</span></div>
      <div class="insightItem__fixture">
        <a id="repo-forks" data-component="Link" href="/poberezkij/OctoRU/forks"><span><strong>1.2k</strong></span><span> forks</span></a>
      </div>
    </div>
    <div data-testid="latest-commit">
      <h3 data-testid="latest-commit-html"><a id="authored-commit-message" href="/poberezkij/OctoRU/commit/6f9181c">Pending</a></h3>
      <button type="button" data-component="IconButton" data-testid="checks-status-badge-icon" aria-labelledby="commit-status-tooltip"><svg class="octicon octicon-dot-fill"></svg></button>
      <span id="commit-status-tooltip" data-component="Tooltip" popover="auto">pending</span>
    </div>
    <span id="unrelated-tooltip" role="tooltip">pending</span>
    <button id="ref-picker-repos-header-ref-selector">
      <span class="ref-selector-button-text-container">Save</span>
    </button>
    <template id="ref-picker-fixture">
      <div role="dialog" aria-label="Select a branch">
        <div aria-labelledby="ref-picker-repos-header-ref-selector">
          <h2>Switch branches/tags</h2>
          <input aria-label="Filter branches" placeholder="Find or create a branch..." type="text" value="Save">
          <ul role="menu">
            <li role="menuitemradio">
              <span class="HighlightedText__fixture">Save</span>
              <span id="ref-default">default</span>
            </li>
            <li role="menuitemradio">
              <span class="HighlightedText__fixture"><mark>fix</mark>/save-button</span>
            </li>
          </ul>
          <a href="/poberezkij/OctoRU/branches">
            <div class="ViewAllRefsActionText__fixture">View all <!-- -->branches</div>
          </a>
        </div>
      </div>
    </template>

    <a id="go-to-file" data-hotkey="t" href="/poberezkij/OctoRU/find/main">Go to file</a>
    <div class="sidebarSection__fixture">
      <div><a id="sidebar-readme" data-component="Link" data-muted="true" href="#readme-ov-file"><span>Readme</span></a></div>
      <div><a id="sidebar-license" data-component="Link" data-muted="true" href="#License-1-ov-file"><span>License</span></a></div>
      <div><a id="sidebar-contributing" data-component="Link" data-muted="true" href="#contributing-ov-file"><span>Contributing</span></a></div>
      <div><a id="sidebar-security" data-component="Link" data-muted="true" href="#security-ov-file"><span>Security policy</span></a></div>
      <div class="insightLinks__fixture">
        <div><a id="sidebar-activity" data-component="Link" data-muted="true" href="/poberezkij/OctoRU/activity"><span>Activity</span></a></div>
      </div>
      <div>
        <p id="no-packages">No packages published</p>
        <p><a id="publish-package" href="https://docs.github.com/en/packages/learn-github-packages/publishing-a-package">Publish your first package</a></p>
      </div>
      <a id="package-name" href="/users/poberezkij/packages/container/package/Contributing">Contributing</a>
    </div>
    <div class="react-directory-filename-cell">
      <a id="readme-filename" href="/poberezkij/OctoRU/blob/main/Readme">Readme</a>
      <a id="license-filename" href="/poberezkij/OctoRU/blob/main/LICENSE">LICENSE</a>
    </div>
    <nav aria-label="Repository files">
      <a id="readme-tab" href="#">README</a>
      <a id="license-tab" href="#">License</a>
    </nav>
    <article id="readme" class="markdown-body">
      <h1>Sign in</h1>
      <p>Save Pull requests Issues Code</p>
      <code>Save</code>
      <p>21 commits · 2 stars</p>
    </article>

    <div id="comment" class="timeline-comment">
      <p>Sign in Save Issues</p>
    </div>

    <pre id="code-block"><code>Sign in Save Issues</code></pre>
  </main>
</body>
</html>`;
}

function issuesFixtureHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>OctoRU issues smoke</title>
</head>
<body>
  <header>
    <nav aria-label="Global">
      <a id="pull-requests" href="/pulls">Pull requests</a>
      <a id="issues" href="/issues">Issues</a>
      <a id="notifications" href="/notifications">Notifications</a>
    </nav>
  </header>
  <main>
    <h1 id="issues-heading">Issues</h1>
    <div class="table-list-header">
      <button id="open-filter">Open</button>
      <button id="closed-filter">Closed</button>
      <button id="label-filter">Label</button>
      <button id="milestone-filter">Milestone</button>
    </div>
    <a id="new-issue" data-component="Button" type="button" href="/login?return_to=https://github.com/poberezkij/OctoRU/issues">
      <span data-component="buttonContent"><span data-component="text">New issue</span></span>
    </a>
    <a id="new-issue-signed-in" data-component="Button" type="button" href="/poberezkij/OctoRU/issues/new/choose">
      <span data-component="buttonContent"><span data-component="text">New issue</span></span>
    </a>
    <article class="markdown-body">
      <a id="authored-new-issue" data-component="Button" href="/poberezkij/OctoRU/issues/new">New issue</a>
    </article>
    <p id="empty-hint" role="status">Try adjusting your search filters.</p>
    <p id="contribution-date" role="status">1 contribution on February 13th</p>
    <p id="big-file-warning" role="alert">Yowza, that's a big file. Try again with a file smaller than 25MB</p>
    <p id="image-size-warning" role="alert">Images should be at least 320×320px (640×640px for best display)</p>
    <p id="picture-size-warning" role="alert">Please upload a picture smaller than 10,000x10,000</p>
    <a id="issue-title" class="js-issue-title" href="/poberezkij/OctoRU/issues/1">Sign in Save Issues</a>
  </main>
</body>
</html>`;
}

function settingsFixtureHtml() {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>OctoRU settings smoke</title>
</head>
<body>
  <header>
    <nav aria-label="Global">
      <a id="profile-link" href="/settings/profile">Profile</a>
      <a id="sign-out" href="/logout">Sign out</a>
    </nav>
  </header>
  <main class="settings-main">
    <nav class="menu" aria-label="Settings">
      <a id="settings-menu" href="/settings/profile">Settings</a>
      <a id="security-menu" href="/settings/security">Security</a>
      <a id="appearance-menu" href="/settings/appearance">Appearance</a>
    </nav>
    <section class="settings-content">
      <h1 id="settings-heading">Settings</h1>
      <label for="profile-name">Name</label>
      <input id="profile-name" type="text" placeholder="Name" aria-label="Name">
      <button id="save-settings" title="Save">Save</button>
      <p id="template-gmt" role="status">(GMT+3:00) Moscow</p>
      <p id="template-price" role="status">($0.3 USD per request)</p>
      <p id="template-owner" role="status">poberezkij, Owner (AdminUser)</p>
      <p id="template-starred" role="status">123 users starred this repository</p>
      <p id="template-updated" role="status">(Updated 5/2026)</p>
      <textarea id="bio" placeholder="Save">Sign in Save Issues</textarea>
    </section>
  </main>
</body>
</html>`;
}

function fixtureForPath(pathname) {
  const sidebarFixture = repoSidebarFixtureForPath(pathname);
  if (sidebarFixture) return sidebarFixture;
  const repositoryBrowseFixture = repositoryBrowseFixtureForPath(pathname);
  if (repositoryBrowseFixture) return repositoryBrowseFixture;
  const discoveryFixture = discoveryFixtureForPath(pathname);
  if (discoveryFixture) return discoveryFixture;
  const repositoryToolsFixture = repositoryToolsFixtureForPath(pathname);
  if (repositoryToolsFixture) return repositoryToolsFixture;
  const protectedRoute = findProtectedRoute(pathname);
  if (protectedRoute) return createProtectionFixture(protectedRoute);
  if (pathname === "/settings/personal-access-tokens/new") {
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Repository access</title></head>
<body><main><form>
  <p id="access-description">This applies to all current and future repositories you own. Also includes public repositories (read-only).</p>
  <p id="owner-repositories">This applies to all current and future repositories you own.</p>
  <p id="public-repositories">Also includes public repositories (read-only).</p>
</form></main></body></html>`;
  }
  if (pathname === "/poberezkij/OctoRU/issues") return issuesFixtureHtml();
  if (pathname === "/settings/profile") return settingsFixtureHtml();
  return repoFixtureHtml();
}

function requireTranslation(translations, key) {
  const value = translations[key];
  if (typeof value !== "string" || !value.trim()) {
    fail(`Missing translation for ${JSON.stringify(key)}`);
  }
  return value;
}

function normalizeText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

async function collectPageState(page) {
  return page.evaluate(() => {
    const text = (selector) => document.querySelector(selector)?.textContent?.replace(/\s+/g, " ").trim();
    const attr = (selector, name) => document.querySelector(selector)?.getAttribute(name);
    return {
      signIn: text("#sign-in"),
      pullRequests: text("#pull-requests"),
      issues: text("#issues"),
      notifications: text("#notifications"),
      saveText: text("#save"),
      saveTitle: attr("#save", "title"),
      searchPlaceholder: attr("#search", "placeholder"),
      searchAria: attr("#search", "aria-label"),
      codeTab: text("#code-tab"),
      actionsTab: text("#actions-tab"),
      readme: text("#readme"),
      comment: text("#comment"),
      codeBlock: text("#code-block"),
      issuesHeading: text("#issues-heading"),
      openFilter: text("#open-filter"),
      closedFilter: text("#closed-filter"),
      labelFilter: text("#label-filter"),
      milestoneFilter: text("#milestone-filter"),
      newIssue: text("#new-issue"),
      emptyHint: text("#empty-hint"),
      contributionDate: text("#contribution-date"),
      bigFileWarning: text("#big-file-warning"),
      imageSizeWarning: text("#image-size-warning"),
      pictureSizeWarning: text("#picture-size-warning"),
      issueTitle: text("#issue-title"),
      profileLink: text("#profile-link"),
      signOut: text("#sign-out"),
      settingsMenu: text("#settings-menu"),
      securityMenu: text("#security-menu"),
      appearanceMenu: text("#appearance-menu"),
      settingsHeading: text("#settings-heading"),
      profileNameLabel: text("label[for='profile-name']"),
      profileNamePlaceholder: attr("#profile-name", "placeholder"),
      profileNameAria: attr("#profile-name", "aria-label"),
      saveSettingsText: text("#save-settings"),
      saveSettingsTitle: attr("#save-settings", "title"),
      templateGmt: text("#template-gmt"),
      templatePrice: text("#template-price"),
      templateOwner: text("#template-owner"),
      templateStarred: text("#template-starred"),
      templateUpdated: text("#template-updated"),
      bioText: document.querySelector("#bio")?.value,
      bioPlaceholder: attr("#bio", "placeholder")
    };
  });
}

async function expectTranslated(page, selector, expected, attribute) {
  await page.waitForFunction(
    ({ selector, expected, attribute }) => {
      const node = document.querySelector(selector);
      return (attribute ? node?.getAttribute(attribute) : node?.textContent?.trim()) === expected;
    },
    { selector, expected, attribute },
    { timeout: 10000 }
  ).catch(async (error) => {
    const node = page.locator(selector).first();
    const actual = await (attribute ? node.getAttribute(attribute, { timeout: 1000 }) : node.textContent({ timeout: 1000 })).catch(() => null);
    throw new Error(`[${page.url()}] ${selector}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`, { cause: error });
  });
}

function assertPairs(label, actual, checks) {
  for (const [field, got, want] of checks) {
    if (normalizeText(got) !== normalizeText(want)) {
      fail(`${label} ${field}: expected ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
    }
  }
}

async function runSmoke() {
  let playwright;
  try {
    playwright = require("playwright");
  } catch (e) {
    console.log("SKIP: playwright not installed. Install devDependency 'playwright' for extension e2e smoke.");
    return;
  }

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "octoru-extension-smoke-"));
  let context;
  try {
    const headless = process.env.OCTORU_HEADLESS === "1";
    context = await playwright.chromium.launchPersistentContext(userDataDir, {
      headless,
      ...(headless ? { channel: "chromium" } : {}),
      args: [
        `--disable-extensions-except=${extensionPath}`,
        `--load-extension=${extensionPath}`
      ]
    });

    const translations = loadTranslations();
    const t = (key) => requireTranslation(translations, key);

    const page = await context.newPage();
    await page.route(`${baseUrl}/**`, (route) => {
      const url = new URL(route.request().url());
      return route.fulfill({
      status: 200,
      contentType: "text/html; charset=utf-8",
      body: fixtureForPath(url.pathname)
      });
    });

    await page.goto(`${baseUrl}/poberezkij/OctoRU`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await expectTranslated(page, "#sign-in", t("Sign in"));
    let actual = await collectPageState(page);
    assertPairs("repo", actual, [
      ["header Sign in", actual.signIn, t("Sign in")],
      ["header Pull requests", actual.pullRequests, t("Pull requests")],
      ["header Issues", actual.issues, t("Issues")],
      ["button text", actual.saveText, t("Save")],
      ["button title", actual.saveTitle, t("Save")],
      ["search placeholder", actual.searchPlaceholder, t("Search GitHub")],
      ["search aria-label", actual.searchAria, t("Search GitHub")],
      ["repo Code tab", actual.codeTab, t("Code")],
      ["repo Actions tab", actual.actionsTab, t("Actions")],
      ["README markdown body", actual.readme, "Sign in Save Pull requests Issues Code Save 21 commits · 2 stars"],
      ["timeline comment", actual.comment, "Sign in Save Issues"],
      ["code block", actual.codeBlock, "Sign in Save Issues"]
    ]);
    await expectTranslated(page, "#repo-commits", "21 коммит");
    await expectTranslated(page, "#repo-commits-tooltip", "21 коммит");
    await expectTranslated(page, "#commit-status-tooltip", "Ожидается");
    await page.locator("#commit-status-tooltip").evaluate((tooltip) => { tooltip.textContent = "success"; });
    await expectTranslated(page, "#commit-status-tooltip", "Успешно");
    assert.equal(await page.locator("#authored-commit-message").innerText(), "Pending");
    assert.equal(await page.locator("#unrelated-tooltip").innerText(), "pending");
    await expectTranslated(page, "#repo-branches", "9 веток");
    await expectTranslated(page, "#repo-tags", "11 тегов");
    assert.equal(await page.locator("#repo-branches strong").textContent(), "9 ");
    await page.locator("#repo-branches strong").evaluate((node) => { node.firstChild.nodeValue = "21 "; });
    await expectTranslated(page, "#repo-branches", "21 ветка");
    await page.locator("#repo-branches").evaluate((node) => document.querySelector("#readme").append(node));
    await expectTranslated(page, "#repo-branches", "21 Branches");
    await expectTranslated(page, "#repo-stars", "2 звезды");
    await expectTranslated(page, "#repo-watchers", "11 наблюдателей");
    await expectTranslated(page, "#repo-forks", "1.2k форков");
    await page.locator("#repo-stars strong").evaluate((node) => { node.textContent = "11"; });
    await expectTranslated(page, "#repo-stars", "11 звёзд");
    await page.locator(".insightStats__fixture").evaluate((node) => document.querySelector("#readme").append(node));
    await expectTranslated(page, "#repo-stars", "11 stars");

    await expectTranslated(page, "#security-quality-tab", "Безопасность и качество");
    await expectTranslated(page, "#go-to-file", "Перейти к файлу");
    await expectTranslated(page, "#sidebar-readme", "Открыть README");
    await expectTranslated(page, "#sidebar-license", "Лицензия");
    await expectTranslated(page, "#sidebar-contributing", "Вклад в проект");
    await expectTranslated(page, "#sidebar-security", "Политика безопасности");
    await expectTranslated(page, "#sidebar-activity", "Активность");
    await expectTranslated(page, "#no-packages", "Пакеты не опубликованы");
    await expectTranslated(page, "#publish-package", "Опубликовать первый пакет");
    await expectTranslated(page, "#license-tab", "Лицензия");
    assert.equal(await page.locator("#readme-tab").textContent(), "README");
    assert.equal(await page.locator("#readme-filename").textContent(), "Readme");
    assert.equal(await page.locator("#license-filename").textContent(), "LICENSE");
    assert.equal(await page.locator("#package-name").textContent(), "Contributing");

    const trigger = page.locator("#ref-picker-repos-header-ref-selector");
    assert.equal((await trigger.textContent()).trim(), "Save");
    await page.evaluate(() => {
      const template = document.querySelector("#ref-picker-fixture");
      document.querySelector("main").append(template.content.cloneNode(true));
    });
    await expectTranslated(page, "[role='dialog'] h2", "Выбор ветки или тега");
    await expectTranslated(page, "[role='dialog'] a", "Посмотреть все ветки");
    await expectTranslated(page, "#ref-default", "По умолчанию");
    const picker = page.getByRole("dialog", { name: "Выбрать ветку" });
    const filter = picker.getByRole("textbox", { name: "Фильтр веток" });
    assert.equal(await filter.getAttribute("placeholder"), "Найти или создать ветку...");
    assert.equal(await filter.inputValue(), "Save");
    assert.deepEqual(await picker.locator("[class*='HighlightedText__']").allTextContents(), ["Save", "fix/save-button"]);
    await page.evaluate(() => {
      const dialog = document.querySelector("[role='dialog']");
      dialog.setAttribute("aria-label", "Select a tag");
      dialog.querySelector("input").setAttribute("aria-label", "Filter tags");
      dialog.querySelector("input").setAttribute("placeholder", "Search");
      dialog.querySelector("[class*='ViewAllRefsActionText__']")
        .replaceChildren(document.createTextNode("View all "), document.createTextNode("tags"));
    });
    await expectTranslated(page, "[role='dialog'] a", "Посмотреть все теги");
    assert.equal(
      await page.getByRole("dialog", { name: "Выбрать тег" })
        .getByRole("textbox", { name: "Фильтр тегов" }).getAttribute("placeholder"),
      "Поиск"
    );

    await page.evaluate(() => {
      const wrapper = document.createElement("div");
      wrapper.id = "dynamic-batch";
      wrapper.className = "flash";
      for (let index = 0; index < 100; index += 1) {
        const row = document.createElement("div");
        const button = document.createElement("button");
        button.className = "btn dynamic-save";
        button.textContent = "Save";
        row.appendChild(button);
        wrapper.appendChild(row);
      }
      document.body.appendChild(wrapper);
    });
    await page.waitForFunction(
      (expected) => Array.from(document.querySelectorAll(".dynamic-save"))
        .every((button) => button.textContent?.trim() === expected),
      t("Save"),
      { timeout: 10000 }
    );
    const dynamicCount = await page.locator(".dynamic-save").count();
    if (dynamicCount !== 100) fail(`dynamic mutation fixture expected 100 buttons, got ${dynamicCount}`);

    await page.goto(`${baseUrl}/poberezkij/OctoRU/issues`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await expectTranslated(page, "#issues-heading", t("Issues"));
    actual = await collectPageState(page);
    assertPairs("issues", actual, [
      ["header Pull requests", actual.pullRequests, t("Pull requests")],
      ["header Issues", actual.issues, t("Issues")],
      ["header Notifications", actual.notifications, t("Notifications")],
      ["heading", actual.issuesHeading, t("Issues")],
      ["Open filter", actual.openFilter, t("Open")],
      ["Closed filter", actual.closedFilter, t("Closed")],
      ["Label filter", actual.labelFilter, t("Label")],
      ["Milestone filter", actual.milestoneFilter, t("Milestone")],
      ["New issue", actual.newIssue, t("New issue")],
      ["empty hint", actual.emptyHint, `${t("Try adjusting your search filters")}.`],
      ["contribution date", actual.contributionDate, "1 вклад 13 февраля"],
      ["big file warning", actual.bigFileWarning, "Файл слишком большой. Выберите файл размером меньше 25 МБ"],
      ["image size warning", actual.imageSizeWarning, "Минимальный размер изображения — 320×320px (рекомендуемый — 640×640px)"],
      ["picture size warning", actual.pictureSizeWarning, "Загрузите изображение размером меньше 10,000×10,000"],
      ["issue title", actual.issueTitle, "Sign in Save Issues"]
    ]);
    assert.equal(await page.locator("#new-issue-signed-in").innerText(), t("New issue"));
    assert.equal(await page.locator("#authored-new-issue").innerText(), "New issue");

    await page.goto(`${baseUrl}/settings/profile`, { waitUntil: "domcontentloaded", timeout: 45000 });
    await expectTranslated(page, "#settings-heading", t("Settings"));
    actual = await collectPageState(page);
    assertPairs("settings", actual, [
      ["profile link", actual.profileLink, t("Profile")],
      ["sign out", actual.signOut, t("Sign out")],
      ["settings menu", actual.settingsMenu, t("Settings")],
      ["security menu", actual.securityMenu, t("Security")],
      ["appearance menu", actual.appearanceMenu, t("Appearance")],
      ["heading", actual.settingsHeading, t("Settings")],
      ["name label", actual.profileNameLabel, t("Name")],
      ["name placeholder", actual.profileNamePlaceholder, t("Name")],
      ["name aria-label", actual.profileNameAria, t("Name")],
      ["save button", actual.saveSettingsText, t("Save")],
      ["save title", actual.saveSettingsTitle, t("Save")],
      ["GMT template", actual.templateGmt, t("(GMT+{N}:{N}) Moscow").replace("{N}", "3").replace("{N}", "00")],
      ["price template", actual.templatePrice, t("(${N}.{N} USD per request)").replace("{N}", "0").replace("{N}", "3")],
      ["owner template", actual.templateOwner, t("{USERNAME}, Owner (USERNAME)").replace("{USERNAME}", "poberezkij").replace("(USERNAME)", "(AdminUser)")],
      ["starred template", actual.templateStarred, t("{N} users starred this repository").replace("{N}", "123")],
      ["updated template", actual.templateUpdated, t("(Updated {N}/{YEAR})").replace("{N}", "5").replace("{YEAR}", "2026")],
      ["bio value", actual.bioText, "Sign in Save Issues"],
      ["bio placeholder", actual.bioPlaceholder, "Save"]
    ]);

    await page.goto(`${baseUrl}/settings/personal-access-tokens/new`, { waitUntil: "domcontentloaded", timeout: 45000 });
    const ownerRepositories = "Это относится ко всем вашим текущим и будущим репозиториям.";
    const publicRepositories = "Публичные репозитории тоже доступны, но только для чтения.";
    await expectTranslated(page, "#access-description", `${ownerRepositories} ${publicRepositories}`);
    await expectTranslated(page, "#owner-repositories", ownerRepositories);
    await expectTranslated(page, "#public-repositories", publicRepositories);
    await testPublicSurfaces(context);
    await testRepositoryActionTooltips(context, expectTranslated);
    await testRepositoryCodePopover(context, expectTranslated);
    await testGlobalQuickControls(context, expectTranslated);
    await testRepoSidebarControls(page, baseUrl, expectTranslated);
    await testWatchStarControls(context, expectTranslated);
    for (const test of [
      testRepositorySettingsPermissions, testRepositorySettingsDetails, testRepositorySettingsModeration,
      testRepositoryCopilotReview, testRepositoryCopilotSettings, testRepositoryActionsSettings,
      testRepositoryActionsRunList,
      testRepositorySettingsPlanningPages, testRepositoryAdvancedSecurity, testRepositorySecretsSettings,
      testRepositoryDependencyGraph, testRepositoryNetworkAndForks, testRepositoryActionsMetrics,
      testActionsFilters,
      testRepositoryInsights, testRepositorySecuritySurfaces, testRepositoryIssueViews,
      testRepositoryIssuesList, testRepositoryPullsList, testProfileActivity, testReleaseAndAchievements,
      testNotificationsInbox, testDashboardLocale, testDashboardFeedFilters,
      testRepositorySurfaceAudit, testDiscoverySurfaceAudit, testInterfaceAuditSurfaces
    ]) {
      await test(context, expectTranslated);
    }
    await testDiscoveryUi(page, baseUrl, expectTranslated);
    await testRepositoryBrowse(page, baseUrl, expectTranslated);

    for (const { path, expect } of repositoryToolsRoutes) {
      await page.goto(baseUrl + path, { waitUntil: "domcontentloaded" });
      for (const [selector, expected, attribute] of expect) {
        await expectTranslated(page, selector, expected, attribute);
      }
    }

    for (const [route, heading] of routes) {
      await page.goto(`${baseUrl}${route}`, { waitUntil: "domcontentloaded" });
      await expectTranslated(page, "#fixture-navigation", t(heading));
      await expectTranslated(page, "#visible-save", t("Save"));
      const protectedText = page.locator("#protected-text");
      assert.equal(await protectedText.textContent(), "Save", route);
      assert.equal(await protectedText.getAttribute("title"), "Save", route);
      assert.equal(await page.locator("#repo-identity").textContent(), "Save", route);
      assert.equal(await page.locator("#visible-save").getAttribute("value"), "Save", route);
    }

    await page.evaluate(() => {
      const mount = document.querySelector("#relative-mount");
      const time = document.createElement("relative-time");
      time.setAttribute("lang", "en");
      time.attachShadow({ mode: "open" }).textContent = "21 hours ago";
      mount.appendChild(time);

      const unknown = document.createElement("github-user-content");
      unknown.attachShadow({ mode: "open" }).textContent = "Save";
      mount.appendChild(unknown);

      history.pushState({}, "", "/poberezkij/OctoRU/issues/72");
      document.querySelector("#fixture-navigation").textContent = "Issues";
      document.dispatchEvent(new Event("turbo:render"));
      document.dispatchEvent(new Event("turbo:load"));
    });
    await expectTranslated(page, "#fixture-navigation", t("Issues"));
    await page.waitForFunction(() => document.querySelector("relative-time").shadowRoot.textContent === "21 час назад");
    assert.equal(await page.locator("relative-time").getAttribute("lang"), "ru");
    assert.equal(await page.locator("github-user-content").evaluate((node) => node.shadowRoot.textContent), "Save");

    await page.evaluate(() => document.querySelector("#protected").appendChild(document.querySelector("#visible-save")));
    await expectTranslated(page, "#visible-save", "Save");
    assert.equal(await page.locator("#visible-save").getAttribute("title"), "Save");
    await page.evaluate(() => document.querySelector("main").appendChild(document.querySelector("#visible-save")));
    await expectTranslated(page, "#visible-save", t("Save"));

    const worker = context.serviceWorkers()[0] || await context.waitForEvent("serviceworker");
    const extensionId = new URL(worker.url()).hostname;
    const settingsPage = await context.newPage();
    await settingsPage.goto(`chrome-extension://${extensionId}/options.html`);
    const toggle = (enabled) => settingsPage.evaluate((enabled) =>
      chrome.runtime.sendMessage({ type: "ghruToggleEnabled", enabled }), enabled);
    assert.equal((await toggle(false)).ok, true);
    await expectTranslated(page, "#visible-save", "Save");
    assert.equal(await page.locator("relative-time").getAttribute("lang"), "en");
    assert.equal(await page.locator("relative-time").evaluate((node) => node.shadowRoot.textContent), "21 hours ago");

    const saved = await settingsPage.evaluate(() => chrome.runtime.sendMessage({
      type: "ghruSaveSettings",
      settings: { enabled: true, translateAttributes: true, collectUntranslated: true, strictUiOnlyMode: true },
      customTranslations: { "Save": "Сохранить изменения" }
    }));
    assert.equal(saved.ok, true);
    await expectTranslated(page, "#visible-save", "Сохранить изменения");

    await page.evaluate(() => {
      const button = document.createElement("button");
      button.textContent = "OctoRU translation coverage fixture";
      document.querySelector("nav").append(button);
    });
    const result = await settingsPage.waitForFunction(async () => {
      const key = "OctoRU translation coverage fixture";
      const coverage = await chrome.runtime.sendMessage({ type: "ghruGetCoverage" });
      const report = await chrome.runtime.sendMessage({ type: "ghruGetUntranslatedReport" });
      return coverage.coverage?.sections?.issues?.untranslated?.includes(key) &&
        report.report?.entries?.some((entry) => entry.key === key);
    }, null, { timeout: 10000 });
    await result.dispose();

    await page.evaluate(() => {
      const range = document.createRange();
      range.selectNodeContents(document.querySelector("#protected-text"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    });
    const report = await settingsPage.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ url: "https://github.com/poberezkij/OctoRU/issues/72" });
      return chrome.tabs.sendMessage(tab.id, { type: "ghruBuildUntranslatedReport" });
    });
    assert.deepEqual(report, { ok: false, reason: "protected_selection" });
    await testBackgroundAudit(context, settingsPage);
    await settingsPage.close();

    console.log("OK: extension smoke passed (UI-only, routes, SPA, shadow DOM, toggle and dictionary override)");
  } catch (e) {
    const message = String(e?.message || e);
    if (/Executable doesn't exist|browserType\.launch/i.test(message) && process.env.CI !== "true") {
      console.log("SKIP: Playwright browser binaries are missing. Run: npx playwright install chromium");
      return;
    }
    throw e;
  } finally {
    if (context) await context.close();
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }
}

runSmoke().catch((e) => {
  console.error(`ERROR: ${e.message || String(e)}`);
  process.exit(1);
});
