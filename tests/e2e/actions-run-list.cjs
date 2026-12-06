"use strict";

const assert = require("node:assert/strict");

async function testRepositoryActionsRunList(context, expectTranslated) {
  const page = await context.newPage();
  const repo = "/Browser-Test/Quick.js";
  const actions = `${repo}/actions`;
  const url = `https://github.com${actions}`;
  try {
    await page.route(url, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><main>
        <a id="new-workflow" class="btn" href="${actions}/new">New workflow</a>
        <aside class="Sidebar__fixture" aria-label="Actions"><div data-component="Sidebar">
          <nav data-component="Sidebar.Main">
            <div data-component="Sidebar.Item"><a id="workflow-name" href="${actions}/workflows/ci.yml">New workflow</a></div>
            <div data-component="Sidebar.Item"><a id="dependabot-name" href="${actions}/workflows/dependabot/dependabot-updates">Dependabot Updates</a></div>
            <div data-component="Sidebar.Item"><a id="custom-name" href="${actions}/workflows/dependabot.yml">Dependabot Updates</a></div>
            <div data-component="Sidebar.Item"><a id="attestations" href="${repo}/attestations">Attestations</a></div>
            <div data-component="Sidebar.Item"><a id="usage-metrics" href="${actions}/metrics/usage">Usage metrics</a></div>
            <div data-component="Sidebar.Item"><a id="performance-metrics" href="${actions}/metrics/performance">Performance metrics</a></div>
          </nav>
        </div></aside>
        <ul><li class="listItem__fixture ListItem__fixture">
          <div data-listview-item-title-container="true"><h3><a class="anchor__fixture" href="${actions}/runs/1000"><span id="run-title">Commit</span></a></h3></div>
          <div class="MainContent__fixture"><div class="inner__fixture"><div class="color-fg-muted">
            <strong id="run-name">Commit</strong><span>#84:</span><span id="commit-label">Commit</span><a id="commit" href="${repo}/commit/d6bd982">d6bd982</a><span id="pushed">pushed</span><span id="pushed-by">by</span><a id="actor" href="/By">By</a>
          </div></div></div>
          <div class="TimingMetadata__fixture">
            <span><svg class="octicon octicon-calendar"></svg><span id="not-duration">1m 17s</span></span>
            <span><svg class="octicon octicon-stopwatch"></svg><span id="duration">1m 0s</span></span>
          </div>
          <div class="ActionBar__fixture">
            <button id="more" data-component="IconButton" aria-haspopup="true" aria-labelledby="tooltip" title="More actions for workflow run 84"><svg class="octicon octicon-kebab-horizontal"></svg></button><span id="tooltip" data-component="Tooltip" aria-hidden="true">More actions for workflow run 84</span>
          </div>
        </li><li class="listItem__fixture ListItem__fixture">
          <div data-listview-item-title-container="true"><h3><a class="anchor__fixture" href="${actions}/runs/1001">Pull request was opened</a></h3></div>
          <div class="MainContent__fixture"><div class="inner__fixture"><div class="color-fg-muted">
            <strong>Dependabot Updates</strong><span>#36:</span><span id="standalone-by">by</span><a id="bot-account" href="/apps/dependabot">dependabot[bot]</a><span id="bot-label" data-component="Label">Bot</span>
          </div></div></div>
          <div class="TimingMetadata__fixture"><span><svg class="octicon octicon-stopwatch"></svg><span id="seconds">52s</span></span></div>
        </li></ul>
      </main></html>`
    }));

    await page.goto(url);
    await expectTranslated(page, "#new-workflow", "Новый рабочий процесс");
    await expectTranslated(page, "#dependabot-name", "Обновления Dependabot");
    await expectTranslated(page, "#attestations", "Аттестации артефактов");
    await expectTranslated(page, "#usage-metrics", "Метрики использования");
    await expectTranslated(page, "#performance-metrics", "Метрики производительности");
    await expectTranslated(page, "#commit-label", "Коммит");
    await expectTranslated(page, "#pushed", "отправлен");
    await expectTranslated(page, "#pushed-by", "· инициатор:");
    await expectTranslated(page, "#standalone-by", "инициатор:");
    await expectTranslated(page, "#bot-label", "Бот");
    await expectTranslated(page, "#tooltip", "Дополнительные действия для запуска 84");
    await expectTranslated(page, "#more", "Дополнительные действия для запуска 84", "title");
    await expectTranslated(page, "#duration", "1 мин 0 с");
    await expectTranslated(page, "#seconds", "52 с");

    const unchanged = {
      "workflow-name": "New workflow",
      "custom-name": "Dependabot Updates",
      "run-title": "Commit",
      "run-name": "Commit",
      "commit": "d6bd982",
      "actor": "By",
      "bot-account": "dependabot[bot]",
      "not-duration": "1m 17s"
    };
    for (const [id, text] of Object.entries(unchanged)) assert.equal(await page.locator(`#${id}`).textContent(), text);
    assert.equal(await page.locator("#more").getAttribute("aria-labelledby"), "tooltip");

    await page.locator("#duration").evaluate((node) => { node.textContent = "2h 3m 4s"; });
    await expectTranslated(page, "#duration", "2 ч 3 мин 4 с");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryActionsRunList };
