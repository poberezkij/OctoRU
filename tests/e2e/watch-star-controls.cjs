"use strict";

const assert = require("node:assert/strict");

const watchOptions = [
  ["Participating and @mentions", "Only receive notifications from this repository when participating or @mentioned.", "Участие и @упоминания", "Получать уведомления из этого репозитория только при участии в обсуждении или @упоминании."],
  ["All Activity", "Notified of all notifications on this repository.", "Все события", "Получать уведомления обо всех событиях в этом репозитории."],
  ["Ignore", "Never be notified.", "Игнорировать", "Не получать уведомления."],
  ["Custom", "Select events you want to be notified of in addition to participating and @mentions.", "Свой вариант", "Выберите, о каких событиях получать уведомления помимо обсуждений с вашим участием и @упоминаний."]
];

const watchMenu = watchOptions.map(([label, description], index) => `
  <li id="watch-option-${index}" role="menuitemradio" data-telemetry-action="notifications.subscriptions_menu.select_subscription">
    <span class="label">${label}</span>
    <span class="description" data-component="ActionList.Description">${description}</span>
  </li>`).join("");

const markup = `<!doctype html><html lang="en"><head><meta charset="utf-8"></head><body>
  <main data-testid="repo-header-actions">
    <button id="watch-trigger" data-testid="notifications-subscriptions-menu-button" aria-haspopup="menu">Unwatch</button>
    <button id="star-lists-trigger" data-component="IconButton" data-testid="star-dropdown-button" aria-haspopup="dialog" aria-labelledby="star-lists-tooltip"></button>
    <span id="star-lists-tooltip" data-component="Tooltip" aria-hidden="true" popover="auto">Star lists</span>
  </main>
  <template id="watch-menu">
    <div data-component="ActionMenu.Overlay"><ul role="menu" aria-labelledby="watch-trigger">${watchMenu}</ul></div>
  </template>
  <template id="star-menu">
    <div data-component="AnchoredOverlay" role="dialog" aria-labelledby="lists-title" aria-describedby="lists-subtitle">
      <div data-component="SelectPanel">
        <h1 id="lists-title" data-component="SelectPanel.Title">Lists</h1>
        <div id="lists-subtitle" data-component="SelectPanel.Subtitle">Add this repository to one or more lists</div>
        <div data-component="FilteredActionList">
          <input id="lists-filter" type="text" aria-label="Filter lists" placeholder="Filter lists">
          <ul id="existing-lists" role="listbox" aria-label="Add this repository to a list"></ul>
          <div data-component="SelectPanel.Message">
            <span id="lists-state" data-component="SelectPanel.MessageTitle">No lists yet</span>
            <span id="lists-hint" data-component="SelectPanel.MessageBody">Create a list to organize your starred repositories.</span>
          </div>
        </div>
        <button id="create-list" data-component="SelectPanel.SecondaryActionButton">Create list</button>
      </div>
    </div>
  </template>
  <template id="custom-list">
    <li role="option" id="authored-list" data-id="list-42" aria-selected="false" data-component="ActionList.Item">
      <span class="label">No lists yet</span>
      <span class="description" data-component="ActionList.Description">Filter lists</span>
    </li>
  </template>
</body></html>`;

async function testWatchStarControls(context, expectTranslated) {
  const url = "https://github.com/octoru-fixture/watch-star";
  const page = await context.newPage();
  try {
    await page.route(url, (route) => route.fulfill({ contentType: "text/html; charset=utf-8", body: markup }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#watch-trigger", "Не следить");
    await expectTranslated(page, "#star-lists-tooltip", "Списки избранного");
    assert.equal(await page.locator("#star-lists-trigger").getAttribute("aria-labelledby"), "star-lists-tooltip");

    await page.evaluate(() => {
      for (const id of ["watch-menu", "star-menu"]) {
        document.body.append(document.getElementById(id).content.cloneNode(true));
      }
    });
    for (const [index, [, , title, description]] of watchOptions.entries()) {
      await expectTranslated(page, `#watch-option-${index} .label`, title);
      await expectTranslated(page, `#watch-option-${index} .description`, description);
    }
    await expectTranslated(page, "#lists-title", "Списки");
    await expectTranslated(page, "#lists-subtitle", "Добавьте этот репозиторий в один или несколько списков");
    await expectTranslated(page, "#lists-filter", "Поиск по спискам", "placeholder");
    await expectTranslated(page, "#lists-filter", "Поиск по спискам", "aria-label");
    await expectTranslated(page, "#existing-lists", "Добавить этот репозиторий в список", "aria-label");
    await expectTranslated(page, "#lists-state", "Списков пока нет");
    await expectTranslated(page, "#lists-hint", "Создайте список, чтобы упорядочить репозитории, отмеченные звёздами.");
    await expectTranslated(page, "#create-list", "Создать список");

    const filter = page.locator("#lists-filter");
    await filter.fill("Filter lists");
    await page.evaluate(() => {
      document.getElementById("watch-trigger").textContent = "Stop ignoring";
      document.getElementById("lists-state").textContent = "No matching lists";
      document.getElementById("lists-hint").textContent = "Try a different search term.";
      document.getElementById("existing-lists").append(document.getElementById("custom-list").content.cloneNode(true));
    });
    await expectTranslated(page, "#watch-trigger", "Возобновить уведомления");
    await expectTranslated(page, "#lists-state", "Подходящих списков нет");
    await expectTranslated(page, "#lists-hint", "Попробуйте изменить запрос.");
    assert.equal(await filter.inputValue(), "Filter lists");
    assert.equal(await page.locator("#authored-list .label").textContent(), "No lists yet");
    assert.equal(await page.locator("#authored-list .description").textContent(), "Filter lists");

    await page.evaluate(() => {
      document.getElementById("lists-state").textContent = "Lists could not be loaded";
      document.getElementById("lists-hint").textContent = "Try again later.";
    });
    await expectTranslated(page, "#lists-state", "Не удалось загрузить списки");
    await expectTranslated(page, "#lists-hint", "Попробуйте позже.");
  } finally {
    await page.close();
  }
}

module.exports = { testWatchStarControls };
