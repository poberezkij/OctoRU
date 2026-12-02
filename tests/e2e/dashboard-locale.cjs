"use strict";

const assert = require("node:assert/strict");

async function testDashboardLocale(context, expectTranslated) {
  const page = await context.newPage();
  const url = "https://github.com/dashboard";
  const headline = "Per-model token breakdown in the AI usage REST API";
  const billingUrl = "https://github.blog/changelog/2026-12-02-billing-usage-report-api-limited-to-the-past-24-months/";
  try {
    await page.route(url, (request) => request.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><main>
        <section>
          <h2>Pull requests</h2>
          <a id="view-all" href="/pulls">View all</a>
          <button aria-labelledby="pull-options"><svg aria-hidden="true"></svg></button>
          <p id="no-pulls">No pull requests found, try a different filter.</p>
          <a id="authored-pull-title" href="/example/project/pull/1">Settings</a>
        </section>
        <div role="menu"><button id="switch" role="menuitem">Switch to classic dashboard</button></div>
        <aside>
          <h2>Latest from our changelog</h2>
          <ul>
            <li><span id="hours">5 hours ago</span><a id="tokens" href="https://github.blog/changelog/2026-12-02-token-breakdown/">${headline}</a></li>
            <li><a id="billing" href="${billingUrl}">Billing usage report API limited to the past 24 months</a></li>
            <li><a id="reports" href="https://blog.github.com/changelog/2026-12-02-usage-reports-now-include-a-user-id-column/">Usage reports now include a user ID column</a></li>
            <li><a id="actions" href="https://github.blog/changelog/2026-12-02-github-actions-will-block-pull-request-target-by-default-in-affected-public-repo/">pull_request_target enforcement begins December 2</a></li>
            <li><a id="future" href="${billingUrl}">Billing usage report API limited to the past 48 months</a></li>
            <li><a id="unofficial" href="https://example.com/changelog/tokens/">${headline}</a></li>
            <li><a id="not-changelog" href="https://github.blog/news-insights/tokens/">${headline}</a></li>
            <li><a id="unknown-article" href="https://github.blog/changelog/other-entry/">Settings</a></li>
          </ul>
          <a id="changelog" href="https://github.blog/changelog/">View changelog →</a>
        </aside>
        <section>
          <p id="feed-date">5 hours ago</p>
          <a id="feed-article" href="${billingUrl}">Billing usage report API limited to the past 24 months</a>
        </section>
      </main><div id="pull-options" data-component="Tooltip" role="tooltip">Pull request options</div>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    for (const [id, text] of Object.entries({
      "view-all": "Посмотреть все",
      "pull-options": "Параметры запросов на слияние",
      "no-pulls": "Запросы на слияние не найдены. Попробуйте другой фильтр.",
      "authored-pull-title": "Settings",
      "switch": "Переключиться на классическую главную страницу",
      "hours": "5 часов назад",
      "tokens": "Разбивка токенов по моделям в REST API статистики использования ИИ",
      "billing": "API отчётов о расходах возвращает данные только за последние 24 месяца",
      "reports": "В отчётах об использовании появился столбец с ID пользователя",
      "actions": "Ограничения для pull_request_target вступают в силу 2 декабря",
      "changelog": "Журнал изменений →",
      "future": "Billing usage report API limited to the past 48 months",
      "unknown-article": "Settings",
      "unofficial": headline,
      "not-changelog": headline,
      "feed-article": "Billing usage report API limited to the past 24 months",
      "feed-date": "5 hours ago"
    })) await expectTranslated(page, `#${id}`, text);
    assert.equal(await page.locator("#billing").getAttribute("href"), billingUrl);
    await page.locator("#hours").evaluate((label) => { label.textContent = "21 hours ago"; });
    await expectTranslated(page, "#hours", "21 час назад");
    await page.locator("#billing").evaluate((link) => { link.href = "https://example.com/changelog/billing/"; });
    await expectTranslated(page, "#billing", "Billing usage report API limited to the past 24 months");
  } finally {
    await page.close();
  }
}

module.exports = { testDashboardLocale };
