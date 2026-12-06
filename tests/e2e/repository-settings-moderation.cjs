"use strict";

const assert = require("node:assert/strict");

const fixtures = [
  ["interaction_limits", `
    <div class="Subhead"><h2 id="temporary">Temporary interaction restrictions</h2></div>
    <p id="temporary-help">Temporarily restrict which external users can interact with your repository (comment, open issues, or create pull requests) for a configurable period of time.</p>
    <p id="cool-down">This may be used to force a "cool-down" period during heated discussions or prevent unwanted interactions.</p>
    <div class="Box"><div class="Box-header"><strong id="account">You can restrict repository interactions across your account in your <a href="/settings/interaction_limits">account settings</a>.</strong></div>
    <div class="Box-row"><p id="new-users">Users that have recently created their account will be unable to interact with the repository.</p><span id="new-users-caption">New users</span></div>
    <div class="Box-row"><p id="prior">Users that have not previously <a href="/example/project/commits/main/">committed</a> to the main branch of this repository will be unable to interact with the repository.</p></div>
    <div class="Box-row"><p id="collaborators">Users that are not <a href="/example/project/settings/access">collaborators</a> will not be able to interact with the repository.</p></div></div>
    <h2 id="pr-limits">Pull request limits</h2>
    <p id="pr-limits-help">Restrict how many pull requests users without write access can have open at one time and add specific users to an exemption list. These settings stay in effect until you change them.</p>
    <p id="pr-limits-current">Currently, users without write access can open an unlimited number of pull requests.</p>
    <label id="pr-limits-checkbox"><input type="checkbox">Limit open pull requests from users without write access</label>`, {
    "temporary": "Временные ограничения взаимодействия",
    "temporary-help": "Выберите, кто из сторонних пользователей сможет комментировать, открывать задачи и создавать запросы на слияние в вашем репозитории, и задайте срок ограничения.",
    "cool-down": "Ограничение даёт участникам время остыть после спора и помогает предотвратить нежелательные взаимодействия.",
    "account": "Ограничить взаимодействие со всеми репозиториями вашего аккаунта можно в настройках аккаунта.",
    "new-users": "Пользователи с недавно созданными аккаунтами не смогут взаимодействовать с репозиторием.",
    "new-users-caption": "Новые пользователи",
    "prior": "Те, кто ещё не вносил коммиты в основную ветку репозитория, не смогут с ним взаимодействовать.",
    "collaborators": "Взаимодействовать здесь смогут только участники группы Соавторы этого репозитория.",
    "pr-limits": "Ограничения запросов на слияние",
    "pr-limits-help": "Ограничьте число одновременно открытых запросов на слияние для пользователей без права записи. Для отдельных пользователей можно сделать исключение. Ограничение действует, пока вы его не измените.",
    "pr-limits-current": "Сейчас пользователи без права записи могут открывать любое число запросов на слияние.",
    "pr-limits-checkbox": "Ограничить число открытых запросов на слияние от пользователей без права записи"
  }],
  ["code_review_limits", `
    <h2>Code review limits</h2>
    <p id="review-help">Restrict users who are permitted to approve or request changes on pull requests in this repository.</p>
    <label id="review-checkbox"><input type="checkbox">Limit to users explicitly granted <code>read</code> or higher access</label>`, {
    "review-help": "Укажите, кто может одобрять запросы на слияние и запрашивать изменения в этом репозитории.",
    "review-checkbox": "Разрешать ревью только пользователям с явно предоставленным доступом read или более высокого уровня"
  }],
  ["rules", `
    <div class="blankslate"><h3>You haven't created any rulesets</h3>
    <p id="ruleset-help">Define whether collaborators can delete or force push and set requirements for any pushes, such as passing status checks or a linear commit history. <a href="https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets">Learn more about rulesets.</a></p></div>`, {
    "ruleset-help": "Укажите, могут ли соавторы удалять ветки и выполнять принудительную отправку (force push). Задайте требования к отправке изменений, например успешное прохождение проверок или линейную историю коммитов. Узнать больше о наборах правил."
  }],
  ["branches", `
    <h2 id="branch-rules">Branch protection rules</h2>
    <div class="flash"><strong id="branch-rules-intro">Protect your branches with repository rulesets</strong>
    <p id="branch-help"><a href="/example/project/settings/rules">Rulesets</a> are the recommended way to protect branches, with required deployments, bypass lists, org-level enforcement, and more. <a href="/example/project/settings/branches">Classic branch protections</a> are also available but offer fewer capabilities.</p>
    <a class="btn" id="add-branch-ruleset" href="/example/project/settings/rules/new">Add branch ruleset</a>
    <a id="add-classic-rule" href="/example/project/settings/branch_protection_rules/new">Add classic branch protection rule</a></div>`, {
    "branch-rules": "Правила защиты веток",
    "branch-rules-intro": "Защитите ветки с помощью наборов правил репозитория",
    "branch-help": "Наборы правил рекомендуются для защиты веток. Они поддерживают обязательные развёртывания, списки исключений и применение правил на уровне организации. Классические правила защиты веток тоже доступны, с меньшим набором возможностей.",
    "add-branch-ruleset": "Добавить набор правил для веток",
    "add-classic-rule": "Добавить классическое правило защиты веток"
  }],
  ["tag_protection", `
    <div class="flash"><strong id="use-tag-rules">Level up your tag protections with Repository Rules</strong>
    <p id="tag-help">Protected tags are being deprecated. To continue protecting tags, please migrate to a tag ruleset by August 30th. You can learn more about the sunset in our <a href="https://github.blog/changelog/">changelog</a> and can get started now by migrating to rulesets.</p></div>
    <h2 id="tag-protection">Protected tags</h2>
    <div class="blankslate"><h3 id="tag-deprecated">Protected tags have been deprecated</h3><a id="go-to-tag-rules" href="/example/project/settings/rules">Go to rulesets to create new tag rules</a></div>`, {
    "use-tag-rules": "Улучшите защиту тегов с помощью правил репозитория",
    "tag-help": "Поддержка защищённых тегов прекращается. Чтобы и дальше защищать теги, перейдите на набор правил для тегов до 30 августа. Подробнее о прекращении поддержки читайте в журнале изменений и переходите на наборы правил уже сейчас.",
    "tag-protection": "Защищённые теги",
    "tag-deprecated": "Поддержка защищённых тегов прекращена",
    "go-to-tag-rules": "Перейти к наборам правил, чтобы настроить защиту тегов"
  }]
];

async function testRepositorySettingsModeration(context, expectTranslated) {
  const page = await context.newPage();
  try {
    for (const [route, markup, expected] of fixtures) {
      const url = `https://github.com/example/project/settings/${route}`;
      await page.route(url, (request) => request.fulfill({
        contentType: "text/html; charset=utf-8",
        body: `<!doctype html><html lang="en"><main>${markup}</main></html>`
      }));
      await page.goto(url, { waitUntil: "domcontentloaded" });
      for (const [id, text] of Object.entries(expected)) await expectTranslated(page, `#${id}`, text);
    }
    assert.equal(await page.locator("#tag-help a").getAttribute("href"), "https://github.blog/changelog/");
  } finally {
    await page.close();
  }
}

module.exports = { testRepositorySettingsModeration };
