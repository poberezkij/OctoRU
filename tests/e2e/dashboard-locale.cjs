"use strict";

const assert = require("node:assert/strict");

async function testDashboardLocale(context, expectTranslated) {
  const page = await context.newPage();
  const url = "https://github.com/";
  const headline = "Per-model token breakdown in the AI usage REST API";
  const billingUrl = "https://github.blog/changelog/2026-12-02-billing-usage-report-api-limited-to-the-past-24-months/";
  try {
    await page.route(url, (request) => request.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><header class="AppHeader"><nav><a href="/issues">Issues</a><a href="/pulls">Pull requests</a></nav></header><main>
        <section>
          <div>
            <span>Запросы на слияние</span>
            <a id="view-all" href="https://github.com/pulls?filter=assigned">View all</a>
            <button aria-labelledby="pull-options"><svg class="octicon octicon-filter" aria-hidden="true"></svg></button>
          </div>
          <p id="no-pulls">No pull requests found, try a different filter.</p>
          <a id="authored-pull-title" href="/example/project/pull/1">Settings</a>
        </section>
        <section>
          <div>
            <span>Задачи</span>
            <a id="view-all-issues" href="/issues">View all</a>
            <button aria-labelledby="issue-options"><svg class="octicon octicon-filter" aria-hidden="true"></svg></button>
          </div>
          <div><a id="authored-issue-title" href="/example/project/issues/17">Updated</a>
          <small id="issue-meta">example/project#17 · Opened by 7biker7-jpg · Updated 13 часов назад</small></div>
          <div><a href="/example/project/issues/18">Unread</a>
          <small id="issue-meta-split"><span>example/project#18</span> · Opened by <a href="/example">example</a> · Updated <time>21 hours ago</time></small></div>
        </section>
        <div role="menu"><button id="switch" role="menuitem">Switch to classic dashboard</button><button id="try" role="menuitem">Try the new dashboard</button></div>
        <article class="feed-item">
          <div><a href="/example/project">example/project</a> <span id="published">published 3 releases</span> · <button>Show more</button></div>
          <h3><a id="authored-release-title" href="/example/project/releases/tag/v1">Read more</a></h3>
          <div><div class="markdown-body"><p id="release-text">Read more</p><a id="authored-release-link" href="/example/project/releases/tag/another">Read more</a></div>
          <a id="release-more" href="/example/project/releases/tag/v1">Read more</a></div>
        </article>
        <aside>
          <div>Последние записи в журнале изменений</div>
          <ul>
            <li><span id="hours">15 hours ago</span><a id="tokens" href="https://github.blog/changelog/2026-12-02-token-breakdown/">${headline}</a></li>
            <li><span id="hours-billing">17 hours ago</span><a id="billing" href="${billingUrl}">Billing usage report API limited to the past 24 months</a></li>
            <li><span id="hours-reports">17 hours ago</span><a id="reports" href="https://blog.github.com/changelog/2026-12-02-usage-reports-now-include-a-user-id-column/">Usage reports now include a user ID column</a></li>
            <li><span id="hours-actions">19 hours ago</span><a id="actions" href="https://github.blog/changelog/2026-12-02-github-actions-will-block-pull-request-target-by-default-in-affected-public-repo/">pull_request_target enforcement begins December 2</a></li>
            <li><a id="future" href="${billingUrl}">Billing usage report API limited to the past 48 months</a></li>
            <li><a id="unofficial" href="https://example.com/changelog/tokens/">${headline}</a></li>
            <li><a id="not-changelog" href="https://github.blog/news-insights/tokens/">${headline}</a></li>
            <li><a id="unknown-article" href="https://github.blog/changelog/other-entry/">Settings</a></li>
          </ul>
          <div><a id="changelog" href="https://github.blog/changelog?utm_source=github#updates">Журнал изменений →</a></div>
        </aside>
        <section>
          <p id="feed-date">5 hours ago</p>
          <a id="feed-article" href="${billingUrl}">Billing usage report API limited to the past 24 months</a>
        </section>
      </main><div id="pull-options" data-component="Tooltip" role="tooltip">Pull request options</div>
      <div id="issue-options" data-component="Tooltip" role="tooltip">Issue options</div>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    for (const [id, text] of Object.entries({
      "view-all": "Посмотреть все",
      "pull-options": "Параметры запросов на слияние",
      "no-pulls": "Запросы на слияние не найдены. Попробуйте другой фильтр.",
      "authored-pull-title": "Settings",
      "view-all-issues": "Посмотреть все",
      "issue-options": "Параметры задач",
      "authored-issue-title": "Updated",
      "issue-meta": "example/project#17 · Открыто пользователем 7biker7-jpg · Обновлено 13 часов назад",
      "issue-meta-split": "example/project#18 · Открыто пользователем example · Обновлено 21 час назад",
      "switch": "Переключиться на классическую главную страницу",
      "try": "Попробовать новую главную страницу",
      "published": "опубликовано 3 релиза",
      "authored-release-title": "Read more",
      "release-text": "Read more",
      "authored-release-link": "Read more",
      "release-more": "Читать далее",
      "hours": "15 часов назад",
      "hours-billing": "17 часов назад",
      "hours-reports": "17 часов назад",
      "hours-actions": "19 часов назад",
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
    await page.locator("#published").evaluate((label) => { label.textContent = "published 21 releases"; });
    await expectTranslated(page, "#published", "опубликовано 21 релиз");
    await page.locator("#billing").evaluate((link) => { link.href = "https://example.com/changelog/billing/"; });
    await expectTranslated(page, "#billing", "Billing usage report API limited to the past 24 months");
  } finally {
    await page.close();
  }
}

module.exports = { testDashboardLocale };
