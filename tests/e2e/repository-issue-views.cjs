"use strict";

const assert = require("node:assert/strict");

const fixtures = [
  ["issues/views", `
    <h1>Views</h1><a class="btn" id="new-view" href="/example/project/issues/views/new">New view</a>
    <h2 class="sectionHeading__fixture" id="private">Private</h2>
    <div data-component="Blankslate"><h3 id="private-empty" data-component="Blankslate.Heading">No private views yet</h3>
    <p id="private-description" data-component="Blankslate.Description"><a href="/example/project/issues/views/new">Create a private view</a> to track your work.</p></div>
    <h2 class="sectionHeading__fixture" id="shared">Shared</h2>
    <div data-component="Blankslate"><h3 id="shared-empty" data-component="Blankslate.Heading">No shared views yet</h3>
    <p id="shared-description" data-component="Blankslate.Description"><a href="/example/project/issues/views/new">Create a shared view</a> for everyone in this repository.</p></div>`, {
    "new-view": "Новое представление",
    "private": "Личные",
    "private-empty": "Личных представлений пока нет",
    "private-description": "Создайте личное представление для отслеживания своей работы.",
    "shared": "Общие",
    "shared-empty": "Общих представлений пока нет",
    "shared-description": "Создайте общее представление для всех участников репозитория."
  }],
  ["milestones", `
    <h1>Milestones</h1><a id="new-milestone" href="/example/project/milestones/new">New milestone</a>
    <div class="Box-header"><a href="/example/project/milestones" data-testid="open-milestone-tab"><div id="open-milestones" class="title__fixture">Open</div><span aria-hidden="true">0</span></a>
    <a href="/example/project/milestones?state=closed" data-testid="closed-milestone-tab"><div id="closed-milestones" class="title__fixture">Closed</div><span aria-hidden="true">0</span></a></div>
    <div data-component="Blankslate"><h2 id="milestones-empty" data-component="Blankslate.Heading">You haven’t created any Milestones.</h2>
    <p id="milestones-help" data-component="Blankslate.Description">Use Milestones to create collections of Issues and Pull Requests for a particular release or project.</p>
    <a id="create-milestone" data-component="Blankslate.Action" href="/example/project/milestones/new">Create a milestone</a></div>`, {
    "new-milestone": "Новая веха",
    "open-milestones": "Открытые",
    "closed-milestones": "Закрытые",
    "milestones-empty": "Вех пока нет.",
    "milestones-help": "Объединяйте задачи и запросы на слияние в вехи для конкретного релиза или проекта.",
    "create-milestone": "Создать веху"
  }],
  ["labels", `
    <h1>Labels</h1><a href="/example/project/labels?archived=false"><div id="active-labels" class="title__fixture">Active</div><span aria-hidden="true">12</span></a>
    <a href="/example/project/labels?archived=true"><div id="archived-labels" class="title__fixture">Archived</div><span aria-hidden="true">0</span></a>
    <div data-listview-item-title-container="true" class="sr-only"><h3 id="screenreader-label">documentation</h3></div>
    <div class="labelRowDescription__fixture"><div class="labelRowTitleLabel__fixture"><a id="label-token" class="labelRowTitleLink__fixture" aria-label="documentation" href="/example/project/issues?q=state%3Aopen%20label%3Adocumentation"><span class="labelRowToken__fixture">documentation</span></a></div>
    <div id="documentation" class="labelRowDescriptionItemDescription__fixture">Improvements or additions to documentation</div></div>
    <div id="bug" class="labelRowDescriptionItemDescription__fixture">Something isn't working</div>
    <div id="dependencies" class="labelRowDescriptionItemDescription__fixture">Pull requests that update a dependency file</div>
    <div id="actions" class="labelRowDescriptionItemDescription__fixture">Pull requests that update GitHub Actions code</div>
    <div id="javascript" class="labelRowDescriptionItemDescription__fixture">Pull requests that update javascript code</div>
    <div id="custom-description" class="labelRowDescriptionItemDescription__fixture">Kernel staging on Milky Way</div>`, {
    "active-labels": "Активные",
    "archived-labels": "Архивные",
    "documentation": "Улучшения или дополнения к документации",
    "bug": "Что-то не работает",
    "dependencies": "Запросы на слияние, обновляющие файл зависимостей",
    "actions": "Запросы на слияние, обновляющие код GitHub Actions",
    "javascript": "Запросы на слияние, обновляющие код JavaScript",
    "custom-description": "Kernel staging on Milky Way",
    "label-token": "documentation",
    "screenreader-label": "documentation"
  }]
];

async function testRepositoryIssueViews(context, expectTranslated) {
  const page = await context.newPage();
  try {
    for (const [route, markup, expected] of fixtures) {
      const url = `https://github.com/example/project/${route}`;
      await page.route(url, (request) => request.fulfill({
        contentType: "text/html; charset=utf-8",
        body: `<!doctype html><html lang="en"><main>${markup}</main></html>`
      }));
      await page.goto(url, { waitUntil: "domcontentloaded" });
      for (const [id, text] of Object.entries(expected)) await expectTranslated(page, `#${id}`, text);
    }
    assert.equal(await page.locator("#label-token").getAttribute("aria-label"), "documentation");
    assert.equal(await page.locator("#label-token").getAttribute("href"), "/example/project/issues?q=state%3Aopen%20label%3Adocumentation");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryIssueViews };
