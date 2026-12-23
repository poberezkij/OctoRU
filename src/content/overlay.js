(function (root) {
  "use strict";

  const base = `
    :host { all: initial; }
    *, *::before, *::after { box-sizing: border-box; }
    dialog, .surface {
      color-scheme: light dark;
      --panel: #fff; --text: #20212b; --muted: #606372; --line: #e1e2e8; --border: #858795;
      --accent: #4947c7; --on-accent: white; --hover: #3a38ae; --danger: #ac2d38; --inset: #f0f1f5;
      font: 16px/1.5 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
      color: var(--text); background: var(--panel); border: 1px solid var(--line); border-radius: 14px;
      overflow-wrap: anywhere; text-align: left;
    }
    @media (prefers-color-scheme: dark) {
      dialog, .surface {
        --panel: #222328; --text: #f4f4f8; --muted: #b2b4c1; --line: #373941; --border: #858998;
        --accent: #b0afff; --on-accent: #1c1c50; --hover: #c8c8ff; --danger: #ffabb1; --inset: #2e3037;
      }
    }
  `;

  function createOverlay(styles) {
    const host = document.createElement("div");
    host.setAttribute("data-no-translate", "");
    host.translate = false;
    host.lang = "ru";
    host.dir = "ltr";
    const shadow = host.attachShadow({ mode: "closed" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(base + styles);
    shadow.adoptedStyleSheets = [sheet];

    function add(parent, name, text, className) {
      const node = document.createElement(name);
      if (text) node.textContent = text;
      if (className) node.className = className;
      parent.append(node);
      return node;
    }

    return { host, shadow, add };
  }

  root.OctoRUContent.createOverlay = createOverlay;
})(globalThis);
