"use strict";

const assert = require("node:assert/strict");

async function testRepositorySurfaceAudit(context, expectTranslated) {
  const root = "https://github.com/fixture-owner/interface-audit";
  const page = await context.newPage();

  async function check(path, markup, labels) {
    const url = root + path;
    await page.route(url, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><body><main>${markup}</main></body></html>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    for (const [selector, expected, attribute] of labels) {
      await expectTranslated(page, selector, expected, attribute);
    }
  }

  try {
    await check("", `
      <div class="sidebarSection__fixture">
        <a id="conduct" href="/fixture-owner/interface-audit#coc-ov-file"><span>Code of conduct</span></a>
        <a id="repo-report" href="/contact/report-content?report=repository"><span>Report repository</span></a>
        <a id="license" href="#MIT-1-ov-file"><span>MIT license</span></a>
      </div>
      <article class="markdown-body"><p id="project-content">Report repository</p></article>`, [
      ["#conduct", "Кодекс поведения"],
      ["#repo-report", "Пожаловаться на репозиторий"],
      ["#license", "Лицензия MIT"],
      ["#project-content", "Report repository"]
    ]);

    await check("/tree/main/src", `
      <div id="repos-split-pane-content">
        <h2 id="directory-actions" data-testid="screen-reader-heading">Directory actions</h2>
        <button data-testid="tree-overflow-menu-anchor" title="More options"></button>
        <div data-testid="directory-content"><table>
          <thead><tr><th id="directory-name">Name</th><th><div id="last-commit" title="Last commit message">Last commit message</div></th></tr></thead>
          <tbody><tr id="folder-row-0"><td><a data-testid="up-tree" aria-label="Parent directory" href="/fixture-owner/interface-audit/tree/main">..</a></td></tr>
            <tr><td class="react-directory-filename-cell" id="file-name">Name</td></tr></tbody>
        </table></div>
      </div>`, [
      ["#directory-actions", "Действия с папкой"],
      ["[data-testid='tree-overflow-menu-anchor']", "Дополнительные параметры", "title"],
      ["#directory-name", "Имя"],
      ["#last-commit", "Сообщение последнего коммита"],
      ["#last-commit", "Сообщение последнего коммита", "title"],
      ["[data-testid='up-tree']", "Родительская папка", "aria-label"],
      ["#file-name", "Name"]
    ]);

    await check("/blob/main/src/file.js", `
      <div id="repos-file-tree-sidebar">
        <div id="repos-file-tree"><input id="file-lookup" role="combobox" aria-label="Go to file" placeholder="Go to file" value="src/file.js"></div>
        <div id="splitter" data-component="PageLayout.DragHandle" role="slider" aria-label="Draggable pane splitter"></div>
      </div>
      <div id="repos-sticky-header">
        <h2 id="metadata" data-testid="screen-reader-heading">File metadata and controls</h2>
        <ul id="file-mode" data-component="SegmentedControl" aria-label="File view"><li><button id="blame">Blame</button></li></ul>
        <button data-testid="more-file-actions-button" title="More file actions"></button>
      </div>
      <pre id="source-code">Blame</pre>`, [
      ["#file-lookup", "Перейти к файлу", "aria-label"],
      ["#file-lookup", "Перейти к файлу", "placeholder"],
      ["#file-lookup", "src/file.js", "value"],
      ["#splitter", "Перетаскиваемый разделитель панелей", "aria-label"],
      ["#metadata", "Сведения о файле и управление им"],
      ["#file-mode", "Режим просмотра файла", "aria-label"],
      ["#blame", "История строк"],
      ["[data-testid='more-file-actions-button']", "Дополнительные действия с файлом", "title"],
      ["#source-code", "Blame"]
    ]);

    await check("/commits/main/src/file.js", `
      <div data-component="Stack">
        <div><span id="file-history-prefix" class="fgColor-default no-wrap">History for</span> <a id="file-history-name" href="/fixture-owner/interface-audit/blob/main/src/file.js">src/file.js</a></div>
      </div>
      <h3 data-testid="commit-note-title">End of commit history for this file</h3>
      <button data-testid="checks-status-badge-button" aria-label="Status checks: success"></button>`, [
      ["#file-history-prefix", "История файла"],
      ["#file-history-name", "src/file.js"],
      ["[data-testid='commit-note-title']", "Конец истории коммитов для этого файла"],
      ["[data-testid='checks-status-badge-button']", "Проверки статуса пройдены", "aria-label"]
    ]);

    await check("/commit/4b7cd2a", `
      <h1 id="commit-heading" data-component="PH_Title">Commit <span class="text-mono">4b7cd2a</span></h1>
      <div id="diff-file-tree-filter"><input id="filter" placeholder="Filter files…"></div>
      <div id="diff_file_tree"><ul id="diff-tree" role="tree" aria-label="File Tree"></ul></div>
      <div id="comments"><div id="comments-heading" class="h4">Comments</div><div class="markdown-body" id="comment-text">Comments</div></div>
      <div role="dialog"><h2 id="checks-summary" data-component="Dialog.Title">All checks have passed</h2></div>`, [
      ["#commit-heading", "Коммит 4b7cd2a"],
      ["#filter", "Фильтровать файлы…", "placeholder"],
      ["#diff-tree", "Дерево файлов", "aria-label"],
      ["#comments-heading", "Комментарии"],
      ["#comment-text", "Comments"],
      ["#checks-summary", "Все проверки пройдены"]
    ]);

    const releasesDocs = "https://docs.github.com/repositories/releasing-projects-on-github/about-releases";
    await check("/releases", `
      <aside id="release-nav" aria-label="Releases and tags navigation">
        <nav id="release-tabs" data-component="Sidebar.Main" aria-label="Releases and tags"></nav>
      </aside>
      <div data-pjax data-hpc>
        <div class="blankslate mx-auto tmp-mx-auto" data-view-component="true">
          <svg class="octicon octicon-tag blankslate-icon" aria-hidden="true"></svg>
          <h2 id="empty-releases-title" data-view-component="true">There aren’t any releases here</h2>
          <p id="empty-releases-description">You can create a release to package software, along with release notes and links to binary files, for other people to use. Learn more about releases in <a id="empty-releases-docs" class="Link--inTextBlock" href="${releasesDocs}">our docs</a>.</p>
        </div>
        <div class="markdown-body">
          <h2 id="release-notes-heading">There aren’t any releases here</h2>
          <a id="release-notes-docs" href="${releasesDocs}">our docs</a>
        </div>
      </div>`, [
      ["#release-nav", "Навигация по релизам и тегам", "aria-label"],
      ["#release-tabs", "Релизы и теги", "aria-label"],
      ["#empty-releases-title", "Релизов пока нет"],
      ["#empty-releases-description", "В релизе можно опубликовать готовую версию программы, примечания к выпуску и ссылки на файлы для скачивания. Подробнее о релизах читайте в документации GitHub."],
      ["#empty-releases-docs", "документации GitHub"],
      ["#release-notes-heading", "There aren’t any releases here"],
      ["#release-notes-docs", "our docs"]
    ]);
    assert.equal(await page.locator("#empty-releases-docs").getAttribute("href"), releasesDocs);

    await check("/wiki", `
      <div id="wiki-wrapper">
        <nav id="wiki-pages-box"><h2 id="wiki-pages-box-heading"><button id="wiki-pages-control"></button>
          <tool-tip id="wiki-pages-tooltip" data-view-component="true" for="wiki-pages-control">Wiki pages</tool-tip>
          <span id="wiki-pages">Pages</span>
        </h2></nav>
        <div class="markdown-body"><h3 id="authored-wiki-title">Pages</h3></div>
      </div>`, [
      ["#wiki-pages-tooltip", "Страницы вики"],
      ["#wiki-pages", "Страницы"],
      ["#authored-wiki-title", "Pages"]
    ]);

    await check("/security/advisories", `
      <div id="advisories">
        <div class="Subhead-description">View known security vulnerabilities and report new vulnerabilities privately to maintainers.</div>
        <a id="vulnerability-report" class="Button" href="/fixture-owner/interface-audit/security/advisories/new">Report a vulnerability</a>
      </div>`, [
      ["#advisories .Subhead-description", "Просматривайте известные уязвимости и сообщайте о новых сопровождающим проекта в закрытом порядке."],
      ["#vulnerability-report", "Сообщить об уязвимости"]
    ]);
  } finally {
    await page.close();
  }
}

module.exports = { testRepositorySurfaceAudit };
