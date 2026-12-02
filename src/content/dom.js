(function (root) {
  "use strict";

  const translatableAttributes = [
    "aria-label", "title", "placeholder", "value", "data-confirm", "data-confirm-text"
  ];
  const refPickerFooterText = "[aria-labelledby^='ref-picker-'] [class*='ViewAllRefsActionText__']";

  function createDomTranslator({ getSettings, engine, protection, collector, relativeTime }) {
    const { norm } = root.OctoRUContent;
    const textChanges = new WeakMap();
    const attributeChanges = new WeakMap();

    function isOwnText(node) {
      const change = textChanges.get(node);
      return !!change && node.nodeValue === change.translated;
    }

    function isOwnAttribute(el, attr) {
      const change = attributeChanges.get(el)?.get(attr);
      return !!change && el.getAttribute(attr) === change.translated;
    }

    function translateCandidate(raw, el, source) {
      const isUi = protection.isAllowedUiContext(el);
      if (!isUi && !getSettings().collectUntranslated) return null;
      if (protection.isRepositoryIdentityText(raw, el)) return null;

      const { base, translation } = engine.analyzeText(raw);
      if (!base) return null;
      if (translation) {
        if (!isUi && !protection.canTranslateOutsideUi(base, el)) return null;
        collector.trackCoverageCandidate(base, el, true);
        // GitHub renders "View all " and "branches"/"tags" as separate text nodes here.
        if (source === "text" && /^(branches|tags)$/i.test(base) && el.closest(refPickerFooterText)) {
          return translation.replace(/^(\s*)(\p{Lu})/u, (_, space, first) => space + first.toLowerCase());
        }
        return translation;
      }

      if (getSettings().collectUntranslated) {
        collector.trackCoverageCandidate(base, el, false);
        collector.maybeCollectUntranslated(base, el, { enforceUiScope: isUi, source });
      }
      return null;
    }

    function translateText(node) {
      const el = node.parentElement;
      if (!el || !node.nodeValue.trim()) return;
      if (protection.isRepositoryCardUserContentContext(el)) {
        revertText(node);
        return;
      }
      if (isOwnText(node)) {
        const raw = textChanges.get(node).original;
        if (protection.isRepositoryIdentityText(raw, el) ||
          (!protection.isAllowedUiContext(el) && !translateCandidate(raw, el, "text"))) {
          revertText(node);
        }
        return;
      }
      textChanges.delete(node);
      const original = node.nodeValue;
      const translated = translateCandidate(original, el, "text");
      if (translated == null || translated === original) return;
      textChanges.set(node, { original, translated });
      node.nodeValue = translated;
    }

    function canWriteAttribute(el, attr) {
      if (attr !== "value") return true;
      if (el.tagName !== "INPUT" || el.hasAttribute("name")) return false;
      return /^(button|submit|reset)$/i.test(el.getAttribute("type") || "");
    }

    function translateAttributes(el) {
      if (!getSettings().translateAttributes || protection.isRepositoryCardUserContentContext(el)) {
        revertAttributes(el);
        return;
      }
      for (const attr of translatableAttributes) {
        if (!el.hasAttribute(attr) || !canWriteAttribute(el, attr)) {
          revertAttribute(el, attr);
          continue;
        }
        if (isOwnAttribute(el, attr)) {
          const raw = attributeChanges.get(el).get(attr).original;
          if (protection.isRepositoryIdentityText(raw, el) ||
            (!protection.isAllowedUiContext(el) && !translateCandidate(raw, el, `attr:${attr}`))) {
            revertAttribute(el, attr);
          }
          continue;
        }
        attributeChanges.get(el)?.delete(attr);
        const original = el.getAttribute(attr);
        const translation = translateCandidate(original, el, `attr:${attr}`);
        if (translation == null) continue;
        const translated = norm(translation);
        if (original === translated) continue;
        const changes = attributeChanges.get(el) || new Map();
        changes.set(attr, { original, translated });
        attributeChanges.set(el, changes);
        el.setAttribute(attr, translated);
      }
    }

    function translateSubtree(el, { repairContext = false } = {}) {
      if (!el || el.nodeType !== Node.ELEMENT_NODE) return;
      if (protection.isBlacklistedElement(el)) {
        if (repairContext) revertSubtree(el);
        return;
      }
      relativeTime.localize(el);
      if (!protection.isAllowedUiContext(el) && !getSettings().collectUntranslated && !protection.hasAllowedDescendant(el)) {
        if (repairContext) revertSubtree(el, false);
        return;
      }
      const walker = document.createTreeWalker(
        el,
        NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
        {
          acceptNode(node) {
            if (node.nodeType !== Node.ELEMENT_NODE || !protection.isBlacklistedElement(node)) {
              return NodeFilter.FILTER_ACCEPT;
            }
            if (repairContext) revertSubtree(node);
            return NodeFilter.FILTER_REJECT;
          }
        }
      );
      translateAttributes(el);
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeType === Node.ELEMENT_NODE) translateAttributes(node);
        else translateText(node);
      }
    }

    function revertText(node) {
      const change = textChanges.get(node);
      if (!change) return;
      textChanges.delete(node);
      if (node.nodeValue === change.translated) node.nodeValue = change.original;
    }

    function revertAttribute(el, attr) {
      const changes = attributeChanges.get(el);
      const change = changes?.get(attr);
      if (!change) return;
      changes.delete(attr);
      if (el.getAttribute(attr) === change.translated) el.setAttribute(attr, change.original);
    }

    function revertAttributes(el) {
      const changes = attributeChanges.get(el);
      if (!changes) return;
      for (const attr of changes.keys()) revertAttribute(el, attr);
      attributeChanges.delete(el);
    }

    function revertSubtree(el, revertRelativeTime = true) {
      if (!el) return;
      if (revertRelativeTime) relativeTime.revertWithin(el);
      revertAttributes(el);
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
      let node;
      while ((node = walker.nextNode())) {
        if (node.nodeType === Node.ELEMENT_NODE) revertAttributes(node);
        else revertText(node);
      }
    }

    return { translatableAttributes, translateSubtree, revertSubtree, isOwnText, isOwnAttribute };
  }

  const content = root.OctoRUContent ||= {};
  Object.assign(content, { createDomTranslator });
})(globalThis);
