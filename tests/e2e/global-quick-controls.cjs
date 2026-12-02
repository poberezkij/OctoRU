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
          </qbsearch-input>
          <a id="issues-trigger" href="/issues">Issues</a>
          <a id="pulls-trigger" href="/pulls">Pull requests</a>
          <a id="notifications-trigger" href="/notifications" aria-labelledby="notifications-label">Notifications</a>
        </header>
        <div id="tooltip-root">
          <tool-tip id="issues-tip" for="issues-trigger" data-view-component="true" popover="manual" role="tooltip">All issues</tool-tip>
          <span id="pulls-tip" data-component="Tooltip" popover="auto">All pull requests</span>
          <span data-component="Tooltip" popover="auto">
            <span id="notifications-label">You have unread notifications<i class="sr-only">(G then N)</i></span>
            <span data-component="Tooltip.KeybindingHintContainer"><kbd>G</kbd><kbd>N</kbd></span>
          </span>
          <span id="unbound-tooltip" data-component="Tooltip" popover="auto">All issues</span>
          <a id="other-trigger" aria-describedby="other-tip" href="/pulls">Pull requests</a>
          <span id="other-tip" data-component="Tooltip" popover="auto">All pull requests</span>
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
    await expectTranslated(page, "#issues-tip", "Все задачи");
    await expectTranslated(page, "#notifications-label", "У вас есть непрочитанные уведомления(G, затем N)");
    await expectTranslated(page, "#more-actions-tip", "Открыть меню дополнительных действий");
    await expectTranslated(page, "#commit-details-tip", "Открыть сведения о коммите");
    assert.equal(await page.locator("#commit-history").getAttribute("aria-label"), "Посмотреть историю коммитов этого файла.");
    assert.equal(await page.locator("#search-prompt kbd").textContent(), "/");
    assert.deepEqual(await page.locator("[data-component='Tooltip.KeybindingHintContainer'] kbd").allTextContents(), ["G", "N"]);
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
  } finally {
    await page.close();
  }
}

module.exports = { testGlobalQuickControls };
