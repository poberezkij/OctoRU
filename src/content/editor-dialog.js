(function (root) {
  "use strict";

  const styles = `
    :host { all: initial; }
    dialog {
      color-scheme: light dark;
      --panel: #fff; --text: #20212b; --muted: #606372; --line: #e1e2e8; --border: #858795;
      --accent: #4947c7; --on-accent: white; --hover: #3a38ae; --danger: #ac2d38; --inset: #f0f1f5;
      box-sizing: border-box; inline-size: min(440px, 100vw - 24px); max-inline-size: none;
      max-block-size: calc(100dvh - 24px); padding: clamp(16px, 5vw, 24px); margin: auto;
      background: var(--panel); color: var(--text); border: 1px solid var(--line); border-radius: 14px;
      font: 16px/1.5 "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif;
      overflow-wrap: anywhere; text-align: left;
    }
    @media (prefers-color-scheme: dark) {
      dialog {
        --panel: #222328; --text: #f4f4f8; --muted: #b2b4c1; --line: #373941; --border: #858998;
        --accent: #b0afff; --on-accent: #1c1c50; --hover: #c8c8ff; --danger: #ffabb1; --inset: #2e3037;
      }
    }
    dialog::backdrop { background: rgb(10 13 24 / 46%); }
    h2 { font-size: 1.25em; line-height: 1.3; margin: 0 0 20px; font-weight: 650; }
    p { margin: 0; }
    .caption, .hint, .error, label, button { font-size: .875em; }
    .caption, .hint { color: var(--muted); }
    .source { margin: 4px 0 16px; max-height: 24vh; overflow: auto; }
    label { display: block; font-weight: 600; }
    textarea {
      display: block; box-sizing: border-box; width: 100%; margin: 8px 0; resize: vertical;
      min-height: 68px; padding: 8px 12px; color: inherit; background: var(--panel);
      border: 1px solid var(--border); border-radius: 8px; font: inherit;
    }
    .hint + .hint { margin-top: 4px; }
    .error:not(:empty) { color: var(--danger); margin-top: 8px; }
    .actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 24px; }
    button {
      font-family: inherit; font-weight: 600; color: inherit; background: var(--panel);
      min-height: 40px; padding: 8px 14px; cursor: pointer; border: 1px solid var(--border); border-radius: 8px;
    }
    button:hover { background: var(--inset); }
    button[aria-disabled=true] { color: var(--muted); background: var(--inset); cursor: wait; }
    .reset { margin-right: auto; padding-inline: 8px; color: var(--accent); border-color: transparent; }
    .primary { color: var(--on-accent); background: var(--accent); border-color: transparent; }
    .primary:hover { background: var(--hover); }
    .remove { background: var(--danger); color: var(--panel); border-color: transparent; }
    .remove:hover { background: var(--danger); text-decoration: underline; }
    :focus-visible, textarea:focus { outline: 2px solid var(--accent); outline-offset: 2px; }
    @media (max-width: 415px) {
      .reset { flex-basis: 100%; }
      button { flex: 1 1 auto; }
    }
    @media (max-height: 410px) {
      dialog { padding: 12px 16px; }
      h2, .source { margin-bottom: 8px; }
      textarea { margin-block: 4px; min-height: 56px; padding-block: 4px; }
      .actions { margin-top: 12px; }
    }
    @media (forced-colors: active) {
      dialog, button, .primary, .reset { border-color: ButtonText; }
      :focus-visible, textarea:focus { outline-color: Highlight; }
    }
  `;

  function showEditorDialog({ entry, notice, submit, onClose }) {
    const host = document.createElement("div");
    host.setAttribute("data-no-translate", "");
    host.translate = false;
    host.lang = "ru";
    host.dir = "ltr";
    const shadow = host.attachShadow({ mode: "closed" });
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(styles);
    shadow.adoptedStyleSheets = [sheet];

    function add(parent, name, text, className) {
      const node = document.createElement(name);
      if (text) node.textContent = text;
      if (className) node.className = className;
      parent.append(node);
      return node;
    }

    const dialog = add(shadow, "dialog");
    add(dialog, "h2", entry ? "Изменить перевод" : "Перевод недоступен").id = "heading";
    dialog.setAttribute("aria-labelledby", "heading");
    let busy = false;
    let input;
    let saved = false;
    let confirmation;
    function close() {
      if (busy) return;
      confirmation?.close();
      dialog.close();
    }

    if (entry) {
      add(dialog, "p", "Оригинал", "caption");
      const source = add(dialog, "p", entry.key, "source");
      source.id = "source";
      source.lang = "en";
      add(dialog, "label", "Ваш перевод").htmlFor = "translation";
      input = add(dialog, "textarea");
      input.id = "translation";
      input.value = entry.translation;
      input.rows = 2;
      input.spellcheck = false;
      input.autofocus = true;
      input.setAttribute("aria-describedby", "source format hint error");
      add(dialog, "p", "Одна строка до 500 знаков. Ctrl+Enter — сохранить.", "hint").id = "format";
      add(dialog, "p", "Для всех таких надписей на GitHub и Gist в этом браузере.", "hint").id = "hint";
      const error = add(dialog, "p", "", "error");
      error.id = "error";
      error.setAttribute("role", "alert");
      const feedback = add(dialog, "p", "", "hint");
      feedback.setAttribute("role", "status");
      const actions = add(dialog, "div", "", "actions");
      if (entry.canReset) {
        const reset = add(actions, "button", "Сбросить", "reset");
        reset.title = "Удалить свой перевод этой надписи";
        confirmation = add(shadow, "dialog");
        confirmation.setAttribute("aria-labelledby", "reset-heading");
        confirmation.setAttribute("aria-describedby", "reset-info");
        add(confirmation, "h2", "Сбросить перевод?").id = "reset-heading";
        add(confirmation, "p", "Ваш перевод надписи «" + entry.key +
          "» исчезнет из личного словаря. OctoRU вернёт обычный вариант на GitHub и Gist.").id = "reset-info";
        const buttons = add(confirmation, "div", "", "actions");
        const cancel = add(buttons, "button", "Отмена");
        cancel.autofocus = true;
        cancel.onclick = () => confirmation.close();
        add(buttons, "button", "Сбросить", "remove").onclick = () => {
          confirmation.close();
          void apply("reset");
        };
        reset.onclick = () => {
          if (!busy) confirmation.showModal();
        };
      }
      add(actions, "button", "Отмена").onclick = close;
      const save = add(actions, "button", "Сохранить", "primary");
      save.onclick = () => apply("save");

      async function apply(action) {
        if (busy) return;
        const value = input.value.trim();
        if (action === "save" && (root.OctoRUContent.isBrokenTranslationValue(value) ||
            value.length > 500 || /[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value))) {
          error.textContent = "Введите перевод одной строкой до 500 символов.";
          input.setAttribute("aria-invalid", "true");
          input.focus();
          return;
        }
        busy = true;
        input.readOnly = true;
        for (const button of actions.children) button.setAttribute("aria-disabled", "true");
        feedback.textContent = action === "reset" ? "Сбрасываем перевод…" : "Сохраняем перевод…";
        const status = await submit(action, value);
        busy = false;
        input.readOnly = false;
        for (const button of actions.children) button.removeAttribute("aria-disabled");
        feedback.textContent = "";
        if (status === "saved") {
          saved = true;
          close();
        } else if (status === "conflict") {
          error.textContent = "Перевод изменён в другой вкладке. Скопируйте свой вариант и откройте редактор заново.";
        } else if (status === "expired") {
          error.textContent = "Сеанс завершён. Скопируйте перевод и снова выберите надпись.";
        } else {
          error.textContent = "Не удалось сохранить перевод. Попробуйте ещё раз.";
        }
      }
      input.oninput = () => {
        input.removeAttribute("aria-invalid");
        error.textContent = "";
      };
      input.onkeydown = (event) => {
        if (event.key === "Enter" && !event.isComposing) {
          event.preventDefault();
          if (event.ctrlKey || event.metaKey) void apply("save");
        }
      };
    } else {
      add(dialog, "p", notice).id = "notice";
      dialog.setAttribute("aria-describedby", "notice");
      add(add(dialog, "div", "", "actions"), "button", "Закрыть", "primary").onclick = close;
    }
    dialog.oncancel = (event) => {
      if (busy) event.preventDefault();
    };
    dialog.onclose = () => {
      host.remove();
      onClose(saved);
    };
    for (const name of ["keydown", "keyup", "input", "click"]) {
      shadow.addEventListener(name, (event) => event.stopPropagation());
    }
    document.documentElement.append(host);
    dialog.showModal();
    input?.select();
    return close;
  }

  root.OctoRUContent.showEditorDialog = showEditorDialog;
})(globalThis);
