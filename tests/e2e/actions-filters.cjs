"use strict";

const assert = require("node:assert/strict");

const statuses = [
  ["action_required", "Action required", "Требуется действие"],
  ["cancelled", "Cancelled", "Отменён"],
  ["completed", "Completed", "Завершён"],
  ["failure", "Failure", "Ошибка"],
  ["in_progress", "In progress", "Выполняется"],
  ["neutral", "Neutral", "Нейтральный"],
  ["queued", "Queued", "В очереди"],
  ["skipped", "Skipped", "Пропущен"],
  ["stale", "Stale", "Без активности"],
  ["success", "Success", "Успешно"],
  ["timed_out", "Timed out", "Время ожидания истекло"],
  ["waiting", "Waiting", "Ожидание"]
];

const refreshTimes = [
  ["10s", "Every 10 seconds", "Каждые 10 секунд"],
  ["30s", "Every 30 seconds", "Каждые 30 секунд"],
  ["1m", "Every minute", "Каждую минуту"],
  ["5m", "Every 5 minutes", "Каждые 5 минут"],
  ["Off", "Off", "Выкл."]
];

const filters = [
  ["Workflow", "Фильтр по рабочему процессу", [["CI", "CI"], ["Release", "Release"]]],
  ["Event", "Фильтр по событию", [["dynamic", "dynamic"], ["pull_request", "pull_request"], ["push", "push"]]],
  ["Status", "Фильтр по статусу", statuses],
  ["Branch", "Фильтр по ветке", [["main", "main"], ["Default", "Default"]]],
  ["Actor", "Фильтр по инициатору", [["neutral", "neutral"]]]
];

function filterDialog(kind, items) {
  const key = kind.toLowerCase();
  const options = items.map(([value, label]) => `
    <li role="option" data-component="ActionList.Item" data-filter="${key}" data-value="${value}">
      <span id="${key}-${value}" data-component="ActionList.Item.Label">${label}</span>
      ${key === "branch" && value === "main" ? '<span id="default-branch" data-component="ActionList.TrailingVisual">Default</span>' : ""}
      ${key === "actor" ? '<span id="display-name" data-component="ActionList.Description">Success</span>' : ""}
    </li>`).join("");
  return `<div role="dialog" data-component="AnchoredOverlay" aria-labelledby="${key}-title" hidden>
    <div data-component="SelectPanel">
      <h1 id="${key}-title" data-component="SelectPanel.Title">Filter by ${kind}</h1>
      <div data-component="FilteredActionList">
        <input id="${key}-search" role="combobox" placeholder="Filter items" aria-label="Filter ${key} options">
        <ul role="listbox">${options}</ul>
      </div>
    </div>
  </div>`;
}

async function testActionsFilters(context, expectTranslated) {
  const page = await context.newPage();
  const url = "https://github.com/Browser-Test/Quick.js/actions";
  const dependabotWorkflow = url + "/workflows/dependabot/dependabot-updates";
  const refreshOptions = refreshTimes.map(([value, label]) => `
    <li role="menuitemradio" data-telemetry-action="actions.workflow_runs.select_auto_refresh" data-value="${value}">
      <span id="refresh-${value}" data-component="ActionList.Item.Label">${label}</span>
    </li>`).join("");

  try {
    await page.route((requestUrl) => [url, dependabotWorkflow].includes(requestUrl.href), (request) => request.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><main data-component="PageLayout.Content">
        <div role="toolbar"><button id="auto-refresh" data-telemetry-action="actions.workflow_runs.open_auto_refresh_menu">
          <span data-component="text">Auto-refresh: 30s</span></button></div>
        <ul role="menu" aria-labelledby="auto-refresh">
          <li role="none">
            <div data-component="GroupHeadingWrap"><span id="refresh-heading">Auto-refresh</span></div>
            <ul id="refresh-group" role="group" aria-label="Auto-refresh">${refreshOptions}</ul>
          </li>
          <li role="menuitem" data-telemetry-action="actions.workflow_runs.refresh"><span id="refresh-now">Refresh now</span></li>
        </ul>
        <input id="query" name="query" value="event:push">
        <p id="unrelated">Filter by Status</p>
      </main>
      ${filters.map(([kind, , items]) => filterDialog(kind, items)).join("")}
      <script>
        document.addEventListener("click", (event) => {
          const option = event.target.closest("[data-value]");
          if (option?.dataset.filter) {
            const qualifier = option.dataset.filter === "status" ? "is" : option.dataset.filter;
            document.querySelector("#query").value = qualifier + ":" + option.dataset.value;
          } else if (option) {
            document.querySelector("#auto-refresh span").textContent = "Auto-refresh: " + option.dataset.value;
          }
        });
      </script></html>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#auto-refresh span", "Автообновление: 30 с");
    await expectTranslated(page, "#refresh-heading", "Автообновление");
    await expectTranslated(page, "#refresh-group", "Автообновление", "aria-label");
    await expectTranslated(page, "#refresh-now", "Обновить сейчас");
    for (const [value, , translated] of refreshTimes) {
      await expectTranslated(page, "#refresh-" + value, translated);
    }
    await page.locator("#refresh-1m").click();
    await expectTranslated(page, "#auto-refresh span", "Автообновление: 1 мин");
    await page.locator("#refresh-Off").click();
    await expectTranslated(page, "#auto-refresh span", "Автообновление: выкл.");

    for (const [kind, title, items] of filters) {
      const key = kind.toLowerCase();
      const dialog = page.locator(`[aria-labelledby="${key}-title"]`);
      await dialog.evaluate((element) => { element.hidden = false; });
      await expectTranslated(page, "#" + key + "-title", title);
      await expectTranslated(page, "#" + key + "-search", "Поиск по списку", "placeholder");
      await expectTranslated(page, "#" + key + "-search", title, "aria-label");
      for (const [value, label, translated] of items) {
        await expectTranslated(page, "#" + key + "-" + value, translated || label);
      }
      await dialog.evaluate((element) => { element.hidden = true; });
    }

    await expectTranslated(page, "#default-branch", "По умолчанию");
    assert.equal(await page.locator("#display-name").textContent(), "Success");
    assert.equal(await page.locator("#unrelated").textContent(), "Filter by Status");
    assert.equal(await page.locator("#query").inputValue(), "event:push");
    await page.locator('[aria-labelledby="status-title"]').evaluate((element) => { element.hidden = false; });
    await page.locator("#status-in_progress").click();
    assert.equal(await page.locator("#query").inputValue(), "is:in_progress");

    await page.goto(dependabotWorkflow, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#auto-refresh span", "Автообновление: 30 с");
    await expectTranslated(page, "#status-action_required", "Требуется действие");
    await expectTranslated(page, "#status-timed_out", "Время ожидания истекло");
  } finally {
    await page.close();
  }
}

module.exports = { testActionsFilters };
