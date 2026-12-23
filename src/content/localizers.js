(function (root) {
  "use strict";

  const securityAlertOverlay = ":is([data-component='AnchoredOverlay'], [data-component='SelectPanel'], .SelectMenu, [role='dialog'])";
  const securityAlertEmptyState = ":is(.blankslate, [data-component^='Blankslate'], [class*='Blankslate-' i])";
  const defaultIssueTypes = [
    ["Task", "A specific piece of work"],
    ["Bug", "An unexpected problem or behavior"],
    ["Feature", "A request, idea, or new functionality"]
  ];

  function localizeDefaultIssueType(raw, option, engine, norm) {
    const label = norm(option.querySelector("[data-component='ActionList.Item.Label']")?.textContent);
    const description = norm(option.querySelector("[data-component='ActionList.Description']")?.textContent);
    const lookup = (key) => engine.lookupTranslation(`[issue_type] ${key}`);
    const defaults = defaultIssueTypes.find(([name, help]) =>
      [name, lookup(name)].includes(label) && [help, lookup(help)].includes(description));
    const key = defaults?.find((value) => value === norm(raw));
    return key ? lookup(key) : null;
  }

  function localizeSearchHelp(text, el, engine) {
    const link = el.closest("[data-component='Blankslate.Description'] a[href^='https://docs.github.com/'][href$='/filtering-and-searching-issues-and-pull-requests']");
    if (!link) return null;
    return engine.analyzeText("[issues_search_help] " + text).translation ||
      engine.analyzeText("[issues] " + text).translation;
  }

  function localizePullListUi(text, el, source, engine, norm) {
    const lookup = () => engine.lookupTranslation("[pull_list] " + text);
    const panel = el.closest("[data-component='SelectPanel']");
    if (panel && source.startsWith("attr:") && el.matches("input[role='combobox']")) {
      return engine.lookupTranslation("[issues] " + text);
    }
    if (source !== "text") return null;
    if (el.closest("[data-component='Blankslate.Description']")) return localizeSearchHelp(text, el, engine);
    if (el.closest("[data-component='Blankslate.Heading']")) return lookup();

    if (text === "Authored by me") {
      const title = el.closest("[data-testid='header-title']");
      const query = document.querySelector("#repo-pulls-dashboard-filter-input");
      const author = query?.value?.match(/(?:^|\s)author:([a-z\d-]+)(?=\s|$)/i)?.[1];
      const route = location.pathname.match(/\/pulls\/([a-z\d-]+)\/?$/i)?.[1];
      if (title && author && author.toLowerCase() === route?.toLowerCase()) return lookup();
      const link = el.closest("a[href*='/pulls/']");
      const currentList = location.pathname.split("/").slice(0, 4).join("/").toLowerCase();
      if (link?.origin === location.origin && link.pathname.toLowerCase().startsWith(currentList + "/") &&
          /\/pulls\/[a-z\d-]+\/?$/i.test(link.pathname) &&
          link.closest("nav, aside, [role='navigation'], [class*='sidebar__']")) {
        return lookup();
      }
    }
    if (panel && text === "Recent" &&
        el.closest("[data-component='ActionList.GroupHeading'], [class*='ActionList-GroupHeading'], [data-component='ActionList.Group']") &&
        !el.closest("[role='option']")) {
      return engine.lookupTranslation("[issues] Recent");
    }
    if (panel && text === "bot" && el.closest("[role='option'] [data-component='Label']")) {
      const input = panel.querySelector("input[role='combobox']");
      const filter = norm(input?.getAttribute("aria-label"));
      if (["Filter authors", engine.lookupTranslation("[issues] Filter authors")].includes(filter)) return lookup();
    }
    if (el.closest("[data-component='ActionList.Item.Label']")) {
      const menu = el.closest("[role='menu'][aria-labelledby]");
      const trigger = menu && document.getElementById(menu.getAttribute("aria-labelledby"));
      if (trigger?.matches("button") &&
          ["Filter by reviews", engine.lookupTranslation("Filter by reviews")].includes(trigger.getAttribute("aria-label"))) {
        return lookup();
      }
    }
    return null;
  }

  function localizeDashboardIssueMetadata(text, engine, relativeTime) {
    const metadata = text.match(/^(?:([\w.-]+\/[\w.-]+#\d+) )?((?:· )?(?:Opened by [A-Za-z0-9][A-Za-z0-9-]{0,38}(?:\[bot\])?(?: · Updated)?|Updated))(?: (.+))?$/i);
    if (!metadata) return null;
    const [, reference, status, time] = metadata;
    const localized = engine.lookupTranslation(status);
    if (!localized) return null;
    if (!time) return [reference, localized].filter(Boolean).join(" ");
    const date = relativeTime.translateRelativeTimeFallback(time) || (/^[\d\p{Script=Cyrillic}\s]+$/u.test(time) ? time : null);
    return date && [reference, localized, date].filter(Boolean).join(" ");
  }

  function localizeSecurityAlertUi(text, el, source, view, engine, relativeTime) {
    const lookup = (group, label = text) => engine.lookupTranslation(`[${group}] ${label}`);
    if (view === "secret-scanning") {
      const overlay = el.closest(securityAlertOverlay);
      if (overlay && !el.closest("[role='option'], [role^='menuitem'], [data-component='ActionList.Item'], .SelectMenu-item")) {
        return lookup("secret_scanning_alerts");
      }
      return null;
    }

    const isDependabot = view === "dependabot";
    const group = isDependabot ? "dependabot" : "code_scanning";
    if (/^(?:text|attr:(?:aria-label|title))$/.test(source) &&
        el.closest("button, summary, [role='button']") && !el.closest(securityAlertOverlay + ", [role='menu']")) {
      return lookup("security_alert_filter") || lookup(group + "_alert_filter");
    }
    if (source !== "text") return null;
    if (el.closest(securityAlertEmptyState)) return lookup(group + "_alerts");
    if (isDependabot) {
      const checked = text.match(/^Dependency files checked(?: (.+))?$/);
      if (!checked) return null;
      const label = lookup("dependabot_alerts", "Dependency files checked");
      if (!checked[1]) return label;
      const timestamp = relativeTime.translateRelativeTimeFallback(checked[1]);
      return label && timestamp ? `${label} ${timestamp}` : null;
    }
    return lookup("code_scanning_tip");
  }

  function localizeNotificationRow(text, el, engine, norm) {
    if (!el.closest(".notifications-list-item, [data-notification-id]")) return null;
    const reason = el.closest(".notification-list-item-hide-on-hover, .AvatarStack + *, :has(+ .AvatarStack)");
    if (reason && norm(reason.textContent) === text) {
      const label = engine.lookupTranslation("[notification_reason] " + text);
      if (label) return label;
    }

    const link = el.closest("a.notification-list-item-link[href*='/releases/tag/']");
    const releasePath = link?.pathname.match(/^\/([\w.-]+\/[\w.-]+)\/releases\/tag\/[^/]/);
    if (!releasePath || link.origin !== location.origin) return null;

    const fragment = text.match(/^(?:(\S+) )?in(?: ([\w.-]+\/[\w.-]+))?$/);
    if (!fragment) return null;

    const repository = releasePath[1].toLowerCase();
    const isReleaseMetadata = [el, el.parentElement].some((container) =>
      norm(container?.textContent).match(/^\S+ in ([\w.-]+\/[\w.-]+)$/)?.[1].toLowerCase() === repository);
    const connector = isReleaseMetadata && engine.lookupTranslation("[notification_release] in");
    return connector ? [fragment[1], connector, fragment[2]].filter(Boolean).join(" ") : null;
  }

  function localizeActionsDuration(text) {
    const duration = text.match(/^(?:(\d+)d\s*)?(?:(\d+)h\s*)?(?:(\d+)m\s*)?(?:(\d+)s)?$/);
    if (!duration) return null;
    const units = ["дн.", "ч", "мин", "с"];
    return duration.slice(1).map((value, index) => value && `${value} ${units[index]}`).filter(Boolean).join(" ") || null;
  }

  function localizeActionsRunUi(text, el, source, engine, part) {
    const lookup = (key) => engine.lookupTranslation("[workflow_run] " + key);
    if (!/^(?:text|attr:(?:aria-label|title))$/.test(source)) return null;
    if (part === "action") return engine.analyzeText("[workflow_run] " + text).translation;
    if (part === "sidebar") return lookup(text);
    if (source !== "text") return null;
    if (part === "duration") return localizeActionsDuration(text);
    if (part === "description") {
      if (text === "by" && el.previousElementSibling?.matches("span") &&
          /^#\d+:$/.test(el.previousElementSibling.textContent)) return lookup("actor");
      return lookup(text);
    }
    return null;
  }

  function localizeActionsMetric(raw, el, source, engine, norm) {
    const text = norm(raw);
    const lookup = (key) => engine.lookupTranslation(`[actions_metrics] ${key}`);
    if (text === "to" && (el.closest("p") || el).querySelectorAll("relative-time, time").length >= 2) return lookup("to");

    const range = text.match(/^Showing data from (.+) to (.+)$/i);
    if (range) {
      const label = engine.lookupTranslation("Showing data from");
      const connector = lookup("to");
      if (label && connector) return `${label} ${range[1]} ${connector} ${range[2]}`;
    }

    const periodLabel = text.match(/^Period:\s+(.+)$/i);
    const period = lookup(periodLabel?.[1] || text);
    if (period && text !== "to") {
      const label = periodLabel && engine.lookupTranslation("Period");
      return label ? `${label}: ${period}` : period;
    }

    const caption = text.match(/^(.+?) (for .+)$/i);
    if (caption) {
      const metric = lookup(caption[1]);
      const time = lookup(caption[2]);
      if (metric && time) return `${metric} ${time}`;
    }

    if (source !== "text" || el.closest("a, form, [role='menu'], [role='dialog']")) return null;
    return localizeActionsDuration(text);
  }

  function localizeActionsRunFilter(text, scope, engine) {
    const lookup = (label) => engine.lookupTranslation(`[actions_filter] ${label}`);
    const interval = scope === "refresh" && text.match(/^Auto-refresh: (?:(\d+)([sm])|Off)$/);
    if (!interval) return lookup(text);

    const label = lookup("Auto-refresh");
    const period = interval[1] ? `${interval[1]} ${interval[2] === "s" ? "с" : "мин"}` :
      engine.lookupTranslation("Off")?.toLowerCase();
    return label && period ? `${label}: ${period}` : null;
  }

  const content = root.OctoRUContent ||= {};
  content.localizers = Object.freeze({
    localizeDefaultIssueType, localizeSearchHelp, localizePullListUi,
    localizeDashboardIssueMetadata, localizeSecurityAlertUi, localizeNotificationRow,
    localizeActionsRunUi, localizeActionsMetric, localizeActionsRunFilter
  });
})(globalThis);
