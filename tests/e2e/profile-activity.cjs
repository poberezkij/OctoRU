"use strict";

const assert = require("node:assert/strict");

async function testProfileActivity(context, expectTranslated) {
  const url = "https://github.com/example";
  const page = await context.newPage();
  try {
    await page.route(url, (request) => request.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><main>
        <div class="h-card">
          <span class="user-following-container"><a id="follow" class="btn" href="/login">Follow</a><form action="/users/follow"><input id="follow-submit" type="submit" value="Follow"></form></span>
          <ul class="vcard-details"><li class="vcard-detail"><svg class="octicon-rocket"></svg><span id="joined">Joined <relative-time datetime="2026-12-06T14:14:04Z">10 часов назад</relative-time></span></li></ul>
          <p class="user-profile-bio" id="authored-bio">Joined GitHub</p>
        </div>
        <div class="flash" id="achievement">You unlocked new Achievements with private contributions! Show them off by including private contributions in your Profile in <a href="/settings/profile">Settings</a>.</div>
        <section class="contribution-activity-listing"><div class="TimelineItem"><div class="TimelineItem-body">
          <details open><summary id="commits">Created 36 commits in 1 repository</summary>
          <a id="commit-count" class="color-fg-muted" href="/example/project/commits">36 commits</a></details>
        </div></div><div class="TimelineItem"><div class="TimelineItem-body">
          <h4 id="first-opened">Opened their first pull request on GitHub in <a id="repository" href="/example/project" data-hovercard-type="repository">example/project</a> <span class="Label">Public</span></h4>
          <time id="date">Dec 2</time>
          <div class="Box"><h4 id="first-card">First pull request</h4><a class="markdown-title" id="pull-request-title" href="/example/project/pull/1" data-hovercard-type="pull_request">Fix token access translation and update test and release dependencies</a></div>
        </div></div><div class="TimelineItem"><div class="TimelineItem-body">
          <div class="d-flex"><h4 id="joined-activity">Joined GitHub</h4></div>
          <div class="Box"><h4 id="joined-card" class="color-fg-success">Joined GitHub</h4></div>
        </div></div><div class="TimelineItem"><div class="TimelineItem-body">
          <summary id="other-pr-count">Opened 6 other pull requests in 1 repository</summary>
          <span id="merged-count" class="color-fg-muted"><span class="State--merged">6</span> merged</span>
        </div></div>
        <p class="color-fg-muted text-center" id="no-activity">example had no activity during this period.</p></section>
        <div class="TimelineItem-body"><button id="authored">First pull request</button></div>
        <div role="menu"><button role="menuitemradio" id="all-languages">All languages</button><button role="menuitemradio" id="language">JavaScript</button></div>
        <div class="SelectMenu"><span id="profile-language">Select language</span><a id="profile-language-name" class="SelectMenu-item">JavaScript</a></div>
        <details-dialog open role="dialog"><h2>Edit pinned items</h2><p id="pin-hint">Select up to six public repositories or gists you'd like to show to anyone.</p>
          <input id="pin-filter" type="search" placeholder="Filter repositories" value="example/project">
          <span id="pin-count" class="color-fg-muted">5 remaining</span><button>Save pins</button></details-dialog>
        <div class="js-calendar-graph"><table class="ContributionCalendar-grid"><tbody><tr>
          <td class="ContributionCalendar-label"><span class="sr-only">Monday</span><span id="weekday" aria-hidden="true">Mon</span></td>
          <td class="ContributionCalendar-label"><span class="sr-only">December</span><span id="month" aria-hidden="true">Dec</span></td>
          <td class="ContributionCalendar-day" id="calendar-day" data-date="2026-12-02" data-level="3"></td>
        </tr></tbody></table><div class="float-right d-flex"><span id="less">Less</span><div id="contribution-graph-legend-level-0"></div><span id="more">More</span></div></div>
        <button id="more-menu">More</button>
      </main>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    for (const [id, text] of Object.entries({
      "achievement": "Вы получили новые достижения за вклад в приватные репозитории. Чтобы они были видны в профиле, разрешите показывать такой вклад. Для этого откройте Настройки.",
      "follow": "Подписаться",
      "joined": "Аккаунт создан 10 часов назад",
      "joined-activity": "Регистрация на GitHub",
      "joined-card": "Регистрация на GitHub",
      "authored-bio": "Joined GitHub",
      "commits": "Создано 36 коммитов в 1 репозитории",
      "commit-count": "36 коммитов",
      "first-opened": "Первый запрос на слияние на GitHub открыт в example/project Публичный",
      "date": "2 декабря",
      "first-card": "Первый запрос на слияние",
      "other-pr-count": "Открыто 6 других запросов на слияние в 1 репозитории",
      "merged-count": "6 Слито",
      "no-activity": "example: за этот период не было активности.",
      "all-languages": "Все языки",
      "language": "JavaScript",
      "profile-language": "Выбрать язык",
      "profile-language-name": "JavaScript",
      "pin-hint": "Выберите до шести общедоступных репозиториев или сниппетов Gist для показа в профиле.",
      "pin-count": "Осталось 5",
      "weekday": "Пн",
      "month": "Дек",
      "less": "Меньше",
      "more": "Больше",
      "more-menu": "Ещё",
      "repository": "example/project",
      "pull-request-title": "Fix token access translation and update test and release dependencies",
      "authored": "First pull request"
    })) await expectTranslated(page, `#${id}`, text);
    assert.equal(await page.locator("#pull-request-title").getAttribute("href"), "/example/project/pull/1");
    await expectTranslated(page, "#follow-submit", "Подписаться", "value");
    await expectTranslated(page, "#pin-filter", "Фильтровать репозитории", "placeholder");
    assert.equal(await page.locator("#pin-filter").inputValue(), "example/project");
    assert.equal(await page.locator("#calendar-day").getAttribute("data-date"), "2026-12-02");

    const tabs = [
      ["projects", '<div id="user-projects-list"><div class="blankslate"><h2 id="state" class="blankslate-heading">There aren\'t any projects yet</h2></div></div>',
        "Пока нет проектов"],
      ["stars", '<turbo-frame id="user-starred-repos"><div class="blankslate"><h3 id="state">Example doesn’t have any starred repositories yet.</h3></div></turbo-frame>',
        "У Example пока нет репозиториев со звёздами."],
      ["packages", `<div class="package-results"><div class="container-lg">
        <div class="text-center"><p id="state" class="color-fg-muted">Safely publish packages, store your packages alongside your code, and share your packages privately with your team.</p></div>
        <div class="package-grid"><div class="Box">
          <p id="registry-description" class="color-fg-muted">A default package manager used for the Java programming language and the Java runtime environment.</p>
          <a href="https://docs.github.com/packages/working-with-a-github-packages-registry/working-with-the-apache-maven-registry">Learn more</a>
        </div><div class="Box"><p id="package-description" class="color-fg-muted">A default package manager used for the Java programming language and the Java runtime environment.</p></div></div>
      </div></div>`,
        "Безопасно публикуйте пакеты, храните их рядом с кодом и делитесь ими внутри команды."]
    ];
    for (const [tab, markup, expected] of tabs) {
      const tabUrl = `${url}?tab=${tab}`;
      await page.route(tabUrl, (request) => request.fulfill({
        contentType: "text/html; charset=utf-8",
        body: `<!doctype html><main><turbo-frame id="user-profile-frame">${markup}</turbo-frame></main>`
      }));
      await page.goto(tabUrl, { waitUntil: "domcontentloaded" });
      await expectTranslated(page, "#state", expected);
    }
    await expectTranslated(page, "#registry-description", "Пакетный менеджер по умолчанию для языка Java и среды выполнения Java.");
    assert.equal(await page.locator("#package-description").textContent(), "A default package manager used for the Java programming language and the Java runtime environment.");
  } finally {
    await page.close();
  }
}

module.exports = { testProfileActivity };
