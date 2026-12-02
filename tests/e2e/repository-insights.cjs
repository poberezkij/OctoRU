"use strict";

const assert = require("node:assert/strict");

async function testRepositoryInsights(context, expectTranslated) {
  const root = "https://github.com/Browser-Test/Quick.js";
  const page = await context.newPage();
  const show = async (route, body) => {
    const url = `${root}/${route}`;
    await page.route(url, (request) => request.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><main>${body}</main>` }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
  };
  try {
    await show("pulse", `<div class="summaryBox__example"><p id="summary"><span>Excluding merges, </span><strong>1 author</strong><span> has pushed </span><strong>29 commits</strong><span> to main and </span><strong>29 commits</strong><span> to all branches.</span></p>
      <p id="lines"><span>On main, </span><strong>151 files</strong><span> have changed and there have been </span><a href="/Browser-Test/Quick.js/compare/rev...main"><strong>12&nbsp;007</strong> <strong>additions</strong><span> and </span><strong>6&nbsp;836</strong> <strong>deletions</strong></a></p></div>
      <h3 id="releases" class="conversationListHeading__case"><span><strong>5</strong> releases published by <strong id="people">2</strong> people</span></h3>
      <h3 id="merged" class="conversationListHeading__case"><span><strong>7</strong> <!-- -->pull requests merged<!-- --> by<!-- --> <strong>1</strong> person</span></h3>
      <a id="issue-title" class="markdown-title" href="/Browser-Test/Quick.js/issues/1">Open</a><p class="color-fg-muted">#1 commented on <relative-time>Dec 2, 2026</relative-time> • new comments</p>`);
    await expectTranslated(page, "#summary", "Без учёта слияний: 1 автор отправил 29 коммитов в main и 29 коммитов во все ветки.");
    await expectTranslated(page, "#lines", "В ветке main 151 файл с изменениями. Всего 12\u00a0007 добавленных строк и 6\u00a0836 удалённых строк");
    await expectTranslated(page, "#releases", "5 опубликованных релизов · 2 участника");
    await expectTranslated(page, "#merged", "7 объединённых запросов на слияние · 1 участник");
    await page.locator("#people").evaluate((count) => { count.textContent = "5"; });
    await expectTranslated(page, "#releases", "5 опубликованных релизов · 5 участников");
    assert.equal(await page.locator("#issue-title").textContent(), "Open");

    await show("graphs/contributors", `<h3 class="ChartCardTitleHeading__case" id="title">Commits over time</h3>
      <div class="ChartCardDescriptionText__case" id="range">Weekly from <!-- -->29 авг. 2026 г.<!-- --> to <!-- -->29 нояб. 2026 г.</div>
      <svg><g class="highcharts-axis-labels"><text id="month">Sep 2026</text></g><text class="highcharts-axis-title" id="axis">Contributions</text></svg>`);
    await expectTranslated(page, "#title", "Динамика коммитов");
    await expectTranslated(page, "#range", "По неделям с 29 авг. 2026 г. по 29 нояб. 2026 г.");
    await expectTranslated(page, "#month", "Сен 2026");
    await expectTranslated(page, "#axis", "Активность");

    await show("graphs/traffic", `<h3 id="clones">Clones in last 14 days</h3><div class="ChartCardDescriptionText__case" id="clone-count">31 Clones</div>
      <svg><g class="highcharts-axis-labels highcharts-xaxis-labels"><text id="date">11/18</text></g><text class="highcharts-axis-title" id="visitors">Unique visitors</text></svg>
      <table><thead><tr><th id="site">Site</th><th id="views">Views</th></tr></thead><tbody><tr><td id="domain">yandex.ru</td><td>201</td></tr></tbody></table>`);
    await expectTranslated(page, "#clones", "Клонирования за 14 дн.");
    await expectTranslated(page, "#clone-count", "31 клонирование");
    await expectTranslated(page, "#date", "18.11");
    await expectTranslated(page, "#visitors", "Уникальные посетители");
    await expectTranslated(page, "#site", "Сайт");
    assert.equal(await page.locator("#domain").textContent(), "yandex.ru");

    await show("community", `<div class="community-checklist"><p id="compare">Here’s how this project compares to <a href="https://opensource.guide">recommended community standards</a>.</p>
      <h3 id="additional">Additional community file</h3><p id="community-profile">What is <a href="https://docs.github.com/articles/viewing-your-community-profile">the community profile</a>?</p></div>`);
    await expectTranslated(page, "#compare", "Сравнение проекта и рекомендуемых стандартов сообщества.");
    await expectTranslated(page, "#additional", "Дополнительный файл сообщества");
    await expectTranslated(page, "#community-profile", "Что такое профиль сообщества?");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryInsights };
