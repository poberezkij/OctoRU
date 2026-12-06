"use strict";

const assert = require("node:assert/strict");

const repo = "https://github.com/Browser-Test/Quick.js";
const graphDocs = "https://docs.github.com/en/code-security/concepts/supply-chain-security/dependency-graph";
const privacy = "https://docs.github.com/site-policy/privacy-policies/github-privacy-statement";
const versionDocs = "https://docs.github.com/en/code-security/dependabot/dependabot-version-updates";
const securityDocs = "https://docs.github.com/en/code-security/dependabot/dependabot-security-updates";

const ownerGraph = `<!doctype html><html lang="en"><main>
  <rails-partial data-partial-name="dependencyGraphRoute"><div id="dependencies">
    <div class="blankslate-container"><div class="blankslate">
      <h3 class="blankslate-heading" id="disabled">Dependency graph is disabled</h3>
      <p class="blankslate-description" id="graph-help">Track this repository's <a href="${graphDocs}">dependencies and sub-dependencies</a>.</p>
      <button type="button" class="btn btn-primary" id="graph-enable">Enable the dependency graph</button>
      <div><a href="${privacy}" id="privacy">Learn more about how we use your data.</a></div>
    </div></div>
  </div></rails-partial>
</main></html>`;

const guestGraph = `<!doctype html><html lang="en"><main>
  <rails-partial data-partial-name="dependencyGraphRoute"><div id="dependencies">
    <div class="blankslate-container"><div class="blankslate">
      <h3 class="blankslate-heading" id="disabled">Dependency graph is disabled</h3>
      <p class="blankslate-description" id="graph-help">
        The owner of this repository has not enabled the dependency graph.
        Once enabled, you can <a href="${graphDocs}">track this repository’s dependencies</a>.
      </p>
    </div></div>
  </div></rails-partial>
</main></html>`;

const dependabot = `<!doctype html><html lang="en"><main>
  <div class="Box"><div class="Box-header">
    <strong id="package-file">package.json</strong>
    <a href="/Browser-Test/Quick.js/network/updates/npm" id="npm-jobs">Recent update jobs</a>
  </div></div>
  <div class="Box"><div class="Box-header">
    <strong id="workflow-file">.github/workflows/ci.yml</strong>
    <a href="/Browser-Test/Quick.js/network/updates/github-actions" id="actions-jobs">Recent update jobs</a>
  </div></div>
  <p class="text-center color-fg-muted" id="dependabot-help"><a href="${versionDocs}">Dependabot version updates</a> automatically keep your application up-to-date by periodically updating dependencies to their latest versions. <a href="${securityDocs}">Dependabot security updates</a> can also help keep dependencies updated.</p>
  <article class="markdown-body"><span id="authored">Recent update jobs</span></article>
</main></html>`;

async function testRepositoryDependencyGraph(context, expectTranslated) {
  const page = await context.newPage();
  try {
    for (const [url, body] of [[`${repo}/network/dependencies`, ownerGraph], [`${repo}/network/dependencies?guest=true`, guestGraph], [`${repo}/network/updates`, dependabot]]) {
      await page.route(url, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body }));
    }
    await page.goto(`${repo}/network/dependencies`, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#disabled", "Граф зависимостей отключён");
    await expectTranslated(page, "#graph-help", "Отслеживайте прямые и транзитивные зависимости этого репозитория.");
    await expectTranslated(page, "#graph-enable", "Включить граф зависимостей");
    await expectTranslated(page, "#privacy", "Подробнее об использовании ваших данных.");

    await page.goto(`${repo}/network/dependencies?guest=true`, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#graph-help", "Владелец этого репозитория пока не включил граф зависимостей. После включения вы сможете отслеживать зависимости этого репозитория.");
    assert.equal(await page.locator("#graph-help a").getAttribute("href"), graphDocs);

    await page.goto(`${repo}/network/updates`, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#npm-jobs", "Недавние запуски обновлений");
    await expectTranslated(page, "#actions-jobs", "Недавние запуски обновлений");
    await expectTranslated(page, "#dependabot-help", "Обновления версий Dependabot периодически обновляют зависимости до последних версий, поддерживая приложение в актуальном состоянии. Обновления безопасности Dependabot также помогают поддерживать актуальность зависимостей.");
    assert.equal(await page.locator("#package-file").textContent(), "package.json");
    assert.equal(await page.locator("#workflow-file").textContent(), ".github/workflows/ci.yml");
    assert.equal(await page.locator("#authored").textContent(), "Recent update jobs");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryDependencyGraph };
