"use strict";

const repo = "/octoru-fixture/repository";
const repositoryToolsRoutes = [
  {
    path: repo + "/actions",
    body: `
      <aside class="Sidebar__fixture" aria-label="Actions">
        <nav><h2 id="workflows">Workflows</h2>
          <a id="workflow-name" href="/poberezkij/OctoRU/actions/workflows/test.yml">Workflow</a>
        </nav>
      </aside>
      <div data-component="PageHeader.Description"><span id="runs-description">Showing runs from all workflows</span></div>
      <div data-component="PageLayout.Content"><search>
        <input id="run-search" type="search" placeholder="Search runs">
      </search></div>
      <h3 id="run-count">28 workflow runs</h3>
    `,
    expect: [
      ["#workflows", "Рабочие процессы"],
      ["#workflow-name", "Workflow"],
      ["#runs-description", "Показаны запуски всех рабочих процессов"],
      ["#run-search", "Поиск запусков", "placeholder"],
      ["#run-count", "Запуски: 28"]
    ]
  },
  {
    path: repo + "/actions/runs/123/job/123",
    body: `
      <h1 class="PageHeader-title"><span id="authored-run-title" class="markdown-title">Workflow run</span></h1>
      <nav data-component="NavList">
        <h4 id="all-jobs" class="jobsHeading__fixture">All jobs</h4>
        <a id="job-name" data-component="NavList.Item" href="/poberezkij/OctoRU/actions/runs/123/job/42">Artifacts</a>
      </nav>
      <span class="CheckRun-log-title"><span id="job-status" class="js-socket-channel">succeeded</span></span>
      <button><span id="workflow-step" class="CheckStep-titleName">Workflow</span></button>
    `,
    expect: [
      ["#authored-run-title", "Workflow run"],
      ["#all-jobs", "Все задания"],
      ["#job-name", "Artifacts"],
      ["#job-status", "Успешно"],
      ["#workflow-step", "Workflow"]
    ]
  },
  {
    path: repo + "/security/advisories",
    body: `
      <div id="advisories">
        <div id="advisories-summary" class="Subhead-description">View information about security vulnerabilities from this repository's maintainers.</div>
        <input id="advisory-filter" data-target="repository-advisories-filter.searchInput" placeholder="Filter advisories: severity:critical, ecosystem:npm">
        <h3><a id="advisory-title" href="/poberezkij/OctoRU/security/advisories/GHSA-abcd-efgh-ijkl">High</a></h3>
        <span id="advisory-severity" class="Label Label--orange" aria-label="Severity: high">High</span>
      </div>
    `,
    expect: [
      ["#advisories-summary", "Сведения об уязвимостях, опубликованные сопровождающими репозитория."],
      ["#advisory-filter", "Фильтр рекомендаций: severity:critical, ecosystem:npm", "placeholder"],
      ["#advisory-title", "High"],
      ["#advisory-severity", "Высокая"],
      ["#advisory-severity", "Серьёзность: высокая", "aria-label"]
    ]
  },
  {
    path: repo + "/projects",
    body: `
      <div data-component="FormControl"><input id="project-search" data-component="input" placeholder="Search by name…"></div>
      <p id="project-empty" data-component="Blankslate.Description">There are no projects linked to this repository.</p>
    `,
    expect: [
      ["#project-search", "Поиск по названию…", "placeholder"],
      ["#project-empty", "С этим репозиторием не связано ни одного проекта."]
    ]
  },
  {
    path: repo + "/wiki",
    body: `
      <div id="wiki-wrapper">
        <div class="gh-header"><h1 id="wiki-page-name">Clone this wiki locally</h1></div>
        <div class="gh-header-meta"><a id="wiki-history" href="/poberezkij/OctoRU/wiki/Home/_history">23 revisions</a></div>
        <input id="wiki-clone-url" aria-label="Clone URL for this wiki" value="https://github.com/poberezkij/OctoRU.wiki.git">
      </div>
    `,
    expect: [
      ["#wiki-page-name", "Clone this wiki locally"],
      ["#wiki-history", "Правки: 23"],
      ["#wiki-clone-url", "URL для клонирования вики", "aria-label"],
      ["#wiki-clone-url", "https://github.com/poberezkij/OctoRU.wiki.git", "value"]
    ]
  }
];

function repositoryToolsFixtureForPath(pathname) {
  const route = repositoryToolsRoutes.find(item => item.path === pathname);
  return route ? "<!doctype html><html lang='en'><head><meta charset='utf-8'></head><body><main>" + route.body + "</main></body></html>" : null;
}

module.exports = { repositoryToolsFixtureForPath, repositoryToolsRoutes };
