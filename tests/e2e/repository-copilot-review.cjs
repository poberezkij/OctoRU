"use strict";

const assert = require("node:assert/strict");

const reviewSettingsUrl = "https://github.com/Browser-Test/Quick.js/settings/copilot/code_review";
const mcpUrl = "/Browser-Test/Quick.js/settings/copilot/mcp_servers";
const reviewsDoc = "https://docs.github.com/en/copilot/how-tos/copilot-on-github/set-up-copilot/configure-code-review";
const fixture = `<!doctype html><html lang="en"><main data-testid="settings-layout">
  <div class="Subhead"><h2 id="review-title">Copilot Code review</h2></div>
  <p id="review-intro">Copilot reviews your pull requests, flagging bugs and suggesting improvements as inline comments. <a href="${reviewsDoc}">Learn more about Copilot code review</a>.</p>
  <div data-component="Flash" id="warning">Copilot code review isn't enabled for your account, but these settings still apply to people who have access to Copilot code review.</div>
  <section><h3>General</h3><div class="Box">
    <div class="Box-row">
      <strong id="effort-label">Review effort level</strong>
      <button type="button" id="effort">Default (Balanced)</button>
      <p id="effort-help" class="fgColor-muted">Controls the depth of analysis when Copilot reviews pull requests.</p>
    </div>
    <div class="Box-row">
      <strong id="max-effort-label">Maximum review effort</strong>
      <button type="button" id="max-effort">No limit</button>
      <p id="max-effort-help" class="fgColor-muted">Limits the review effort Copilot can use in this repository. Organization and enterprise limits still apply.</p>
    </div>
    <div class="Box-row">
      <strong id="mcp-label">Allow Copilot to use MCP tools when reviewing pull requests</strong>
      <p id="mcp-help" class="fgColor-muted">Copilot code review uses the tools from your <a href="${mcpUrl}">MCP servers</a> during reviews.</p>
    </div>
    <div class="Box-row">
      <strong id="search-label">Search public repositories</strong>
      <span class="Label" id="search-preview">Preview</span>
      <p id="search-help" class="fgColor-muted">Copilot can search public repositories that a pull request uses for context when it reviews pull requests in this repository.</p>
    </div>
    <div class="Box-row">
      <strong id="instructions-label">Use custom instructions</strong>
      <p id="instructions-help" class="fgColor-muted">Copilot references instruction files in this repository. Organization custom instructions apply regardless of this setting. <a href="${reviewsDoc}">Learn more about custom instructions</a>.</p>
    </div>
  </div></section>
  <section><h3>Security</h3><div class="Box">
    <div class="Box-row">
      <strong id="secret-label">Secret Protection AI Scan</strong>
      <p id="secret-help" class="fgColor-muted">Uses machine learning and known patterns to detect secrets when Copilot reviews pull requests. Scans use <a href="${reviewsDoc}">Secret Protection AI credits</a>.</p>
    </div>
    <div class="Box-row">
      <strong id="license-label">License compliance</strong>
      <p id="license-help" class="fgColor-muted">Checks added dependencies for licenses outside a default set of commonly allowed open source licenses. <a href="${reviewsDoc}">Learn more about open source license compliance</a>. Scans add to the <a href="${reviewsDoc}">AI credits a review uses</a>.</p>
    </div>
    <div class="Box-row">
      <strong id="dependency-label">Dependency vulnerabilities</strong>
      <p id="dependency-help" class="fgColor-muted">Checks dependencies added in pull request diffs for known security vulnerabilities and advisories during code reviews. <a href="${reviewsDoc}">Learn more about Dependabot alerts</a>. Scans add to the <a href="${reviewsDoc}">AI credits a review uses</a>.</p>
    </div>
  </div></section>
  <section><h3 id="approvals">Approvals</h3><div class="Box"><div class="Box-row">
    <strong id="approval-label">Allow Copilot to approve pull requests</strong>
    <p id="approval-help" class="fgColor-muted">Copilot approvals can count toward merge requirements.</p>
    <button type="button" role="switch" aria-checked="false" aria-label="Allow Copilot to approve pull requests">Off</button>
  </div></div></section>
  <section>
    <h3 id="automatic-label">Automatic code review</h3>
    <p id="automatic-help">Use rulesets to request a review when a pull request is opened, on each new push, or while it is still a draft. <a href="${reviewsDoc}">Learn more about automatic code review</a>.</p>
    <div class="Box"><div class="Box-header"><strong id="no-rulesets">No rulesets</strong> <a id="all-rulesets" href="/Browser-Test/Quick.js/rules">View all rulesets</a></div>
    <div class="Box-row"><strong id="automate">Automate Copilot code reviews</strong></div></div>
  </section>
  <section><h3 id="access-label">Access and licensing</h3><div class="Box"><div class="Box-row">
    <strong id="external-label">Block reviews requested with an external Copilot license</strong>
    <p id="external-help" class="fgColor-muted"><a href="${reviewsDoc}">External licenses</a> include personal Copilot licenses. In a personal repository, only the owner and direct collaborators can request reviews. Automatic reviews from rulesets still run.</p>
  </div></div></section>
  <article class="markdown-body"><p class="fgColor-muted" id="authored">Copilot references instruction files in this repository. Organization custom instructions apply regardless of this setting.</p></article>
</main></html>`;

async function testRepositoryCopilotReview(context, expectTranslated) {
  const page = await context.newPage();
  try {
    await page.route(reviewSettingsUrl, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: fixture }));
    await page.goto(reviewSettingsUrl, { waitUntil: "domcontentloaded" });
    const expected = {
      "#review-intro": "Copilot проверяет ваши запросы на слияние, отмечает ошибки и предлагает улучшения в комментариях к строкам кода. Подробнее о проверке кода в Copilot.",
      "#warning": "В вашем аккаунте проверка кода в Copilot отключена, но эти настройки по-прежнему действуют для тех, у кого есть к ней доступ.",
      "#effort-label": "Глубина проверки",
      "#effort": "По умолчанию (сбалансированный режим)",
      "#max-effort": "Без ограничений",
      "#max-effort-help": "Ограничивает глубину проверки, доступную Copilot в этом репозитории. Ограничения организации и предприятия по-прежнему действуют.",
      "#mcp-help": "Copilot получает инструменты через ваши MCP-серверы при проверке кода.",
      "#search-help": "Проверяя запросы на слияние в этом репозитории, Copilot может искать сведения в общедоступных репозиториях, на которые ссылается запрос.",
      "#instructions-help": "Copilot учитывает инструкции из файлов этого репозитория. Инструкции организации действуют при любом значении этой настройки. Подробнее о пользовательских инструкциях.",
      "#secret-help": "Copilot ищет секреты при проверке запросов на слияние с помощью машинного обучения и известных шаблонов. На проверки расходуются кредиты ИИ для Secret Protection.",
      "#license-help": "Проверяет, есть ли у добавленных зависимостей лицензии, которых нет в стандартном списке разрешённых лицензий открытого ПО. Подробнее о требованиях к лицензиям открытого ПО. Проверки увеличивают расход кредитов ИИ на проверку кода.",
      "#dependency-help": "При проверке кода ищет известные уязвимости и уведомления безопасности для зависимостей, добавленных в запросе на слияние. Подробнее об оповещениях Dependabot. Проверки увеличивают расход кредитов ИИ на проверку кода.",
      "#approvals": "Одобрения",
      "#approval-label": "Разрешить Copilot одобрять запросы на слияние",
      "#automatic-label": "Автоматическая проверка кода",
      "#automatic-help": "Настройте наборы правил, чтобы запрашивать проверку при открытии запроса на слияние, при каждой отправке изменений или ещё на этапе черновика. Подробнее об автоматической проверке кода.",
      "#no-rulesets": "Нет наборов правил",
      "#all-rulesets": "Посмотреть все наборы правил",
      "#automate": "Автоматизируйте проверку кода в Copilot",
      "#access-label": "Доступ и лицензирование",
      "#external-help": "К внешним лицензиям относятся личные лицензии Copilot. В личном репозитории запросить проверку могут только владелец и соавторы с прямым доступом. Автоматические проверки по наборам правил продолжаются."
    };
    for (const [selector, value] of Object.entries(expected)) {
      await expectTranslated(page, selector, value);
    }
    const approval = page.getByRole("switch");
    await expectTranslated(page, '[role="switch"]', "Разрешить Copilot одобрять запросы на слияние", "aria-label");
    assert.equal(await approval.getAttribute("aria-checked"), "false");
    assert.equal(await page.locator("#mcp-help a").getAttribute("href"), mcpUrl);
    assert.equal(await page.locator("#license-help a").count(), 2);
    assert.equal(await page.locator("#authored").textContent(), "Copilot references instruction files in this repository. Organization custom instructions apply regardless of this setting.");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryCopilotReview };
