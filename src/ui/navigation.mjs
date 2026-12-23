import { byId, text } from "./client.mjs";

export function createNavigation(onPage) {
  const pages = Array.from(document.querySelectorAll("[data-page]"));
  const links = Array.from(byId("navigation").querySelectorAll("a"));
  const search = byId("settingsSearch");
  let advanced = false;
  let current = "";

  const isAvailable = (element) => advanced || !element.closest("[data-advanced]");
  const byHash = () => pages.find((page) => `#${page.dataset.page}` === location.hash && isAvailable(page)) || pages[0];

  function render() {
    const active = byHash();
    const key = active.dataset.page;
    const terms = search.value.toLocaleLowerCase("ru").trim().split(/\s+/).filter(Boolean);
    byId("searchResults").hidden = terms.length === 0;
    for (const page of pages) page.hidden = page !== active || terms.length > 0;
    for (const link of links) {
      link.hidden = !isAvailable(link);
      if (!terms.length && link.hash === `#${key}`) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }

    if (terms.length) {
      const results = [];
      for (const page of pages.filter(isAvailable)) {
        const headings = Array.from(page.querySelectorAll("h1, h2, h3, label, header p"))
          .filter(isAvailable)
          .map((element) => element.textContent.trim());
        const navLabel = links.find((link) => link.hash === `#${page.dataset.page}`)?.textContent.trim();
        if (navLabel && !headings.includes(navLabel)) headings.push(navLabel);
        const matching = headings.filter((heading) => terms.every((term) => heading.toLocaleLowerCase("ru").includes(term)));
        const allText = headings.join(" ").toLocaleLowerCase("ru");
        if (!terms.every((term) => allText.includes(term))) continue;
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = `#${page.dataset.page}`;
        link.textContent = headings[0];
        item.append(link);
        const details = matching.filter((value) => value !== headings[0]).slice(0, 2);
        if (details.length) {
          const description = document.createElement("p");
          description.className = "muted small";
          description.textContent = details.join(" · ");
          item.append(description);
        }
        const exactTitle = [navLabel, headings[0]].some((title) =>
          title?.toLocaleLowerCase("ru") === terms.join(" ")
        );
        if (exactTitle) results.unshift(item);
        else results.push(item);
      }
      byId("searchList").replaceChildren(...results);
      text("searchCount", results.length ? `Разделов найдено: ${results.length}. Enter откроет первый результат.` : "Нет совпадений. Попробуйте другое слово.");
    } else if (current !== key) {
      current = key;
      onPage(key);
    }
  }

  function setAdvanced(enabled) {
    advanced = enabled;
    for (const element of document.querySelectorAll("[data-advanced]:not([data-page])")) {
      element.hidden = !advanced;
    }
    render();
  }

  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest("a[href^='#']");
    if (!link) return;
    if (link.hash === "#workspace-main") {
      event.preventDefault();
      byId("workspace-main").focus();
      return;
    }
    if (!pages.some((page) => `#${page.dataset.page}` === link.hash && isAvailable(page))) return;
    search.value = "";
    if (location.hash === link.hash) {
      event.preventDefault();
      render();
      byHash().querySelector("h1").focus();
    }
  });

  window.addEventListener("hashchange", () => {
    search.value = "";
    render();
    byHash().querySelector("h1").focus();
  });
  search.addEventListener("input", render);
  search.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Enter" && !byId("searchResults").hidden) {
      event.preventDefault();
      byId("searchList").querySelector("a")?.click();
      return;
    }
    if (event.key !== "Escape") return;
    search.value = "";
    render();
  });

  return { setAdvanced };
}
