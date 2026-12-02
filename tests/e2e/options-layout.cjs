"use strict";

const assert = require("node:assert/strict");

async function assertOptionsLayout(page, width) {
  await page.setViewportSize({ width, height: 820 });
  const layout = await page.evaluate(() => {
    const workspace = document.querySelector(".workspace");
    const home = document.querySelector('[data-page="home"]');
    const cards = [...home.querySelectorAll(".two-columns > .card")];
    return {
      viewport: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
      workspace: workspace.getBoundingClientRect().toJSON(),
      sidebar: workspace.querySelector(".sidebar").getBoundingClientRect().toJSON(),
      content: workspace.querySelector(".work-area").getBoundingClientRect().toJSON(),
      cards: cards.map((card) => card.getBoundingClientRect().toJSON())
    };
  });

  assert.equal(layout.documentWidth, layout.viewport, "Options never require horizontal scrolling on the home page");
  assert.equal(layout.workspace.width, layout.viewport, "Options workspace fills the viewport");
  assert.ok(layout.workspace.height >= 820, "Options workspace extends to the bottom of the viewport");
  const [first, second] = layout.cards;
  if (width === 1920) {
    assert.ok(layout.sidebar.left < 50, "Wide Options keep the sidebar near the left edge");
    assert.ok(layout.content.width > 1500, "Wide Options use the available width for content");
    assert.ok(layout.viewport - layout.content.right < 50, "Wide Options leave only a small right gutter");
    assert.equal(first.top, second.top, "Wide Options display both settings cards side by side");
  } else {
    assert.ok(layout.content.top >= layout.sidebar.bottom, "Narrow Options show navigation above content");
    assert.ok(second.top >= first.bottom, "Narrow Options show the settings cards in one column");
  }
}

module.exports = { assertOptionsLayout };
