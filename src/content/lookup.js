(function (root) {
  "use strict";

  const { createOverlay, norm, findLabel, readLabel } = root.OctoRUContent;
  const styles = `
    .surface, .highlight { position: fixed; z-index: 2147483647; }
    .surface { border-color: var(--border); box-shadow: 0 6px 24px #15163820; }
    .bar {
      inset: 12px 12px auto auto; width: min(460px, 100vw - 24px); padding: 12px;
      max-height: calc(100dvh - 24px); overflow: auto;
    }
    .bar.bottom { top: auto; bottom: 12px; }
    .controls { display: flex; align-items: center; gap: 6px; }
    input, button {
      font: inherit; color: inherit; background: var(--panel); border: 1px solid var(--border);
      border-radius: 8px; height: 36px;
    }
    input { min-width: 0; width: 100%; padding: 4px 10px; }
    button { flex: 0 0 36px; font-size: 19px; line-height: 1; cursor: pointer; }
    button:disabled { opacity: .48; cursor: default; }
    button:enabled:hover { background: var(--inset); }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
    header, .result { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; font-size: 14px; }
    header { margin-bottom: 10px; font-weight: 600; }
    .count { color: var(--accent); font-variant-numeric: tabular-nums; white-space: nowrap; }
    .result { margin-top: 8px; color: var(--muted); max-height: 24vh; overflow-y: auto; }
    .highlight {
      pointer-events: none; border: 3px solid #4947c7; border-radius: 8px;
      box-shadow: 0 0 0 2px white, inset 0 0 0 1px white; background: #8884ff22;
    }
    .tip {
      max-width: min(360px, 100vw - 20px); padding: 10px 14px; border-radius: 10px;
      font-size: 14px; pointer-events: none;
    }
    .tip div { display: grid; grid-template-columns: 24px 1fr; gap: 8px; }
    .tip div + div { margin-top: 4px; font-weight: 600; }
    .tip small { color: var(--muted); font-weight: 600; line-height: 21px; }
    @media (max-width: 375px) {
      .bar { padding: 10px; }
      .controls { gap: 5px; }
      button { flex-basis: 32px; }
    }
    @media (forced-colors: active) {
      .highlight { border-color: Highlight; outline: 2px solid Canvas; }
      .surface, input, button { border-color: ButtonText; }
      :focus-visible { outline-color: Highlight; }
    }
  `;

  // Index only while the toolbar is open. Do not copy page content into storage
  // or inject highlight markup into GitHub's React components.
  function labelsOnPage(dom, protection) {
    const labels = [];
    const seen = new WeakMap();
    protection.clearContextCaches();
    function include(node, attr) {
      const element = attr ? node : node.parentElement;
      if (element.closest("[hidden], [aria-hidden=true], .sr-only, .visually-hidden, [inert]")) return;
      const label = readLabel(dom, protection, node, attr);
      if (!label || !element.getClientRects().length ||
          element.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) === false) return;
      const owner = element.closest("button, a, summary, [role=button], [role=tab], [role=menuitem]") || element;
      const keys = seen.get(owner) || new Set();
      if (keys.has(label.key)) return;
      keys.add(label.key);
      seen.set(owner, keys);
      labels.push({ ...label, element, match: label.key.toLowerCase() });
    }

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode(node) {
        if (node.nodeType === Node.ELEMENT_NODE && node.matches(
          "script, style, pre, code, .markdown-body, .comment-body, [data-no-translate], [hidden], [inert]"
        )) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (dom.isOwnText(node) || (/[a-z]/i.test(node.nodeValue) && node.nodeValue.length <= 500 &&
            node.parentElement.closest("button, summary, nav a, [role=button], [role=tab], [role=menuitem]"))) include(node);
      } else {
        for (const attr of ["aria-label", "title", "placeholder", "value"]) {
          if (dom.isOwnAttribute(node, attr)) include(node, attr);
        }
      }
    }
    return labels;
  }

  function openSearch(dom, protection, closed) {
    const { host, shadow, add } = createOverlay(styles);
    const previous = document.activeElement;
    const ring = add(shadow, "div", "", "highlight");
    ring.hidden = true;
    ring.setAttribute("aria-hidden", "true");
    const bar = add(shadow, "section", "", "surface bar");
    bar.setAttribute("role", "search");
    bar.setAttribute("aria-label", "OctoRU");
    const header = add(bar, "header");
    add(header, "label", "Поиск по оригиналу").htmlFor = "query";
    const count = add(header, "span", "", "count");
    const controls = add(bar, "div", "", "controls");
    const input = add(controls, "input");
    input.id = "query";
    input.setAttribute("autocapitalize", "off");
    input.placeholder = "Pull requests";
    input.spellcheck = false;
    input.autocomplete = "off";
    input.maxLength = 500;
    const result = add(bar, "div", "", "result");
    result.setAttribute("role", "status");
    result.setAttribute("aria-atomic", "true");
    result.id = "result";
    input.setAttribute("aria-describedby", "result");
    input.setAttribute("aria-keyshortcuts", "Alt+K");
    let index = 0;
    let labels;
    let matches = [];
    let frame;
    let debounce;

    function command(icon, name, handler) {
      const button = add(controls, "button", icon);
      button.type = "button";
      button.title = name;
      button.setAttribute("aria-label", name);
      button.onclick = handler;
      return button;
    }
    const back = command("↑", "Предыдущее совпадение", () => move(-1));
    const forward = command("↓", "Следующее совпадение", () => move(1));
    command("×", "Закрыть поиск", close);

    function position() {
      const target = matches[index]?.element;
      if (!target?.isConnected) {
        ring.hidden = true;
        return;
      }
      const rect = target.getBoundingClientRect();
      ring.hidden = !rect.width || !rect.height || rect.bottom < 0 || rect.top > innerHeight;
      bar.classList.toggle("bottom", rect.top < bar.offsetHeight + 24 && rect.bottom < innerHeight / 2);
      Object.assign(ring.style, {
        left: rect.left - 5 + "px", top: rect.top - 5 + "px",
        width: rect.width + 10 + "px", height: rect.height + 10 + "px"
      });
    }

    function onScroll() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(position);
    }

    function display(scroll) {
      const label = matches[index];
      back.disabled = forward.disabled = matches.length < 2;
      count.textContent = label ? (index + 1) + " из " + matches.length : "";
      if (label) {
        const pair = label.translation ? label.key + " → " + label.translation : label.key;
        result.textContent = pair;
        result.setAttribute("aria-label", count.textContent + ". " + pair);
        if (scroll) label.element.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
      } else {
        result.removeAttribute("aria-label");
        result.textContent = input.value.trim() ? "Совпадений нет. Проверьте текст или откройте нужное меню." :
          "Введите надпись на английском. Enter — следующее совпадение.";
      }
      position();
    }

    function filter(rebuild = false) {
      const query = norm(input.value).toLowerCase();
      const last = rebuild && matches[index]?.element;
      if (query && !labels) labels = labelsOnPage(dom, protection);
      matches = query ? labels.filter((item) => item.match.includes(query))
        .sort((a, b) => Number(b.match === query) - Number(a.match === query)) : [];
      index = Math.max(0, matches.findIndex((item) => item.element === last));
      display(!rebuild);
    }

    function move(step) {
      if (!matches.length) return;
      index = (index + step + matches.length) % matches.length;
      display(true);
    }

    function close() {
      observer.disconnect();
      clearTimeout(debounce);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onScroll);
      const restore = document.activeElement === host;
      host.remove();
      closed();
      if (restore && previous?.isConnected) previous.focus({ preventScroll: true });
    }

    const observer = new MutationObserver(() => {
      labels = null;
      clearTimeout(debounce);
      if (input.value) debounce = setTimeout(() => filter(true), 150);
    });
    input.oninput = () => filter();
    shadow.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.isComposing) return;
      if (event.key === "Escape") close();
      else if (event.target === input && ["Enter", "ArrowDown", "ArrowUp"].includes(event.key)) {
        move(event.shiftKey || event.key === "ArrowUp" ? -1 : 1);
      } else return;
      event.preventDefault();
    });
    for (const type of ["keyup", "input", "click"]) shadow.addEventListener(type, (event) => event.stopPropagation());
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onScroll);
    observer.observe(document.body, {
      childList: true, characterData: true, subtree: true, attributes: true,
      attributeFilter: ["hidden", "aria-hidden", "aria-label", "placeholder", "title", "open"]
    });
    document.documentElement.append(host);
    filter();
    input.focus({ preventScroll: true });
    return { close, host, focus() { input.focus(); input.select(); } };
  }

  function createPageLookup({ dom, protection, enabled }) {
    let search;
    let tip;
    let pointer;
    let shifted = false;
    let frame;

    function hideTip() {
      cancelAnimationFrame(frame);
      tip?.remove();
      tip = null;
    }

    function hint() {
      if (!pointer || !shifted || !enabled() || search) return;
      const { x, y } = pointer;
      const target = document.elementFromPoint(x, y);
      const caret = document.caretPositionFromPoint?.(x, y)?.offsetNode ||
        document.caretRangeFromPoint?.(x, y)?.startContainer;
      if (tip && tip.target === target && tip.caret === caret && tip.text === caret?.nodeValue) return;
      const entry = findLabel(dom, protection, target, caret);
      if (!entry?.translation) return hideTip();
      hideTip();
      const { shadow, host, add } = createOverlay(styles);
      const panel = add(shadow, "aside", "", "surface tip");
      panel.setAttribute("role", "tooltip");
      for (const [lang, text] of [["en", entry.key], ["ru", entry.translation]]) {
        const row = add(panel, "div");
        add(row, "small", lang.toUpperCase());
        add(row, "span", text).lang = lang;
      }
      document.documentElement.append(host);
      const rect = target.getBoundingClientRect();
      const left = Math.max(10, Math.min(rect.left, innerWidth - panel.offsetWidth - 10));
      const top = rect.bottom + panel.offsetHeight + 18 <= innerHeight ? rect.bottom + 8 : rect.top - panel.offsetHeight - 8;
      panel.style.left = left + "px";
      panel.style.top = Math.max(8, top) + "px";
      tip = { target, caret, text: caret?.nodeValue, remove: () => host.remove() };
    }

    function dismiss() {
      shifted = false;
      hideTip();
      search?.close();
    }

    function listen() {
      window.addEventListener("keydown", (event) => {
        if (!event.isTrusted || event.isComposing) return;
        if (event.key === "Escape") {
          if (tip || search) {
            event.preventDefault();
            event.stopPropagation();
            dismiss();
          }
          return;
        }
        if (!enabled() || event.target?.isContentEditable ||
            event.target?.closest?.("input, textarea, select, [role=textbox]")) return;
        if (event.key === "Shift" && !event.ctrlKey && !event.metaKey && !event.altKey && !search) {
          shifted = true;
          hint();
        } else {
          shifted = false;
          hideTip();
        }
        if (!event.repeat && event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
            !event.getModifierState("AltGraph") && (event.code === "KeyK" || event.key.toLowerCase() === "k")) {
          event.preventDefault();
          event.stopPropagation();
          if (search) search.focus();
          else search = openSearch(dom, protection, () => { search = null; });
        }
      }, true);
      window.addEventListener("keyup", (event) => {
        if (event.key === "Shift" || !event.shiftKey) {
          shifted = false;
          hideTip();
        }
      }, true);
      window.addEventListener("pointermove", (event) => {
        if (!event.isTrusted || event.pointerType === "touch") return;
        pointer = { x: event.clientX, y: event.clientY };
        if (!shifted || event.buttons) return;
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(hint);
      }, true);
      window.addEventListener("scroll", hideTip, true);
      window.addEventListener("blur", () => { shifted = false; hideTip(); });
      window.addEventListener("contextmenu", (event) => {
        if (event.target !== search?.host) dismiss();
      }, true);
      document.addEventListener("mouseleave", () => { pointer = null; hideTip(); });
    }

    return { listen, dismiss, searching: () => !!search };
  }

  root.OctoRUContent.createPageLookup = createPageLookup;
})(globalThis);
