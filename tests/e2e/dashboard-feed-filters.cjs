"use strict";

const assert = require("node:assert/strict");

async function testDashboardFeedFilters(context, expectTranslated) {
  const page = await context.newPage();
  const url = "https://github.com/dashboard";
  const recommendation = "Popular projects among people you follow";
  const localizedRecommendation = "Популярные проекты среди тех, на кого вы подписаны";
  const releaseClick = JSON.stringify({
    event_type: "feeds.feed_click",
    payload: { click_target: "release_link", feed_card: { card_type: "RELEASE" } }
  });
  const releaseCta = "Link--primary Link text-bold d-block mt-2 tmp-mt-2 pt-2 tmp-pt-2";
  const repositoryDescription = "OctoRU переводит интерфейс GitHub. Russian localization for GitHub.";
  try {
    await page.route(url, (request) => request.fulfill({
      contentType: "text/html; charset=utf-8",
      body: `<!doctype html><main>
        <section aria-label="Feed">
          <button id="feed-filter-trigger" type="button" aria-haspopup="dialog" aria-controls="feed-filter" aria-expanded="false">
            <svg class="octicon octicon-filter" aria-hidden="true"></svg>Filter
          </button>
          <article class="feed-item">
            <div id="recommendation-heading"><svg class="octicon octicon-flame" aria-hidden="true"></svg>Popular projects among <strong id="recommendation-emphasis">people you follow</strong></div>
            <a id="recommended-project" href="/example/Events">example/Events</a>
            <p id="project-description">${recommendation}</p>
          </article>
          <article class="feed-item">
            <div id="plain-recommendation"><svg class="octicon octicon-flame" aria-hidden="true"></svg>${recommendation}</div>
            <a href="/example/another-project">example/another-project</a>
          </article>
          <article class="feed-item">
            <a href="/example/independent-project">example/independent-project</a>
            <p id="other-description">Activity you want to see on your feed</p>
          </article>
          <div class="js-feed-item-component">
            <div>
              <a href="/example/releases-project">example/releases-project</a>
              <span id="mixed-release-status"><span>опубликовано</span> <span id="grouped-release-count">4 releases ·</span></span>
              <button id="feed-options" aria-label="Feed item options" type="button">
                <svg class="octicon octicon-kebab-horizontal" aria-hidden="true"></svg>
              </button>
            </div>
            <div class="f4 text-bold"><a id="release-headline" href="/example/releases-project/releases/tag/v4">Read more</a></div>
            <div class="color-bg-subtle">
              <p id="plain-release-notes">Read more about the project</p>
              <div><a id="feed-read-more" href="/example/releases-project/releases/tag/v4">Read more</a></div>
            </div>
            <a id="different-release-link" href="/example/releases-project/releases/tag/v3">Read more</a>
          </div>
          <div class="js-feed-item-component">
            <div><a href="/example/other-project">example/other-project</a>
              <span id="standalone-release-count">опубликовано 11 releases</span></div>
            <h3><a href="/example/other-project/releases/tag/v11">Example release</a></h3>
            <div class="markdown-body">
              <a id="release-notes-link" href="/example/other-project/releases/tag/v11" class="${releaseCta}" data-view-component="true" data-hydro-click='${releaseClick}'>Read more</a>
              <span id="release-notes-label">Feed item options</span>
            </div>
          </div>
          <div class="js-feed-item-component">
            <div><a href="/example/count-project">example/count-project</a>
              <span id="split-release-count"><span>published 21</span> <span>releases</span></span></div>
            <h3><a href="/example/count-project/releases/tag/v21">Example release</a></h3>
          </div>
          <article class="js-feed-item-component">
            <div class="color-bg-subtle">
              <div class="markdown-body"><p>Example release notes</p></div>
              <a id="tracked-read-more" href="/example/count-project/releases/tag/v21" class="${releaseCta}" data-view-component="true" data-hydro-click='${releaseClick}'>Read more</a>
              <a id="tracked-wrong-target" href="/example/count-project/releases/tag/v20" class="${releaseCta}" data-view-component="true"
                data-hydro-click='{"event_type":"feeds.feed_click","payload":{"click_target":"release_title","feed_card":{"card_type":"RELEASE"}}}'>Read more</a>
            </div>
          </article>
          <article class="feed-item">
            <h3><a href="/example/count-project/releases/tag/v8">Another release</a></h3>
            <div class="markdown-body"><p>Example release notes</p></div>
            <a id="foreign-read-more" href="https://example.org/example/count-project/releases/tag/v8" class="${releaseCta}" data-view-component="true" data-hydro-click='${releaseClick}'>Read more</a>
          </article>
        </section>
        <div data-component="AnchoredOverlay">
          <div id="other-intro">Activity you want to see on your feed</div>
          <button id="other-reset" type="button">Reset to default</button>
        </div>
      </main>
      <template id="repository-hovercard-template">
        <div class="tmp-p-3">
          <div data-hydro-view='{"event_type":"repository-hovercard-hover","payload":{"repositoryId":17}}'></div>
          <div class="d-flex flex-items-baseline">
            <h1 class="f5"><a id="hovercard-repo" href="/example/Updated">example/Updated</a></h1>
            <span id="hovercard-visibility" class="Label Label--secondary">Public</span>
          </div>
          <div class="lh-condensed color-fg-muted my-2">
            <p id="hovercard-description" itemprop="description">${repositoryDescription}</p>
          </div>
          <div class="f6 color-fg-muted mt-2">
            <span itemprop="programmingLanguage">JavaScript</span>
            <div class="d-inline-block" id="hovercard-updated">Updated <relative-time lang="ru">сейчас</relative-time></div>
          </div>
        </div>
      </template>
      <template id="feed-filter-template">
        <div id="feed-filter" data-component="AnchoredOverlay" aria-labelledby="filter-title">
          <div id="filter-title">Filter</div>
          <div id="filter-events">Events</div>
          <div id="filter-intro">Activity you want to see on your feed</div>
          <label><input id="announcement-option" type="checkbox" name="event" value="announcements" checked><span id="announcements">Announcements</span></label>
          <label><input type="checkbox" name="event" value="releases"><span id="releases">Releases</span></label>
          <label><input type="checkbox" name="event" value="sponsors"><span id="sponsors">Sponsors</span></label>
          <label><input type="checkbox" name="event" value="stars"><span id="stars">Stars</span></label>
          <button id="feed-reset" type="button">Reset to default</button>
          <button id="feed-save" type="button">Save</button>
        </div>
      </template>
      <script>
        document.querySelector("#feed-filter-trigger").addEventListener("click", (event) => {
          document.body.append(document.querySelector("#feed-filter-template").content.cloneNode(true));
          event.currentTarget.setAttribute("aria-expanded", "true");
        }, { once: true });
        document.querySelector("#feed-options").addEventListener("mouseenter", (event) => {
          const tooltip = document.createElement("div");
          tooltip.id = "feed-options-tooltip";
          tooltip.setAttribute("data-component", "Tooltip");
          tooltip.setAttribute("role", "tooltip");
          tooltip.textContent = "Feed item options";
          document.body.append(tooltip);
          event.currentTarget.setAttribute("aria-describedby", tooltip.id);
        }, { once: true });
      </script>`
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#recommendation-heading", localizedRecommendation);
    await expectTranslated(page, "#recommendation-emphasis", "тех, на кого вы подписаны");
    await expectTranslated(page, "#plain-recommendation", localizedRecommendation);
    await page.locator("#plain-recommendation").evaluate((heading, raw) => {
      const card = heading.parentElement.cloneNode(true);
      const newHeading = card.firstElementChild;
      newHeading.id = "new-recommendation";
      newHeading.lastChild.nodeValue = raw;
      heading.parentElement.after(card);
    }, recommendation);
    await expectTranslated(page, "#new-recommendation", localizedRecommendation);
    await expectTranslated(page, "#recommended-project", "example/Events");
    assert.equal(await page.locator("#recommended-project").getAttribute("href"), "/example/Events");
    await expectTranslated(page, "#project-description", recommendation);
    await expectTranslated(page, "#other-description", "Activity you want to see on your feed");
    for (const [id, expected] of Object.entries({
      "mixed-release-status": "опубликовано 4 релиза ·",
      "grouped-release-count": "4 релиза ·",
      "standalone-release-count": "опубликовано 11 релизов",
      "split-release-count": "опубликовано 21 релиз",
      "release-headline": "Read more",
      "feed-read-more": "Читать далее",
      "plain-release-notes": "Read more about the project",
      "release-notes-link": "Read more",
      "release-notes-label": "Feed item options",
      "different-release-link": "Read more",
      "tracked-read-more": "Читать далее",
      "tracked-wrong-target": "Read more",
      "foreign-read-more": "Read more"
    })) await expectTranslated(page, "#" + id, expected);
    assert.equal(await page.locator("#feed-read-more").getAttribute("href"), "/example/releases-project/releases/tag/v4");
    assert.equal(await page.locator("#tracked-read-more").getAttribute("href"), "/example/count-project/releases/tag/v21");
    assert.equal(await page.locator("#tracked-read-more").getAttribute("data-hydro-click"), releaseClick);
    await page.locator("#recommendation-heading").evaluate((heading) => {
      const template = document.querySelector("#repository-hovercard-template");
      heading.parentElement.append(template.content.cloneNode(true));
    });
    await expectTranslated(page, "#hovercard-visibility", "Публичный");
    await expectTranslated(page, "#hovercard-updated", "Обновлено сейчас");
    await expectTranslated(page, "#hovercard-description", repositoryDescription);
    await expectTranslated(page, "#hovercard-repo", "example/Updated");
    await expectTranslated(page, "#feed-options", "Параметры записи в ленте", "aria-label");
    await page.locator("#feed-options").hover();
    await expectTranslated(page, "#feed-options-tooltip", "Параметры записи в ленте");
    await expectTranslated(page, "#feed-filter-trigger", "Фильтр");
    await page.locator("#feed-filter-trigger").click();
    for (const [id, translated] of Object.entries({
      "filter-title": "Фильтр",
      "filter-events": "События",
      "filter-intro": "Активность, которую вы хотите видеть в своей ленте",
      "announcements": "Объявления",
      "releases": "Релизы",
      "sponsors": "Спонсоры",
      "stars": "Звёзды",
      "feed-reset": "Сбросить фильтры",
      "feed-save": "Сохранить",
      "other-intro": "Activity you want to see on your feed",
      "other-reset": "Восстановить значения по умолчанию"
    })) await expectTranslated(page, `#${id}`, translated);
    const announcement = page.locator("#announcement-option");
    assert.equal(await announcement.getAttribute("value"), "announcements");
    assert.equal(await announcement.isChecked(), true);
    await announcement.uncheck();
    assert.equal(await announcement.isChecked(), false);
  } finally {
    await page.close();
  }
}

module.exports = { testDashboardFeedFilters };
