"use strict";

const assert = require("node:assert/strict");

const cloud = `<h2 id="cloud">Copilot in the cloud</h2>
  <p id="cloud-help">With Copilot in the cloud, developers can delegate tasks to Copilot, freeing them to focus on the creative, complex, and high-impact work that matters most. Assign a task to Copilot, wait for the agent to request review, then leave feedback on the pull request to iterate. <a href="https://docs.github.com/en/copilot">Learn more about Copilot in the cloud</a></p>
  <p role="alert" id="license-help">You can configure Copilot cloud agent for other users with access to this repository, but you won't be able to assign tasks to Copilot because you don't have a Copilot Pro, Copilot Pro+, Copilot Business or Copilot Enterprise license.</p>
  <div class="Box-row"><strong id="sandbox-size">Sandbox size</strong><p id="sandbox-help">No repository-specific size is set. Selecting a size saves it automatically.</p><button id="sandbox-default">No repository default</button></div>
  <div class="Box-row"><strong id="approval">Require approval for workflow runs</strong><p id="approval-warning">Allowing GitHub Actions workflows to run without approval may allow unreviewed code written by Copilot to gain write access to your repository or access your GitHub Actions secrets.</p></div>
  <h3 id="automations">Automations</h3>
  <div class="Box-row"><strong id="shared-automations">Allow shared automations</strong><p id="shared-automations-help">Shared automations belong to the repository and run as its owner, so their usage is billed to the owner. When disabled, shared automations are hidden and the owner isn't billed for them.</p></div>
  <h3 id="validation">Validation tools</h3><div class="Box-row"><strong id="code-scanning">CodeQL code scanning</strong></div>`;

const internet = `<h2>Internet access</h2><h3>Copilot in the cloud</h3>
  <p>Ensure that Copilot in the cloud only accesses approved network resources while working on tasks. <a id="network-docs" href="https://docs.github.com/en/copilot">Learn more about customizing network access.</a></p>
  <div class="Box-row"><p id="cloud-firewall">Limit Internet access for Copilot in the cloud to only allow access to allowlisted locations</p></div>
  <h3>Copilot Code review</h3><div class="Box-row"><p id="runners">The firewall will not be enforced on self-hosted runners.</p></div>`;

const mcp = `<h2 id="mcp-heading">Model Context Protocol (MCP)</h2>
  <p role="status" id="mcp-config">This MCP configuration applies to Copilot in the cloud and Copilot code review. IDEs and Copilot CLI use their own MCP configuration.</p>
  <p id="builtin-servers">With MCP, you can extend the capabilities of Copilot in the cloud and Copilot code review by connecting them to other tools and services. The <a href="https://github.com/github/github-mcp-server">GitHub</a> and <a href="https://github.com/microsoft/playwright-mcp">Playwright</a> MCP servers are enabled by default.</p>
  <p id="mcp-description">You can configure your own MCP servers by adding JSON configuration below. MCP servers can optionally access secrets defined in the repository's <code id="environment-name">copilot</code> environment. <a href="https://docs.github.com/en/copilot">Learn more about configuring MCP servers.</a></p>
  <label for="mcp-json">MCP configuration</label><textarea id="mcp-json">{"mcpServers":{"MCP servers":{}}}</textarea>
  <p id="validation-on-save">Your configuration will be validated on save.</p>`;

const dreaming = `<h2 id="dreaming">Copilot Dreaming</h2>
  <p id="dreaming-help">Manage Dreaming for this repository. Only repository administrators can change this setting.</p>
  <div class="Box-row"><p id="memory-help"><strong>Memories are fully managed.</strong> Dreaming applies memory changes automatically, without a pull request or manual approval.</p>
    <p id="uploads">Dreaming runs only where repository Memory and other required policies and features are enabled. Session-based Dreams also require session upload.</p>
    <p><a id="dreaming-docs" href="https://docs.github.com/en/copilot/concepts/prompting-and-context/copilot-dreaming">Learn more about Copilot Dreaming</a></p>
  </div>`;

async function testRepositoryCopilotSettings(context, expectTranslated) {
  const base = "https://github.com/Browser-Test/Quick.js/settings/copilot";
  const page = await context.newPage();
  const scenarios = new Map([["cloud", cloud], ["internet_access", internet], ["mcp", mcp], ["dreaming", dreaming]]);
  try {
    await page.route(`${base}/*`, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><nav aria-label="Repository settings"><a id="cloud-nav" href="${base}/cloud">Cloud</a> <a id="mcp-nav" href="${base}/mcp">MCP servers</a> <a id="dreaming-nav" href="${base}/dreaming">Dreaming</a></nav><main>${scenarios.get(new URL(route.request().url()).pathname.split("/").pop())}</main></html>`
    }));
    await page.goto(`${base}/cloud`);
    await expectTranslated(page, "#cloud-nav", "Облако");
    await expectTranslated(page, "#mcp-nav", "MCP-серверы");
    await expectTranslated(page, "#dreaming-nav", "Режим Dreaming");
    await expectTranslated(page, "#cloud", "Облачный Copilot");
    await expectTranslated(page, "#cloud-help", "Облачному Copilot можно поручить задачи, чтобы освободить время для сложной, творческой и важной работы. Поручите задачу Copilot. Когда агент запросит проверку, оставьте замечания в запросе на слияние, чтобы он мог доработать результат. Подробнее об облачном Copilot");
    await expectTranslated(page, "#license-help", "Можно настроить облачного агента Copilot для других пользователей репозитория. Чтобы поручать агенту задачи, нужна лицензия Copilot Pro, Copilot Pro+, Copilot Business или Copilot Enterprise.");
    await expectTranslated(page, "#sandbox-help", "Размер песочницы для репозитория не задан. Выбранный размер сохраняется автоматически.");
    await expectTranslated(page, "#sandbox-default", "Размер не задан");
    await expectTranslated(page, "#approval", "Требовать одобрения запуска рабочих процессов");
    await expectTranslated(page, "#approval-warning", "Если рабочие процессы GitHub Actions запускаются без одобрения, непроверенный код Copilot может получить доступ на запись в репозиторий или к секретам GitHub Actions.");
    await expectTranslated(page, "#automations", "Автоматизации");
    await expectTranslated(page, "#shared-automations", "Разрешить общие автоматизации");
    await expectTranslated(page, "#shared-automations-help", "Общие автоматизации принадлежат репозиторию и запускаются от имени его владельца, который оплачивает их использование. Если настройка выключена, общие автоматизации скрыты и плата за них не взимается.");
    await expectTranslated(page, "#validation", "Инструменты проверки");
    await expectTranslated(page, "#code-scanning", "Сканирование кода с CodeQL");

    await page.goto(`${base}/internet_access`);
    await expectTranslated(page, "#cloud-firewall", "Разрешить облачному Copilot обращаться только к адресам из списка разрешённых");
    await expectTranslated(page, "#network-docs", "Узнать больше о настройке сетевого доступа.");
    await expectTranslated(page, "#runners", "Сетевой экран не действует на собственных исполнителях.");

    await page.goto(`${base}/mcp`);
    await expectTranslated(page, "#mcp-heading", "Протокол контекста модели (MCP)");
    await expectTranslated(page, "#mcp-config", "Эта конфигурация MCP действует для облачного Copilot и проверки кода Copilot. Среды разработки и Copilot CLI используют собственную конфигурацию MCP.");
    await expectTranslated(page, "#builtin-servers", "С помощью MCP можно подключить облачный Copilot и проверку кода Copilot к другим инструментам и сервисам. GitHub и Playwright — MCP-серверы, включённые по умолчанию.");
    await expectTranslated(page, "#mcp-description", "Добавьте конфигурацию JSON ниже, чтобы настроить свои MCP-серверы. Серверам MCP можно дать доступ к секретам окружения copilot этого репозитория. Подробнее о настройке MCP-серверов.");
    await expectTranslated(page, "#validation-on-save", "Конфигурация будет проверена при сохранении.");
    assert.equal(await page.locator("#environment-name").textContent(), "copilot");
    assert.equal(await page.locator("#mcp-json").inputValue(), '{"mcpServers":{"MCP servers":{}}}');

    await page.goto(`${base}/dreaming`);
    await expectTranslated(page, "#dreaming", "Режим Dreaming в Copilot");
    await expectTranslated(page, "#dreaming-help", "Управляйте режимом Dreaming для этого репозитория. Менять эту настройку могут только администраторы репозитория.");
    await expectTranslated(page, "#memory-help", "Память обновляется автоматически. Dreaming самостоятельно обновляет память без запроса на слияние и ручного одобрения.");
    await expectTranslated(page, "#uploads", "Dreaming работает при включённой памяти репозитория и других необходимых политиках и функциях. При работе Dreaming на основе сеансов требуется загружать данные этих сеансов.");
    await expectTranslated(page, "#dreaming-docs", "Подробнее о режиме Dreaming в Copilot");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryCopilotSettings };
