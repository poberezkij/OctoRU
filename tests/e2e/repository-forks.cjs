"use strict";

const assert = require("node:assert/strict");

async function testRepositoryNetworkAndForks(context, expectTranslated) {
  const repo = "https://github.com/example/project";
  const page = await context.newPage();
  try {
    await page.route(`${repo}/network`, (request) => request.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><main><h2 id="network-title" data-component="PH_Title">Network graph</h2>
        <p class="info" id="network-help">Timeline of the most recent commits to this repository and its network ordered by most recently pushed to and updated daily.</p></main>`
    }));
    await page.goto(`${repo}/network`, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#network-title", "График сети");
    await expectTranslated(page, "#network-help", "График последних коммитов в репозитории и его форках. Порядок определяется временем последней отправки изменений, данные обновляются ежедневно.");

    await page.route(`${repo}/forks`, (request) => request.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><main><a id="tree" data-insights-navigation="true" href="/example/project/network/members">Switch to tree view</a>
        <details open><summary>Period:</summary><div class="SelectMenu"><h2 id="period">Filter by period</h2>
        <a class="SelectMenu-item" role="menuitemradio" id="one-year">1 year</a>
        <a class="SelectMenu-item" role="menuitemradio" id="two-years">2 years</a>
        <a class="SelectMenu-item" role="menuitemradio" id="five-years">5 years</a>
        <div class="SelectMenu-footer" id="period-help">Any repository that has not been created or updated during this period will be excluded.</div></div></details>
        <details open><summary><span id="repo-type">Repository type:</span> <span>Active</span></summary>
        <div class="SelectMenu"><h2 id="type-filter">Filter by repository type</h2>
        <a class="SelectMenu-item" role="menuitemradio"><strong>Active</strong> <span id="active-help">Repositories with push activity</span></a>
        <a class="SelectMenu-item" role="menuitemradio"><strong id="inactive">Inactive</strong> <span id="inactive-help">Repositories with no push activity</span></a>
        <a class="SelectMenu-item" role="menuitemradio"><strong>Network</strong> <span id="network-forks">Forks of other forks</span></a>
        <a class="SelectMenu-item" role="menuitemradio"><strong>Archived</strong> <span id="archived">Archived repositories</span></a>
        <a class="SelectMenu-item" role="menuitemradio"><strong>Starred</strong> <span id="starred">Repositories with at least 1 star</span></a></div></details>
        <details open><summary>Sort:</summary><div class="SelectMenu"><h2>Sort by</h2>
        <a class="SelectMenu-item" role="menuitemradio" id="top-stars">Most starred</a><a class="SelectMenu-item" role="menuitemradio" id="open-issues">Open issues</a></div></details>
        <button type="button" id="saved" disabled>Defaults Saved</button>
        <h3><a id="fork-owner" href="/Active/project">Active</a></h3>
        <div class="d-flex flex-column flex-sm-row mt-2"><div class="d-flex gap-3">
        <span id="created" data-view-component="true">Created <relative-time datetime="2026-06-01T12:34:00Z">6 месяцев назад</relative-time></span>
        <span id="updated" data-view-component="true">Updated <relative-time datetime="2026-09-01T12:34:00Z">3 месяца назад</relative-time></span></div></div></main>`
    }));
    await page.goto(`${repo}/forks`, { waitUntil: "domcontentloaded" });
    for (const [id, text] of Object.entries({
      "tree": "Показать дерево форков",
      "period": "Фильтр по периоду",
      "one-year": "1 год",
      "two-years": "2 года",
      "five-years": "5 лет",
      "period-help": "В список попадут только репозитории, созданные или обновлённые за этот период.",
      "repo-type": "Тип репозитория:",
      "type-filter": "Фильтр по типу репозитория",
      "active-help": "Репозитории, в которые отправляли изменения",
      "inactive": "Неактивен",
      "inactive-help": "Репозитории без отправок изменений",
      "network-forks": "Форки других форков",
      "archived": "Архивные репозитории",
      "starred": "Репозитории со звёздами (не меньше 1)",
      "top-stars": "Больше всего звёзд",
      "open-issues": "Открытые задачи",
      "saved": "Настройки сохранены",
      "created": "Создано 6 месяцев назад",
      "updated": "Обновлено 3 месяца назад",
      "fork-owner": "Active"
    })) await expectTranslated(page, `#${id}`, text);
    assert.equal(await page.locator("#created relative-time").getAttribute("datetime"), "2026-06-01T12:34:00Z");
    assert.equal(await page.locator("#tree").getAttribute("href"), "/example/project/network/members");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryNetworkAndForks };
