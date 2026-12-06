"use strict";

const assert = require("node:assert/strict");

async function testRepositoryPullsList(context, expectTranslated) {
  const page = await context.newPage();
  const repo = "https://github.com/Browser-Test/Quick.js";
  const searchHelp = "https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/filtering-and-searching-issues-and-pull-requests";
  const prompt = "Learn more about searching and filtering pull requests.";
  const localizedHelp = "Подробнее о поиске и фильтрации запросов на слияние.";
  const query = "is:pr state:open author:Browser-Test";
  const filters = [
    ["authors", "Filter authors", "Найти авторов"],
    ["projects", "Filter projects", "Найти проекты"],
    ["milestones", "Filter milestones", "Найти вехи"]
  ];
  const reviews = [
    ["No reviews", "Ревью пока нет"],
    ["Review required", "Требуется ревью"],
    ["Approved review", "Одобрено"],
    ["Changes requested", "Запрошены изменения"],
    ["Reviewed by you", "Вы провели ревью"],
    ["Not reviewed by you", "Вы ещё не провели ревью"],
    ["Awaiting review from you", "Ожидает вашего ревью"],
    ["Awaiting review from you or your team", "Ожидает ревью от вас или вашей команды"]
  ];
  try {
    await page.route(`${repo}/pulls**`, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><main>
        <aside class="sidebar__fixture"><a id="authored-link" href="/Browser-Test/Quick.js/pulls/Browser-Test">Authored by me</a>
          <a id="user-view-link" href="/Browser-Test/Quick.js/pulls/views/7">Authored by me</a></aside>
        <button data-telemetry-action="shared.sidebar.toggle" aria-describedby="pulls-sidebar-tip"></button>
        <span id="pulls-sidebar-tip" role="tooltip" data-component="Tooltip">Expand sidebar</span>
        <h1 data-testid="header-title">${new URL(route.request().url()).pathname === "/Browser-Test/Quick.js/pulls" ? "All pull requests" : "Authored by me"}</h1>
        <div id="repo-pulls-dashboard-filter" role="form">
          <div id="query-tokens" aria-hidden="true" class="Box_3__fixture">is:<span>pr</span> state:<span>open</span> author:<span>Browser-Test</span></div>
          <input id="repo-pulls-dashboard-filter-input" role="combobox" value="${query}">
        </div>
        <button id="reviews-trigger" aria-label="Filter by reviews" aria-haspopup="menu">Reviews</button>
        <div data-component="Blankslate">
          <h2 id="empty-heading" data-component="Blankslate.Heading">No pull requests matched your search</h2>
          <p id="empty-copy" data-component="Blankslate.Description">Try a different search query. <a id="search-help" href="${searchHelp}">Learn more about searching and filtering <!-- -->pull requests<!-- -->.</a></p>
          <p data-component="Blankslate.Description"><a id="whole-help" href="${searchHelp}">${prompt}</a></p>
          <p data-component="Blankslate.Description"><a id="other-doc" href="https://example.org/filtering-and-searching-issues-and-pull-requests">${prompt}</a></p>
        </div>
        <div data-listview-item-title-container="true"><h3 id="user-title"><a href="/Browser-Test/Quick.js/pull/1">Review required</a></h3></div>
        <template id="pr-filter-overlays">
          ${filters.map(([id, title]) => `<div data-component="Portal"><div data-component="AnchoredOverlay" role="dialog">
            <div data-component="SelectPanel"><input id="filter-${id}" role="combobox" placeholder="${title}" aria-label="${title}">
              <ul role="listbox">
                ${id === "authors" ? `<li role="option" data-id="app/dependabot">
                  <span id="bot-user" data-component="ActionList.Item.Label">Open</span><span id="bot-login" data-component="ActionList.Description">dependabot[bot]</span>
                  <span id="bot-badge" data-component="Label">bot</span>
                </li>` : ""}
                ${id === "projects" ? `<li data-component="ActionList.Group"><span id="project-recent" class="prc-ActionList-GroupHeading-fixture">Recent</span>
                  <div data-id="PVT_example" role="option"><span id="project-name" data-component="ActionList.Item.Label">Open</span></div></li>` : ""}
                ${id === "milestones" ? `<li data-id="MI_example" role="option"><span id="milestone-name" data-component="ActionList.Item.Label">No milestone</span></li>
                  <li data-id="no-milestone" role="option"><span id="no-milestone" data-component="ActionList.Item.Label">No milestone</span></li>` : ""}
              </ul>
            </div>
          </div></div>`).join("")}
          <div data-component="Portal"><ul data-component="ActionList" role="menu" aria-labelledby="reviews-trigger">
            ${reviews.map(([from], index) => `<li role="menuitemradio" aria-checked="false"><span id="review-${index}" data-component="ActionList.Item.Label">${from}</span></li>`).join("")}
          </ul></div>
          <div role="menu"><div role="menuitem"><span id="other-menu" data-component="ActionList.Item.Label">Review required</span></div></div>
        </template>
      </main></html>`
    }));
    await page.goto(`${repo}/pulls`, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "[data-testid='header-title']", "Все запросы на слияние");
    await expectTranslated(page, "#authored-link", "Создано мной");
    assert.equal(await page.locator("#user-view-link").textContent(), "Authored by me");
    await expectTranslated(page, "#empty-heading", "Запросы на слияние не найдены");
    await expectTranslated(page, "#empty-copy", `Попробуйте другой поисковый запрос. ${localizedHelp}`);
    await expectTranslated(page, "#whole-help", localizedHelp);
    assert.equal(await page.locator("#other-doc").textContent(), prompt);
    assert.equal(await page.locator("#user-title").textContent(), "Review required");
    assert.equal(await page.locator("#query-tokens").textContent(), query);
    assert.equal(await page.locator("#repo-pulls-dashboard-filter-input").inputValue(), query);

    await page.evaluate(() => document.body.append(document.getElementById("pr-filter-overlays").content.cloneNode(true)));
    for (const [id, , translated] of filters) {
      await expectTranslated(page, `#filter-${id}`, translated, "placeholder");
      await expectTranslated(page, `#filter-${id}`, translated, "aria-label");
    }
    await expectTranslated(page, "#project-recent", "Недавние");
    await expectTranslated(page, "#no-milestone", "Веха не выбрана");
    await expectTranslated(page, "#bot-badge", "бот");
    for (const [index, [, translated]] of reviews.entries()) {
      await expectTranslated(page, `#review-${index}`, translated);
    }
    assert.equal(await page.locator("#bot-user").textContent(), "Open");
    assert.equal(await page.locator("#bot-login").textContent(), "dependabot[bot]");
    assert.equal(await page.locator("#project-name").textContent(), "Open");
    assert.equal(await page.locator("#milestone-name").textContent(), "No milestone");
    assert.equal(await page.locator("#other-menu").textContent(), "Review required");

    await page.locator("#authored-link").click();
    await expectTranslated(page, "[data-testid='header-title']", "Создано мной");
    await expectTranslated(page, "#pulls-sidebar-tip", "Развернуть боковую панель");
    assert.equal(await page.locator("#repo-pulls-dashboard-filter-input").inputValue(), query);
    await page.locator("#user-view-link").click();
    await expectTranslated(page, "#empty-heading", "Запросы на слияние не найдены");
    assert.equal(await page.locator("[data-testid='header-title']").textContent(), "Authored by me");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryPullsList };
