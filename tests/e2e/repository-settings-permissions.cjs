"use strict";

const assert = require("node:assert/strict");

function permissionMenu({ id, heading, restrictedHelp, allHelp, collaboratorsHelp }) {
  return `<div class="form-checkbox">
    <strong id="${id}-heading">${heading}</strong>
    <button type="button" id="${id}-trigger" aria-haspopup="menu" aria-expanded="false" aria-label="Creation allowed by: All users"><span>Creation allowed by:</span> <span id="${id}-value">All users</span></button>
    <p id="${id}-help">${restrictedHelp}</p>
    <template id="${id}-contents">
      <ul role="menu">
        <li data-component="ActionList.Item" role="menuitemradio" aria-checked="true" data-choice="all">
          <span id="${id}-all-title">All users</span>
          <span data-component="ActionList.Description" id="${id}-all-help">${allHelp}</span>
        </li>
        <li data-component="ActionList.Item" role="menuitemradio" aria-checked="false" data-choice="collaborators">
          <span id="${id}-collaborators-title">Collaborators only</span>
          <span data-component="ActionList.Description" id="${id}-collaborators-help">${collaboratorsHelp}</span>
        </li>
      </ul>
    </template>
  </div>`;
}

const issueMenu = permissionMenu({
  id: "issues",
  heading: "Issue permissions",
  restrictedHelp: "If restricted, issues will still be readable by everyone who can see this repository.",
  allHelp: "Anyone can create an issue",
  collaboratorsHelp: "Only collaborators can create issues"
});

const pullRequestMenu = permissionMenu({
  id: "pull-requests",
  heading: "Pull request permissions",
  restrictedHelp: "If restricted, pull requests will still be readable by everyone who can see this repository.",
  allHelp: "Anyone can create a pull request",
  collaboratorsHelp: "Only collaborators can create PRs"
});

const projectHelp = "Projects on GitHub are created at the repository owner's level (organization or user) and can be linked to a repository's Projects tab. Projects are suitable for cross-repository development efforts such as feature work, complex product roadmaps or even Issue triage.";
const mergeHelp = "When merging pull requests, you can allow any combination of merge commits, squashing, or rebasing. At least one option must be enabled. If you have linear history requirement enabled on any protected branch, you must enable squashing or rebasing.";

async function testRepositorySettingsPermissions(context, expectTranslated) {
  const url = "https://github.com/Browser-Test/Quick.js/settings";
  const page = await context.newPage();
  try {
    await page.route(url, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><main>
        <section><div class="Subhead"><h2>Features</h2></div><div class="Box">
          <div class="Box-row">${issueMenu}</div>
          <div class="Box-row"><div class="form-checkbox"><label>Projects</label><p id="projects-help">${projectHelp}</p></div></div>
          <div class="Box-row"><div class="form-checkbox"><label>Pull requests</label><p id="pull-requests-caption">Pull requests allow others to suggest changes to your repository.</p></div>${pullRequestMenu}</div>
        </div></section>
        <section><div class="Subhead"><h2>Pull Requests</h2></div><p id="merge-help">${mergeHelp}</p></section>
        <div class="Box-row"><label for="repository-name">Repository name</label><input id="repository-name" name="repository[name]" value="Collaborators only">
        <p id="repository-description" itemprop="description">${projectHelp}</p></div>
      </main></html>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#issues-heading", "Права на создание задач");
    await expectTranslated(page, "#issues-help", "Даже если создание задач ограничено, читать их смогут все, у кого есть доступ к репозиторию.");
    await expectTranslated(page, "#pull-requests-heading", "Права на создание запросов на слияние");
    await expectTranslated(page, "#pull-requests-help", "Даже если создание запросов на слияние ограничено, читать их смогут все, у кого есть доступ к репозиторию.");
    await expectTranslated(page, "#pull-requests-caption", "Через запросы на слияние другие пользователи могут предлагать изменения в вашем репозитории.");
    await expectTranslated(page, "#projects-help", "Проекты GitHub создаются на уровне владельца репозитория (организации или пользователя). Их можно привязать к вкладке «Проекты» репозитория. В проектах удобно координировать работу в нескольких репозиториях, например разработку новых функций, планирование развития продукта и разбор задач.");
    await expectTranslated(page, "#merge-help", "Для слияния запросов можно разрешить коммиты слияния, объединение коммитов (squash) и перебазирование (rebase) в любой комбинации. Необходимо включить хотя бы один способ. Если для защищённой ветки требуется линейная история, включите объединение коммитов (squash) или перебазирование (rebase).");

    for (const id of ["issues", "pull-requests"]) {
      await expectTranslated(page, `#${id}-trigger`, "Кто может создавать: Все пользователи");
      await expectTranslated(page, `#${id}-trigger`, "Кто может создавать: Все пользователи", "aria-label");
      await page.evaluate((prefix) => {
        const trigger = document.getElementById(`${prefix}-trigger`);
        const template = document.getElementById(`${prefix}-contents`);
        trigger.addEventListener("click", () => {
          trigger.setAttribute("aria-expanded", "true");
          const menu = template.content.firstElementChild.cloneNode(true);
          menu.addEventListener("click", ({ target }) => {
            const choice = target.closest("[data-choice]");
            if (!choice) return;
            const value = choice.dataset.choice === "collaborators" ? "Collaborators only" : "All users";
            document.getElementById(`${prefix}-value`).textContent = value;
            trigger.setAttribute("aria-label", `Creation allowed by: ${value}`);
            trigger.setAttribute("aria-expanded", "false");
            menu.remove();
          });
          template.after(menu);
        }, { once: true });
      }, id);
      await page.locator(`#${id}-trigger`).click();
      await expectTranslated(page, `#${id}-all-title`, "Все пользователи");
      await expectTranslated(page, `#${id}-collaborators-title`, "Только соавторы");
      await expectTranslated(page, `#${id}-all-help`, id === "issues" ? "Создать задачу может любой пользователь" : "Создать запрос на слияние может любой пользователь");
      await expectTranslated(page, `#${id}-collaborators-help`, id === "issues" ? "Создавать задачи могут только соавторы" : "Создавать запросы на слияние могут только соавторы");
      assert.equal(await page.locator(`#${id}-collaborators-title`).locator("..").getAttribute("data-choice"), "collaborators");
      await page.locator(`#${id}-collaborators-title`).click();
      await expectTranslated(page, `#${id}-trigger`, "Кто может создавать: Только соавторы");
      await expectTranslated(page, `#${id}-trigger`, "Кто может создавать: Только соавторы", "aria-label");
    }

    assert.equal(await page.locator("#repository-name").inputValue(), "Collaborators only");
    assert.equal(await page.locator("#repository-description").textContent(), projectHelp);
  } finally {
    await page.close();
  }
}

module.exports = { testRepositorySettingsPermissions };
