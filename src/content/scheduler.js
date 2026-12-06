(function (root) {
  "use strict";

  const MAX_PENDING_ROOTS = 4096;
  const FLUSH_BUDGET_MS = 12;
  const TOOLTIP_REFERENCE_ATTRIBUTES = new Set(["aria-labelledby", "aria-describedby"]);
  const CONTEXT_ATTRIBUTES = [
    "class", "role", "href", "translate", "contenteditable", "data-no-translate",
    "data-testid", "itemprop", "aria-live", "type", "name", "data-view-component", "data-hovercard-type",
    "for", "data-component", ...TOOLTIP_REFERENCE_ATTRIBUTES
  ];

  function createDomScheduler({ getSettings, getBody, protection, dom, relativeTime }) {
    const pending = new Set();
    let observedBody;
    let observer;
    let timer;

    function enqueue(el) {
      if (!getSettings().enabled || !el?.isConnected || !observedBody) return;
      if (pending.has(observedBody)) return;
      if (el === observedBody || pending.size >= MAX_PENDING_ROOTS) {
        pending.clear();
        pending.add(observedBody);
      } else {
        pending.add(el);
      }
      scheduleFlush(25);
    }

    function scheduleFlush(delay) {
      if (timer != null) return;
      timer = setTimeout(flush, delay);
    }

    function flush() {
      timer = null;
      if (!getSettings().enabled) {
        pending.clear();
        return;
      }
      protection.clearContextCaches();
      relativeTime.disconnectRemoved();
      const batch = new Set(pending);
      for (const el of batch) {
        if (!el.isConnected || coveredByAncestor(el, batch)) pending.delete(el);
      }
      const start = performance.now();
      for (const el of pending) {
        pending.delete(el);
        dom.translateSubtree(el, { repairContext: true });
        if (performance.now() - start >= FLUSH_BUDGET_MS) break;
      }
      if (pending.size) scheduleFlush(0);
    }

    function coveredByAncestor(el, batch) {
      for (let ancestor = el.parentElement; ancestor; ancestor = ancestor.parentElement) {
        if (batch.has(ancestor)) return true;
      }
      return false;
    }

    function mutationGroup(el) {
      return protection.repositoryStatContainer(el) || protection.getRepositoryCommitSummary(el);
    }

    function collectMutations(mutations) {
      let removeRelativeTime = false;
      for (const change of mutations) {
        if (change.type === "childList") {
          if (change.addedNodes.length || change.removedNodes.length) {
            const group = mutationGroup(change.target);
            if (group) enqueue(group);
          }
          for (const node of change.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) enqueue(node);
            if (node.nodeType === Node.TEXT_NODE) enqueue(node.parentElement);
          }
          if (change.removedNodes.length) removeRelativeTime = true;
        } else if (change.type === "characterData") {
          if (!dom.isOwnText(change.target)) {
            const element = change.target.parentElement;
            enqueue(mutationGroup(element) || element);
          }
        } else if (!dom.isOwnAttribute(change.target, change.attributeName)) {
          enqueue(protection.getRepositoryCommitSummary(change.target) || change.target);
          if (TOOLTIP_REFERENCE_ATTRIBUTES.has(change.attributeName)) {
            // A trigger and its tooltip can live in separate subtrees.
            const ids = `${change.oldValue || ""} ${change.target.getAttribute(change.attributeName) || ""}`.trim();
            for (const id of ids.split(/\s+/)) {
              if (id) enqueue(document.getElementById(id));
            }
          }
        }
      }
      if (removeRelativeTime) relativeTime.disconnectRemoved();
    }

    function start() {
      const body = getBody();
      if (!body || body === observedBody) return;
      observer?.disconnect();
      pending.clear();
      observedBody = body;
      observer = new MutationObserver(collectMutations);
      observer.observe(body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeOldValue: true,
        attributeFilter: [...dom.translatableAttributes, ...CONTEXT_ATTRIBUTES],
        characterData: true
      });
    }

    function stop() {
      observer?.disconnect();
      observer = null;
      observedBody = null;
      clearTimeout(timer);
      timer = null;
      pending.clear();
    }

    return { start, stop, enqueue };
  }

  const content = root.OctoRUContent ||= {};
  Object.assign(content, { createDomScheduler });
})(globalThis);
