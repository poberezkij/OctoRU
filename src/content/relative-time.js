(function (root) {
  "use strict";

  function createRelativeTimeLocalizer({ engine, protection }) {
    const { norm } = root.OctoRUContent;

    const RELATIVE_TIME_SINGLE_TRANSLATIONS = new Map([
      ["just now", "только что"],
      ["less than a second ago", "меньше секунды назад"],
      ["less than a minute ago", "меньше минуты назад"],
      ["a minute ago", "минуту назад"],
      ["an hour ago", "час назад"],
      ["a day ago", "день назад"],
      ["a week ago", "неделю назад"],
      ["a month ago", "месяц назад"],
      ["a year ago", "год назад"],
      ["yesterday", "вчера"]
    ]);

    const elements = new Map();
    const selector = "relative-time, time-ago, time-until, local-time";

    function disconnectRemoved() {
      for (const [el, entry] of elements) {
        if (!el.isConnected) revert(el, entry);
      }
    }

    function pluralRu(count, one, few, many) {
      const n = Math.abs(Number(count)) % 100;
      const n1 = n % 10;
      if (n > 10 && n < 20) return many;
      if (n1 > 1 && n1 < 5) return few;
      if (n1 === 1) return one;
      return many;
    }

    function translateRelativeTimeFallback(raw) {
      const source = norm(raw);
      if (!source) return null;

      const direct = RELATIVE_TIME_SINGLE_TRANSLATIONS.get(source.toLowerCase());
      if (direct) return direct;

      const m = source.match(/^(\d+)\s+(second|seconds|minute|minutes|hour|hours|day|days|week|weeks|month|months|year|years)\s+ago$/i);
      if (!m) return null;

      const count = m[1];
      const unit = m[2].toLowerCase();
      const forms = {
        second: ["секунду", "секунды", "секунд"],
        seconds: ["секунду", "секунды", "секунд"],
        minute: ["минуту", "минуты", "минут"],
        minutes: ["минуту", "минуты", "минут"],
        hour: ["час", "часа", "часов"],
        hours: ["час", "часа", "часов"],
        day: ["день", "дня", "дней"],
        days: ["день", "дня", "дней"],
        week: ["неделю", "недели", "недель"],
        weeks: ["неделю", "недели", "недель"],
        month: ["месяц", "месяца", "месяцев"],
        months: ["месяц", "месяца", "месяцев"],
        year: ["год", "года", "лет"],
        years: ["год", "года", "лет"]
      };
      const selected = forms[unit];
      if (!selected) return null;

      return `${count} ${pluralRu(count.slice(-2), selected[0], selected[1], selected[2])} назад`;
    }

    function localizeShadowText(el, entry) {
      if (!el.isConnected) return;
      if (protection.isBlacklistedElement(el, true)) {
        revert(el, entry);
        return;
      }
      const walker = document.createTreeWalker(el.shadowRoot, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const current = node.nodeValue;
        if (!current || !current.trim()) continue;

        const previous = entry.text.get(node);
        if (node.parentElement && protection.isBlacklistedElement(node.parentElement, true)) {
          if (previous?.translated === current) node.nodeValue = previous.original;
          entry.text.delete(node);
          continue;
        }
        if (previous?.translated === current) continue;
        entry.text.delete(node);
        const translated = engine.analyzeText(current).translation || translateRelativeTimeFallback(current);
        if (translated && translated !== current) {
          entry.text.set(node, { original: current, translated });
          node.nodeValue = translated;
        }
      }
    }

    function localize(root) {
      if (root.matches(selector)) localizeElement(root);
      for (const el of root.querySelectorAll(selector)) localizeElement(el);
    }

    function localizeElement(el) {
      if (protection.isBlacklistedElement(el)) return;
      let entry = elements.get(el);
      if (!entry) {
        entry = { lang: el.getAttribute("lang"), text: new WeakMap(), observer: null, onUpdate: null };
        elements.set(el, entry);
      }
      if (el.getAttribute("lang") !== "ru") {
        el.setAttribute("lang", "ru");
        const dateTime = el.getAttribute("datetime");
        if (dateTime != null) el.setAttribute("datetime", dateTime);
      }
      if (!el.shadowRoot) {
        // GitHub can upgrade a server-rendered timestamp after our initial scan.
        if (!entry.onUpdate) {
          entry.onUpdate = (event) => {
            if (event.target === el && el.shadowRoot) localizeElement(el);
          };
          el.addEventListener("relative-time-updated", entry.onUpdate);
        }
        return;
      }
      if (entry.onUpdate) {
        el.removeEventListener("relative-time-updated", entry.onUpdate);
        entry.onUpdate = null;
      }
      localizeShadowText(el, entry);
      if (!elements.has(el) || entry.observer) return;
      entry.observer = new MutationObserver(() => localizeShadowText(el, entry));
      entry.observer.observe(el.shadowRoot, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["class", "translate", "contenteditable", "data-no-translate", "data-testid"]
      });
    }

    function revert(el, entry) {
      entry.observer?.disconnect();
      if (entry.onUpdate) el.removeEventListener("relative-time-updated", entry.onUpdate);
      elements.delete(el);
      if (el.getAttribute("lang") === "ru") {
        if (entry.lang == null) el.removeAttribute("lang");
        else el.setAttribute("lang", entry.lang);
      }
      if (!el.shadowRoot) return;
      const walker = document.createTreeWalker(el.shadowRoot, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const change = entry.text.get(node);
        if (change && node.nodeValue === change.translated) node.nodeValue = change.original;
      }
    }

    function revertWithin(root) {
      for (const [el, entry] of elements) {
        if (root.contains(el)) revert(el, entry);
      }
    }

    function stop() {
      for (const [el, entry] of elements) revert(el, entry);
    }

    return { localize, revertWithin, disconnectRemoved, stop, translateRelativeTimeFallback };
  }

  const content = root.OctoRUContent ||= {};
  Object.assign(content, { createRelativeTimeLocalizer });
})(globalThis);
