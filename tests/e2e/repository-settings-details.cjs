"use strict";

const assert = require("node:assert/strict");

const dangerActions = [
  ["visibility", "Change repository visibility", "Due to restrictions on this repository, you cannot change the visibility.", "Change visibility",
    "Изменить видимость репозитория", "Из-за ограничений этого репозитория вы не можете изменить видимость."],
  ["protection", "Disable branch protection rules", "Disable branch protection rules enforcement and APIs", "Disable branch protection rules",
    "Отключить правила защиты веток", "Отключить применение правил защиты веток и их API"],
  ["transfer", "Transfer ownership", "Transfer this repository to another user or to an organization where you have the ability to create repositories.", "Transfer",
    "Передать права владельца", "Передайте этот репозиторий другому пользователю или в организацию, где у вас есть право создавать репозитории."],
  ["archive", "Archive this repository", "Mark this repository as archived and read-only.", "Archive this repository",
    "Архивировать этот репозиторий", "Архивировать репозиторий и оставить его доступным только для чтения."],
  ["delete", "Delete this repository", "Once you delete a repository, there is no going back. Please be certain.", "Delete this repository",
    "Удалить этот репозиторий", "Удаление репозитория необратимо. Убедитесь, что хотите его удалить."]
];

async function testRepositorySettingsDetails(context, expectTranslated) {
  const url = "https://github.com/Browser-Test/Quick.js/settings";
  const page = await context.newPage();
  try {
    const dangerRows = dangerActions.map(([id, title, help, action]) => `
      <li class="Box-row d-flex flex-items-center">
        <div class="flex-auto"><strong id="${id}-title">${title}</strong><div id="${id}-help">${help}</div></div>
        <button id="${id}-action" type="button" class="btn btn-danger" ${id === "visibility" ? "disabled" : ""}>${action}</button>
      </li>
    `).join("");
    await page.route(url, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><main>
        <div class="Subhead"><h2 id="commits-heading" class="Subhead-heading">Commits</h2></div>
        <div class="Box"><div class="Box-row"><div class="form-checkbox">
          <label id="commit-comments-label"><input id="commit-comments-toggle" type="checkbox" checked>Allow comments on individual commits</label>
          <p id="commit-comments-help" class="note">Enabling this setting will allow anyone who can view this repository to add <a id="commit-comments-link" href="https://docs.github.com/en/rest/commits/comments">commit comments</a>. Existing commit comments are not affected by this setting and will remain viewable, editable, and deletable.</p>
        </div></div></div>
        <div class="Subhead"><h2 class="Subhead-heading">Archives</h2></div>
        <p id="archives-help">When creating source code archives, you can choose to include files stored using Git LFS in the archive.</p>
        <div class="Box"><div class="Box-row"><div class="form-checkbox">
          <label><input type="checkbox">Include Git LFS objects in archives</label>
          <p id="archive-billing" class="note">Git LFS usage in archives is billed at the same rate as usage with the client.</p>
          <p id="git-command">git lfs pull</p>
        </div></div></div>
        <div class="Subhead"><h2 class="Subhead-heading">Pushes</h2></div>
        <div class="Box"><div class="Box-row"><div class="form-checkbox">
          <label><input type="checkbox">Limit how many branches and tags can be updated in a single push</label>
          <p id="pushes-help" class="note">Pushes will be rejected if they attempt to update more than this. <a id="pushes-docs" href="https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github">Learn more about this setting</a>, and send us your <a id="pushes-feedback" href="https://github.com/orgs/community/discussions/58342">feedback</a>.</p>
        </div></div></div>
        <div class="Subhead"><h2 class="Subhead-heading">Danger Zone</h2></div>
        <div class="Box Box--danger"><ul>${dangerRows}</ul></div>
        <article class="markdown-body"><div class="Box-row"><strong id="authored-copy">Transfer ownership</strong></div></article>
      </main></html>`
    }));

    await page.goto(url, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#commits-heading", "Коммиты");
    await expectTranslated(page, "#commit-comments-label", "Разрешить комментарии к отдельным коммитам");
    await expectTranslated(page, "#commit-comments-help", "При включении этой настройки все, кто видит репозиторий, смогут добавлять комментарии к коммитам. Уже оставленные комментарии по-прежнему можно будет просматривать, редактировать и удалять.");
    await expectTranslated(page, "#archives-help", "В архивы исходного кода можно включать файлы, хранящиеся в Git LFS.");
    await expectTranslated(page, "#archive-billing", "Использование Git LFS в архивах оплачивается по тем же тарифам, что и при работе через клиент Git LFS.");
    await expectTranslated(page, "#pushes-help", "Отправка будет отклонена, если число обновлений превысит этот предел. Узнайте больше об этой настройке, затем оставьте отзыв.");
    for (const [id, , , , title, help] of dangerActions) {
      await expectTranslated(page, `#${id}-title`, title);
      await expectTranslated(page, `#${id}-help`, help);
    }

    assert.equal(await page.locator("#commit-comments-link").getAttribute("href"), "https://docs.github.com/en/rest/commits/comments");
    assert.equal(await page.locator("#pushes-feedback").getAttribute("href"), "https://github.com/orgs/community/discussions/58342");
    assert.equal(await page.locator("#commit-comments-toggle").isChecked(), true);
    assert.equal(await page.locator("#visibility-action").isDisabled(), true);
    assert.equal(await page.locator("#authored-copy").textContent(), "Transfer ownership");
    assert.equal(await page.locator("#git-command").textContent(), "git lfs pull");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositorySettingsDetails };
