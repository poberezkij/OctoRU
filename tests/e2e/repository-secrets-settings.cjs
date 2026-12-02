"use strict";

const assert = require("node:assert/strict");

const secretHelp = `<p id="secret-help">Secrets and variables allow you to manage reusable configuration data. Secrets are <strong>encrypted</strong> and are used for sensitive data. <a href="https://docs.github.com/actions/security-guides/encrypted-secrets">Learn more about encrypted secrets</a>. Variables are shown as plain text and are used for <strong>non-sensitive</strong> data. <a href="https://docs.github.com/actions/learn-github-actions/variables">Learn more about variables</a>.</p>`;

const scenarios = {
  actions: `<h2 id="heading">Actions secrets and variables</h2>${secretHelp}
    <p id="access-help">Anyone with collaborator access to this repository can use these secrets and variables for actions. They are not passed to workflows that are triggered by a pull request from a fork.</p>
    <div class="Box"><div id="environment-empty" data-component="Blankslate.Description">This environment has no secrets.</div><a id="environment-action" data-component="Button" href="/Browser-Test/Quick.js/settings/environments">Manage environment secrets</a></div>`,
  agents: `<h2 id="heading">Agents secrets and variables</h2>${secretHelp}
    <p id="access-help">Anyone with collaborator access to this repository can use these secrets and variables for the Copilot cloud agent.</p>`,
  codespaces: `<h2 id="heading">Codespaces secrets</h2>
    <p id="access-help">Development environment secrets are environment variables that are <strong>encrypted</strong>. Secrets are not passed to forks.</p>`,
  dependabot: `<h2 id="heading">Dependabot secrets</h2>
    <p id="access-help">Secrets are credentials that are <strong>encrypted</strong>. Anyone with <strong>collaborator</strong> access to this repository can use these secrets for Dependabot.</p><p id="fork-help">Secrets are not passed to forks.</p>`
};

const accessHelp = {
  actions: "Пользователи с правами участника репозитория могут использовать эти секреты и переменные в действиях. Они недоступны рабочим процессам, запущенным запросом на слияние из форка.",
  agents: "Пользователи с правами соавтора репозитория могут использовать эти секреты и переменные для облачного агента Copilot.",
  codespaces: "Секреты окружения разработки — это переменные окружения, которые зашифрованы. Секреты не передаются в форки.",
  dependabot: "Секреты — это учётные данные, которые зашифрованы. Использовать эти секреты в Dependabot могут пользователи с правами соавтора этого репозитория."
};

async function testRepositorySecretsSettings(context, expectTranslated) {
  const page = await context.newPage();
  const root = "https://github.com/Browser-Test/Quick.js/settings/secrets";
  try {
    for (const [product, surface] of Object.entries(scenarios)) {
      const url = `${root}/${product}`;
      const newSecret = `/Browser-Test/Quick.js/settings/secrets/${product}/new`;
      await page.route(url, (route) => route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: `<!doctype html><html lang="en"><nav aria-label="Repository settings"><a href="${root}/agents" id="agents-link">Agents</a></nav><main>${surface}
          <div class="Box"><div id="repository-empty" data-component="Blankslate.Description">This repository has no secrets.</div><a id="new-secret" data-component="Button" href="${newSecret}">New repository secret</a></div>
          <input id="variable-name" name="variable[name]" value="AGENTS"><textarea id="variable-value">Agents secrets and variables</textarea>
        </main></html>`
      }));
      await page.goto(url);
      await expectTranslated(page, "#agents-link", "Агенты");
      await expectTranslated(page, "#access-help", accessHelp[product]);
      await expectTranslated(page, "#repository-empty", "В этом репозитории нет секретов.");
      await expectTranslated(page, "#new-secret", "Новый секрет репозитория");
      assert.equal(await page.locator("#new-secret").getAttribute("href"), newSecret);
      assert.equal(await page.locator("#variable-name").inputValue(), "AGENTS");
      assert.equal(await page.locator("#variable-value").inputValue(), "Agents secrets and variables");
      if (product === "actions" || product === "agents") {
        await expectTranslated(page, "#secret-help", "Секреты и переменные помогают повторно использовать настройки. Секреты зашифрованы и используются для конфиденциальных данных. Узнать больше о зашифрованных секретах. Переменные видны открытым текстом и используются для неконфиденциальных данных. Узнать больше о переменных.");
      }
      if (product === "actions") {
        await expectTranslated(page, "#environment-empty", "В этой среде нет секретов.");
        await expectTranslated(page, "#environment-action", "Управлять секретами окружений");
      } else if (product === "agents") {
        await expectTranslated(page, "#heading", "Секреты и переменные агентов");
      } else if (product === "dependabot") {
        await expectTranslated(page, "#fork-help", "Секреты не передаются в форки.");
      }
    }
  } finally {
    await page.close();
  }
}

module.exports = { testRepositorySecretsSettings };
