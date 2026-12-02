"use strict";

const assert = require("node:assert/strict");

const markup = {
  "/octoru-fixture-profile": `
    <div class="h-card">
      <h1><span class="vcard-fullname">Pinned</span></h1>
      <a id="followers" href="/octoru-fixture-profile?tab=followers"><span class="text-bold">2</span> followers</a>
      <a id="following" href="/octoru-fixture-profile?tab=following"><span class="text-bold">1</span> following</a>
    </div>
    <h2 id="pinned">Pinned</h2>`,
  "/search": `
    <div data-testid="desktop-filters">
      <li data-component="ActionList.Item"><a id="advanced-search" href="/search/advanced">Advanced search</a></li>
    </div>
    <a class="stargazersLink__fixture" href="/owner/project/stargazers" aria-label="21 stars">21</a>
    <div class="markdown-body"><a id="authored-search" href="/search/advanced">Advanced search</a></div>`,
  "/topics/octoru-fixture": `
    <h2 id="topic-count">Here are 756,260 public repositories matching this topic...</h2>`,
  "/marketplace": `
    <div class="header-content__fixture"><p id="marketplace-intro">Tools from the community and partners to simplify tasks and automate processes</p></div>
    <div data-component="Sidebar.Footer"><a id="create-extension" href="/marketplace/new">Create extension</a></div>
    <div data-testid="non-featured-item"><h3 id="authored-app">Create extension</h3></div>`
};

function discoveryFixtureForPath(pathname) {
  const main = markup[pathname];
  if (!main) return null;
  return '<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body><main>' + main + '</main></body></html>';
}

async function testDiscoveryUi(page, baseUrl, expectTranslated) {
  const goto = (path) => page.goto(baseUrl + path, { waitUntil: "domcontentloaded" });

  await goto("/octoru-fixture-profile");
  await expectTranslated(page, "#pinned", "Закреплённое");
  await expectTranslated(page, "#followers", "2 подписчика");
  await expectTranslated(page, "#following", "1 подписка");
  assert.equal(await page.locator(".vcard-fullname").textContent(), "Pinned");
  await page.locator("#followers .text-bold").evaluate((count) => { count.textContent = "21"; });
  await expectTranslated(page, "#followers", "21 подписчик");

  await goto("/search?q=octo");
  await expectTranslated(page, "#advanced-search", "Расширенный поиск");
  assert.equal(await page.locator(".stargazersLink__fixture").getAttribute("aria-label"), "21 звезда");
  assert.equal(await page.locator("#authored-search").textContent(), "Advanced search");

  await goto("/topics/octoru-fixture");
  await expectTranslated(page, "#topic-count", "Публичные репозитории по этой теме: 756,260...");

  await goto("/marketplace");
  await expectTranslated(page, "#marketplace-intro", "Инструменты сообщества и партнёров для упрощения задач и автоматизации");
  await expectTranslated(page, "#create-extension", "Создать расширение");
  assert.equal(await page.locator("#authored-app").textContent(), "Create extension");
}

module.exports = { discoveryFixtureForPath, testDiscoveryUi };
