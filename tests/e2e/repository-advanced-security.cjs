"use strict";

const assert = require("node:assert/strict");

const repo = "https://github.com/Browser-Test/Quick.js";
const githubDocs = "https://docs.github.com/en/code-security";
const deployKeyDocs = "https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys";

const security = `<!doctype html><html lang="en"><main data-testid="settings-layout">
  <div class="Subhead"><h1 id="advanced-security">Advanced Security</h1></div>
  <p id="intro">Advanced Security features help keep your repository secure and updated. By enabling these features, you're granting us permission to perform read-only analysis on your repository.</p>
  <div class="Box"><div class="Box-row">
    <strong id="report-label">Private vulnerability reporting</strong>
    <p id="report-help">Allow your community to privately report potential security vulnerabilities to maintainers and repository owners. <a href="${githubDocs}">Learn more about private vulnerability reporting</a>.</p>
  </div></div>
  <h2 id="dependency-scanning">Dependency Scanning</h2>
  <p id="dependency-help">Understand the packages this repository depends on and secure its <a href="${githubDocs}">software supply chain</a>.</p>
  <div class="flash" role="alert">
    <strong id="pause-label">Dependabot updates are paused</strong>
    <p id="pause-help">We noticed you haven't used Dependabot in a while, so we've paused new pull requests for you. Merge a Dependabot pull request to resume automatically creating Dependabot updates or disable security and version updates. <a href="${githubDocs}">See open Dependabot pull requests</a></p>
  </div>
  <h2>Dependabot</h2>
  <p id="dependabot-help">Keep your dependencies secure and up-to-date with <a href="${githubDocs}">Dependabot</a>.</p>
  <div class="Box"><div class="Box-row">
    <strong id="grouped-label">Grouped security updates</strong>
    <p id="grouped-help">Group security updates into one pull request per package manager and manifest directory. For advanced configuration, disable this setting and use dependabot.yml.</p>
  </div><div class="Box-row">
    <p id="version-help">Automatically open dependency update pull requests by <a href="${githubDocs}">configuring dependabot.yml</a>.</p>
    <button id="dependabot-edit" type="button">Edit dependabot.yml</button>
  </div></div>
  <h2>Code security</h2>
  <p id="code-help">Automatically detect common vulnerabilities and coding errors.</p>
  <div class="Box"><div class="Box-row">
    <strong>CodeQL analysis</strong>
    <p id="codeql-help">Identify vulnerabilities and errors with <a href="https://codeql.github.com/">CodeQL</a> for <a href="${githubDocs}/concepts/code-scanning/code-scanning">eligible</a> repositories.</p>
  </div></div>
  <h3 id="scan-title">AI Scan</h3>
  <p id="scan-intro">Identify code security findings using AI. All features <a href="${githubDocs}">consume AI credits</a>. <a href="${githubDocs}">Learn more about AI scan</a>.</p>
  <div class="Box"><div class="Box-row">
    <strong id="scan-label">AI Scan for repositories</strong>
    <p id="scan-help">Scan this repository with AI for additional security findings. Only scans the default branch.</p>
    <button type="button" id="scan-toggle" role="switch" aria-checked="false">Off</button>
  </div></div>
  <div class="Box"><div class="Box-row">
    <strong id="autofix-label">Copilot Autofix</strong>
    <p id="autofix-help">Suggest fixes for CodeQL alerts using AI. CodeQL default or advanced setup must be enabled for this feature to work. Learn more about the <a href="${githubDocs}">limitations of autofix code suggestions</a></p>
  </div></div>
  <div class="Box"><div class="Box-row">
    <strong id="threshold-label">Check runs failure threshold</strong>
    <p id="threshold-help">Select the alert severity level for code scanning check runs to fail. <a href="${githubDocs}">Create a branch ruleset</a> to prevent a branch from merging when these checks fail.</p>
  </div></div>
  <h2 id="secret-title">Secret Protection</h2>
  <p id="secret-intro">Continuously monitor this repository to prevent secret exposures and protect credentials. GitHub will always send alerts to partners for detected secrets in public repositories. <a href="${githubDocs}">Learn more about partner patterns</a>.</p>
  <div class="Box"><div class="Box-row"><strong>Push protection</strong>
    <p id="push-help">Block pushes that contain <a href="${githubDocs}">supported secrets</a>.</p>
  </div></div>
</main></html>`;

const deployKeys = `<!doctype html><html lang="en"><main data-testid="settings-layout">
  <div class="Subhead"><h1>Deploy keys</h1></div>
  <p id="keys-intro"><a id="keys-docs" href="${deployKeyDocs}">Deploy keys</a> use an SSH key to grant readonly or write access to a single repository. They are not protected by a passphrase and can be a security risk if your server is compromised. If you have a complex project or want more fine-grain control over permissions, consider using <a href="https://github.com/apps">GitHub Apps</a> instead.</p>
  <div class="blankslate"><h3>There are no deploy keys for this repository</h3>
    <p id="keys-more">See our <a href="${deployKeyDocs}">guide on deploy keys</a> to learn more.</p>
  </div>
  <article class="markdown-body"><p id="authored">They are not protected by a passphrase and can be a security risk if your server is compromised.</p></article>
</main></html>`;

async function testRepositoryAdvancedSecurity(context, expectTranslated) {
  const page = await context.newPage();
  try {
    await page.route(`${repo}/settings/security_analysis`, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: security }));
    await page.route(`${repo}/settings/keys`, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: deployKeys }));
    await page.goto(`${repo}/settings/security_analysis`, { waitUntil: "domcontentloaded" });
    const expected = {
      "#advanced-security": "Расширенная безопасность",
      "#intro": "Функции Advanced Security помогают защищать и обновлять репозиторий. После включения GitHub сможет анализировать репозиторий в режиме «только чтение».",
      "#report-help": "Разрешите участникам сообщать о возможных уязвимостях сопровождающим и владельцам репозитория в частном порядке. Подробнее о приватных сообщениях об уязвимостях.",
      "#dependency-scanning": "Сканирование зависимостей",
      "#dependency-help": "Узнайте, от каких пакетов зависит репозиторий, и защитите его цепочку поставок ПО.",
      "#pause-label": "Обновления Dependabot приостановлены",
      "#pause-help": "Вы давно не пользовались Dependabot, поэтому новые запросы на слияние временно не создаются. Чтобы возобновить автоматические обновления, выполните слияние одного из запросов Dependabot. Также можно отключить обновления безопасности и версий. Посмотреть открытые запросы на слияние от Dependabot",
      "#grouped-label": "Группировка обновлений безопасности",
      "#grouped-help": "Объединяйте обновления безопасности в один запрос на слияние для каждого менеджера пакетов и каталога с манифестами. Для расширенной настройки выключите этот параметр и используйте dependabot.yml.",
      "#version-help": "Автоматическое создание запросов на обновление зависимостей можно включить через настройку dependabot.yml.",
      "#dependabot-edit": "Изменить dependabot.yml",
      "#code-help": "Автоматически выявляйте распространённые уязвимости и ошибки в коде.",
      "#codeql-help": "Выявляйте уязвимости и ошибки с помощью CodeQL в поддерживаемых репозиториях.",
      "#scan-intro": "Выявляйте проблемы безопасности кода с помощью ИИ. Все функции расходуют кредиты ИИ. Подробнее о сканировании с ИИ.",
      "#scan-help": "Дополнительно ищите проблемы безопасности в этом репозитории с помощью ИИ. Сканируется только ветка по умолчанию.",
      "#autofix-label": "Автоисправления Copilot",
      "#autofix-help": "Предлагайте исправления по оповещениям CodeQL с помощью ИИ. Для работы этой функции нужна настройка CodeQL по умолчанию или расширенная настройка CodeQL. Подробнее об ограничениях предложений автоисправления",
      "#threshold-help": "Выберите уровень серьёзности оповещения, при котором проверка кода завершится ошибкой. Создайте набор правил для ветки для блокировки слияния ветки при неуспешных проверках.",
      "#secret-title": "Защита секретов (Secret Protection)",
      "#push-help": "Блокируйте отправку изменений, содержащих поддерживаемые типы секретов."
    };
    for (const [selector, value] of Object.entries(expected)) await expectTranslated(page, selector, value);
    assert.equal(await page.locator("#scan-toggle").getAttribute("aria-checked"), "false");
    assert.equal(await page.locator("#pause-help a").getAttribute("href"), githubDocs);

    await page.goto(`${repo}/settings/keys`, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#keys-intro", "Ключи развёртывания дают доступ к одному репозиторию по SSH только для чтения или с правом записи. Эти ключи действуют без парольной фразы и могут представлять угрозу при взломе сервера. Для сложных проектов и более точного управления правами рассмотрите использование GitHub Apps в качестве альтернативы.");
    await expectTranslated(page, "#keys-more", "Загляните в руководство по ключам развёртывания за подробностями.");
    assert.equal(await page.locator("#keys-docs").getAttribute("href"), deployKeyDocs);
    assert.equal(await page.locator("#authored").textContent(), "They are not protected by a passphrase and can be a security risk if your server is compromised.");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryAdvancedSecurity };
