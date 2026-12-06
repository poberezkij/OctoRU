"use strict";

const assert = require("node:assert/strict");

async function testDashboardLocale(context, expectTranslated) {
  const page = await context.newPage();
  const url = "https://github.com/";
  const headline = "Per-model token breakdown in the AI usage REST API";
  const headlineUrl = "https://github.blog/changelog/2026-12-02-token-breakdown/";
  const billingUrl = "https://github.blog/changelog/2026-12-02-billing-usage-report-api-limited-to-the-past-24-months/";
  const emailHeadline = "Billing contact email verification is now available";
  const emailUrl = "https://blog.github.com/changelog/2026-12-04-billing-contact-emails-need-verification/";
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
        <aside id="changelog-panel">
          <div>Последние записи в журнале изменений</div>
          <ul>
            <li><span id="hours">15 hours ago</span><a id="tokens" href="${headlineUrl}">${headline}</a></li>
            <li><span id="hours-billing">17 hours ago</span><a id="billing" href="${billingUrl}">Billing usage report API limited to the past 24 months</a></li>
            <li><span id="hours-reports">17 hours ago</span><a id="reports" href="https://blog.github.com/changelog/2026-12-02-usage-reports-now-include-a-user-id-column/">Usage reports now include a user ID column</a></li>
            <li><span id="hours-actions">19 hours ago</span><a id="actions" href="https://github.blog/changelog/2026-12-02-github-actions-will-block-pull-request-target-by-default-in-affected-public-repo/">pull_request_target enforcement begins December 2</a></li>
            <li><a id="future" href="${billingUrl}">Billing usage report API limited to the past 48 months</a></li>
            <li><a id="unofficial" href="https://example.com/changelog/tokens/">${headline}</a></li>
            <li><a id="not-changelog" href="https://github.blog/news-insights/tokens/">${headline}</a></li>
            <li><a id="unknown-article" href="https://github.blog/changelog/other-entry/">Settings</a></li>
          </ul>
          <nav><a id="changelog" href="https://github.blog/changelog?utm_source=github#updates">Журнал изменений →</a></nav>
        </aside>
        <section>
          <p id="feed-date">5 hours ago</p>
          <a id="feed-article" href="${billingUrl}">Billing usage report API limited to the past 24 months</a>
        </section>
      </main>
      <template id="late-release-cards">
        <article class="feed-item">
          <div><a id="absolute-repo" href="https://github.com/example/project"><span>example</span>/<span>project</span></a>
          <span id="release-status-with-dot">published 2 releases ·</span> <button>Show more</button></div>
          <h3><a id="late-release-title" href="/example/project/releases/tag/v2">Read more</a></h3>
          <div>
            <div class="markdown-body"><p id="late-release-notes">published 2 releases ·</p><a id="late-authored-release-link" href="/example/project/releases/tag/v2">Read more</a></div>
            <div><button id="release-more-button" type="button">Read more</button></div>
          </div>
        </article>
        <article class="feed-item">
          <div><a href="https://github.com/example/project">example/project</a>
          <span id="split-release-status"><span>published</span> <strong id="release-count">3</strong> <span>releases</span></span></div>
          <div><a href="/example/project/releases/tag/v3">Example release</a></div>
        </article>
      </template>
      <template id="changelog-without-index">
        <article class="feed-item">
          <div class="dashboard-changelog markdown-body">
            <div>Latest from our changelog</div>
            <relative-time id="authored-time" datetime="2026-12-04T15:00:00Z">2 days ago</relative-time>
            <a id="authored-headline" href="${emailUrl}">${emailHeadline}</a>
          </div>
        </article>
        <div class="js-feed-item-component">
          <aside class="dashboard-changelog">
            <div id="changelog-heading-no-index">Latest from our changelog</div>
            <div><relative-time id="email-days" datetime="2026-12-04T15:00:00Z">2 days ago</relative-time><a id="billing-email" href="${emailUrl}">${emailHeadline}</a></div>
            <div><span id="apps-hours">14 hours ago</span><a id="app-tokens" href="//blog.github.com/changelog/2026-12-04-require-expiring-user-tokens-for-new-github-apps-and-oauth-apps-ga-ga/">New GitHub Apps and OAuth apps require expiring user tokens</a></div>
            <div><span id="metrics-hours">14 hours ago</span><a id="copilot-metrics" href="https://blog.github.com/changelog/2026-12-04-copilot-usage-metrics-api-adds-pull-request-activity-to-user-reports/">Copilot usage metrics API adds user pull request activity</a></div>
            <div><span id="vscode-hours">16 hours ago</span><a id="vscode-release" href="https://blog.github.com/changelog/2026-12-04-github-copilot-in-visual-studio-code-november-2026-releases/">GitHub Copilot in VS Code, November 2026 releases</a></div>
            <div><a id="tokens-wrapped" href="${headlineUrl}">
              <span id="hours-wrapped">20 hours ago</span><span id="tokens-wrapped-title">${headline}</span>
            </a></div>
          </aside>
        </div>
        <article class="feed-item">
          <div>Latest from our changelog</div>
          <div><time id="copied-hours">13 hours ago</time><a id="copied-headline" href="${emailUrl}">${emailHeadline}</a></div>
        </article>
      </template>
      <div id="pull-options" data-component="Tooltip" role="tooltip">Pull request options</div>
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

    await page.locator("main").evaluate((main) => {
      main.append(document.querySelector("#late-release-cards").content.cloneNode(true));
      document.querySelector("#changelog-panel").replaceWith(document.querySelector("#changelog-without-index").content.cloneNode(true));
    });
    for (const [id, text] of Object.entries({
      "absolute-repo": "example/project",
      "release-status-with-dot": "опубликовано 2 релиза ·",
      "split-release-status": "опубликовано 3 релиза",
      "release-more-button": "Читать далее",
      "late-release-title": "Read more",
      "late-release-notes": "published 2 releases ·",
      "late-authored-release-link": "Read more",
      "changelog-heading-no-index": "Последние записи в журнале изменений",
      "apps-hours": "14 часов назад",
      "metrics-hours": "14 часов назад",
      "vscode-hours": "16 часов назад",
      "billing-email": "Теперь можно подтвердить адрес электронной почты для связи по вопросам оплаты",
      "app-tokens": "Для новых приложений GitHub Apps и OAuth требуются пользовательские токены с ограниченным сроком действия",
      "copilot-metrics": "В API метрик использования Copilot появились данные о работе пользователей с запросами на слияние",
      "vscode-release": "Выпуски GitHub Copilot для VS Code за ноябрь 2026 года",
      "copied-headline": emailHeadline,
      "authored-headline": emailHeadline,
      "hours-wrapped": "20 часов назад",
      "tokens-wrapped-title": "Разбивка токенов по моделям в REST API статистики использования ИИ",
      "feed-date": "5 hours ago",
      "feed-article": "Billing usage report API limited to the past 24 months"
    })) await expectTranslated(page, `#${id}`, text);
    await expectTranslated(page, "#email-days", "ru", "lang");
    await page.evaluate(() => {
      customElements.define("relative-time", class extends HTMLElement {
        connectedCallback() {
          const label = document.createElement("span");
          label.setAttribute("part", "root");
          label.textContent = "2 days ago";
          this.attachShadow({ mode: "open" }).append(label);
          this.dispatchEvent(new Event("relative-time-updated", { bubbles: true, composed: true }));
        }
      });
    });
    const timestamp = page.locator("#email-days [part='root']");
    await timestamp.filter({ hasText: "2 дня назад" }).waitFor({ timeout: 6500 });
    await timestamp.evaluate((label) => { label.textContent = "5 days ago"; });
    await timestamp.filter({ hasText: "5 дней назад" }).waitFor({ timeout: 6500 });
    assert.equal(await page.locator("#authored-time").getAttribute("lang"), null);
    assert.equal(await page.locator("#authored-time [part='root']").textContent(), "2 days ago");
    assert.equal(await page.locator("#absolute-repo").getAttribute("href"), "https://github.com/example/project");
    assert.equal(await page.locator("#release-count").textContent(), "3");
    assert.equal(await page.locator("#tokens-wrapped").getAttribute("href"), headlineUrl);
  } finally {
    await page.close();
  }
}

module.exports = { testDashboardLocale };
