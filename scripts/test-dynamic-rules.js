#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const rootDir = path.resolve(__dirname, "..");
const rulesPath = path.resolve(rootDir, "src/content/dynamic-rules.js");

function fail(msg) {
  console.error(`ERROR: ${msg}`);
  process.exit(1);
}

function norm(value) {
  return String(value || "").trim().replace(/\s+/g, " ");
}

function loadDynamicRules() {
  const context = { window: {} };
  vm.createContext(context);
  vm.runInContext(fs.readFileSync(rulesPath, "utf8"), context, { filename: rulesPath });
  if (typeof context.window.ghruApplyDynamicRules !== "function") {
    fail("src/content/dynamic-rules.js did not expose window.ghruApplyDynamicRules");
  }
  return context.window.ghruApplyDynamicRules;
}

const translations = new Map([
  ["May", "май"],
  ["June", "июнь"]
]);
const translationsCI = new Map(
  Array.from(translations, ([key, value]) => [key.toLowerCase(), value])
);
const ctx = { norm, translations, translationsCI };
const applyDynamicRule = loadDynamicRules();

const cases = [
  ["1 change: 1 addition & 0 deletions", "1 изменение, добавлено строк: 1, удалено строк: 0"],
  ["22 changes: 2 additions & 20 deletions", "22 изменения, добавлено строк: 2, удалено строк: 20"],
  ["21 comments", "21 комментарий"],
  ["[dashboard] published 21 releases", "опубликовано 21 релиз"],
  ["Welcome to the Demo.Project-2 wiki!", "Добро пожаловать в вики Demo.Project-2!"],
  ["Welcome to the another_repo wiki", "Добро пожаловать в вики another_repo"],
  ["Opened by 7biker7-jpg", "Открыто пользователем 7biker7-jpg"],
  ["· Opened by Deploy-Bot[bot] · Updated", "· Открыто пользователем Deploy-Bot[bot] · Обновлено"],
  ["Here are 756,260 public repositories matching this topic", "Публичные репозитории по этой теме: 756,260"],
  ["Here is 1 public repository matching this topic", "Публичные репозитории по этой теме: 1"],
  ["21 stars in github/sample-repo", "21 звезда в github/sample-repo"],
  ["22 issues in github/sample-repo", "22 задачи в github/sample-repo"],
  ["25 pull requests in github/sample-repo", "25 запросов на слияние в github/sample-repo"],
  ["Pin My-Org/Project_Name to your profile", "Закрепить My-Org/Project_Name в профиле"],
  ["Unpin My-Org/Project_Name from your profile", "Открепить My-Org/Project_Name от профиля"],
  ["Star My-Org/Project_Name", "Поставить звезду репозиторию My-Org/Project_Name"],
  ["Unstar My-Org/Project.js", "Убрать звезду у My-Org/Project.js"],
  ["You own My-Org/Project_Name and are not a member of any organizations", "Вы владеете My-Org/Project_Name и не состоите ни в одной организации"],
  ["2/3 complete", "Выполнено 2 из 3"],
  ["Read · Est. 1m", "Читать · примерно 1 минута"],
  ["Read · Est. 2m", "Читать · примерно 2 минуты"],
  ["Read · Est. 6m", "Читать · примерно 6 минут"],
  ["No contributions on February 13th", "Нет вкладов 13 февраля"],
  ["To continue protecting tags, please migrate to a tag ruleset by August 30th", "Чтобы и дальше защищать теги, перейдите на набор правил для тегов до 30 августа"],
  ["To continue protecting tags, please migrate to a tag ruleset by September 1st", "Чтобы и дальше защищать теги, перейдите на набор правил для тегов до 1 сентября"],
  ["1 year", "1 год"],
  ["2 years", "2 года"],
  ["5 years", "5 лет"],
  ["Created 36 commits in 1 repository", "Создано 36 коммитов в 1 репозитории"],
  ["Created 1 commit in 3 repositories", "Создан 1 коммит в 3 репозиториях"],
  ["Opened 6 other pull requests in 1 repository", "Открыто 6 других запросов на слияние в 1 репозитории"],
  ["Opened 1 other pull request in 1 repository", "Открыт 1 другой запрос на слияние в 1 репозитории"],
  ["1 contribution on February 13th", "1 вклад 13 февраля"],
  ["2 contributions on February 13th", "2 вклада 13 февраля"],
  ["5 contributions on February 13th", "5 вкладов 13 февраля"],
  [
    "Yowza, that's a big file. Try again with a file smaller than 25MB",
    "Файл слишком большой. Выберите файл размером меньше 25 МБ"
  ],
  ["15GB of Codespaces storage per developer", "15 ГБ хранилища Codespaces на разработчика"],
  ["500MB of Packages storage", "500 МБ хранилища Packages"],
  [
    "Images should be at least 320x320px (640x640px for best display)",
    "Минимальный размер изображения — 320×320px (рекомендуемый — 640×640px)"
  ],
  [
    "Images should be at least 320\u00d7320px (640\u00d7640px for best display)",
    "Минимальный размер изображения — 320×320px (рекомендуемый — 640×640px)"
  ],
  [
    "Please upload a picture smaller than 10,000x10,000",
    "Загрузите изображение размером меньше 10,000×10,000"
  ],
  ["May 2026", "май 2026"],
  ["May 1 - June 2, 2026", "1 мая — 2 июня 2026"],
  ["May 1 – 2, 2026", "1–2 мая 2026"],
  ["Jan. 31 — Feb. 2, 2026", "31 января — 2 февраля 2026"],
  ["Sept. 2026", "сентябрь 2026"],
  ["Contribution activity in 2026", "Активность за 2026 год"],
  ["Commits on Dec 2, 2026", "Коммиты за 2 декабря 2026"],
  ["on Nov 16, 2026", "16 ноября 2026"],
  ["Feb 14, 2026", "14 февраля 2026"],
  ["02 Dec 21:48", "2 декабря, 21:48"],
  ["merged 1 commit into", "объединил(а) 1 коммит в"],
  ["merged 22 commits into", "объединил(а) 22 коммита в"],
  ["+ 1 release", "Ещё 1 релиз"],
  ["+ 9 releases", "Ещё 9 релизов"],
  ["+21 releases", "Ещё 21 релиз"],
  ["1,595 changes: 798 additions & 797 deletions", "Изменений: 1,595, добавлено 798, удалено 797"],
  ["Lines changed: 1 addition & 2 deletions", "Изменения строк: добавлено 1, удалено 2"],
  ["1 day", "1 день"],
  ["2 days", "2 дня"],
  ["5 days", "5 дней"],
  ["In 1 minute", "Через 1 минуту"],
  ["In 2 minutes", "Через 2 минуты"],
  ["In 5 hours", "Через 5 часов"],
  ["1 suggestion", "1 предложение"],
  ["21 characters remaining", "Остался 21 символ"],
  ["5 remaining", "Осталось 5"],
  ["5 updated", "Обновлено 5"],
  ["5 Open", "5 открыто"],
  ["5 Closed", "5 закрыто"],
  ["1 account connected", "Подключён 1 аккаунт"],
  ["2 accounts connected", "Подключено 2 аккаунта"],
  ["1 verified email configured", "Настроен 1 подтверждённый адрес электронной почты"],
  ["2 verified emails configured", "Настроено 2 подтверждённых адреса электронной почты"],
  ["5 verified emails configured", "Настроено 5 подтверждённых адресов электронной почты"],
  ["Selected 21 repositories", "Выбран 21 репозиторий"],
  ["at least 2 characters", "минимум 2 символа"],
  ["21 weeks", "21 неделя"],
  ["111 months", "111 месяцев"],
  ["Link to social profile 2", "Ссылка на профиль в соцсети 2"],
  ["© 2026 GitHub, Inc", "© 2026 GitHub, Inc"],
  ["a-user had no activity during this period", "a-user: за этот период не было активности"],
  ["a-user has no activity yet for this period", "a-user: пока нет активности за этот период"],
  ["a-user doesn't have any public repositories yet", "a-user: пока нет публичных репозиториев"],
  ["a-user •", "a-user ·"],
  ["1,021 commits", "1,021 коммит"],
  ["1.2k stars", "1.2k звёзд"],
  ["1.001k watchers", "1.001k наблюдателей"],
  ["2.5 results", "2.5 результата"],
  ["1.0 tags", "1.0 тега"],
  ["9007199254741021 commits", "9007199254741021 коммит"],
  ["9007199254741021 days", "9007199254741021 день"]
];

const quantities = [[0, 2], [1, 0], [2, 1], [4, 1], [5, 2], [11, 2], [14, 2], [21, 0], [22, 1], [25, 2], [101, 0], [111, 2]];
const labels = [
  ["commit", "commits", ["коммит", "коммита", "коммитов"]],
  ["branch", "branches", ["ветка", "ветки", "веток"]],
  ["tag", "tags", ["тег", "тега", "тегов"]],
  ["star", "stars", ["звезда", "звезды", "звёзд"]],
  ["stargazer", "stargazers", ["звезда", "звезды", "звёзд"]],
  ["fork", "forks", ["форк", "форка", "форков"]],
  ["issue", "issues", ["задача", "задачи", "задач"]],
  ["pull request", "pull requests", ["запрос на слияние", "запроса на слияние", "запросов на слияние"]],
  ["repository", "repositories", ["репозиторий", "репозитория", "репозиториев"]],
  ["watcher", "watchers", ["наблюдатель", "наблюдателя", "наблюдателей"]],
  ["watching", "watching", ["наблюдатель", "наблюдателя", "наблюдателей"]],
  ["contributor", "contributors", ["участник", "участника", "участников"]],
  ["collaborator", "collaborators", ["соавтор", "соавтора", "соавторов"]],
  ["contribution in the last year", "contributions in the last year", ["вклад за последний год", "вклада за последний год", "вкладов за последний год"]],
  ["result", "results", ["результат", "результата", "результатов"]],
  ["follower", "followers", ["подписчик", "подписчика", "подписчиков"]],
  ["following", "following", ["подписка", "подписки", "подписок"]],
  ["suggestion", "suggestions", ["предложение", "предложения", "предложений"]],
  ["label", "labels", ["метка", "метки", "меток"]],
  ["branch protection rule", "branch protection rules", ["правило защиты веток", "правила защиты веток", "правил защиты веток"]],
  ["starred repository", "starred repositories", ["репозиторий в избранном", "репозитория в избранном", "репозиториев в избранном"]],
  ["starred topic", "starred topics", ["тема в избранном", "темы в избранном", "тем в избранном"]]
];
for (const [one, many, expected] of labels) {
  for (const [n, ruForm] of quantities) cases.push([`${n} ${n === 1 ? one : many}`, `${n} ${expected[ruForm]}`]);
}
for (const [n, ruForm] of quantities) {
  const characters = ["символ", "символа", "символов"][ruForm];
  const repositories = ["репозиторий", "репозитория", "репозиториев"][ruForm];
  cases.push(
    [`${n} ${n === 1 ? "character" : "characters"} remaining`, `${ruForm === 0 ? "Остался" : "Осталось"} ${n} ${characters}`],
    [`Selected ${n} ${n === 1 ? "repository" : "repositories"}`, `${ruForm === 0 ? "Выбран" : "Выбрано"} ${n} ${repositories}`]
  );
}

let failed = 0;
for (const [input, expected] of cases) {
  const actual = applyDynamicRule(input, ctx);
  if (actual !== expected) {
    failed++;
    console.error(`FAILED: ${JSON.stringify(input)}`);
    console.error(`  expected: ${JSON.stringify(expected)}`);
    console.error(`  actual:   ${JSON.stringify(actual)}`);
  }
}

const unmatched = [
  "No contributions on Smarch 13th",
  "To continue protecting tags, please migrate to a tag ruleset by Unknown 30th",
  "Code 2026",
  "Code 1 - May 5, 2026",
  "2,1 commits",
  "1.2.3 tags",
  "git log -1",
  "owner/example"
];
for (const input of unmatched) {
  const actual = applyDynamicRule(input, ctx);
  if (actual === null) continue;
  failed++;
  console.error(`FAILED: ${JSON.stringify(input)} should not match, got ${JSON.stringify(actual)}`);
}

if (failed) {
  fail(`dynamic rule fixtures failed: ${failed}`);
}

console.log(`OK: dynamic rule fixtures passed (${cases.length + unmatched.length})`);
