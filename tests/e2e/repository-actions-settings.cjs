"use strict";

const assert = require("node:assert/strict");

async function testRepositoryActionsSettings(context, expectTranslated) {
  const root = "https://github.com/Browser-Test/Quick.js/settings";
  const page = await context.newPage();
  const show = async (route, html) => {
    const url = `${root}/${route}`;
    await page.route(url, (request) => request.fulfill({
      contentType: "text/html; charset=utf-8", body: `<!doctype html><html lang="en"><main>${html}</main></html>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
  };
  try {
    await show("actions", `<h2 id="retention">Check, workflow run, status, artifact and log retention</h2>
      <p id="choose">Choose the repository settings for checks, workflow runs, statuses, artifacts, and logs.</p>
      <form><label><input id="days-value" type="number" name="days" value="90"><span id="days">days</span></label>
      <p id="limit">There is a maximum limit of 90 days. <a id="retention-help" href="https://docs.github.com/actions/monitoring-and-troubleshooting-workflows">Learn more about the check, workflow run, status, artifact and log retention policy.</a></p></form>`);
    await expectTranslated(page, "#retention", "Хранение проверок, запусков, статусов, артефактов и журналов");
    await expectTranslated(page, "#limit", "Максимальный срок хранения — 90 дн. Подробнее о сроках хранения проверок, запусков, статусов, артефактов и журналов.");
    await expectTranslated(page, "#days", "дн.");
    assert.equal(await page.locator("#days-value").inputValue(), "90");

    await show("actions/runners", `<h2>Runners</h2><p id="runners">Host your own runners and customize the environment used to run jobs in your GitHub Actions workflows. <a href="https://docs.github.com/actions/hosting-your-own-runners">Learn more about self-hosted runners.</a></p>`);
    await expectTranslated(page, "#runners", "Размещайте собственные раннеры и настраивайте окружение для выполнения заданий в рабочих процессах GitHub Actions. Подробнее о собственных раннерах.");

    await show("actions/policies", `<nav><a id="policies" href="/Browser-Test/Quick.js/settings/actions/policies">Policies</a><a id="insights" href="/Browser-Test/Quick.js/settings/actions/policy-insights">Policy insights</a></nav>
      <h2 id="heading">Actions policies</h2><div class="flash" id="default-policy">GitHub restricts <code id="event">pull_request_target</code> on public repositories by default. To allow the event trigger, configure an Actions policy. <a href="https://docs.github.com/actions">Learn more</a></div>
      <div class="Box-row"><strong id="empty">You haven't created any policies</strong><p id="policy-help">Define whether actions can run in specific contexts. <a href="https://docs.github.com/en/actions/concepts/about-actions-policies">Learn more about policies.</a></p></div>
      <button id="new-policy">New policy</button>`);
    await expectTranslated(page, "#policies", "Политики");
    await expectTranslated(page, "#insights", "Аналитика политик");
    await expectTranslated(page, "#default-policy", "GitHub ограничивает событие pull_request_target по умолчанию в публичных репозиториях. Чтобы разрешить запуск по этому событию, настройте политику GitHub Actions. Узнать больше");
    await expectTranslated(page, "#empty", "Вы ещё не создали ни одной политики");
    await expectTranslated(page, "#new-policy", "Новая политика");
    assert.equal(await page.locator("#event").textContent(), "pull_request_target");

    await show("actions/policy-insights", `<h2 id="report">Actions policy insights</h2><form><input id="filter" type="search" placeholder="Search or filter" value="runtime:linux"></form><div class="blankslate"><strong id="no-results">No rule evaluations matched your search</strong></div>`);
    await expectTranslated(page, "#report", "Аналитика политик GitHub Actions");
    await expectTranslated(page, "#filter", "Поиск или фильтр", "placeholder");
    await expectTranslated(page, "#no-results", "По вашему запросу не найдено результатов проверки правил");
    assert.equal(await page.locator("#filter").inputValue(), "runtime:linux");

    await show("actions/oidc", `<h2 id="oidc">OIDC configuration</h2><p id="oidc-help">Customize claims included in the OIDC token. <a href="https://docs.github.com/actions/security-for-github-actions">Learn more about OIDC tokens.</a></p>
      <div class="Box-row"><strong id="subject">Subject claim</strong><p id="subject-help">Customize the subject (<code>sub</code>) claim in the OIDC token, used to identify the workflow run context.</p>
      <label><input type="checkbox" checked>Use default template</label><p id="default-template-help">When selected, use upstream template for the subject claim. Unselect to set a custom template.</p>
      <label id="immutable">Use immutable subject claim</label><strong id="subject-prefix">Default subject claim prefix</strong><code id="prefix">repo:Browser-Test/Quick.js</code></div><button id="save">Save subject claim</button>`);
    await expectTranslated(page, "#oidc", "Настройка OIDC");
    await expectTranslated(page, "#subject", "Поле субъекта (sub)");
    await expectTranslated(page, "#subject-help", "Настройте поле субъекта (sub) в токене OIDC. Оно определяет контекст запуска рабочего процесса.");
    await expectTranslated(page, "#default-template-help", "Когда флажок установлен, используется шаблон поля субъекта из вышестоящих настроек. Снимите флажок, чтобы задать свой шаблон.");
    await expectTranslated(page, "#save", "Сохранить поле субъекта");
    assert.equal(await page.locator("#prefix").textContent(), "repo:Browser-Test/Quick.js");

    await show("hooks", `<p id="webhooks">Webhooks allow external services to be notified when certain events happen. When the specified events happen, we'll send a POST request to each of the URLs you provide. Learn more in our <a href="https://docs.github.com/webhooks">Webhooks Guide</a>.</p>`);
    await expectTranslated(page, "#webhooks", "Вебхуки уведомляют внешние сервисы о выбранных событиях. При каждом таком событии мы отправим POST-запрос по указанным URL. Подробнее в нашем руководстве по вебхукам.");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryActionsSettings };
