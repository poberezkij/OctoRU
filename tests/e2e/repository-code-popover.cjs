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
    <div><p>Codespaces</p><div id="workspaces">Your workspaces in the cloud</div></div>
    <div id="quota" role="alert">${budget}</div>
    <div class="CodespacesBelowSession__fixture">
      <div id="empty">No codespaces</div>
      <p id="empty-help">You don't have any codespaces with this repository checked out</p>
      <a id="more" href="${docsHref}">Learn more about codespaces...</a>
      <a id="authored-workspace" data-testid="codespace-name" href="/codespaces/workspace-slug">No codespaces</a>
    </div></section>`;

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
        <input id="file-finder" role="combobox" aria-controls="file-results-list" aria-label="Go to file" placeholder="Go to file" value="Go to file">
        <button id="open-code">Code</button>
        <div data-testid="latest-commit"><a id="commit" href="/browser-test/repo-code/commit/c79036d" title="${commitSubject}">${commitSubject}</a></div>
        <div class="markdown-body"><p id="authored-help">Clone using the web URL.</p>
          <a id="authored-link" href="/browser-test/repo-code/blob/main/CODE_OF_CONDUCT.md">Code of conduct</a></div>
        <div role="dialog"><p id="outside-menu">Your workspaces in the cloud</p></div>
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
      "#forks": "30 форков"
    })) await expectTranslated(page, selector, translation);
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
