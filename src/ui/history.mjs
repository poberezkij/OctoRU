import "../shared/scopes.js";
import { byId, callBackground, formatDate, text } from "./client.mjs";

export function createHistory({ confirmAction, notify, notifyError, hasDraft }) {
  const list = byId("editHistory");
  const more = byId("moreEdits");
  const clear = byId("clearEdits");
  const heading = byId("historyTitle");
  let generation = 0;
  let count = 8;
  let busy = false;

  function add(parent, tag, value, style) {
    const item = document.createElement(tag);
    if (style) item.className = style;
    item.textContent = value;
    parent.append(item);
    return item;
  }

  async function change(entry) {
    if (busy) return;
    if (entry && hasDraft()) {
      notify("Сначала сохраните черновик в разделе «Пользовательские переводы».", "error");
      return;
    }
    const remove = entry?.before === null;
    let question = "Удалить историю правок без возможности восстановления? Текущие переводы сохранятся.";
    if (entry) {
      const { source, scope } = globalThis.OctoRUScopes.describe(entry.key);
      const label = "«" + source + "» · " + scope + ". ";
      question = label + (remove ? "Удалить текущий перевод «" + entry.current + "»?" :
        "Вернуть вариант «" + entry.before + "»" +
        (entry.current === null ? "?" : " вместо «" + entry.current + "»?"));
    }
    const action = !entry ? "Очистить" : remove ? "Удалить" : "Восстановить";
    if (!await confirmAction(question, action)) return;
    busy = true;
    try {
      if (entry) await callBackground("ghruRestoreTranslation", { id: entry.id, current: entry.current });
      else await callBackground("ghruClearHistory");
      notify(!entry ? "История очищена." : remove ? "Личный перевод удалён." : "Перевод восстановлен.");
    } catch (error) {
      notifyError(error);
    } finally {
      busy = false;
      await refresh();
      heading.focus();
    }
  }

  function render(entry) {
    const { source, scope } = globalThis.OctoRUScopes.describe(entry.key);
    const row = add(list, "li", "");
    const body = add(row, "div", "");
    add(body, "strong", source).lang = "en";
    add(body, "p", scope + " · " + formatDate(entry.at), "small muted");
    const values = add(body, "div", "", "edit-values");
    if (entry.before !== null) {
      add(values, "span", "Было", "visually-hidden");
      add(values, "span", entry.before, "muted");
    } else add(values, "span", "Добавлено", "muted small");
    add(values, "span", "→", "muted").setAttribute("aria-hidden", "true");
    if (entry.after !== null) add(values, "span", "Стало", "visually-hidden");
    add(values, "span", entry.after ?? "Удалено");
    const action = entry.before === null ? "Отменить добавление" : "Восстановить";
    const restore = add(row, "button", entry.before === entry.current ? "Уже применено" : action, "button");
    restore.type = "button";
    restore.disabled = entry.before === entry.current;
    restore.setAttribute("aria-label", restore.textContent + " · " + source + " · " + scope);
    restore.addEventListener("click", () => void change(entry));
  }

  async function refresh() {
    const request = ++generation;
    try {
      const { entries } = await callBackground("ghruGetHistory");
      if (request !== generation) return;
      list.replaceChildren();
      for (const entry of entries.slice(0, count)) render(entry);
      text("historyInfo", entries.length
        ? "До 100 последних правок в этом браузере. Восстановление тоже попадёт в историю."
        : "Правок пока нет. Измените перевод на GitHub или сохраните его в словаре.");
      more.hidden = entries.length <= count;
      clear.hidden = list.hidden = !entries.length;
    } catch (error) {
      notifyError(error);
    }
  }

  clear.addEventListener("click", () => void change(null));
  more.addEventListener("click", async () => {
    const first = count;
    count += 8;
    await refresh();
    (list.children[first]?.querySelector("button:enabled") || heading).focus();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.ghru_translation_history_v1 && !busy && location.hash === "#dictionary") void refresh();
  });
  return { refresh };
}
