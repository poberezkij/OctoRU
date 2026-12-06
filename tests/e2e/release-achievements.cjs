"use strict";

const assert = require("node:assert/strict");

async function testReleaseAndAchievements(context, expectTranslated) {
  const page = await context.newPage();
  const show = async (url, html) => {
    await page.route(url, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8", body: `<!doctype html><main>${html}</main>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
  };
  try {
    await show("https://github.com/example/project/releases", `<a id="draft" data-component="LinkButton" href="/example/project/releases/new?tag=v3.0.4">Draft a new release</a>
      <div class="Box-body"><h2><a id="release-title" href="/example/project/releases/tag/v3.0.3">Draft a new release</a></h2></div>`);
    await expectTranslated(page, "#draft", "Создать черновик релиза");
    assert.equal(await page.locator("#draft").getAttribute("href"), "/example/project/releases/new?tag=v3.0.4");
    assert.equal(await page.locator("#release-title").textContent(), "Draft a new release");

    await show("https://github.com/example?tab=achievements", `<h2 id="earned">Earned achievements</h2>
      <details data-achievement-slug="starstruck"><summary class="achievement-card"><h3 id="badge">Starstruck</h3></summary>
      <div role="dialog" id="detail" aria-label="Starstruck details"></div></details>
      <div class="markdown-body"><h3 id="authored">Starstruck</h3></div>`);
    await expectTranslated(page, "#earned", "Полученные достижения");
    await expectTranslated(page, "#badge", "Звёздный проект");
    await expectTranslated(page, "#detail", "Подробнее о достижении «Звёздный проект»", "aria-label");
    assert.equal(await page.locator("#authored").textContent(), "Starstruck");
  } finally {
    await page.close();
  }
}

module.exports = { testReleaseAndAchievements };
