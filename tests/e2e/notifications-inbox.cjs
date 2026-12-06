"use strict";

const assert = require("node:assert/strict");

async function testNotificationsInbox(context, expectTranslated) {
  const page = await context.newPage();
  const url = "https://github.com/notifications?query=is%3Aunread";
  try {
    await page.route(url, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><html lang="en"><main>
        <form><input id="notification-query" value="is:unread"><code id="query-token">is:unread</code></form>
        <aside class="notifications-v2"><a href="/notifications?query=reason%3Ateam-mention" id="team-reason">Team mentioned</a><a href="/notifications?query=reason%3Areview-requested" id="review-reason">Review requested</a></aside>
        <div class="notifications-list">
          <button id="unsubscribe" aria-label="Unsubscribe">Unsubscribe</button>
          <button aria-haspopup="menu" id="notification-actions">More</button>
          <button aria-haspopup="menu" id="notification-sort">Sort by: <strong>Newest to oldest</strong></button>
          <article class="notification-list-item"><a class="notification-list-item-link" href="/example/project/issues/1"><span class="text-bold" id="custom-title">Unsubscribe</span></a></article>
          <ul>
            <li class="notifications-list-item" data-notification-id="1">
              <a class="notification-list-item-link" id="release-link" href="/Example/Project/releases/tag/v3.0.8?notification_referrer_id=NT_1">
                <p class="m-0 f6" id="release-meta">v3.0.8 in Example/Project</p>
                <span class="markdown-title" id="release-title">v3.0.8 in Example/Project</span>
              </a>
              <div class="AvatarStack"></div><span class="note" id="reason-subscribed">subscribed</span>
            </li>
            <li class="notifications-list-item" data-notification-id="2">
              <a class="notification-list-item-link" href="/example/project/pull/16">
                <p class="m-0 f6" id="pull-meta">example/project #16</p>
                <span class="markdown-title" id="pull-title">state change</span>
              </a>
              <span class="notification-list-item-hide-on-hover" id="reason-state">state change</span>
            </li>
            <li class="notifications-list-item" data-notification-id="3">
              <a class="notification-list-item-link" href="/example/project/releases/tag/v3.0.7">
                <p class="m-0 f6" id="split-release-meta"><span id="release-tag">v3.0.7</span> <span>in</span> <span id="release-repo">example/project</span></p>
                <span class="markdown-title">Unsubscribe</span>
              </a>
            </li>
          </ul>
          <span id="other-subscribed">subscribed</span>
        </div>
        <div data-component="Pagination">
          <span id="range">1-5 of 10</span> <button id="prev" disabled>Prev</button>
          <a class="btn" id="next-page" href="/notifications?query=is%3Aunread&amp;page=2">Next</a>
        </div>
        <div class="d-flex flex-items-center">
          <span class="text-small text-bold" id="split-range"><span id="first-result">1</span>-<span id="last-result">2</span> of <span id="total-results">2</span></span>
          <div class="BtnGroup">
            <button class="btn btn-sm BtnGroup-item" type="button" disabled>Prev</button>
            <button class="btn btn-sm BtnGroup-item" type="button" id="split-next" disabled>Next</button>
          </div>
        </div>
        <p data-testid="notification-metadata" id="split-meta">· Opened by <a href="/Open" data-hovercard-type="user" id="author">Open</a> · Updated <relative-time id="date" datetime="2026-12-02T20:15:00Z">3 часа назад</relative-time></p>
        <p data-testid="notification-metadata" id="inline-meta">· Opened by 7biker7-jpg · Updated <relative-time>3 часа назад</relative-time></p>
        <p id="notification-tip"><strong>ProTip!</strong> Triage notifications on the go with GitHub Mobile for <a id="ios" href="https://apps.apple.com/app/id1477376905">iOS</a> or <a href="https://play.google.com/store/apps/details?id=com.github.android">Android</a>.</p>
        <p class="color-fg-muted" id="custom-filter-tip"><svg class="octicon octicon-light-bulb" aria-hidden="true"></svg><strong>ProTip!</strong> Create custom filters to quickly access your most important notifications.</p>
        <p class="color-fg-muted" id="cleanup-tip"><svg class="octicon octicon-light-bulb" aria-hidden="true"></svg><strong>ProTip!</strong> Filters <a id="read-filter" href="/notifications?query=is%3Aread">is:read</a> then bulk select and mark all as <kbd id="cleanup-done">Done</kbd> to clean up your inbox.</p>
        <p class="color-fg-muted"><svg class="octicon octicon-light-bulb" aria-hidden="true"></svg><a href="/notifications?query=is%3Aunread">is:unread</a> <kbd id="unrelated-done">Done</kbd></p>
        <template id="notification-menu-template"><ul role="menu" aria-labelledby="notification-actions"><li role="menuitem" id="read">Mark as read</li><li role="menuitem" id="unread">Mark as unread</li></ul>
        <ul role="menu" aria-labelledby="notification-sort"><li data-component="ActionList.Item" role="menuitemradio" aria-checked="true" id="newest">Newest to oldest</li><li data-component="ActionList.Item" role="menuitemradio" aria-checked="false" id="oldest">Oldest to newest</li></ul></template>
      </main></html>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#unsubscribe", "Отписаться");
    await expectTranslated(page, "#unsubscribe", "Отписаться", "aria-label");
    await expectTranslated(page, "#notification-sort strong", "Сначала новые");
    await expectTranslated(page, "#team-reason", "Упомянута команда");
    await expectTranslated(page, "#review-reason", "Запрошено ревью");
    await expectTranslated(page, "#reason-subscribed", "По подписке");
    await expectTranslated(page, "#reason-state", "Изменение статуса");
    await expectTranslated(page, "#release-meta", "v3.0.8 в Example/Project");
    await expectTranslated(page, "#split-release-meta", "v3.0.7 в example/project");
    await expectTranslated(page, "#range", "1–5 из 10");
    await expectTranslated(page, "#split-range", "1-2 из 2");
    await expectTranslated(page, "#split-next", "Далее");
    await expectTranslated(page, "#next-page", "Далее");
    await expectTranslated(page, "#prev", "Назад");
    await expectTranslated(page, "#split-meta", "· Открыто пользователем Open · Обновлено 3 часа назад");
    await expectTranslated(page, "#inline-meta", "· Открыто пользователем 7biker7-jpg · Обновлено 3 часа назад");
    await expectTranslated(page, "#notification-tip", "Подсказка! Управляйте уведомлениями в приложении GitHub Mobile для iOS или Android.");
    await expectTranslated(page, "#custom-filter-tip", "Подсказка! Создавайте свои фильтры, чтобы быстро находить самые важные уведомления.");
    await expectTranslated(page, "#cleanup-tip", "Подсказка! Примените фильтр is:read и выделите все найденные уведомления. Нажмите Готово для очистки входящих.");
    await expectTranslated(page, "#cleanup-done", "Готово");
    assert.equal(await page.locator("#unrelated-done").textContent(), "Done");
    assert.equal(await page.locator("#read-filter").textContent(), "is:read");
    assert.equal(await page.locator("#read-filter").getAttribute("href"), "/notifications?query=is%3Aread");
    assert.equal(await page.locator("#notification-query").inputValue(), "is:unread");
    assert.equal(await page.locator("#query-token").textContent(), "is:unread");
    assert.equal(await page.locator("#custom-title").textContent(), "Unsubscribe");
    assert.equal(await page.locator("#release-title").textContent(), "v3.0.8 in Example/Project");
    assert.equal(await page.locator("#release-link").getAttribute("href"), "/Example/Project/releases/tag/v3.0.8?notification_referrer_id=NT_1");
    assert.equal(await page.locator("#release-tag").textContent(), "v3.0.7");
    assert.equal(await page.locator("#release-repo").textContent(), "example/project");
    assert.equal(await page.locator("#pull-meta").textContent(), "example/project #16");
    assert.equal(await page.locator("#pull-title").textContent(), "state change");
    assert.equal(await page.locator("#other-subscribed").textContent(), "subscribed");
    assert.equal(await page.locator("#author").getAttribute("href"), "/Open");
    assert.equal(await page.locator("#date").getAttribute("datetime"), "2026-12-02T20:15:00Z");
    assert.equal(await page.locator("#ios").getAttribute("href"), "https://apps.apple.com/app/id1477376905");
    assert.equal(await page.locator("#next-page").getAttribute("href"), "/notifications?query=is%3Aunread&page=2");
    assert.equal(await page.locator("#split-next").isDisabled(), true);
    assert.deepEqual(await page.locator("#first-result, #last-result, #total-results").allTextContents(), ["1", "2", "2"]);

    await page.evaluate(() => document.body.append(document.getElementById("notification-menu-template").content.cloneNode(true)));
    await expectTranslated(page, "#read", "Отметить как прочитанное");
    await expectTranslated(page, "#unread", "Отметить как непрочитанное");
    await expectTranslated(page, "#newest", "Сначала новые");
    await expectTranslated(page, "#oldest", "Сначала старые");
    assert.equal(await page.locator("#newest").getAttribute("aria-checked"), "true");
  } finally {
    await page.close();
  }
}

module.exports = { testNotificationsInbox };
