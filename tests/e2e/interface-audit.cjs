"use strict";

const assert = require("node:assert/strict");

async function testInterfaceAuditSurfaces(context, expectTranslated) {
  const page = await context.newPage();
  const show = async (url, markup) => {
    await page.route(url, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><main>${markup}</main>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
  };

  try {
    const search = "https://github.com/search?q=State&type=repositories";
    await show(search, `<div class="search-results-page">
      <h1 id="search-title" class="sr-only">repositories Search Results · State</h1>
      <ul data-testid="desktop-filters"><li data-component="ActionList.Group">
        <h3 id="state">State</h3><div data-component="ActionList.Item"><div id="close-reason" aria-label="Close reason">Close reason</div></div>
      </li></ul>
      <div id="splitter" data-component="PageLayout.DragHandle" role="slider" aria-label="Draggable pane splitter"></div>
      <span id="results" class="inlineDisplay__abc">22 results</span>
      <aside class="headerContent__abc">
        <h3 id="empty">Your search did not match any <span id="category">repositories</span></h3>
        <p id="resource" class="description__abc">However we found <a href="/resources">ai resource</a> that matched your search query. Alternatively try one of the tips below.</p>
      </aside>
      <div class="signInContainer__abc"><span id="code-sign-in">Sign in to search code on GitHub</span></div>
      <div class="search-title"><h2 id="user-title">Close reason</h2></div>
      <p class="markdown-body" id="user-search">Your search did not match any</p>
    </div>`);
    await expectTranslated(page, "#search-title", "Результаты поиска · Репозитории · State");
    await expectTranslated(page, "#state", "Статус");
    await expectTranslated(page, "#close-reason", "Причина закрытия", "aria-label");
    await expectTranslated(page, "#splitter", "Перетаскиваемый разделитель панелей", "aria-label");
    await expectTranslated(page, "#results", "22 результата");
    await expectTranslated(page, "#empty", "По вашему запросу ничего не найдено в категории Репозитории");
    await expectTranslated(page, "#code-sign-in", "Войдите, чтобы искать код на GitHub");
    assert.equal(await page.locator("#user-search").textContent(), "Your search did not match any");
    assert.equal(await page.locator("#user-title").textContent(), "Close reason");
    assert.equal(await page.locator("#resource a").getAttribute("href"), "/resources");

    await show("https://github.com/example/project/issues", `
      <ul><li id="issue-row" class="listItem__abc unreadBorder__abc" aria-label="Close reason. More information available below.">
        <span id="unread" class="sr-only">Unread</span>
        <a id="issue-title" data-testid="listitem-title-link" href="/example/project/issues/18">Close reason</a>
      </li></ul>
      <div data-component="Banner.Content"><h2 data-component="Banner.Title"><span id="errors">Filter contains 2 issues:</span></h2></div>`);
    await expectTranslated(page, "#issue-row", "Close reason. Подробности ниже.", "aria-label");
    await expectTranslated(page, "#issue-title", "Close reason");
    await expectTranslated(page, "#unread", "Есть непрочитанные изменения");
    await expectTranslated(page, "#errors", "Ошибки в фильтре (2):");

    await show("https://github.com/example/project/compare/main...feature", `
      <div class="compare-show-header"><h1 id="compare-title">Comparing changes</h1></div>
      <div class="file-header">
        <div class="file-info">
          <button id="toggle" aria-label="Toggle diff contents"></button>
          <a id="file-name" class="Truncate-text" title="Filter changed files">Filter changed files</a>
          <span id="changes" class="sr-only">2 changes: 1 addition &amp; 1 deletion</span>
        </div>
      </div>
      <file-tree role="tree"><input id="diff-filter" data-target="diff-layout.fileTreePathFilter" placeholder="Filter changed files" value="Filter changed files"></file-tree>
      <table class="diff-table"><thead class="sr-only"><tr><th id="diff-line">Diff line number</th></tr></thead>
        <tbody><tr class="js-expandable-line"><td><a id="expander" class="directional-expander" aria-label="Expand Up"></a></td></tr>
        <tr><td id="code" class="blob-code">Diff line number</td></tr></tbody></table>`);
    await expectTranslated(page, "#compare-title", "Сравнение изменений");
    await expectTranslated(page, "#toggle", "Показать или скрыть изменения", "aria-label");
    await expectTranslated(page, "#diff-filter", "Фильтровать изменённые файлы", "placeholder");
    await expectTranslated(page, "#changes", "2 изменения, добавлено строк: 1, удалено строк: 1");
    await expectTranslated(page, "#diff-line", "Номер строки в сравнении");
    await expectTranslated(page, "#expander", "Развернуть вверх", "aria-label");
    assert.equal(await page.locator("#code").textContent(), "Diff line number");
    assert.equal(await page.locator("#file-name").getAttribute("title"), "Filter changed files");
    assert.equal(await page.locator("#diff-filter").inputValue(), "Filter changed files");

    await show("https://github.com/example/project/actions", `
      <div role="group" aria-label="Workflow runs results" id="runs"></div>
      <ul class="Items__abc"><li id="run" class="listItem__abc ListItem__abc" aria-label="completed successfully: Run 42 of CI. Keep  authored spaces"><a href="/example/project/actions/runs/42">Keep authored title</a></li></ul>`);
    await expectTranslated(page, "#runs", "Результаты поиска запусков", "aria-label");
    await expectTranslated(page, "#run", "Успешно завершён. Запуск 42 · CI. Keep  authored spaces", "aria-label");
    assert.equal(await page.locator("#run a").textContent(), "Keep authored title");
    assert.equal(await page.locator("#run a").getAttribute("href"), "/example/project/actions/runs/42");

    await show("https://github.com/orgs/example/projects/1", `
      <h1 id="custom-project" class="SanitizedHtml__abc">View filters</h1>
      <a id="custom-view" data-component="TabNav.Link" class="tabNavLink__abc" role="tab" title="View filters">View filters</a>
      <div role="region" aria-label="View filters" id="view-region"><input id="project-filter" role="combobox" placeholder="Filter by keyword or by field" value="is:open"></div>`);
    await expectTranslated(page, "#view-region", "Фильтры представления", "aria-label");
    await expectTranslated(page, "#project-filter", "Фильтровать по ключевому слову или полю", "placeholder");
    assert.equal(await page.locator("#custom-project").textContent(), "View filters");
    assert.equal(await page.locator("#custom-view").getAttribute("title"), "View filters");
    assert.equal(await page.locator("#project-filter").inputValue(), "is:open");

    await show("https://gist.github.com/example/abcdef", `
      <div class="gist-content"><div class="file"><div class="file-header">
        <a id="raw" href="https://gist.githubusercontent.com/example/abcdef/raw/file">Raw</a>
      </div><div class="render-notice" id="truncate">This file has been truncated, but you can <a href="/example/abcdef/raw/file">view the full file</a>.</div>
      <div class="blob-code" id="gist-code">This file has been truncated, but you can</div></div></div>`);
    await expectTranslated(page, "#raw", "Исходный текст");
    await expectTranslated(page, "#truncate", "Файл показан не полностью. Можно открыть файл целиком.");
    assert.equal(await page.locator("#gist-code").textContent(), "This file has been truncated, but you can");
  } finally {
    await page.close();
  }
}

module.exports = { testInterfaceAuditSurfaces };
