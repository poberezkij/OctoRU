"use strict";

const assert = require("node:assert/strict");

const fixtures = [
  ["planning/issue_agent_suggestions", `
    <nav><strong id="planning">Planning</strong><a id="suggestions-nav" href="/example/project/settings/planning/issue_agent_suggestions">Agent suggestions for issues</a></nav>
    <h2 id="suggestions-title">Agent suggestions for issues</h2>
    <p id="agent-help">An agent analyzes incoming issues and recommends labels, priority, assignees, and other metadata.</p>
    <form><h3 id="automation">Automation level</h3><p id="automation-help">Set how much control the agent has to apply changes</p>
    <label id="manual"><input name="automation" type="radio">Full control</label><p id="manual-help">Every suggestion is held for your review. Nothing is applied automatically.</p>
    <label id="cautious"><input name="automation" type="radio" checked>Cautious</label><p id="cautious-help">Only high confidence changes are applied automatically. Everything else is held for your review.</p>
    <label id="balanced"><input name="automation" type="radio">Balanced</label><p id="balanced-help">Routine, clear-cut changes are applied automatically. Anything with ambiguity is held for review.</p>
    <label id="full"><input name="automation" type="radio">Full automation</label><p id="full-help">Every change is applied automatically. The agent only holds a change back if it's flagged as uncertain.</p></form>`, {
    "planning": "Планирование",
    "suggestions-nav": "Предложения агента для задач",
    "suggestions-title": "Предложения агента для задач",
    "agent-help": "Агент анализирует новые задачи и предлагает метки, приоритет, исполнителей и другие данные.",
    "automation": "Уровень автоматизации",
    "automation-help": "Выберите, какие изменения агент может применять автоматически",
    "manual": "Полный контроль",
    "manual-help": "Все предложения отправляются вам на проверку. Изменения требуют вашего одобрения.",
    "cautious": "Осторожный режим",
    "cautious-help": "Автоматически применяются только изменения, в которых агент уверен. Остальные предложения отправляются вам на проверку.",
    "balanced": "Сбалансированный режим",
    "balanced-help": "Агент автоматически применяет простые и однозначные изменения. Неоднозначные предложения отправляются на проверку.",
    "full": "Полная автоматизация",
    "full-help": "По умолчанию изменения применяются автоматически. На проверку отправляются только предложения, помеченные как сомнительные."
  }],
  ["environments/new", `
    <h2 id="environment-breadcrumb"><a href="/example/project/settings/environments">Environments</a> / Add</h2>
    <form><label for="environment-name">Name *</label><input id="environment-name" value="Planning">
    <button id="configure-env" type="submit">Configure environment</button></form>`, {
    "environment-breadcrumb": "Окружения / Добавить",
    "configure-env": "Настроить окружение"
  }],
  ["codespaces", `
    <h2>Codespaces</h2><div class="blankslate"><h3 id="no-prebuild">There are no prebuilds configured for this repository</h3>
    <p id="prebuild-description">Prebuild configurations speed up Codespace creations significantly by pre-executing all the tasks required to build your development environment.</p>
    <a id="prebuild-docs" href="https://docs.github.com/en/codespaces/prebuilding-your-codespaces/configuring-prebuilds">Learn more about setting up prebuilds</a></div>`, {
    "no-prebuild": "В этом репозитории пока нет предварительных сборок",
    "prebuild-description": "Предварительная сборка ускоряет создание рабочей области Codespaces. Задачи подготовки её окружения выполняются заранее.",
    "prebuild-docs": "Узнать больше о настройке предсборок"
  }],
  ["pages", `
    <h2>GitHub Pages</h2>
    <p id="pages-intro"><a href="https://pages.github.com/">GitHub Pages</a> is designed to host your personal, organization, or project pages from a GitHub repository.</p>
    <div class="form-checkbox"><p id="pages-disabled">GitHub Pages is currently disabled. Select a source below to enable GitHub Pages for this repository. <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site">Learn more about configuring the publishing source for your site</a>.</p></div>
    <p id="pages-visibility">With a GitHub Enterprise account, you can restrict access to your GitHub Pages site by publishing it privately. You can use privately published sites to share your internal documentation or knowledge base with members of your enterprise. You can try GitHub Enterprise risk-free for 30 days. <a href="https://docs.github.com/en/pages/getting-started-with-github-pages/changing-the-visibility-of-your-github-pages-site">Learn more about the visibility of your GitHub Pages site.</a></p>`, {
    "pages-intro": "GitHub Pages публикует личные страницы, сайты организаций и проекты из репозиториев GitHub.",
    "pages-disabled": "GitHub Pages сейчас отключён. Выберите источник публикации ниже, чтобы включить GitHub Pages для этого репозитория. Узнать больше о настройке источника публикации сайта.",
    "pages-visibility": "С аккаунтом GitHub Enterprise вы можете ограничить доступ к сайту GitHub Pages, сделав его закрытым. На закрытых сайтах можно делиться внутренней документацией и базой знаний с участниками вашей организации. GitHub Enterprise можно бесплатно попробовать в течение 30 дн. Узнать больше о видимости сайта GitHub Pages."
  }],
  ["installations", `
    <div class="Subhead"><h2>Installed GitHub Apps</h2><p id="apps-intro" class="Subhead-description">GitHub Apps augment and extend your workflows on GitHub with commercial, open source, and homegrown tools.</p></div>
    <div class="Box"><div class="Box-row"><strong id="app-name">Render</strong><p id="developer" class="color-fg-muted">Developed by <a href="/renderinc">renderinc</a></p></div></div>`, {
    "apps-intro": "Приложения GitHub дополняют рабочие процессы коммерческими, открытыми и собственными инструментами.",
    "developer": "Разработано renderinc",
    "app-name": "Render"
  }]
];

async function testRepositorySettingsPlanningPages(context, expectTranslated) {
  const page = await context.newPage();
  try {
    for (const [route, markup, expected] of fixtures) {
      const url = `https://github.com/example/project/settings/${route}`;
      await page.route(url, (request) => request.fulfill({
        contentType: "text/html; charset=utf-8",
        body: `<!doctype html><html lang="en"><main>${markup}</main></html>`
      }));
      await page.goto(url, { waitUntil: "domcontentloaded" });
      for (const [id, text] of Object.entries(expected)) await expectTranslated(page, `#${id}`, text);
      if (route === "planning/issue_agent_suggestions") assert.equal(await page.locator("#cautious input").isChecked(), true);
      if (route === "environments/new") assert.equal(await page.locator("#environment-name").inputValue(), "Planning");
    }
    assert.equal(await page.locator("#developer a").getAttribute("href"), "/renderinc");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositorySettingsPlanningPages };
