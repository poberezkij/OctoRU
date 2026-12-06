"use strict";

const assert = require("node:assert/strict");

const slug = "/Browser-Test/Quick.js";
const repo = `https://github.com${slug}`;
const pauseText = "We noticed you haven't used Dependabot in a while, so we've paused new pull requests for you. Merge a Dependabot pull request to resume automatically creating Dependabot updates or disable security and version updates.";

const overview = `<main><h1>Overview</h1><div class="Box">
  <div class="Box-row"><div><strong id="policy">Security policy •</strong> <span id="policy-status">Enabled</span>
    <div id="policy-help">View how to securely report security vulnerabilities for this repository</div></div>
    <a id="policy-link" href="${slug}/security/policy">View security policy</a></div>
  <div class="Box-row"><div><strong id="dependabot-title">Dependabot alerts •</strong> <span id="dependabot-status">Disabled</span>
    <div id="dependabot-help">Get notified when one of your dependencies has a vulnerability</div></div></div>
  <div class="Box-row"><div><strong id="scan-title">Code scanning alerts</strong> • <span id="scan-status">Needs setup</span>
    <div id="scan-help">Automatically detect common vulnerability and coding errors</div></div></div>
  <div class="Box-row"><div><strong id="secret-title">Secret scanning alerts •</strong> <span>Enabled</span>
    <div id="secret-help">Get notified when a secret is pushed to this repository</div></div>
    <a id="secrets-link" href="${slug}/security/secret-scanning">View detected secrets</a></div>
</div></main>`;

function dependabotPage({ malware = false } = {}) {
  const title = malware ? "Malware alerts" : "Dependabot alerts";
  const query = malware ? "resolution:auto-dismissed" : "-has:patch";
  const subtitle = malware ? "See auto-dismissed alerts with" : "Add";
  const suffix = malware ? "." : " to see alerts without an available fix.";
  const path = `${slug}/security/dependabot`;
  return `<main><h1 id="alert-title">${title}</h1><a class="Link--secondary" id="feedback" href="https://github.com/orgs/community">Give feedback</a>
    <div class="flash" role="alert"><strong id="pause-title">Dependabot updates are paused</strong>
      <div id="pause-description">${pauseText}</div><a class="btn" id="pause-link" href="${slug}/pulls?q=author%3Aapp%2Fdependabot">See Dependabot pull requests</a></div>
    <div class="blankslate"><h3>Dependabot alerts are disabled.</h3></div>
    <p class="text-center color-fg-muted" id="alert-tip"><strong>ProTip!</strong> ${subtitle} <a id="alert-filter" href="${path}?q=${encodeURIComponent(query)}">${query}</a>${suffix}</p>
  </main>`;
}

const openDependabotAlerts = `<main>
  <div data-component="PageHeader.Description" id="dependency-check-time">Dependency files checked <time>7 минут назад</time></div>
  <form><input type="search" value="is:open" id="dependabot-query"></form>
  <a id="open-alerts-tab" href="${slug}/security/dependabot?q=is%3Aopen">Open <span class="Counter">0</span></a>
  <a id="closed-alerts-tab" href="${slug}/security/dependabot?q=is%3Aclosed">Closed <span class="Counter">0</span></a>
  <button id="package-filter" type="button">Package</button>
  <button id="manifest-filter" type="button">Manifest</button>
  <button id="dependabot-severity" type="button">Severity</button>
  <div data-component="AnchoredOverlay" role="dialog">
    <button role="option" id="package-name" type="button">Package</button>
  </div>
  <div data-component="Blankslate">
    <div data-component="Blankslate.Heading" id="dependabot-empty">No open alerts</div>
    <div data-component="Blankslate.Description" id="dependabot-empty-detail">There are no open Dependabot alerts for this repository.</div>
  </div>
</main>`;

const codeScanning = `<main>
  <form><input type="search" value="is:open branch:main" id="scanning-query"></form>
  <button id="tool-filter" type="button">Tool</button>
  <button id="rule-filter" type="button">Rule</button>
  <button id="scanning-severity" type="button">Severity</button>
  <div class="SelectMenu" role="menu">
    <button role="menuitemradio" id="rule-identifier" type="button">Rule</button>
  </div>
  <div data-component="Blankslate">
    <div data-component="Blankslate.Heading" id="scanning-empty">Keep up the good work!</div>
    <div data-component="Blankslate.Description" id="scanning-empty-detail">All alerts are resolved.</div>
  </div>
  <p id="scanning-tip"><strong>ProTip!</strong> You can upload code scanning analyses from other third-party tools using GitHub Actions. <a href="https://docs.github.com/en/code-security/code-scanning/integrating-with-code-scanning/uploading-a-sarif-file-to-github">Learn more</a></p>
</main>`;

