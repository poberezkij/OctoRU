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
        '</main></html>'
      ].join("")
    }));
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await expectTranslated(page, "#new-file", "Создать файл");
    await expectTranslated(page, "#pin-tip", "Открепить Browser-Test/Quick.js от профиля");
    await expectTranslated(page, "#fork-tip", "Вы владеете Browser-Test/Quick.js и не состоите ни в одной организации");
    await expectTranslated(page, "#unstar", "В избранном");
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
