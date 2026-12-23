# 🐙 OctoRU — русификатор GitHub для браузера

OctoRU — бесплатное расширение для браузеров на Chromium. Оно переводит меню, кнопки, вкладки и настройки сайта GitHub (Гитхаба) на русский. Код, описания проектов и комментарии остаются в оригинале.

[<img src="docs/buttons/download.svg" alt="Скачать OctoRU (ZIP) последней стабильной версии">](https://github.com/poberezkij/OctoRU/releases/latest/download/OctoRU.zip)
[<img src="docs/buttons/install.svg" alt="Как установить OctoRU">](#установка)
[<img src="docs/buttons/check.svg" alt="Как проверить перевод">](#проверка-перевода)
[<img src="docs/buttons/star-guide.svg" alt="Звезда на GitHub — как поставить звезду">](#звезда)

## Установка

1. **[Скачай OctoRU.zip](https://github.com/poberezkij/OctoRU/releases/latest/download/OctoRU.zip).** Файл обычно появится в папке **Загрузки**.
2. **Распакуй ZIP.** В Windows щёлкни по архиву правой кнопкой мыши и выбери **Извлечь всё**. Оставь получившуюся папку на месте.
3. **Открой список расширений.** Введи адрес для своего браузера в адресную строку и нажми **Enter**.
   - [Google Chrome](docs/INSTALLATION.md#google-chrome) — `chrome://extensions/`
   - [Microsoft Edge](docs/INSTALLATION.md#microsoft-edge) — `edge://extensions/`
   - [Яндекс Браузер](docs/INSTALLATION.md#яндекс-браузер) — `browser://extensions/`
4. **Добавь OctoRU.** Включи **Режим разработчика**, нажми **Загрузить распакованное расширение** и выбери папку, где лежит файл `manifest.json`.

**В Яндекс Браузере** загрузка из папки доступна не во всех сборках. После перезапуска браузер может отключить OctoRU. Если перевод пропал, открой `browser://extensions/` и проверь, включено ли расширение. [Подробнее об установке в Яндекс Браузере](docs/INSTALLATION.md#яндекс-браузер)

Для установки и проверки на открытой странице аккаунт GitHub не нужен. [Инструкция с картинкой](docs/INSTALLATION.md) · [Другие браузеры](docs/BROWSER_COMPATIBILITY.md)

## Проверка перевода

Открой [страницу OctoRU на GitHub](https://github.com/poberezkij/OctoRU). Если она уже открыта, обнови вкладку. Надпись **Pull requests** должна стать **Запросы на слияние**. Получилось? Значит, OctoRU работает ✅

Если меню осталось на английском, нажми значок пазла 🧩 рядом с адресной строкой. Выбери **OctoRU**, включи перевод и обнови страницу. [Что делать, если перевод не появился](docs/TROUBLESHOOTING.md)

![Меню GitHub с OctoRU. Вкладка Pull requests называется «Запросы на слияние»](docs/images/github-after.png)

## Звезда

**OctoRU пригодился?**

[<img src="docs/buttons/star.svg" alt="Открыть на GitHub, чтобы поставить звезду">](https://github.com/poberezkij/OctoRU)

Войди в аккаунт GitHub и нажми **Star** или **Звезда** вверху страницы.

## Нужна помощь?

[<img src="docs/buttons/feedback.svg" alt="Отправить отзыв — сообщить об ошибке или предложить перевод на GitHub">](https://github.com/poberezkij/OctoRU/issues/new/choose)
[<img src="docs/buttons/faq.svg" alt="Частые вопросы об OctoRU">](docs/FAQ.md)
[<img src="docs/buttons/update.svg" alt="Как обновить OctoRU — пошаговая инструкция">](docs/INSTALLATION.md#обновление)

### О проекте

В словаре OctoRU v3.1.0 — **4 231 запись**. Русский текст есть в **4 135 записях**. Даты и счётчики также переводятся по отдельным правилам.

OctoRU поддерживает [один независимый разработчик](https://github.com/poberezkij). Спасибо за звёзды и отзывы!

Переводы подбираются по контексту интерфейса и проверяются на страницах GitHub и в браузерных тестах. Расширение применяет встроенный словарь прямо на твоём компьютере. Свои переводы можно добавлять вручную в настройках OctoRU. [Как проверяются переводы](docs/TRANSLATION_STYLE_GUIDE.md)

- [Документация OctoRU](docs/README.md)
- [Приватность](docs/PRIVACY.md)
- [Участие в проекте](CONTRIBUTING.md)
- [История изменений](CHANGELOG.md)
- [Лицензия MIT](LICENSE)
- [Атрибуция](NOTICE.md)
