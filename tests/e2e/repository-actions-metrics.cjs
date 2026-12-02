"use strict";

const assert = require("node:assert/strict");

async function testRepositoryActionsMetrics(context, expectTranslated) {
  const page = await context.newPage();
  const baseUrl = "https://github.com/Browser-Test/Quick.js/actions/metrics";
  try {
    await page.route(`${baseUrl}/*`, (route) => {
      const performance = route.request().url().endsWith("/performance");
      return route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: `<!doctype html><html lang="en"><main>
          <h2>${performance ? "Actions performance metrics" : "Actions usage metrics"}</h2>
          <button id="period">${performance ? "Period: Last 30 days" : "Period: Current month"}</button>
          <p id="range">${performance ? "Showing data from 01.11.2026 to 28 минут назад" : "Showing data from <time>01.12.2026</time> to <relative-time>23 минуты назад</relative-time>"}</p>
          <div data-component="Card"><span id="metric-label">${performance ? "Avg job run time" : "Total minutes"}</span><span id="metric-value">${performance ? "2m 7s" : "96"}</span><p id="metric-caption">${performance ? "Average run time of jobs in this repository for last 30 days" : "Total minutes across all workflows in this repository for current month"}</p></div>
          <div role="tablist"><button role="tab" id="jobs-tab">Jobs</button><button role="tab" id="os-tab">Runtime OS</button></div>
          <input id="filter" placeholder="Search or filter" value="workflow:ci.yml">
          <table><thead><tr><th>Workflow</th><th id="metric-column">${performance ? "Avg run time" : "Total minutes"}</th><th>Runner type</th><th>Runtime OS</th></tr></thead>
          <tbody><tr><td><a id="workflow" href="/Browser-Test/Quick.js/actions/workflows/ci.yml">ci.yml</a></td><td id="duration">${performance ? "2m 8s" : "84"}</td><td id="runner">hosted</td><td id="os">linux</td></tr>
          <tr><td id="authored">Jobs</td><td>1</td></tr></tbody></table>
        </main></html>`
      });
    });
    await page.goto(`${baseUrl}/usage`);
    await expectTranslated(page, "#period", "Период: Текущий месяц");
    await expectTranslated(page, "#range", "Данные за период с 01.12.2026 по 23 минуты назад");
    await expectTranslated(page, "#metric-label", "Всего минут");
    await expectTranslated(page, "#metric-caption", "Время выполнения всех рабочих процессов этого репозитория в минутах за текущий месяц");
    await expectTranslated(page, "#jobs-tab", "Задания");
    await expectTranslated(page, "#os-tab", "ОС выполнения");
    await expectTranslated(page, "#filter", "Поиск или фильтр", "placeholder");
    assert.equal(await page.locator("#filter").inputValue(), "workflow:ci.yml");
    assert.equal(await page.locator("#workflow").textContent(), "ci.yml");
    assert.equal(await page.locator("#runner").textContent(), "hosted");
    assert.equal(await page.locator("#os").textContent(), "linux");
    assert.equal(await page.locator("#authored").textContent(), "Jobs");

    await page.goto(`${baseUrl}/performance`);
    await expectTranslated(page, "#period", "Период: Последние 30 дней");
    await expectTranslated(page, "#range", "Данные за период с 01.11.2026 по 28 минут назад");
    await expectTranslated(page, "#metric-label", "Среднее время выполнения задания");
    await expectTranslated(page, "#metric-column", "Среднее время выполнения");
    await expectTranslated(page, "#metric-value", "2 мин 7 с");
    await expectTranslated(page, "#duration", "2 мин 8 с");
    await expectTranslated(page, "#metric-caption", "Среднее время выполнения заданий в этом репозитории за последние 30 дней");
    await page.locator("#metric-value").evaluate((node) => { node.textContent = "2s"; });
    await expectTranslated(page, "#metric-value", "2 с");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryActionsMetrics };
