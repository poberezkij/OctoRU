"use strict";

const assert = require("node:assert/strict");

async function testPublicSurfaces(context) {
  const cases = [
    {
      url: "https://github.com/login",
      html: [
        '<h1 id="heading">Sign in to GitHub</h1>',
        '<form><label id="username" for="login">Username or email address</label>',
        '<input id="login" name="login" value="Create an account">',
        '<a id="reset" href="/password_reset">Forgot password?</a></form>',
        '<div class="authentication-login-footer-links"><p id="footer">New to GitHub? <a href="/signup">Create an account</a></p></div>'
      ].join(""),
      translations: { heading: "Вход в GitHub", username: "Имя пользователя или адрес почты", reset: "Забыли пароль?", footer: "Впервые на GitHub? Создать аккаунт" },
      protectedInput: ["#login", "Create an account"]
    },
    {
      url: "https://github.com/pricing",
      html: [
        '<main><a id="compare" class="Primer_Brand__Button-module__Button___fixture" href="#plans">Compare plans</a>',
        '<p id="included" class="Primer_Brand__Text-module__Text___fixture">The basics for individuals and organizations</p>',
        '<pre><code id="sample">Compare plans</code></pre></main>'
      ].join(""),
      translations: { compare: "Сравнить тарифы", included: "Базовые возможности для частных пользователей и организаций" },
      protectedText: ["#sample", "Compare plans"]
    },
    {
      url: "https://gist.github.com/defunkt/6443",
      html: [
        '<div class="gist-banner"><p id="banner" class="lead">Instantly share code, notes, and snippets.</p></div>',
        '<nav class="UnderlineNav"><a id="versions" href="#revisions">Revisions</a></nav>',
        '<div class="gist-content"><div class="js-discussion">',
        '<div id="gistcomment-12"><span id="sample" role="status">Revisions</span></div>',
        '<form class="ajax-pagination-form"><button id="more" class="ajax-pagination-btn">Load earlier comments...</button></form>',
        '</div></div>'
      ].join(""),
      translations: { banner: "Делитесь кодом, заметками и фрагментами.", versions: "Версии", more: "Показать предыдущие комментарии..." },
      protectedText: ["#sample", "Revisions"]
    },
    {
      url: "https://github.com/settings/notifications",
      html: '<main class="settings-content"><h1 id="heading">Notification settings</h1><button id="add">Add new route</button><button id="pick">Pick organization</button></main>',
      translations: { heading: "Настройки уведомлений", add: "Добавить правило доставки", pick: "Выбрать организацию" }
    }
  ];
  const page = await context.newPage();
  try {
    for (const item of cases) {
      await page.route(item.url, (route) => route.fulfill({
        contentType: "text/html; charset=utf-8",
        body: "<!doctype html><html lang='en'><body>" + item.html + "</body></html>"
      }));
      await page.goto(item.url, { waitUntil: "domcontentloaded" });
      await page.waitForFunction((translations) =>
        Object.entries(translations).every(([id, expected]) => document.getElementById(id)?.textContent === expected),
        item.translations, { timeout: 10000 });
      if (item.protectedText) assert.equal(await page.locator(item.protectedText[0]).textContent(), item.protectedText[1]);
      if (item.protectedInput) assert.equal(await page.locator(item.protectedInput[0]).inputValue(), item.protectedInput[1]);
    }
  } finally {
    await page.close();
  }
}

module.exports = { testPublicSurfaces };
