(function (root) {
  "use strict";

  let coveragePath;
  let coverageSection;

  function detectCoverageSection() {
    const path = location.pathname;
    if (path !== coveragePath) {
      coveragePath = path;
      coverageSection = classifyCoverageSection(path);
    }
    return coverageSection;
  }

  function classifyCoverageSection(path) {
    if (/^\/[^/]+\/[^/]+\/(?:issues|labels|milestones)(?:\/|$)/i.test(path)) return "issues";
    if (/^\/[^/]+\/[^/]+\/pulls?(?:\/|$)/i.test(path)) return "pr";
    if (
      /^\/[^/]+\/[^/]+\/settings(?:\/|$)/i.test(path) ||
      /^\/settings(?:\/|$)/i.test(path) ||
      /^\/(?:orgs|organizations)\/[^/]+\/settings(?:\/|$)/i.test(path)
    ) return "settings";
    if (/^\/$/.test(path) || /^\/dashboard(?:\/|$)/i.test(path)) return "repo_home";
    if (/^\/[^/]+\/[^/]+\/?$/i.test(path)) return "repo_home";
    return "other";
  }

  const RESERVED_GITHUB_PATH_PREFIXES = new Set([
    "about",
    "account",
    "apps",
    "collections",
    "contact",
    "customer-stories",
    "dashboard",
    "enterprise",
    "events",
    "explore",
    "features",
    "gist",
    "global-campus",
    "issues",
    "marketplace",
    "new",
    "notifications",
    "orgs",
    "organizations",
    "pricing",
    "pulls",
    "readme",
    "search",
    "security",
    "settings",
    "site",
    "sponsors",
    "topics",
    "trending",
    "users"
  ]);

  const GH_COMMON_TEMPLATES = [
    "https://github.com/",
    "https://github.com/dashboard",
    "https://github.com/notifications",
    "https://github.com/pulls",
    "https://github.com/issues",
    "https://github.com/new",
    "https://github.com/search",
    "https://github.com/explore",
    "https://github.com/marketplace",
    "https://github.com/{user}",
    "https://github.com/{user}?tab=repositories",
    "https://github.com/{user}?tab=stars",
    "https://gist.github.com/{user}",
    "https://github.com/sponsors/{user}",
    "https://github.com/settings",
    "https://github.com/settings/profile",
    "https://github.com/settings/account",
    "https://github.com/settings/emails",
    "https://github.com/settings/notifications",
    "https://github.com/settings/appearance",
    "https://github.com/settings/accessibility",
    "https://github.com/settings/security",
    "https://github.com/settings/sessions",
    "https://github.com/settings/keys",
    "https://github.com/settings/tokens",
    "https://github.com/settings/personal-access-tokens",
    "https://github.com/settings/security-log",
    "https://github.com/settings/applications",
    "https://github.com/settings/apps",
    "https://github.com/settings/installations",
    "https://github.com/settings/organizations",
    "https://github.com/settings/copilot",
    "https://github.com/settings/feature_preview",
    "https://github.com/{owner}/{repo}",
    "https://github.com/{owner}/{repo}/issues",
    "https://github.com/{owner}/{repo}/pulls",
    "https://github.com/{owner}/{repo}/actions",
    "https://github.com/{owner}/{repo}/discussions",
    "https://github.com/{owner}/{repo}/projects",
    "https://github.com/{owner}/{repo}/releases",
    "https://github.com/{owner}/{repo}/tags",
    "https://github.com/{owner}/{repo}/commits",
    "https://github.com/{owner}/{repo}/branches",
    "https://github.com/{owner}/{repo}/contributors",
    "https://github.com/{owner}/{repo}/settings"
  ];

  function getSignedInUser() {
    const fromMeta = document.querySelector('meta[name="user-login"]')?.getAttribute("content") || "";
    const fromBody = document.body?.getAttribute("data-user-login") || "";
    const user = String(fromMeta || fromBody || "").trim();
    return /^[A-Za-z0-9_-]+$/.test(user) ? user : null;
  }

  function parseRepoSlugFromHref(href) {
    if (!href) return null;
    const clean = String(href).split("#")[0].split("?")[0];
    if (!clean.startsWith("/")) return null;

    const parts = clean.split("/").filter(Boolean);
    if (parts.length < 2) return null;

    const owner = parts[0];
    const repo = parts[1];
    if (!owner || !repo) return null;
    if (RESERVED_GITHUB_PATH_PREFIXES.has(owner.toLowerCase())) return null;
    if (!/^[A-Za-z0-9_.-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(repo)) return null;

    return { owner, repo };
  }

  function findFirstRepoSlug() {
    const selectors = [
      'aside a[data-hovercard-type="repository"]',
      'a[data-hovercard-type="repository"]',
      'a[href^="/"][data-hydro-click*="repository"]'
    ];

    for (const sel of selectors) {
      const a = document.querySelector(sel);
      const slug = parseRepoSlugFromHref(a?.getAttribute("href"));
      if (slug) return slug;
    }

    const links = Array.from(document.querySelectorAll('a[href^="/"]'));
    for (const a of links) {
      const slug = parseRepoSlugFromHref(a.getAttribute("href"));
      if (slug) return slug;
    }
    return null;
  }

  function fillTemplates(templates, vars) {
    return templates
      .map((t) =>
        t
          .replaceAll("{user}", vars.user ?? "{user}")
          .replaceAll("{owner}", vars.owner ?? "{owner}")
          .replaceAll("{repo}", vars.repo ?? "{repo}")
      )
      .filter((u) => !u.includes("{user}") && !u.includes("{owner}") && !u.includes("{repo}"));
  }

  function buildGithubCommonUrlsAuto() {
    const user = getSignedInUser();
    const repoSlug = findFirstRepoSlug();
    const vars = {
      user,
      owner: repoSlug?.owner ?? null,
      repo: repoSlug?.repo ?? null
    };

    const urls = fillTemplates(GH_COMMON_TEMPLATES, vars);
    return Array.from(new Set(urls));
  }

  function attachSpaHooks(onNavigate) {
    for (const event of ["turbo:load", "turbo:render", "pjax:end"]) {
      document.addEventListener(event, onNavigate, true);
    }
    window.addEventListener("popstate", onNavigate);
    // React routes may keep the same DOM without emitting a Turbo event.
    window.navigation?.addEventListener("currententrychange", (event) => {
      if (event.from?.url && new URL(event.from.url).pathname !== location.pathname) onNavigate();
    });
  }

  const content = root.OctoRUContent ||= {};
  Object.assign(content, { detectCoverageSection, parseRepoSlugFromHref, RESERVED_GITHUB_PATH_PREFIXES, buildGithubCommonUrlsAuto, attachSpaHooks });
})(globalThis);
