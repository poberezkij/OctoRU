# OctoRU · GitHub на русском

<img src="icon128.png" alt="" width="64" align="right">

Браузерное расширение для русификации GitHub. Переводит меню, кнопки и подсказки, сохраняя код, README и комментарии в оригинале.

**[↓ Скачать OctoRU](https://github.com/poberezkij/OctoRU/releases/latest)**　·　[Установить](#установка)　·　[Проверить браузер](#совместимость)　·　[Получить помощь](#помощь)

[![Релиз](https://img.shields.io/github/v/release/poberezkij/OctoRU?label=release)](https://github.com/poberezkij/OctoRU/releases/latest)
[![CI](https://github.com/poberezkij/OctoRU/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/poberezkij/OctoRU/actions/workflows/ci.yml)
[![Лицензия MIT](https://img.shields.io/github/license/poberezkij/OctoRU)](LICENSE)

## Установка

1. В [последнем стабильном релизе](https://github.com/poberezkij/OctoRU/releases/latest) откройте **Assets** и скачайте архив **OctoRU-v…zip**.
2. Распакуйте архив в постоянную папку. Браузер будет читать файлы из неё.
3. Откройте страницу расширений. Для Chrome это `chrome://extensions/`, для Edge — `edge://extensions/`.
4. Включите **Режим разработчика**, нажмите **Загрузить распакованное расширение** и выберите папку с файлом `manifest.json`.
5. Откройте GitHub или обновите вкладку. В меню расширений можно закрепить значок OctoRU.

Для установки достаточно браузера и ZIP. Git, Node.js и аккаунт GitHub понадобятся только для разработки или действий в самом GitHub. [Пошаговые инструкции со снимком](docs/INSTALLATION.md) · [Как обновить OctoRU](docs/MIGRATION_V3.md)

## Совместимость

| Браузер | Статус |
| --- | --- |
| Chrome for Testing и Microsoft Edge | Проверено на Windows |
| Chrome Stable, Brave, Opera, Opera GX, Vivaldi | Совместимость ожидается. Отдельные проверки ещё предстоят |
| Яндекс Браузер | Совместимость пока не подтверждена |
| Firefox и Safari | Требуется отдельная адаптация |

Расширение предназначено для настольных Chromium-браузеров с Manifest V3 и возможностью установки из папки. [Версии и результаты проверок](docs/BROWSER_COMPATIBILITY.md)

## Как выглядит OctoRU

![Навигация репозитория GitHub с переводом на русский](docs/images/github-after.png)

<details>
<summary>Посмотреть исходный интерфейс и другие экраны</summary>

![Та же страница GitHub с английским меню](docs/images/github-before.png)

[Задачи](docs/images/github-issues.png) · [Запросы на слияние](docs/images/github-pulls.png) · [Панель расширения](docs/images/popup.png) · [Настройки](docs/images/options.png) · [Словарь](docs/images/dictionary.png) · [Покрытие на тестовых данных](docs/images/coverage.png)

</details>

## Что переводится

- **Интерфейс GitHub.** Навигация, кнопки, статусы и подсказки. Режим «Только интерфейс» включён по умолчанию.
- **Исходное содержимое сохраняется.** Код, диффы, README, названия репозиториев и тексты пользователей остаются на языке оригинала.
- **Переводы хранятся в браузере.** В настройках можно добавить свои варианты или сохранить резервную копию. [Как OctoRU работает с данными](docs/PRIVACY.md)

## Помощь

**Перевод не появился?** Проверьте, включён ли OctoRU, и обновите вкладку GitHub. [Решения частых проблем](docs/TROUBLESHOOTING.md)

**Часть интерфейса на английском?** GitHub меняет надписи и расположение элементов. Сообщите точный текст и страницу, где его видно. [Сообщить о пропуске или ошибке](https://github.com/poberezkij/OctoRU/issues/new/choose)

**Нужно обновить, удалить или настроить OctoRU?** Пошаговые ответы собраны в справке. [Частые вопросы](docs/FAQ.md)

## О проекте

OctoRU — неофициальный проект, который поддерживает [один независимый автор](https://github.com/poberezkij). Если расширение пригодилось, [поставьте звезду](https://github.com/poberezkij/OctoRU), предложите перевод или поделитесь отзывом. [Как помочь проекту](CONTRIBUTING.md)

[История изменений](CHANGELOG.md) · [Для разработчиков](docs/DEVELOPMENT.md) · [Безопасность](SECURITY.md) · [Лицензия MIT](LICENSE) · [Атрибуция](NOTICE.md)
