(function (root) {
  "use strict";

  function createOriginalPreview({ enabled, show, restore }) {
    let visible = false;
    let timer;

    function clear() {
      clearTimeout(timer);
      visible = false;
    }

    function finish() {
      const wasVisible = visible;
      clear();
      if (wasVisible) restore();
    }

    function onKey(event) {
      if (!event.isTrusted) return;
      if (event.key !== "Alt" || event.ctrlKey || event.shiftKey || event.metaKey ||
          event.isComposing || event.getModifierState("AltGraph")) {
        finish();
        return;
      }
      if (event.repeat || visible || !enabled() ||
          event.target?.closest?.("input, textarea, select, [role='textbox']") ||
          event.target?.isContentEditable) return;
      // Leave short taps and browser shortcuts alone. Never cancel native Alt behavior.
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!enabled() || document.hidden) return;
        visible = true;
        show();
      }, 140);
    }

    function listen() {
      window.addEventListener("keydown", onKey, true);
      window.addEventListener("keyup", (event) => {
        if (event.isTrusted && (event.key === "Alt" || !event.altKey)) finish();
      }, true);
      window.addEventListener("blur", finish);
      document.addEventListener("visibilitychange", finish);
    }
    return { listen, clear, active: () => visible };
  }

  root.OctoRUContent.createOriginalPreview = createOriginalPreview;
})(globalThis);
