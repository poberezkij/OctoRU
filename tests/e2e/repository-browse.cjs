"use strict";

const assert = require("node:assert/strict");
const repo = "/poberezkij/OctoRU";

const fixtures = {
  [repo + "/pull/77/files"]: {
    html: '<h1><span id="authored" class="markdownTitle__fixture">Checks</span></h1>' +
      '<div data-component="PageHeader.Description"><div class="fgColor-muted" id="summary">merged 21 commits into</div>' +
      '<div class="fgColor-muted"><a id="branch" data-component="BranchName" href="' + repo + '/tree/Checks">Checks</a></div></div>' +
      '<div class="diffbar"><details><summary id="change-scope">Changes from <strong>all commits</strong></summary></details>' +
      '<details><summary id="file-filter">File filter</summary></details></div>' +
      '<file-tree><nav><ul role="tree" aria-label="File Tree"><li role="treeitem">' +
      '<a href="#diff-file" id="filename" class="ActionList-content">Files changed</a></li></ul></nav></file-tree>' +
      '<div class="file-header"><div class="file-info"><span id="diff-count" class="sr-only">1,595 changes: 798 additions &amp; 797 deletions</span>' +
      '<a id="filename-in-heading" class="Truncate-text">Files changed</a></div></div>',
    text: {
      "#authored": "Checks",
      "#summary": "объединил(а) 21 коммит в",
      "#branch": "Checks",
      "#change-scope": "Изменения из всех коммитов",
      "#file-filter": "Фильтр файлов",
      "#filename": "Files changed",
      "#filename-in-heading": "Files changed",
      "#diff-count": "Изменений: 1,595, добавлено 798, удалено 797"
    },
    aria: { "[role='tree']": "Дерево файлов" }
  },
  [repo + "/issues/77"]: {
    html: '<h1><bdi id="authored" data-testid="issue-title">Metadata</bdi></h1>' +
      '<div data-testid="issue-viewer-metadata-pane"><h2 id="metadata">Metadata</h2>' +
      '<span class="developmentHelpText__fixture" id="development">No branches or pull requests</span></div>' +
      '<div data-testid="sticky-sidebar"><div data-testid="sidebar-types-section"><span id="no-type" class="emptyText__fixture">No type</span></div>' +
      '<div data-testid="sidebar-projects-section"><span id="no-projects" class="emptyText__fixture">No projects</span></div></div>',
    text: {
      "#authored": "Metadata",
      "#metadata": "Сведения",
      "#development": "Связанных веток и запросов на слияние нет",
      "#no-type": "Тип не указан",
      "#no-projects": "Проектов нет"
    }
  },
  [repo + "/branches/fixture"]: {
    html: '<table><thead data-component="Table.Head"><tr><th id="status">Check status</th></tr></thead>' +
      '<tbody><tr><td><a id="authored" href="' + repo + '/tree/Check-status">Check status</a></td></tr></tbody></table>',
    text: { "#status": "Статус проверок", "#authored": "Check status" }
  },
  [repo + "/releases/tag/fixture"]: {
    html: '<div class="Box-body"><div data-turbo-frame="repo-content-turbo-frame"><h1 id="authored" class="d-inline">Latest</h1></div>' +
      '<a href="' + repo + '/releases/latest"><span class="Label" id="latest">Latest</span></a>' +
      '<details><summary role="button" id="assets">Assets</summary></details>' +
      '<a id="source" href="' + repo + '/archive/refs/tags/fixture.zip">Source code</a>' +
      '<a id="asset-filename" href="' + repo + '/releases/download/fixture/Assets">Assets</a></div>',
    text: { "#authored": "Latest", "#latest": "Последний", "#assets": "Файлы релиза", "#source": "Исходный код", "#asset-filename": "Assets" }
  },
  [repo + "/commits/fixture"]: {
    html: '<h2 id="date">Commits on Dec 2, 2026</h2><ul><li data-testid="commit-row-item">' +
      '<a id="authored" href="' + repo + '/commit/123abcd">All users</a>' +
      '<div class="CommitAttributionContainer__fixture"><span id="committed">committed</span></div></li></ul>',
    text: { "#date": "Коммиты за 2 декабря 2026", "#authored": "All users", "#committed": "добавил(а) коммит" }
  }
};

function repositoryBrowseFixtureForPath(pathname) {
  const fixture = fixtures[pathname];
  return fixture && '<!doctype html><html lang="en"><meta charset="utf-8"><title>Repo fixture</title><main>' + fixture.html + "</main></html>";
}

async function testRepositoryBrowse(page, baseUrl, expectTranslated) {
  for (const [pathname, fixture] of Object.entries(fixtures)) {
    await page.goto(baseUrl + pathname, { waitUntil: "domcontentloaded", timeout: 45000 });
    for (const [selector, expected] of Object.entries(fixture.text)) {
      await expectTranslated(page, selector, expected);
    }
    for (const [selector, expected] of Object.entries(fixture.aria || {})) {
      assert.equal(await page.locator(selector).getAttribute("aria-label"), expected);
    }
  }
}

module.exports = { repositoryBrowseFixtureForPath, testRepositoryBrowse };
