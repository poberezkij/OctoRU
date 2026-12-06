const assert = require('node:assert/strict');

const FIXTURE_URL = 'https://github.com/settings/octoru-audit-fixture';
const UI_TEXT = 'Help with the audit fixture';
const PRIVATE_TEXT = 'Private note from this fixture';

async function testBackgroundAudit(context, settingsPage) {
  const send = (message) => settingsPage.evaluate((request) => chrome.runtime.sendMessage(request), message);
  await context.route(FIXTURE_URL, (route) => route.fulfill({
    contentType: 'text/html; charset=utf-8',
    body: `<!doctype html>
      <form><button type="button">${UI_TEXT}</button></form>
      <article class="markdown-body"><button type="button">${PRIVATE_TEXT}</button></article>`
  }));
  try {
    assert.equal((await send({
      type: 'ghruSaveSettings', settings: { enabled: false, collectUntranslated: false }
    })).ok, true);
    const start = await send({ type: 'ghruStartAutoAudit', urls: [FIXTURE_URL], dwellMs: 2200 });
    assert.equal(start.ok, true);
    assert.equal(start.state.running, true);

    let recent;
    const deadline = Date.now() + 22000;
    do {
      const { state } = await send({ type: 'ghruGetAutoAuditState' });
      if (!state?.running && state?.history?.length) {
        recent = state.history[0];
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 150));
    } while (Date.now() < deadline);
    assert.ok(recent, 'audit should complete and store a history entry');
    assert.equal(recent.status, 'completed');
    assert.equal(recent.completed, 1);
    assert.equal(recent.total, 1);

    const { report } = await send({ type: 'ghruGetUntranslatedReport', filters: { url: FIXTURE_URL } });
    assert.equal(report.entries.some(({ key }) => key === UI_TEXT), true);
    assert.equal(report.entries.some(({ key }) => key === PRIVATE_TEXT), false);
    const { settings } = await send({ type: 'ghruGetDashboard' });
    assert.equal(settings.enabled, false);
    assert.equal(settings.collectUntranslated, false);
    const tabs = await settingsPage.evaluate((url) => chrome.tabs.query({ url }), FIXTURE_URL);
    assert.equal(tabs.length, 0);
  } finally {
    await context.unroute(FIXTURE_URL);
  }
}

module.exports = { testBackgroundAudit };
