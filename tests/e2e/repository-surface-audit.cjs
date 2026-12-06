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
      <nav aria-label="Repository" data-variant="inset" data-overflow-mode="wrap">
        <a id="repo-agents-tab" data-tab-item="agents" data-turbo-frame="repo-content-turbo-frame" href="/fixture-owner/interface-audit/agents">
          <span data-component="text" data-content="Agents">Agents</span>
        </a>
        <a id="repo-agents-name" href="/fixture-owner/Agents">Agents</a>
      </nav>
      <div class="sidebarSection__fixture">
        <a id="conduct" href="/fixture-owner/interface-audit#coc-ov-file"><span>Code of conduct</span></a>
        <a id="repo-report" href="/contact/report-content?report=repository"><span>Report repository</span></a>
        <a id="license" href="#MIT-1-ov-file"><span>MIT license</span></a>
        <button id="repo-details-trigger" data-telemetry-action="code_view.sidebar.open_edit_about_dialog" aria-label="Edit repository metadata"></button>
      </div>
      <article class="markdown-body"><p id="project-content">Report repository</p><h3 id="authored-agents">Agents</h3></article>
      <div role="dialog" aria-labelledby="repo-details-title">
        <h2 id="repo-details-title">Edit repository details</h2>
        <div>
          <label for="repo-description-input">Description</label>
          <input id="repo-description-input" maxlength="350" value="Edit repository details" placeholder="Short description of this repository">
          <span id="repo-description-counter" aria-live="polite">187<!-- --> characters remaining</span>
        </div>
        <div>
          <label for="repo-website-input">Website</label>
          <input id="repo-website-input" type="url" value="https://example.org/releases" placeholder="Enter a valid URL">
          <label><input type="checkbox"><span id="repo-pages-label">Use your GitHub Pages website</span></label>
        </div>
        <div>
          <label id="topicAutocompleteLabel">Topics</label>
          <span id="repo-topic-chip" data-is-remove-btn="true">Deployments</span>
          <input id="repo-topic-input" role="combobox" placeholder="Add topics" aria-label="Add topics" value="Releases">
        </div>
        <fieldset>
          <legend id="repo-details-sections">Include in the home page</legend>
          <label><input type="checkbox" checked>Releases</label>
          <label id="repo-deployments-label"><input id="repo-deployments" type="checkbox">Deployments</label>
          <label><input type="checkbox" checked>Packages</label>
        </fieldset>
      </div>
      <ul role="listbox" aria-labelledby="topicAutocompleteLabel"><li id="repo-topic-option" role="option">Releases</li></ul>
      <div role="dialog"><h2 id="other-dialog-title">Edit repository details</h2><label id="other-deployments">Deployments</label></div>`, [
      ["#repo-agents-tab", "Агенты"],
      ["#repo-agents-name", "Agents"],
      ["#authored-agents", "Agents"],
      ["#conduct", "Кодекс поведения"],
      ["#repo-report", "Пожаловаться на репозиторий"],
      ["#license", "Лицензия MIT"],
      ["#project-content", "Report repository"],
      ["#repo-details-trigger", "Изменить сведения о репозитории", "aria-label"],
      ["#repo-details-title", "Изменить сведения о репозитории"],
      ["#repo-description-input", "Краткое описание репозитория", "placeholder"],
      ["#repo-website-input", "Введите корректный URL", "placeholder"],
      ["#repo-topic-input", "Добавить темы", "placeholder"],
      ["#repo-topic-input", "Добавить темы", "aria-label"],
      ["#repo-pages-label", "Использовать сайт GitHub Pages"],
      ["#repo-description-counter", "187 симв. до лимита"],
      ["#repo-details-sections", "Показывать на главной странице репозитория"],
      ["#repo-deployments-label", "Развёртывания"],
      ["#repo-topic-chip", "Deployments"],
      ["#repo-topic-option", "Releases"],
      ["#other-dialog-title", "Edit repository details"],
      ["#other-deployments", "Deployments"]
    ]);
    assert.equal(await page.locator("#repo-description-input").inputValue(), "Edit repository details");
    assert.equal(await page.locator("#repo-website-input").inputValue(), "https://example.org/releases");
    assert.equal(await page.locator("#repo-topic-input").inputValue(), "Releases");
    assert.equal(await page.locator("#repo-deployments").isChecked(), false);
    await page.locator("#repo-description-counter").evaluate((counter) => { counter.firstChild.data = "21"; });
    await expectTranslated(page, "#repo-description-counter", "21 симв. до лимита");

    await page.evaluate(() => {
      document.body.insertAdjacentHTML("beforeend", `
        <ul role="menu">
          <li data-component="ActionList.Item">
            <a id="repo-agents-overflow" role="menuitem" data-component="Link" data-tab-item="agents"
              data-turbo-frame="repo-content-turbo-frame" href="/fixture-owner/interface-audit/agents">
              <span data-component="ActionList.Item.Label">Agents</span>
            </a>
          </li>
          <li role="menuitem" id="other-agents">Agents</li>
        </ul>`);
    });
    await expectTranslated(page, "#repo-agents-overflow", "Агенты");
    assert.equal(await page.locator("#other-agents").textContent(), "Agents");
    for (const selector of ["#repo-agents-tab", "#repo-agents-overflow"]) {
      assert.equal(await page.locator(selector).getAttribute("href"), "/fixture-owner/interface-audit/agents");
    }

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
        <div class="react-blob-header-edit-and-raw-actions">
          <div data-component="ButtonGroup"><div>
            <button data-component="IconButton" aria-labelledby="edit-file-tip"><svg class="octicon octicon-pencil"></svg></button>
            <span data-component="Tooltip" id="edit-file-tip" popover="auto">Edit file</span>
          </div><div>
            <button data-component="IconButton" aria-disabled="true" aria-labelledby="guest-edit-file-tip"><svg class="octicon octicon-pencil"></svg></button>
            <span data-component="Tooltip" id="guest-edit-file-tip" popover="auto">You must be signed in to make or propose changes</span>
          </div></div>
        </div>
        <button data-testid="more-file-actions-button" title="More file actions"></button>
      </div>
      <pre id="source-code">Blame</pre>
      <article class="markdown-body" id="authored-edit-text">Edit file</article>`, [
      ["#file-lookup", "Перейти к файлу", "aria-label"],
      ["#file-lookup", "Перейти к файлу", "placeholder"],
      ["#file-lookup", "src/file.js", "value"],
      ["#splitter", "Перетаскиваемый разделитель панелей", "aria-label"],
      ["#metadata", "Сведения о файле и управление им"],
      ["#file-mode", "Режим просмотра файла", "aria-label"],
      ["#blame", "История строк"],
      ["[data-testid='more-file-actions-button']", "Дополнительные действия с файлом", "title"],
      ["#edit-file-tip", "Редактировать файл"],
      ["#guest-edit-file-tip", "Войдите, чтобы внести или предложить изменения"],
      ["#source-code", "Blame"],
      ["#authored-edit-text", "Edit file"]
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

    const repositoryPath = "/fixture-owner/interface-audit";
    const editReleasePath = repositoryPath + "/releases/edit/v3.0.7";
    const compareTagPath = repositoryPath + "/compare/Preview...v3.0.7";
    const tagsPath = repositoryPath + "/tags";
    await check("/releases/tag/v3.0.7", `
      <div class="Box-body">
        <div data-turbo-frame="repo-content-turbo-frame">
          <h1 id="release-name" class="d-inline">Preview</h1>
          <select-panel id="select-panel-fixture" data-view-component="true">
            <dialog-helper>
              <button id="select-panel-fixture-button" aria-controls="select-panel-fixture-dialog" aria-haspopup="dialog"><span class="Button-label">Compare</span></button>
              <dialog id="select-panel-fixture-dialog" aria-labelledby="select-panel-fixture-dialog-title" data-target="select-panel.dialog" class="Overlay">
                <div class="Overlay-header">
                  <h1 class="Overlay-title" id="select-panel-fixture-dialog-title">Choose a tag to compare</h1>
                </div>
                <div class="Overlay-body">
                  <ul id="compare-list" role="listbox" aria-label="Choose a tag to compare">
                    <li role="none"><a id="compare-tag" role="option" href="${compareTagPath}"><span>Preview</span></a></li>
                  </ul>
                </div>
                <div class="Overlay-footer"><a id="all-tags" href="${tagsPath}">View all tags</a></div>
              </dialog>
            </dialog-helper>
          </select-panel>
          <a id="release-edit" href="${editReleasePath}" aria-describedby="release-edit-tooltip" title="Edit: Preview"><svg class="octicon octicon-pencil"></svg></a>
          <button id="release-delete" aria-label="Delete: Preview" aria-describedby="release-delete-tooltip"><svg class="octicon octicon-trash"></svg></button>
        </div>
        <div class="markdown-body">
          <p id="release-notes-compare">Choose a tag to compare</p>
          <button id="release-notes-edit" title="Edit: Preview"></button>
          <p id="release-notes-size">697 KB</p>
        </div>
        <div class="Box Box--condensed"><ul>
          <li class="Box-row">
            <div><a id="release-asset-name" href="${repositoryPath}/releases/download/v3.0.7/example.zip">85 Bytes</a></div>
            <div><span id="release-asset-kilobytes" class="color-fg-muted text-right">697 KB</span></div>
          </li>
          <li class="Box-row">
            <div><a href="${repositoryPath}/releases/download/v3.0.7/checksum">checksum</a></div>
            <div><span id="release-asset-bytes" class="color-fg-muted text-right">85 Bytes</span></div>
          </li>
          <li class="Box-row">
            <div><a href="${repositoryPath}/releases/download/v3.0.7/tiny">tiny</a></div>
            <div><span id="release-asset-few-bytes" class="color-fg-muted text-right">2 Bytes</span></div>
          </li>
          <li class="Box-row">
            <div><a href="${repositoryPath}/releases/download/v3.0.7/large">large</a></div>
            <div><span id="release-asset-decimal-size" class="color-fg-muted text-right">1.25 MB</span></div>
          </li>
          <li class="Box-row"><div><span id="other-size" class="color-fg-muted text-right">697 KB</span></div></li>
        </ul></div>
      </div>`, [
      ["#release-name", "Preview"],
      ["#release-edit", "Редактировать: Preview", "title"],
      ["#release-delete", "Удалить: Preview", "aria-label"],
      ["#select-panel-fixture-dialog-title", "Выберите тег для сравнения"],
      ["#compare-list", "Выберите тег для сравнения", "aria-label"],
      ["#compare-tag", "Preview"],
      ["#all-tags", "Посмотреть все теги"],
      ["#release-notes-compare", "Choose a tag to compare"],
      ["#release-notes-edit", "Edit: Preview", "title"],
      ["#release-notes-size", "697 KB"],
      ["#release-asset-name", "85 Bytes"],
      ["#release-asset-kilobytes", "697 КБ"],
      ["#release-asset-bytes", "85 байт"],
      ["#release-asset-few-bytes", "2 байта"],
      ["#release-asset-decimal-size", "1,25 МБ"],
      ["#other-size", "697 KB"]
    ]);
    await page.evaluate(() => {
      document.body.insertAdjacentHTML("beforeend", `
        <tool-tip id="release-edit-tooltip" for="release-edit" data-view-component="true">Edit: Preview</tool-tip>
        <div id="release-delete-tooltip" role="tooltip" data-component="Tooltip">Delete: Preview</div>
        <div id="other-tooltip" role="tooltip" data-component="Tooltip">Edit: Preview</div>`);
    });
    await expectTranslated(page, "#release-edit-tooltip", "Редактировать: Preview");
    await expectTranslated(page, "#release-delete-tooltip", "Удалить: Preview");
    await expectTranslated(page, "#other-tooltip", "Edit: Preview");
    for (const [selector, href] of [["#release-edit", editReleasePath], ["#compare-tag", compareTagPath], ["#all-tags", tagsPath]]) {
      assert.equal(await page.locator(selector).getAttribute("href"), href);
    }

    const milestoneSorts = [
      ["furthest_due", "Furthest due date", "Сначала поздние сроки"],
      ["closest_due", "Closest due date", "Сначала ближайшие сроки"],
      ["least_complete", "Least complete", "Сначала менее завершённые"],
      ["most_complete", "Most complete", "Сначала более завершённые"],
      ["reverse_alphabetical", "Reverse alphabetical", "В обратном алфавитном порядке"],
      ["most_issues", "Most issues", "Больше задач"],
      ["fewest_issues", "Fewest issues", "Меньше задач"]
    ];
    await check("/milestones", `
      <ul role="menu" data-component="ActionList"><li role="none"><ul aria-label="Sort by" role="group">
        ${milestoneSorts.map(([id, name]) => `<li role="menuitemradio" aria-checked="false"
          data-telemetry-action="issues.milestones_sort.sort_${id}"><span id="${id}" data-component="ActionList.Item.Label">${name}</span></li>`).join("")}
        <li id="unrelated-milestone-option" role="menuitemradio">Fewest issues</li>
      </ul></li></ul>
      <a id="authored-milestone-title" href="${repositoryPath}/milestone/1">Most issues</a>`, [
      ...milestoneSorts.map(([id, , translated]) => ["#" + id, translated]),
      ["#unrelated-milestone-option", "Fewest issues"],
      ["#authored-milestone-title", "Most issues"]
    ]);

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
