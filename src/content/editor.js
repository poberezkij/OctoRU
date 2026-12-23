(function (root) {
  "use strict";

  const { norm, isLikelyTechnicalText, showEditorDialog } = root.OctoRUContent;
  const control = "button, summary, [role='button'], [role='menuitem'], [role='tab'], nav a, [role='navigation'] a";
  const excluded = "textarea, [contenteditable], [role='textbox'], time, relative-time, pre, code, .markdown-body, .comment-body, [data-no-translate]";

  function readLabel(dom, protection, node, attr) {
    const element = attr ? node : node.parentElement;
    if (!element?.isConnected || element.closest(excluded) || protection.isBlacklistedElement(element) ||
        !protection.isAllowedUiContext(element) || protection.isRepositoryCardUserContentContext(element)) return;
    const original = dom.originalFor(node, attr);
    const current = attr ? node.getAttribute(attr) : node.nodeValue;
    // Untranslated text is only eligible inside actual controls, never arbitrary page copy.
    if (!original && (attr || dom.isOwnText(node) || !element.closest(control))) return;
    const key = norm(original || current);
    if (!key || key.length > 500 || !/[a-z]/i.test(key) || isLikelyTechnicalText(key) ||
        ["__proto__", "constructor", "prototype"].includes(key) ||
        protection.isRepositoryIdentityText(key, element) || protection.getRepositoryCommitSummary(element) ||
        (!attr && protection.repositoryStatCount(key, element, node))) return;
    return { key, translation: original ? current.trim() : "" };
  }

  function findLabel(dom, protection, target, caret) {
    if (!target?.isConnected || target.closest(excluded)) return;
    protection.clearContextCaches();
    const read = (node, attr) => readLabel(dom, protection, node, attr);
    if (caret?.nodeType === Node.TEXT_NODE && target.contains(caret) && caret.nodeValue.trim()) {
      return read(caret);
    }
    // A click on padding or an icon may point outside the text. Only use an
    // unambiguous label within the same small control, never scan the page.
    const element = target.closest(control) || target.closest("a, label, input") || target;
    if (element === document.body || element === document.documentElement ||
        (!element.matches(control + ", a, label, input") && element.childElementCount)) return;
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    let label;
    let node;
    for (let i = 0; (node = walker.nextNode()); i++) {
      if (i >= 80) return;
      if (node.nodeType !== Node.TEXT_NODE || !node.nodeValue.trim() ||
          node.parentElement.closest("svg, [hidden], .sr-only") || !node.parentElement.getClientRects().length) continue;
      const item = read(node);
      if (!item) continue;
      if (label && label.key !== item.key) return;
      label = item;
    }
    if (label) return label;
    for (const attr of ["value", "placeholder", "aria-label", "title"]) {
      if (dom.isOwnAttribute(element, attr)) return read(element, attr);
    }
  }

  function createInlineEditor({ dom, getSettings, protection, bgSend }) {
    let pending;
    let close;
    let timeout;

    function clear() {
      pending = null;
      clearTimeout(timeout);
    }

    function capture(event) {
      if (!event.isTrusted || close) return;
      clear();
      const { clientX: x, clientY: y, target } = event;
      if (!(target instanceof Element)) return;
      const caret = document.caretPositionFromPoint?.(x, y)?.offsetNode ||
        document.caretRangeFromPoint?.(x, y)?.startContainer;
      const key = getSettings().enabled && findLabel(dom, protection, target, caret)?.key;
      pending = { target, caret, key, url: location.href };
      timeout = setTimeout(clear, 45000);
    }

    function current() {
      if (!getSettings().enabled || pending?.url !== location.href || close) return;
      const label = findLabel(dom, protection, pending.target, pending.caret);
      return label?.key === pending.key ? label : null;
    }

    function target() {
      const entry = current();
      if (entry) return { key: entry.key };
      clear();
      if (!close) {
        const notice = getSettings().enabled
          ? "Выберите надпись интерфейса GitHub, например текст кнопки или пункта меню. Код, README и комментарии защищены."
          : "Включите перевод GitHub в OctoRU и снова нажмите правой кнопкой на надпись.";
        close = showEditorDialog({ notice, onClose: () => { close = null; } });
      }
      return {};
    }

    function open({ key, token, scope, general, local }) {
      const entry = current();
      clear();
      if (!entry || entry.key !== key || scope !== root.OctoRUScopes.section(location)) return { ok: false };
      const submit = async (action, value, scope) => {
        const result = await bgSend({ type: "ghruInlineEdit", token, action, value, scope });
        return result?.status;
      };
      close = showEditorDialog({
        entry: { ...entry, general, local, sectionName: root.OctoRUScopes.names[scope] },
        submit,
        onClose(saved) {
          close = null;
          if (!saved) void submit("cancel");
        }
      });
      return { ok: true };
    }

    return {
      listen: () => window.addEventListener("contextmenu", capture, true),
      dismiss() { clear(); close?.(); },
      isOpen: () => !!close,
      target,
      open
    };
  }

  Object.assign(root.OctoRUContent, { createInlineEditor, findLabel, readLabel });
})(globalThis);
