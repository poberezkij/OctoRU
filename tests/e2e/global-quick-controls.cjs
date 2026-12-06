"use strict";

const assert = require("node:assert/strict");

async function testGlobalQuickControls(context, expectTranslated) {
  const url = "https://github.com/fixture-owner/header-controls";
  const page = await context.newPage();
  try {
    await page.route(url, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body>
        <header class="AppHeader">
          <qbsearch-input>
            <button type="button"><span id="search-prompt" data-target="qbsearch-input.inputButtonText">Type <kbd>/</kbd> to search</span></button>
            <button id="search-type" type="button">Type</button>
            <button id="ordinary-owner" type="button">Owner:</button>
          </qbsearch-input>
          <a id="issues-trigger" href="/issues">Issues</a>
        </header>
        <header class="GlobalNav" data-telemetry-action="global.header.region">
          <div data-testid="top-nav-center"><button type="button" id="modern-search" aria-label="Open quick search dialog, type / to search">Type <kbd>/</kbd> to search</button></div>
          <a href="/issues" aria-label="All issues"></a>
          <span data-component="Tooltip" aria-hidden="true">
            <span id="issues-key-label">All issues<i class="sr-only">(G then I)</i></span>
            <span data-component="Tooltip.KeybindingHintContainer"><kbd>G</kbd><kbd>I</kbd></span>
          </span>
          <a href="/pulls" aria-labelledby="pulls-key-label"></a>
          <a id="pulls-trigger" href="/pulls">Pull requests</a>
          <a id="notifications-trigger" href="/notifications" aria-labelledby="notifications-label">Notifications</a>
          <button class="js-activate-command-palette" data-telemetry-action="global.header.open_command_palette" aria-describedby="command-palette-label"></button>
          <button id="repository-switch-trigger" aria-label="Switch repository" aria-describedby="switch-repository-label"></button>
        </header>
        <div id="tooltip-root">
          <tool-tip id="issues-tip" for="issues-trigger" data-view-component="true" popover="manual" role="tooltip">All issues</tool-tip>
          <span id="pulls-tip" data-component="Tooltip" popover="auto">All pull requests</span>
          <span id="pulls-key-tooltip" data-component="Tooltip" aria-hidden="true">
            <span><span id="pulls-key-label">All pull requests<i class="sr-only">(G then P)</i></span></span>
            <span data-component="Tooltip.KeybindingHintContainer"><kbd>G</kbd><kbd>P</kbd></span>
          </span>
          <span id="notifications-tooltip" data-component="Tooltip" popover="auto">
            <span><span id="notifications-label">You have unread notifications<i class="sr-only">(G then N)</i></span></span>
            <span data-component="Tooltip.KeybindingHintContainer"><kbd>G</kbd><kbd>N</kbd></span>
          </span>
          <span data-component="Tooltip" popover="auto">
            <span id="command-palette-label">Command palette</span>
            <span data-component="Tooltip.KeybindingHintContainer"><kbd>Ctrl</kbd><kbd>K</kbd></span>
          </span>
          <span data-component="Tooltip" popover="auto">
            <span id="switch-repository-label">Switch repository</span>
            <span data-component="Tooltip.KeybindingHintContainer"><kbd>Alt</kbd><kbd>⇧</kbd><kbd>R</kbd></span>
          </span>
          <span id="unbound-tooltip" data-component="Tooltip" popover="auto">All issues</span>
          <a id="other-trigger" aria-describedby="other-tip" href="/pulls">Pull requests</a>
          <span id="other-tip" data-component="Tooltip" popover="auto">All pull requests</span>
        </div>
        <div role="dialog" aria-label="Quick search">
          <input type="search" id="query-input" value="repo:fixture-owner/header-controls owner:fixture-owner">
          <div id="query-overlay" data-testid="quick-search-input-overlay" aria-hidden="true"><span>owner:</span><span>fixture-owner</span></div>
          <ul role="listbox">
            <li data-testid="quick-search-suggestion" role="option"><a href="/search?q=repo%3Afixture-owner%2Fheader-controls">
              <span id="repo-qualifier" class="suggestionName__fixture">repo:<span>fixture-owner/header-controls</span></span>
              <span id="search-in-repo" class="actionLabel__fixture">Search in this repository</span>
            </a></li>
            <li data-testid="quick-search-suggestion" role="option"><a href="/search?q=owner%3Afixture-owner">
              <span id="owner-qualifier" class="suggestionName__fixture"><span>owner:</span><span>fixture-owner</span></span>
              <span id="search-in-organization" class="actionLabel__fixture">Search in this organization</span>
            </a></li>
            <li data-testid="quick-search-suggestion" role="option"><a href="/fixture-owner/header-controls/blob/main/Security">
              <span id="found-filename" class="suggestionName__fixture">Security</span>
            </a></li>
            <li data-testid="quick-search-suggestion" role="option"><a href="/copilot">
              <span id="quick-search-copilot" class="suggestionName__fixture">Chat with Copilot</span>
              <span id="start-copilot-thread" class="actionLabel__fixture">Start a new Copilot thread</span>
            </a></li>
          </ul>
        </div>
        <div>
          <button data-telemetry-action="repo.overview.open_more_actions_menu"></button>
          <span id="more-actions-tip" data-component="Tooltip" popover="auto">Open more actions menu</span>
        </div>
        <div>
          <button data-testid="latest-commit-details-toggle"></button>
          <span id="commit-details-tip" data-component="Tooltip" popover="auto">Open commit details</span>
          <a id="commit-history" data-component="LinkButton" href="/fixture-owner/header-controls/commits/main/" aria-label="View commit history for this file.">Commits</a>
        </div>
        <main class="markdown-body"><span id="authored">All issues</span></main>
      </body></html>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#search-prompt", "Нажмите / для поиска");
    await expectTranslated(page, "#search-type", "Тип");
    await expectTranslated(page, "#ordinary-owner", "Владелец:");
    await expectTranslated(page, "#modern-search", "Нажмите / для поиска");
    await expectTranslated(page, "#modern-search", "Открыть быстрый поиск. Нажмите / для поиска", "aria-label");
    await expectTranslated(page, "#issues-tip", "Все задачи");
    await expectTranslated(page, "#issues-key-label", "Все задачи(G, затем I)");
    await expectTranslated(page, "#pulls-key-label", "Все запросы на слияние(G, затем P)");
    await expectTranslated(page, "#notifications-label", "У вас есть непрочитанные уведомления(G, затем N)");
    await expectTranslated(page, "#command-palette-label", "Палитра команд");
    await expectTranslated(page, "#switch-repository-label", "Переключить репозиторий");
    await expectTranslated(page, "#repository-switch-trigger", "Переключить репозиторий", "aria-label");
    await expectTranslated(page, "#search-in-repo", "Поиск в этом репозитории");
    await expectTranslated(page, "#search-in-organization", "Поиск в этой организации");
    await expectTranslated(page, "#quick-search-copilot", "Чат с Copilot");
    await expectTranslated(page, "#start-copilot-thread", "Начать новый чат с Copilot");
    assert.equal(await page.locator("#repo-qualifier").textContent(), "repo:fixture-owner/header-controls");
    assert.equal(await page.locator("#owner-qualifier").textContent(), "owner:fixture-owner");
    assert.equal(await page.locator("#query-overlay").textContent(), "owner:fixture-owner");
    assert.equal(await page.locator("#query-input").inputValue(), "repo:fixture-owner/header-controls owner:fixture-owner");
    assert.equal(await page.locator("#found-filename").textContent(), "Security");
    await expectTranslated(page, "#more-actions-tip", "Открыть меню дополнительных действий");
    await expectTranslated(page, "#commit-details-tip", "Открыть сведения о коммите");
    assert.equal(await page.locator("#commit-history").getAttribute("aria-label"), "Посмотреть историю коммитов этого файла.");
    assert.equal(await page.locator("#search-prompt kbd").textContent(), "/");
    assert.deepEqual(await page.locator("[data-component='Tooltip.KeybindingHintContainer'] kbd").allTextContents(), ["G", "I", "G", "P", "G", "N", "Ctrl", "K", "Alt", "⇧", "R"]);
    assert.equal(await page.locator("#notifications-trigger").getAttribute("aria-labelledby"), "notifications-label");
    assert.equal(await page.locator("#unbound-tooltip").textContent(), "All issues");
    assert.equal(await page.locator("#other-tip").textContent(), "All pull requests");
    assert.equal(await page.locator("#authored").textContent(), "All issues");

    const pullsTrigger = page.locator("#pulls-trigger");
    assert.equal(await page.locator("#pulls-tip").textContent(), "All pull requests");
    await pullsTrigger.evaluate((link) => { link.setAttribute("aria-describedby", "pulls-tip"); });
    await expectTranslated(page, "#pulls-tip", "Все запросы на слияние");
    assert.equal(await pullsTrigger.getAttribute("aria-describedby"), "pulls-tip");
    await pullsTrigger.evaluate((link) => { link.removeAttribute("aria-describedby"); });
    await expectTranslated(page, "#pulls-tip", "All pull requests");

    const issueUrl = `${url}/issues/1`;
    await page.route(issueUrl, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><body>
        <div class="timeline-comment js-comment">
          <div class="js-comment-header-reaction-button">
            <details class="js-reaction-popover-container"><summary id="reaction-button"></summary></details>
            <tool-tip id="reaction-tip" for="reaction-button" data-view-component="true">Add or remove reactions</tool-tip>
          </div>
          <button data-component="IconButton" aria-describedby="react-reaction-tip"><svg class="octicon octicon-smiley"></svg></button>
          <span id="react-reaction-tip" role="tooltip" popover="auto">Add or remove reactions</span>
          <div class="markdown-body">
            <p id="comment-text">Add or remove reactions</p>
            <button class="js-comment-header-reaction-button" id="authored-button"></button>
          </div>
        </div>
        <tool-tip id="authored-tip" for="authored-button" data-view-component="true">Add or remove reactions</tool-tip>
      </body></html>`
    }));
    await page.goto(issueUrl, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#reaction-tip", "Добавить или убрать реакцию");
    await expectTranslated(page, "#react-reaction-tip", "Добавить или убрать реакцию");
    assert.equal(await page.locator("#comment-text").textContent(), "Add or remove reactions");
    assert.equal(await page.locator("#authored-tip").textContent(), "Add or remove reactions");

    const releaseUrl = `${url}/releases/tag/v1.0.0`;
    await page.route(releaseUrl, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><body>
        <div class="js-comment">
          <div class="markdown-body" id="release-notes">Add or remove reactions</div>
          <div class="comment-reactions">
            <details class="js-reaction-popover-container">
              <summary id="release-reaction-button"><svg class="octicon octicon-smiley"></svg></summary>
            </details>
            <tool-tip id="release-reaction-tip" for="release-reaction-button" data-view-component="true">Add or remove reactions</tool-tip>
          </div>
        </div>
      </body></html>`
    }));
    await page.goto(releaseUrl, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#release-reaction-tip", "Добавить или убрать реакцию");
    assert.equal(await page.locator("#release-notes").textContent(), "Add or remove reactions");

    const profileUrl = "https://github.com/fixture-owner?tab=repositories";
    await page.route(profileUrl, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><body>
        <div id="user-repositories-list"><ul><li>
          <h3><a href="/fixture-owner/header-controls">header-controls</a></h3>
          <div class="starring-container"><details><summary id="profile-star-lists"></summary></details></div>
        </li></ul></div>
        <tool-tip id="profile-list-tip" for="profile-star-lists" data-view-component="true">Add this repository to a list</tool-tip>
        <button id="unrelated-button" aria-haspopup="menu"></button>
        <tool-tip id="unrelated-tip" for="unrelated-button" data-view-component="true">Add this repository to a list</tool-tip>
      </body></html>`
    }));
    await page.goto(profileUrl, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#profile-list-tip", "Добавить этот репозиторий в список");
    assert.equal(await page.locator("#unrelated-tip").textContent(), "Add this repository to a list");
  } finally {
    await page.close();
  }
}

module.exports = { testGlobalQuickControls };
