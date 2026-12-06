"use strict";

const assert = require("node:assert/strict");

async function testRepositoryActionTooltips(context, expectTranslated) {
  const url = "https://github.com/Browser-Test/Quick.js";
  const page = await context.newPage();
  try {
    await page.route(url, (route) => route.fulfill({
      contentType: "text/html; charset=utf-8",
      body: [
        '<!doctype html><html lang="en"><main>',
        '<div data-testid="repo-header-actions">',
        '<button id="unpin" aria-labelledby="pin-tip">Unpin</button>',
        '<span id="pin-tip" data-component="Tooltip" popover="auto">Unpin Browser-Test/Quick.js from your profile</span>',
        '<button id="fork" disabled aria-describedby="fork-tip">Fork</button>',
        '<tool-tip id="fork-tip" for="fork" data-view-component="true" popover="manual">You own Browser-Test/Quick.js and are not a member of any organizations</tool-tip>',
        '<button id="unstar" aria-describedby="star-tip">Starred</button>',
        '</div>',
        '<div role="menu"><a id="new-file" role="menuitem" href="/Browser-Test/Quick.js/new/main">Create new file</a></div>',
        '<span id="unbound" data-component="Tooltip" popover="auto">Unstar Browser-Test/Quick.js</span>',
        '<article class="markdown-body"><button id="authored">Create new file</button></article>',
        '<template id="recent-push-banner"><div class="OverviewHeader-module_Z5HjGW_Box">',
        '<div class="prc-Flash-Flash-q6HW0 RecentlyTouchedBranches-module_wHAEIa_Flash" data-variant="warning" data-component="Flash">',
        '<div class="RecentlyTouchedBranches-module_wHAEIa_Box" id="recent-push-message"><svg data-component="Octicon" class="octicon octicon-git-branch" aria-hidden="true"></svg>',
        '<a id="recent-push-branch" class="text-bold" href="/Browser-Test/Quick.js/tree/release/v3.0.7" data-soft-nav="false">release/v3.0.7</a> had recent pushes 2 seconds ago</div>',
        '<a id="recent-push-compare" data-component="LinkButton" href="/Browser-Test/Quick.js/compare/release/v3.0.7?expand=1"><span data-component="buttonContent"><span data-component="text">Compare &amp; pull request</span></span></a></div></div></template>',
        '<div class="flash flash-warn"><div><a id="legacy-branch" href="/Browser-Test/Quick.js/tree/Code" title="Code">Code</a> <span id="legacy-push-time">had recent pushes less than a minute ago</span></div>',
        '<a href="/Browser-Test/Quick.js/pull/new/Code">Compare &amp; pull request</a></div>',
        '<p id="authored-push-text" class="markdown-body">had recent pushes 2 seconds ago</p>',
        '<table data-testid="directory-content"><tbody>',
        '<tr><td class="react-directory-row-commit-cell"><div><div class="react-directory-commit-message"><a id="file-merge" data-pjax="true" title="Merge branch &apos;main&apos; into dependabot/github_actions/actions/setup-node-7.1.0" href="/Browser-Test/Quick.js/commit/652292459184caba675e66b7e8af5987a1be4a6a">Merge branch &apos;main&apos; into dependabot/github_actions/actions/setup-node…</a></div></div></td></tr>',
        '<tr><td class="react-directory-row-commit-cell"><div class="react-directory-commit-message"><a id="file-authored" data-pjax="true" title="Localize repository merge summaries and details dialog" href="/Browser-Test/Quick.js/commit/64feb78">Localize repository merge summaries and details dialog</a></div></td></tr>',
        '<tr><td class="react-directory-row-commit-cell"><div class="react-directory-commit-message"><a id="file-authored-merge" data-pjax="true" title="Merge branch &apos;main&apos; into develop after review" href="/Browser-Test/Quick.js/commit/64feb78">Merge branch &apos;main&apos; into develop after review</a></div></td></tr>',
        '<tr><td class="react-directory-row-commit-cell"><div class="react-directory-commit-message"><a id="other-repo-merge" data-pjax="true" title="Merge branch &apos;main&apos; into develop" href="/Other/Repo/commit/64feb78">Merge branch &apos;main&apos; into develop</a></div></td></tr>',
        '</tbody></table>',
        '<div data-testid="latest-commit"><div data-testid="author-avatar"><a id="latest-author" data-hovercard-type="user" href="/Browser-Test/Quick.js/commits?author=History" aria-label="commits by History">History</a></div>',
        '<span id="latest-merge-commit" data-testid="latest-commit-html"><a id="merge-commit-link" data-hovercard-type="commit" href="/Browser-Test/Quick.js/commit/5fae7c8">Merge pull request</a> <a id="merge-pull-link" class="issue-link" data-hovercard-type="pull_request" href="https://github.com/Browser-Test/Quick.js/pull/33">#33</a> <a id="merge-branch-link" data-hovercard-type="commit" href="/Browser-Test/Quick.js/commit/5fae7c8">from Browser-Test/release/v3.0.7</a></span>',
        '<span id="latest-authored-commit" data-testid="latest-commit-html"><a data-hovercard-type="commit" href="/Browser-Test/Quick.js/commit/5fae7c8">Merge pull request draft</a> <a data-hovercard-type="pull_request" href="/Browser-Test/Quick.js/pull/33">#33</a> <a data-hovercard-type="commit" href="/Browser-Test/Quick.js/commit/5fae7c8">from Browser-Test/release/v3.0.7</a></span>',
        '<span id="latest-cross-repo-commit" data-testid="latest-commit-html"><a data-hovercard-type="commit" href="/Browser-Test/Quick.js/commit/5fae7c8">Merge pull request</a> <a data-hovercard-type="pull_request" href="/Other/Repo/pull/33">#33</a> <a data-hovercard-type="commit" href="/Browser-Test/Quick.js/commit/5fae7c8">from Browser-Test/release/v3.0.7</a></span>',
        '<relative-time id="latest-mobile-date" datetime="2026-12-03T10:24:42.000Z" lang="ru">Dec 3, 2026</relative-time></div>',
        '<div data-testid="latest-commit-details"><a id="latest-hash" href="/Browser-Test/Quick.js/commit/5fae7c8" aria-label="Commit 5fae7c8">5fae7c8</a>',
        '<relative-time id="latest-desktop-date" datetime="2026-12-03T10:24:42.000Z" lang="ru">Dec 3, 2026</relative-time></div>',
        '<template id="commit-hovercard-template"><div class="tmp-p-3"><div data-hydro-view=\'{"event_type":"commit-hovercard-hover"}\'></div>',
        '<pre id="hovercard-commit-message"><a href="/Browser-Test/Quick.js/commit/5fae7c8">Merge pull request #33 from Browser-Test/release/v3.0.7</a></pre>',
        '<div class="commit-desc"><pre id="hovercard-commit-body">authored</pre></div>',
        '<div class="d-flex"><div id="hovercard-attribution" class="lh-condensed">',
        '<a id="hovercard-author" class="commit-author user-mention" data-hovercard-type="user" href="/Browser-Test/Quick.js/commits?author=History">History</a> authored ',
        '<relative-time datetime="2026-12-03T10:24:42.000Z">8 minutes ago</relative-time></div></div></div></template>',
        '<div id="unrelated-attribution"><a class="commit-author" data-hovercard-type="user" href="/History">History</a> authored <relative-time>8 minutes ago</relative-time></div>',
        '</main></html>'
      ].join("")
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#new-file", "Создать файл");
    await expectTranslated(page, "#pin-tip", "Открепить Browser-Test/Quick.js от профиля");
    await expectTranslated(page, "#fork-tip", "Вы владеете Browser-Test/Quick.js и не состоите ни в одной организации");
    await expectTranslated(page, "#unstar", "В избранном");
    await page.evaluate(() => document.querySelector("main").append(document.querySelector("#recent-push-banner").content.cloneNode(true)));
    await expectTranslated(page, "#recent-push-message", "release/v3.0.7 — изменения отправлены 2 секунды назад");
    await expectTranslated(page, "#recent-push-compare", "Сравнить и создать запрос на слияние");
    assert.equal(await page.locator("#recent-push-branch").getAttribute("href"), "/Browser-Test/Quick.js/tree/release/v3.0.7");
    assert.equal(await page.locator("#recent-push-compare").getAttribute("href"), "/Browser-Test/Quick.js/compare/release/v3.0.7?expand=1");
    await page.locator("#recent-push-message").evaluate((message) => { message.lastChild.nodeValue = " had recent pushes 21 minutes ago"; });
    await expectTranslated(page, "#recent-push-message", "release/v3.0.7 — изменения отправлены 21 минуту назад");
    await expectTranslated(page, "#legacy-push-time", "— изменения отправлены меньше минуты назад");
    await expectTranslated(page, "#legacy-branch", "Code");
    assert.equal(await page.locator("#legacy-branch").getAttribute("title"), "Code");
    assert.equal(await page.locator("#authored-push-text").textContent(), "had recent pushes 2 seconds ago");
    await expectTranslated(page, "#latest-author", "Коммиты пользователя History", "aria-label");
    await expectTranslated(page, "#latest-author", "History");
    await expectTranslated(page, "#latest-hash", "Коммит 5fae7c8", "aria-label");
    await expectTranslated(page, "#latest-desktop-date", "3 декабря 2026");
    await expectTranslated(page, "#latest-mobile-date", "3 декабря 2026");
    assert.equal(await page.locator("#latest-desktop-date").getAttribute("datetime"), "2026-12-03T10:24:42.000Z");
    const fileMerge = page.locator("#file-merge");
    const truncatedBranch = "dependabot/github_actions/actions/setup-node…";
    const fullBranch = "dependabot/github_actions/actions/setup-node-7.1.0";
    await expectTranslated(page, "#file-merge", "Слияние ветки «main» в " + truncatedBranch);
    await expectTranslated(page, "#file-merge", "Слияние ветки «main» в " + fullBranch, "title");
    assert.match(await fileMerge.getAttribute("href"), /\/Browser-Test\/Quick\.js\/commit\/652292459184caba675e66b7e8af5987a1be4a6a$/);
    assert.equal(await page.locator("#file-authored").textContent(), "Localize repository merge summaries and details dialog");
    assert.equal(await page.locator("#file-authored-merge").textContent(), "Merge branch 'main' into develop after review");
    assert.equal(await page.locator("#other-repo-merge").textContent(), "Merge branch 'main' into develop");
    await fileMerge.evaluate((link) => { link.title = "Custom commit subject"; });
    await expectTranslated(page, "#file-merge", "Merge branch 'main' into " + truncatedBranch);
    assert.equal(await fileMerge.getAttribute("title"), "Custom commit subject");
    await fileMerge.evaluate((link, branch) => { link.title = "Merge branch 'main' into " + branch; }, fullBranch);
    await expectTranslated(page, "#file-merge", "Слияние ветки «main» в " + truncatedBranch);
    const mergeMessage = "Слияние запроса #33 из Browser-Test/release/v3.0.7";
    await expectTranslated(page, "#latest-merge-commit", mergeMessage);
    assert.equal(await page.locator("#merge-commit-link").getAttribute("href"), "/Browser-Test/Quick.js/commit/5fae7c8");
    assert.equal(await page.locator("#merge-pull-link").getAttribute("href"), "https://github.com/Browser-Test/Quick.js/pull/33");
    assert.equal(await page.locator("#merge-branch-link").getAttribute("href"), "/Browser-Test/Quick.js/commit/5fae7c8");
    assert.equal(await page.locator("#latest-authored-commit").textContent(), "Merge pull request draft #33 from Browser-Test/release/v3.0.7");
    assert.equal(await page.locator("#latest-cross-repo-commit").textContent(), "Merge pull request #33 from Browser-Test/release/v3.0.7");
    await page.locator("#merge-pull-link").evaluate((link) => { link.href = "/Browser-Test/Quick.js/issues/33"; });
    await expectTranslated(page, "#latest-merge-commit", "Merge pull request #33 from Browser-Test/release/v3.0.7");
    await page.locator("#merge-pull-link").evaluate((link) => { link.href = "/Browser-Test/Quick.js/pull/33"; });
    await expectTranslated(page, "#latest-merge-commit", mergeMessage);
    await page.evaluate(() => document.body.append(document.querySelector("#commit-hovercard-template").content.cloneNode(true)));
    await expectTranslated(page, "#hovercard-attribution", "History · коммит создан 8 минут назад");
    assert.equal(await page.locator("#hovercard-author").textContent(), "History");
    assert.equal(await page.locator("#hovercard-author").getAttribute("href"), "/Browser-Test/Quick.js/commits?author=History");
    assert.equal(await page.locator("#hovercard-commit-message").textContent(), "Merge pull request #33 from Browser-Test/release/v3.0.7");
    assert.equal(await page.locator("#hovercard-commit-body").textContent(), "authored");
    assert.match(await page.locator("#unrelated-attribution").textContent(), /History authored /);
    await page.locator("#unstar").evaluate(() => {
      const tooltip = document.createElement("span");
      tooltip.id = "star-tip";
      tooltip.dataset.component = "Tooltip";
      tooltip.setAttribute("popover", "auto");
      tooltip.textContent = "Unstar Browser-Test/Quick.js";
      document.body.append(tooltip);
    });
    await expectTranslated(page, "#star-tip", "Убрать звезду у Browser-Test/Quick.js");
    assert.equal(await page.locator("#unstar").getAttribute("aria-describedby"), "star-tip");
    assert.equal(await page.locator("#unbound").textContent(), "Unstar Browser-Test/Quick.js");
    assert.equal(await page.locator("#authored").textContent(), "Create new file");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositoryActionTooltips };
