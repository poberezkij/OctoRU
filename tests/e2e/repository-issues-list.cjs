"use strict";

const assert = require("node:assert/strict");

const filters = [
  ["authors", "Filter authors", "Найти авторов"],
  ["projects", "Filter projects", "Найти проекты"],
  ["milestones", "Filter milestones", "Найти вехи"],
  ["assignees", "Filter assignees", "Найти исполнителей"],
  ["types", "Filter types", "Найти типы задач"]
];

function option(id, name, description, selector) {
  return `<li role="option" data-id="${id}" data-component="ActionList.Item"><span id="${selector}-name" data-component="ActionList.Item.Label">${name}</span><span id="${selector}-help" data-component="ActionList.Description">${description}</span></li>`;
}

async function testRepositoryIssuesList(context, expectTranslated) {
  const page = await context.newPage();
  const url = "https://github.com/Browser-Test/Quick.js/issues?q=is%3Aissue";
  const query = "is:issue state:open assignee:@me";
  try {
    await page.route(url, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><main>
        <button id="view-options" data-telemetry-action="dashboard.options_menu.open_menu" aria-label="View options" aria-describedby="view-options-tip"></button>
        <button id="expand-sidebar" data-telemetry-action="shared.sidebar.toggle" aria-expanded="false" aria-controls="issue-sidebar" aria-describedby="expand-sidebar-tip"></button>
        <ul aria-describedby="standalone-sidebar-tip"><li><button data-telemetry-action="shared.sidebar.toggle" aria-expanded="false"></button></li></ul>
        <nav id="issue-sidebar" hidden></nav>
        <div id="issues-index-filter" role="form"><div class="styled-input-content" aria-hidden="true" id="tokens">is:<span data-type="filter-value">issue</span> state:<span data-type="filter-value">open</span> assignee:<span data-type="filter-value">@me</span></div><input id="query" value="${query}"></div>
        <div id="list-view-metadata"><h2><span data-testid="results-count">2<!-- --> <!-- -->results</span></h2></div>
        <ul><li><div data-listview-item-title-container="true"><h3><a href="/Browser-Test/Quick.js/issues/2" data-testid="issue-listitem-title-link">Open</a></h3></div>
          <div id="closed-meta"><span>Browser-Test/Quick.js#2</span><span> · <span>by </span><button type="button" data-testid="author-filter-link" data-hovercard-type="user">Open</button> <span>was closed</span> <relative-time data-testid="issue-activity-timestamp">24 авг.</relative-time></span><span data-testid="updated-at"> · <!-- -->Updated <relative-time>24 авг.</relative-time></span></div>
        </li><li><div id="open-meta"><span>Browser-Test/Quick.js#3</span><span> · <button type="button" data-testid="author-filter-link" data-hovercard-type="user">Bug</button> <span>opened</span> <relative-time data-testid="issue-activity-timestamp">25 авг.</relative-time></span></div></li></ul>
        <div class="blankslate"><p data-component="Blankslate.Description">Try a different search query. <a id="search-help" href="https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/filtering-and-searching-issues-and-pull-requests">Learn more about searching and filtering issues and pull requests.</a></p></div>
        <div data-component="Blankslate"><p data-component="Blankslate.Description">Try a different search query.<!-- --> <a id="split-search-help" href="https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/filtering-and-searching-issues-and-pull-requests">Learn more about searching and filtering <!-- -->issues and pull requests<!-- -->.</a></p></div>
        <p class="markdown-body"><a id="authored-help" href="https://docs.github.com/en/issues/tracking-your-work-with-issues/using-issues/filtering-and-searching-issues-and-pull-requests">Learn more about searching and filtering <!-- -->issues and pull requests<!-- -->.</a></p>
        <template id="view-tips">
          <span id="view-options-tip" role="tooltip" data-component="Tooltip">View options</span>
          <span id="expand-sidebar-tip" role="tooltip" popover="auto">Expand sidebar</span>
          <span id="standalone-sidebar-tip" role="tooltip" popover="auto">Expand sidebar</span>
          <span id="unbound-sidebar-tip" role="tooltip" popover="auto">Expand sidebar</span>
        </template>
        <template id="filters-panel"><div role="dialog" data-component="SelectPanel">
          ${filters.map(([id, label]) => `<input id="filter-${id}" role="combobox" aria-label="${label}" placeholder="${label}">`).join("\n")}
          <ul role="listbox"><li id="recent">Recent</li><li id="no-assignees">No assignees</li><li id="no-type">Issues with no type</li>
          ${option("PVT_test", "Open", "Assigned to me", "project")}
          ${option("PVT_untitled", "@ArtemDmitrich's untitled project", "Project description", "untitled-project")}
          ${option("LA_dependencies", "dependencies", "Pull requests that update a dependency file", "label")}
          ${option("LA_translation", "translation", "Пропущенный или неточный перевод интерфейса GitHub", "translation")}
          ${option("IT_defaultTask", "Task", "A specific piece of work", "task")}
          ${option("IT_defaultBug", "Bug", "An unexpected problem or behavior", "bug")}
          ${option("IT_defaultFeature", "Feature", "A request, idea, or new functionality", "feature")}
          ${option("IT_customTask", "Task", "This is a custom type", "custom")}
          </ul>
        </div></template>
      </main></html>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "[data-testid='results-count']", "2 результата");
    await expectTranslated(page, "#closed-meta", "Browser-Test/Quick.js#2 · автор: Open · закрыта 24 авг. · Обновлено 24 авг.");
    await expectTranslated(page, "#open-meta", "Browser-Test/Quick.js#3 · Bug · открыта 25 авг.");
    await expectTranslated(page, "#search-help", "Подробнее о поиске и фильтрации задач и запросов на слияние.");
    await expectTranslated(page, "#split-search-help", "Подробнее о поиске и фильтрации задач и запросов на слияние.");
    await expectTranslated(page, "#view-options", "Параметры представления", "aria-label");
    assert.equal(await page.locator("#authored-help").textContent(), "Learn more about searching and filtering issues and pull requests.");
    assert.equal(await page.locator("[data-testid='issue-listitem-title-link']").textContent(), "Open");
    assert.equal(await page.locator("#query").inputValue(), query);
    assert.equal(await page.locator("#tokens").textContent(), query);

    await page.evaluate(() => {
      document.querySelector("[data-testid='results-count']").firstChild.nodeValue = "5";
      document.querySelector("main").append(document.getElementById("filters-panel").content.cloneNode(true));
      document.body.append(document.getElementById("view-tips").content.cloneNode(true));
    });
    await expectTranslated(page, "[data-testid='results-count']", "5 результатов");
    for (const [id, , translated] of filters) {
      await expectTranslated(page, `#filter-${id}`, translated, "placeholder");
      await expectTranslated(page, `#filter-${id}`, translated, "aria-label");
    }
    await expectTranslated(page, "#recent", "Недавние");
    await expectTranslated(page, "#view-options-tip", "Параметры представления");
    await expectTranslated(page, "#expand-sidebar-tip", "Развернуть боковую панель");
    await expectTranslated(page, "#standalone-sidebar-tip", "Развернуть боковую панель");
    assert.equal(await page.locator("#unbound-sidebar-tip").textContent(), "Expand sidebar");
    await expectTranslated(page, "#no-assignees", "Без исполнителей");
    await expectTranslated(page, "#no-type", "Задачи без указанного типа");
    await expectTranslated(page, "#label-help", "Запросы на слияние, обновляющие файл зависимостей");
    await expectTranslated(page, "#task-name", "Задача");
    await expectTranslated(page, "#task-help", "Отдельная задача или этап работы");
    await expectTranslated(page, "#bug-name", "Ошибка");
    await expectTranslated(page, "#feature-name", "Функция");
    assert.equal(await page.locator("#label-name").textContent(), "dependencies");
    assert.equal(await page.locator("#translation-name").textContent(), "translation");
    assert.equal(await page.locator("#project-name").textContent(), "Open");
    assert.equal(await page.locator("#untitled-project-name").textContent(), "@ArtemDmitrich's untitled project");
    assert.equal(await page.locator("#custom-name").textContent(), "Task");
    assert.equal(await page.locator("#custom-help").textContent(), "This is a custom type");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryIssuesList };
