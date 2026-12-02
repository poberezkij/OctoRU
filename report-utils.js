(function (root, factory) {
  "use strict";

  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (root) root.OctoRUReport = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const REPO_ISSUES_NEW_URL = "https://github.com/poberezkij/OctoRU/issues/new";
  const MAX_REPORT_TEXT_LENGTH = 480;

  function cleanPageUrl(value) {
    try {
      const url = new URL(value);
      if (url.protocol === "https:" && !url.username && !url.password && !url.port &&
          ["github.com", "gist.github.com"].includes(url.hostname) && url.pathname.length <= 1024) {
        return url.origin + url.pathname;
      }
    } catch {
      // The report can still be opened without a source page.
    }
    return "https://github.com/";
  }

  function buildUntranslatedIssue(selectedText, pageUrl, userAgent) {
    const selected = Array.from(String(selectedText || "").trim()).slice(0, MAX_REPORT_TEXT_LENGTH).join("");
    if (!selected) return null;

    const reportText = [
      "Непереведённый текст:",
      selected,
      "",
      "Страница:",
      cleanPageUrl(pageUrl)
    ].join("\n");
    const titleText = Array.from(selected.replace(/\s+/g, " ")).slice(0, 60).join("");
    const issueTitle = `Непереведённый текст: ${titleText}`;
    const issueBody = `${reportText}\n\nДополнительно:\n- Браузер: ${String(userAgent || "не указан").slice(0, 256)}`;
    const issueUrl = `${REPO_ISSUES_NEW_URL}?${new URLSearchParams({
      title: issueTitle,
      body: issueBody
    }).toString()}`;

    return { reportText, issueTitle, issueBody, issueUrl };
  }

  return { buildUntranslatedIssue };
});