const secretPage = `<main>
  <aside data-component="NavList"><div data-component="NavList.GroupHeading" id="findings">Findings</div>
    <a id="malware-nav" href="${slug}/security/dependabot/malware">Malware</a>
    <a id="vulnerabilities-nav" href="${slug}/security/dependabot">Vulnerabilities</a>
  </aside>
  <h1>Secret scanning alerts</h1>
  <input type="search" aria-label="Filter alerts" value="is:open" id="secret-query">
  <div role="menu" aria-label="Validity">
    <button role="menuitemradio" type="button" id="inactive">Inactive</button>
    <button role="menuitemradio" type="button" id="unknown">Unknown</button>
  </div>
  <div role="menu" aria-label="Location">
    <button type="button" id="repository-content">Repository content</button>
    <button type="button" id="commit-metadata">Commit metadata</button>
    <button type="button" id="commit-comments">Commit comments</button>
    <button type="button" id="actions-logs">Actions logs</button>
  </div>
  <div data-component="AnchoredOverlay" role="dialog">
    <input type="search" placeholder="Filter secret type" aria-label="Filter secret type" id="secret-type">
    <button type="button" role="tab" id="providers">Service Providers</button>
    <button type="button" role="tab" id="custom-patterns">Custom Patterns</button>
  </div>
  <div data-component="AnchoredOverlay" role="dialog">
    <input type="search" placeholder="Filter provider" aria-label="Filter provider" id="secret-provider">
  </div>
  <article class="markdown-body"><p id="authored">Repository content</p></article>
</main>`;

const wiki = `<main id="wiki-wrapper"><div class="blankslate">
  <h3 id="wiki-heading">Welcome to the Quick.js wiki!</h3>
</div><article class="markdown-body"><p id="wiki-authored">Welcome to the Quick.js wiki!</p></article></main>`;

const projects = `<main><div data-component="Blankslate">
  <p data-component="Blankslate.Description" id="projects-empty">There are no projects linked to this repository yet.</p>
</div></main>`;

async function testRepositorySecuritySurfaces(context, expectTranslated) {
  const page = await context.newPage();
  try {
    const pages = {
      "/security": overview,
      "/security/dependabot": dependabotPage(),
      "/security/dependabot?q=is%3Aopen": openDependabotAlerts,
      "/security/dependabot/malware": dependabotPage({ malware: true }),
      "/security/code-scanning": codeScanning,
      "/security/secret-scanning": secretPage,
      "/wiki": wiki,
      "/projects": projects
    };
    for (const [path, body] of Object.entries(pages)) {
      await page.route(repo + path, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><html lang="en">${body}</html>` }));
    }
    await page.goto(`${repo}/security`, { waitUntil: "domcontentloaded" });
    const overviewLabels = {
      "#policy": "Политика безопасности •",
      "#policy-help": "Узнайте, как безопасно сообщать об уязвимостях в этом репозитории",
      "#policy-link": "Посмотреть политику безопасности",
      "#dependabot-help": "Получайте оповещения при обнаружении уязвимости в зависимостях",
      "#scan-title": "Оповещения по результатам сканирования кода",
      "#scan-status": "Требует настройки",
      "#secret-help": "Получайте оповещения, если в этот репозиторий отправлен секрет",
      "#secrets-link": "Посмотреть найденные секреты"
    };
    for (const [selector, text] of Object.entries(overviewLabels)) await expectTranslated(page, selector, text);

    await page.goto(`${repo}/security/dependabot/malware`, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#alert-title", "Оповещения о вредоносном ПО");
    await expectTranslated(page, "#feedback", "Оставить отзыв");
    await expectTranslated(page, "#pause-title", "Обновления Dependabot приостановлены");
    await expectTranslated(page, "#pause-description", "Вы давно не пользовались Dependabot, поэтому новые запросы на слияние временно не создаются. Чтобы возобновить автоматические обновления, выполните слияние одного из запросов Dependabot. Также можно отключить обновления безопасности и версий.");
    await expectTranslated(page, "#alert-tip", "Подсказка! Автоматически закрытые оповещения можно найти по фильтру resolution:auto-dismissed.");
    assert.equal(await page.locator("#alert-filter").textContent(), "resolution:auto-dismissed");

    await page.goto(`${repo}/security/dependabot`, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#alert-tip", "Подсказка! Используйте фильтр -has:patch для показа оповещений без исправления.");
    assert.equal(await page.locator("#alert-filter").textContent(), "-has:patch");

    await page.goto(`${repo}/security/dependabot?q=is%3Aopen`, { waitUntil: "domcontentloaded" });
    const dependabotLabels = {
      "#dependency-check-time": "Файлы зависимостей проверены 7 минут назад",
      "#open-alerts-tab": "Открытые 0",
      "#closed-alerts-tab": "Закрытые 0",
      "#package-filter": "Пакет",
      "#manifest-filter": "Манифест",
      "#dependabot-severity": "Уровень серьёзности",
      "#dependabot-empty": "Нет открытых оповещений",
      "#dependabot-empty-detail": "В этом репозитории нет открытых оповещений Dependabot."
    };
    for (const [selector, text] of Object.entries(dependabotLabels)) await expectTranslated(page, selector, text);
    assert.equal(await page.locator("#dependabot-query").inputValue(), "is:open");
    assert.equal(await page.locator("#package-name").textContent(), "Package");

    await page.goto(`${repo}/security/code-scanning`, { waitUntil: "domcontentloaded" });
    const scanningLabels = {
      "#tool-filter": "Инструмент",
      "#rule-filter": "Правило",
      "#scanning-severity": "Уровень серьёзности",
      "#scanning-empty": "Так держать!",
      "#scanning-empty-detail": "Все оповещения закрыты.",
      "#scanning-tip": "Подсказка! Через GitHub Actions можно загружать результаты сканирования кода из сторонних инструментов. Узнать больше"
    };
    for (const [selector, text] of Object.entries(scanningLabels)) await expectTranslated(page, selector, text);
    assert.equal(await page.locator("#scanning-query").inputValue(), "is:open branch:main");
    assert.equal(await page.locator("#rule-identifier").textContent(), "Rule");

    await page.goto(`${repo}/security/secret-scanning`, { waitUntil: "domcontentloaded" });
    const filters = {
      "#findings": "Обнаруженные проблемы",
      "#malware-nav": "Вредоносное ПО",
      "#vulnerabilities-nav": "Уязвимости",
      "#inactive": "Неактивен",
      "#unknown": "Неизвестно",
      "#repository-content": "Содержимое репозитория",
      "#commit-metadata": "Метаданные коммитов",
      "#commit-comments": "Комментарии к коммитам",
      "#actions-logs": "Журналы GitHub Actions",
      "#providers": "Поставщики сервисов",
      "#custom-patterns": "Пользовательские шаблоны"
    };
    for (const [selector, text] of Object.entries(filters)) await expectTranslated(page, selector, text);
    await expectTranslated(page, "#secret-type", "Поиск по типам секретов", "placeholder");
    await expectTranslated(page, "#secret-provider", "Поиск по поставщикам", "aria-label");
    await page.locator("#secret-type").evaluate((input) => {
      input.parentElement.insertAdjacentHTML("beforeend", `<h2 id="secret-filter-heading">Filter by secret type</h2>
        <p id="no-secret-types">No items available</p><button type="button" role="option" id="pattern-name">No items available</button>`);
    });
    await expectTranslated(page, "#secret-filter-heading", "Фильтр по типу секрета");
    await expectTranslated(page, "#no-secret-types", "Нет доступных вариантов");
    assert.equal(await page.locator("#pattern-name").textContent(), "No items available");
    assert.equal(await page.locator("#secret-query").inputValue(), "is:open");
    assert.equal(await page.locator("#authored").textContent(), "Repository content");

    await page.goto(`${repo}/wiki`, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#wiki-heading", "Добро пожаловать в вики Quick.js!");
    assert.equal(await page.locator("#wiki-authored").textContent(), "Welcome to the Quick.js wiki!");
    await page.goto(`${repo}/projects`, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#projects-empty", "С этим репозиторием пока не связан ни один проект.");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositorySecuritySurfaces };
