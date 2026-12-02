"use strict";

const routes = [
  ["/poberezkij/OctoRU/blob/main/a.js", "Code", "pre", "", "code"],
  ["/poberezkij/OctoRU/issues/7", "Issues", "div", 'data-testid="issue-body"', "p"],
  ["/poberezkij/OctoRU/pull/7", "Pull requests", "div", 'data-testid="pull-request-body"', "p"],
  ["/poberezkij/OctoRU/pull/7/files", "Pull requests", "table", 'class="diff-table"', "caption"],
  ["/poberezkij/OctoRU/pulls", "Pull requests", "div", 'class="styled-input-content" aria-hidden="true"', "span"],
  ["/poberezkij/OctoRU/discussions/7", "Discussions", "div", 'data-testid="discussion-post-body"', "p"],
  ["/poberezkij/OctoRU/actions", "Actions", "div", 'translate="no"', "h2"],
  ["/notifications", "Notifications", "div", 'data-no-translate', "h2"],
  ["/settings/copilot", "Copilot settings", "div", 'contenteditable="plaintext-only"', "h2"]
];

function findProtectedRoute(pathname) {
  return routes.find(([route]) => route === pathname);
}

function createProtectionFixture([path, heading, tag, attrs, textTag]) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${heading}</title></head><body>
<nav><a id="fixture-navigation" href="${path}">${heading}</a></nav>
<main>
  <${tag} id="protected" ${attrs}><${textTag} role="status" title="Save" id="protected-text">Save</${textTag}></${tag}>
  <button id="visible-save" value="Save" name="action" title="Save">Save</button>
  <a href="/someone/Save" class="Button" aria-label="Save" id="repo-identity">Save</a>
  <div id="relative-mount"></div>
</main>
</body></html>`;
}

module.exports = { routes, findProtectedRoute, createProtectionFixture };
