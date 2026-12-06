"use strict";

const assert = require("node:assert/strict");

async function testRepositoryCodePopover(context, expectTranslated) {
  const url = "https://github.com/browser-test/repo-code";
  const page = await context.newPage();
  const gitUrl = "https://github.com/browser-test/repo-code.git";
  const commitSubject = "Merge pull request #31 from poberezkij/release/v3.0.5";
  const budget = "You are out of monthly free usage or have exceeded your budget for Codespaces. Increase your budget to continue using Codespaces.";
  const archiveHref = "/browser-test/repo-code/archive/refs/heads/main.zip";
  const docsHref = "https://docs.github.com/en/codespaces";
  const prebuildsHref = "/browser-test/repo-code/settings/codespaces";
  const codeMenu = `<div id="code-menu" data-component="Overlay" role="dialog">
    <div role="tablist"><button id="local" role="tab" aria-controls="clone-panel">Local</button>
      <button id="codespaces" role="tab" aria-controls="codespaces-panel">Codespaces</button></div>
    <section role="tabpanel" id="clone-panel">
      <p id="clone-heading">Clone</p>
      <a href="https://docs.github.com/articles/which-remote-url-should-i-use" aria-labelledby="remote-tooltip">?</a>
      <span id="remote-tooltip" data-component="Tooltip">Which remote URL should I use?</span>
      <div role="group"><button>HTTPS</button><button>SSH</button><button>GitHub CLI</button></div>
      <label id="clone-label" for="clone-with-https">Clone with HTTPS url</label>
      <input id="clone-with-https" value="${gitUrl}" readonly>
      <button id="clone-copy" aria-label="Copy URL to clipboard"></button>
      <p id="clone-explanation">Clone using the web URL.</p>
      <a id="zip" href="${archiveHref}"><span data-component="ActionList.Item.Label">Download ZIP</span></a>
    </section></div>`;
  const codespacesPanel = `<section role="tabpanel" id="codespaces-panel">
    <div><p>Codespaces</p><div id="workspaces">Your workspaces in the cloud</div>
      <button id="codespaces-settings" data-component="IconButton" aria-haspopup="menu" aria-labelledby="codespaces-settings-tooltip">
        <svg class="octicon octicon-kebab-horizontal" aria-hidden="true"></svg>
      </button></div>
    <div id="quota" role="alert">${budget}</div>
    <div class="CodespacesBelowSession__fixture">
      <div id="empty">No codespaces</div>
      <p id="empty-help">You don't have any codespaces with this repository checked out</p>
      <a id="more" href="${docsHref}">Learn more about codespaces...</a>
      <a id="authored-workspace" data-testid="codespace-name" href="/codespaces/workspace-slug">No codespaces</a>
    </div></section>`;
  const codespacesSettingsMenu = `<div data-component="ActionMenu.Overlay">
    <ul id="codespaces-settings-menu" data-component="ActionList" role="menu" aria-labelledby="codespaces-settings-tooltip">
      <li><a id="configure-container" role="menuitem" href="/browser-test/repo-code/new/main?filename=.devcontainer/devcontainer.json"><span>Configure dev container</span></a></li>
      <li><a id="setup-prebuilds" role="menuitem" href="${prebuildsHref}"><span>Set up prebuilds</span></a></li>
      <li><a id="manage-codespaces" role="menuitem" href="/codespaces"><span>Manage codespaces</span></a></li>
      <li><button id="share-deep-link" role="menuitem"><span>Share a deep link</span></button></li>
      <li><a id="about-codespaces" role="menuitem" href="${docsHref}"><span>What are codespaces?</span></a></li>
    </ul></div>`;

  try {
    await page.route(url, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><body><main>
        <aside class="BorderGrid"><div class="BorderGrid-cell">
          <a id="readme" href="/browser-test/repo-code#readme-ov-file">Readme</a>
          <a id="license" href="/browser-test/repo-code#MIT-1-ov-file">MIT license</a>
          <a id="conduct" href="/browser-test/repo-code/blob/main/CODE_OF_CONDUCT.md">Code of conduct</a>
          <a id="contributing" href="/browser-test/repo-code#contributing-ov-file">Contributing</a>
          <a id="security" href="/browser-test/repo-code/blob/main/SECURITY.md">Security policy</a>
          <a id="activity" href="/browser-test/repo-code/activity">Activity</a>
          <a id="stars" href="/browser-test/repo-code/stargazers?source=sidebar"><span data-component="CounterLabel">109</span> stars</a>
          <a id="watchers" href="/browser-test/repo-code/watchers?source=sidebar"><span data-component="CounterLabel">4</span> watching</a>
          <a id="forks" href="/browser-test/repo-code/network/members">30 forks</a>
        </div></aside>
        <div class="CodeViewSidebar-module_6TmlqG_borderGrid">
          <div class="SidebarSection-module_TOhNLG_sidebarSection">
            <div class="mt-2"><a id="react-readme" data-component="Link" href="#readme-ov-file"><span>Readme</span></a></div>
            <div class="mt-2"><a id="react-license" data-component="Link" href="#MIT-1-ov-file"><span>MIT license</span></a></div>
            <div class="mt-2"><a id="react-conduct" data-component="Link" href="#coc-ov-file"><span>Code of conduct</span></a></div>
            <div class="mt-2"><a id="react-contributing" data-component="Link" href="#contributing-ov-file"><span>Contributing</span></a></div>
            <div class="mt-2"><a id="react-security" data-component="Link" href="#security-ov-file"><span>Security policy</span></a></div>
            <div class="SidebarAbout-module_eqNI3a_insights">
              <div class="SidebarAbout-module_eqNI3a_insightLinks"><a id="react-activity" href="/browser-test/repo-code/activity"><span>Activity</span></a></div>
              <div class="SidebarAbout-module_eqNI3a_insightStats">
                <a id="react-stars" href="/browser-test/repo-code/stargazers"><svg class="octicon octicon-star"></svg><span><strong>109</strong></span><span> stars</span></a>
                <a id="react-watchers" href="/browser-test/repo-code/watchers"><span><strong>4</strong></span><span> watching</span></a>
                <a id="react-forks" href="/browser-test/repo-code/forks"><span><strong>30</strong></span><span> forks</span></a>
              </div>
            </div>
          </div>
          <div class="SidebarSection-module_TOhNLG_sidebarSection">
            <a href="/browser-test/repo-code/releases/tag/v3.0.7">
              <span id="react-release-name" class="SidebarReleases-module_-T62XW_releaseName" title="Contributing">Contributing</span>
              <span id="react-latest" class="SidebarReleases-module_-T62XW_latestLabel" data-component="Label">Latest</span>
              <div class="SidebarReleases-module_-T62XW_releaseMeta"><relative-time id="react-release-date" datetime="2026-12-03T10:26:14.000Z" lang="ru">Dec 3, 2026</relative-time></div>
            </a>
            <div class="SidebarSection-module_TOhNLG_moreLink"><a id="react-more-releases" href="/browser-test/repo-code/releases">+ 14 releases</a></div>
          </div>
          <div class="SidebarSection-module_TOhNLG_sidebarSection">
            <a href="/users/browser-test/packages?repo_name=repo-code">Packages</a>
            <div class="SidebarPackages-module_3KkERG_emptyState"><span id="react-no-packages">No packages published</span><br>
              <a id="react-publish-package" href="/browser-test/repo-code/packages"><span>Publish your first package</span></a>
            </div>
          </div>
        </div>
        <input id="file-finder" role="combobox" aria-controls="file-results-list" aria-label="Go to file" placeholder="Go to file" value="Go to file">
        <button id="open-code">Code</button>
        <div data-testid="latest-commit"><a id="commit" href="/browser-test/repo-code/commit/c79036d" title="${commitSubject}">${commitSubject}</a></div>
        <div class="markdown-body"><p id="authored-help">Clone using the web URL.</p>
          <a id="authored-link" href="/browser-test/repo-code/blob/main/CODE_OF_CONDUCT.md">Code of conduct</a></div>
        <div role="dialog"><p id="outside-menu">Your workspaces in the cloud</p></div>
        <ul role="menu"><li role="menuitem" id="unrelated-prebuilds">Set up prebuilds</li></ul>
        <span id="unrelated-codespaces-tooltip" data-component="Tooltip">Codespace repository configuration</span>
      </main></body></html>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    for (const [selector, translation] of Object.entries({
      "#readme": "Открыть README",
      "#license": "Лицензия MIT",
      "#conduct": "Кодекс поведения",
      "#contributing": "Вклад в проект",
      "#security": "Политика безопасности",
      "#activity": "Активность",
      "#stars": "109 звёзд",
      "#watchers": "4 наблюдателя",
      "#forks": "30 форков",
      "#react-readme": "Открыть README",
      "#react-license": "Лицензия MIT",
      "#react-conduct": "Кодекс поведения",
      "#react-contributing": "Вклад в проект",
      "#react-security": "Политика безопасности",
      "#react-activity": "Активность",
      "#react-stars": "109 звёзд",
      "#react-watchers": "4 наблюдателя",
      "#react-forks": "30 форков",
      "#react-latest": "Последний",
      "#react-release-date": "3 декабря 2026",
      "#react-more-releases": "Ещё 14 релизов",
      "#react-no-packages": "Пакеты не опубликованы",
      "#react-publish-package": "Опубликовать первый пакет"
    })) await expectTranslated(page, selector, translation);
    assert.equal(await page.locator("#react-conduct").getAttribute("href"), "#coc-ov-file");
    assert.equal(await page.locator("#react-stars strong").textContent(), "109");
    assert.equal(await page.locator("#react-release-name").textContent(), "Contributing");
    assert.equal(await page.locator("#react-release-name").getAttribute("title"), "Contributing");
    assert.equal(await page.locator("#react-release-date").getAttribute("datetime"), "2026-12-03T10:26:14.000Z");
    await expectTranslated(page, "#file-finder", "Перейти к файлу", "placeholder");
    await expectTranslated(page, "#file-finder", "Перейти к файлу", "aria-label");
    assert.equal(await page.locator("#file-finder").inputValue(), "Go to file");
    assert.equal(await page.locator("#commit").textContent(), commitSubject);
    assert.equal(await page.locator("#commit").getAttribute("title"), commitSubject);

    await page.locator("#open-code").evaluate((button, html) => {
      button.addEventListener("click", () => document.body.insertAdjacentHTML("beforeend", html), { once: true });
    }, codeMenu);
    await page.locator("#open-code").click();
    await expectTranslated(page, "#local", "Локально");
    await expectTranslated(page, "#clone-heading", "Клонировать");
    await expectTranslated(page, "#remote-tooltip", "Какой адрес удалённого репозитория выбрать?");
    await expectTranslated(page, "#clone-copy", "Скопировать URL в буфер обмена", "aria-label");
    await expectTranslated(page, "#clone-explanation", "Клонировать по веб-адресу.");
    await expectTranslated(page, "#zip", "Скачать ZIP");
    assert.equal(await page.locator("#zip").getAttribute("href"), archiveHref);
    assert.equal(await page.locator("#clone-with-https").inputValue(), gitUrl);
    assert.equal(await page.locator("#clone-label").getAttribute("for"), "clone-with-https");

    await page.locator("#codespaces").evaluate((tab, html) => {
      tab.addEventListener("click", () => {
        const oldPanel = document.getElementById("clone-panel");
        oldPanel.insertAdjacentHTML("afterend", html);
        oldPanel.remove();
      }, { once: true });
    }, codespacesPanel);
    await page.locator("#codespaces").click();
    await expectTranslated(page, "#codespaces", "Codespaces");
    await expectTranslated(page, "#workspaces", "Ваши рабочие среды в облаке");
    await expectTranslated(page, "#quota", "Вы исчерпали месячный бесплатный лимит или превысили бюджет Codespaces. Увеличьте бюджет, чтобы продолжить работу с Codespaces.");
    await expectTranslated(page, "#empty", "Рабочих сред нет");
    await expectTranslated(page, "#empty-help", "У вас нет рабочих сред с этим репозиторием");
    await expectTranslated(page, "#more", "Подробнее о Codespaces...");
    await page.locator("#codespaces-settings").evaluate((trigger, menu) => {
      trigger.addEventListener("pointerenter", () => {
        document.body.insertAdjacentHTML("beforeend", '<span id="codespaces-settings-tooltip" data-component="Tooltip" role="tooltip">Codespace repository configuration</span>');
      }, { once: true });
      trigger.addEventListener("click", () => document.body.insertAdjacentHTML("beforeend", menu), { once: true });
    }, codespacesSettingsMenu);
    await page.locator("#codespaces-settings").hover();
    await expectTranslated(page, "#codespaces-settings-tooltip", "Настройки Codespaces для репозитория");
    await page.locator("#codespaces-settings").click();
    for (const [selector, translation] of Object.entries({
      "#configure-container": "Настроить контейнер разработки",
      "#setup-prebuilds": "Настроить предварительные сборки",
      "#manage-codespaces": "Управлять рабочими средами",
      "#share-deep-link": "Поделиться ссылкой для запуска",
      "#about-codespaces": "Что такое Codespaces?"
    })) await expectTranslated(page, selector, translation);
    assert.equal(await page.locator("#setup-prebuilds").getAttribute("href"), prebuildsHref);
    assert.equal(await page.locator("#manage-codespaces").getAttribute("href"), "/codespaces");
    assert.equal(await page.locator("#unrelated-prebuilds").textContent(), "Set up prebuilds");
    assert.equal(await page.locator("#unrelated-codespaces-tooltip").textContent(), "Codespace repository configuration");
    assert.equal(await page.locator("#more").getAttribute("href"), docsHref);
    assert.equal(await page.locator("#authored-workspace").textContent(), "No codespaces");
    assert.equal(await page.locator("#authored-link").textContent(), "Code of conduct");
    assert.equal(await page.locator("#authored-help").textContent(), "Clone using the web URL.");
    assert.equal(await page.locator("#outside-menu").textContent(), "Your workspaces in the cloud");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryCodePopover };
