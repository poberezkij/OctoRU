"use strict";

const assert = require("node:assert/strict");

async function testDashboardFeedFilters(context, expectTranslated) {
  const page = await context.newPage();
  const url = "https://github.com/dashboard";
  const recommendation = "Popular projects among people you follow";
  const localizedRecommendation = "Популярные проекты среди тех, на кого вы подписаны";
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
        </section>
        <div data-component="AnchoredOverlay">
          <div id="other-intro">Activity you want to see on your feed</div>
          <button id="other-reset" type="button">Reset to default</button>
        </div>
      </main>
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
