"use strict";

const assert = require("node:assert/strict");

async function testProfileActivity(context, expectTranslated) {
  const url = "https://github.com/example";
  const page = await context.newPage();
  try {
    await page.route(url, (request) => request.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><main>
        <div class="flash" id="achievement">You unlocked new Achievements with private contributions! Show them off by including private contributions in your Profile in <a href="/settings/profile">Settings</a>.</div>
        <section class="contribution-activity-listing"><div class="TimelineItem"><div class="TimelineItem-body">
          <details open><summary id="commits">Created 36 commits in 1 repository</summary>
          <a id="commit-count" class="color-fg-muted" href="/example/project/commits">36 commits</a></details>
        </div></div><div class="TimelineItem"><div class="TimelineItem-body">
          <h4 id="first-opened">Opened their first pull request on GitHub in <a id="repository" href="/example/project" data-hovercard-type="repository">example/project</a> <span class="Label">Public</span></h4>
          <time id="date">Dec 2</time>
          <div class="Box"><h4 id="first-card">First pull request</h4><a class="markdown-title" id="pull-request-title" href="/example/project/pull/1" data-hovercard-type="pull_request">First pull request</a></div>
        </div></div><div class="TimelineItem"><div class="TimelineItem-body">
          <summary id="other-pr-count">Opened 6 other pull requests in 1 repository</summary>
          <span id="merged-count" class="color-fg-muted"><span class="State--merged">6</span> merged</span>
        </div></div>
        <p class="color-fg-muted text-center" id="no-activity">example had no activity during this period.</p></section>
        <div class="TimelineItem-body"><button id="authored">First pull request</button></div>
        <div role="menu"><button role="menuitemradio" id="all-languages">All languages</button><button role="menuitemradio" id="language">JavaScript</button></div>
      </main>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    for (const [id, text] of Object.entries({
      "achievement": "Вы получили новые достижения за вклад в приватные репозитории. Чтобы они были видны в профиле, разрешите показывать такой вклад. Для этого откройте Настройки.",
      "commits": "Создано 36 коммитов в 1 репозитории",
      "commit-count": "36 коммитов",
      "first-opened": "Первый запрос на слияние на GitHub открыт в example/project Публичный",
      "date": "2 декабря",
      "first-card": "Первый запрос на слияние",
      "other-pr-count": "Открыто 6 других запросов на слияние в 1 репозитории",
      "merged-count": "6 Слито",
      "no-activity": "example: за этот период не было активности.",
      "all-languages": "Все языки",
      "language": "JavaScript",
      "repository": "example/project",
      "pull-request-title": "First pull request",
      "authored": "First pull request"
    })) await expectTranslated(page, `#${id}`, text);
    assert.equal(await page.locator("#pull-request-title").getAttribute("href"), "/example/project/pull/1");
  } finally {
    await page.close();
  }
}

module.exports = { testProfileActivity };
