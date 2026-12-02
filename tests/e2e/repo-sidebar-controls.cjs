"use strict";

const assert = require("node:assert/strict");
const route = "/poberezkij/OctoRU/tree/sidebar-fixture";

function repoSidebarFixtureForPath(pathname) {
  if (pathname !== route) return null;
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Repository sidebar fixture</title>
<main>
  <div class="FilesSearchBox__fixture">
    <input id="sidebar-file-query" aria-label="Go to file" placeholder="Go to file" value="Go to file">
  </div>
  <a id="sidebar-file-finder" data-hotkey="t" href="/poberezkij/OctoRU/find/main">Go to file</a>
  <aside class="Layout-sidebar">
    <div class="BorderGrid-cell">
      <a id="sidebar-legacy-readme" href="#readme">Readme</a>
      <a id="sidebar-legacy-license" href="#license">License</a>
      <a id="sidebar-legacy-contributing" href="#contributing">Contributing</a>
      <a id="sidebar-legacy-security" href="#security">Security policy</a>
      <a id="sidebar-legacy-activity" href="/poberezkij/OctoRU/activity">Activity</a>
      <a id="sidebar-legacy-stars" href="/poberezkij/OctoRU/stargazers"><strong>109</strong> stars</a>
      <a id="sidebar-legacy-watchers" href="/poberezkij/OctoRU/watchers"><span class="Counter">4</span> watching</a>
      <a id="sidebar-legacy-forks" href="/poberezkij/OctoRU/forks">30 forks</a>
    </div>
  </aside>
  <div class="borderGrid__fixture">
    <div class="sidebarSection__fixture">
      <a href="/poberezkij/OctoRU/releases/tag/v3.0.3"><span id="sidebar-release-name">Latest</span><span id="sidebar-release-label" data-component="Label">Latest</span></a>
      <a id="sidebar-more-releases" href="/poberezkij/OctoRU/releases"><span>+10 releases</span></a>
    </div>
    <div class="sidebarSection__fixture">
      <div class="emptyState__packageFixture"><span id="sidebar-empty-packages">No packages published</span><br>
        <a id="sidebar-publish-package" href="https://docs.github.com/en/packages/quickstart"><span>Publish your first package</span></a>
      </div>
      <div class="packageList__fixture"><a id="sidebar-package-name" href="/users/poberezkij/packages/container/package/Activity">Activity</a></div>
    </div>
  </div>
  <article class="markdown-body"><a id="sidebar-authored" href="#license">License</a></article>
</main></html>`;
}

async function testRepoSidebarControls(page, baseUrl, expectTranslated) {
  await page.goto(baseUrl + route, { waitUntil: "domcontentloaded" });
  const labels = {
    "#sidebar-file-finder": "Перейти к файлу",
    "#sidebar-legacy-readme": "Открыть README",
    "#sidebar-legacy-license": "Лицензия",
    "#sidebar-legacy-contributing": "Вклад в проект",
    "#sidebar-legacy-security": "Политика безопасности",
    "#sidebar-legacy-activity": "Активность",
    "#sidebar-legacy-stars": "109 звёзд",
    "#sidebar-legacy-watchers": "4 наблюдателя",
    "#sidebar-legacy-forks": "30 форков",
    "#sidebar-release-label": "Последний",
    "#sidebar-more-releases": "Ещё 10 релизов",
    "#sidebar-empty-packages": "Пакеты не опубликованы",
    "#sidebar-publish-package": "Опубликовать первый пакет"
  };
  for (const [selector, expected] of Object.entries(labels)) {
    await expectTranslated(page, selector, expected);
  }
  await expectTranslated(page, "#sidebar-file-query", "Перейти к файлу", "placeholder");
  await expectTranslated(page, "#sidebar-file-query", "Перейти к файлу", "aria-label");
  assert.equal(await page.locator("#sidebar-file-query").inputValue(), "Go to file");
  assert.equal(await page.locator("#sidebar-release-name").textContent(), "Latest");
  assert.equal(await page.locator("#sidebar-package-name").textContent(), "Activity");
  assert.equal(await page.locator("#sidebar-authored").textContent(), "License");
}

module.exports = { repoSidebarFixtureForPath, testRepoSidebarControls };
