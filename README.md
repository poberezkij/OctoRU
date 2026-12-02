# OctoRU — GitHub на русском

Неофициальное браузерное расширение для перевода интерфейса GitHub на русский язык.

[![Последний релиз](https://img.shields.io/github/v/release/poberezkij/OctoRU?label=релиз)](https://github.com/poberezkij/OctoRU/releases/latest)
[![Версия в main](https://img.shields.io/github/package-json/v/poberezkij/OctoRU?label=версия%20main)](https://github.com/poberezkij/OctoRU/blob/main/package.json)
[![Лицензия](https://img.shields.io/github/license/poberezkij/OctoRU?label=лицензия)](LICENSE)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-4147ab)](manifest.json)
[![CI](https://github.com/poberezkij/OctoRU/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/poberezkij/OctoRU/actions/workflows/ci.yml)
[![Звёзды](https://img.shields.io/github/stars/poberezkij/OctoRU?label=звёзды)](https://github.com/poberezkij/OctoRU)
[![Загрузки релизов](https://img.shields.io/github/downloads/poberezkij/OctoRU/total?label=загрузки%20релизов)](https://github.com/poberezkij/OctoRU/releases)
[![Открытые задачи](https://img.shields.io/github/issues/poberezkij/OctoRU?label=открытые%20задачи)](https://github.com/poberezkij/OctoRU/issues)

**[Скачать последний стабильный релиз](https://github.com/poberezkij/OctoRU/releases/latest)** · [Подробная установка](docs/INSTALLATION.md) · [Совместимость](docs/BROWSER_COMPATIBILITY.md) · [Сообщить об ошибке](https://github.com/poberezkij/OctoRU/issues/new/choose)

OctoRU переводит меню, кнопки, подсказки и другие элементы GitHub с помощью словаря, упакованного в расширение. Строгий режим UI-only включён по умолчанию. Он ограничивает перевод контекстами интерфейса, а отдельные правила защищают исходный код, диффы, README и пользовательские комментарии.

## Как выглядит OctoRU

Одна и та же публичная страница GitHub без расширения и с OctoRU V3. Снимки сделаны в отдельных тестовых профилях Chromium.

| До установки | С OctoRU V3 |
| --- | --- |
| ![Репозиторий GitHub с английским меню](docs/images/github-before.png) | ![Тот же репозиторий с переведённым меню](docs/images/github-after.png) |

<details>
<summary>Другие страницы и настройки V3</summary>

| Интерфейс | Снимок |
| --- | --- |
| Задачи GitHub | [Issues](docs/images/github-issues.png) |
| Запросы на слияние | [Pull Requests](docs/images/github-pulls.png) |
| Быстрые настройки | [Popup](docs/images/popup.png) |
| Настройки расширения | [Главная](docs/images/options.png) |
| Встроенный словарь | [Словарь](docs/images/dictionary.png) |
| Пример аналитики | [Покрытие на тестовых данных](docs/images/coverage.png) |

</details>

## Почему OctoRU?

- **На русском, там где это полезно.** Переводятся элементы навигации, формы, статусы и подсказки. Названия репозиториев, код и тексты пользователей сохраняются на языке оригинала.
- **Локальный словарь.** Для перевода не нужен внешний сервис. Свои варианты можно добавить в настройках и перенести вместе с резервной копией.
- **Обратная связь по конкретной строке.** Сбор пропусков включается в настройках. Для отдельной UI-строки можно открыть черновик задачи на GitHub. [Приватность и данные](docs/PRIVACY.md)

## Поддерживаемые браузеры

OctoRU предназначен для **настольных Chromium-браузеров с Manifest V3**. Статусы ниже относятся к V3. Порядок установки и границы проверки описаны в матрице. [Полная матрица совместимости](docs/BROWSER_COMPATIBILITY.md)

| Браузер | Статус | Страница расширений |
| --- | --- | --- |
| Chromium | Браузерные сценарии с V3 прошли | `chrome://extensions/` |
| Google Chrome | Проверено в Chrome for Testing на Windows. Обычная стабильная сборка ожидает отдельной проверки | `chrome://extensions/` |
| Microsoft Edge | Проверено на Windows | `edge://extensions/` |
| Яндекс Браузер | Совместимость OctoRU пока не подтверждена | `browser://extensions/` |
| Brave | Совместимость ожидается | `brave://extensions/` |
| Opera и Opera GX | Совместимость ожидается. Проверяются отдельно | `opera://extensions/` |
| Vivaldi | Совместимость ожидается | `vivaldi://extensions/` |
| Другие Chromium-браузеры | Зависит от поддержки ручной установки и API расширений | Страница расширений конкретного браузера |
| Firefox и Safari | Нужны отдельная адаптация и проверка | — |

## Быстрая установка

1. Откройте [последний стабильный релиз](https://github.com/poberezkij/OctoRU/releases/latest). В разделе **Assets** скачайте **OctoRU-v….zip**.
2. Распакуйте ZIP в отдельную папку. Браузер будет читать файлы из неё, поэтому храните папку после установки.
3. На странице расширений включите режим разработчика и нажмите **Загрузить распакованное расширение**. Выберите папку, где непосредственно лежит `manifest.json`.
4. Откройте или обновите вкладку GitHub. Проверьте перевод меню. Чтобы открыть настройки одним нажатием, закрепите OctoRU через меню расширений.

[Подробная инструкция по установке](docs/INSTALLATION.md) · [Решение проблем](docs/TROUBLESHOOTING.md) · [История изменений](CHANGELOG.md)

## Частые вопросы

**Это официальный продукт GitHub?** Нет. OctoRU поддерживает независимый разработчик.

**Нужен аккаунт, Git или Node.js?** Для установки из ZIP и перевода публичных страниц ничего из этого не требуется. Аккаунт GitHub нужен для входа, если вы хотите опубликовать задачу или PR. Git и Node.js используются при разработке расширения.

**Переведёт ли OctoRU README или код?** Эти области защищены. OctoRU ориентирован на кнопки, меню и другие элементы интерфейса GitHub.

**Почему некоторые кнопки остались на английском?** GitHub меняет интерфейс, а новые строки пополняют словарь вручную. Можно предложить конкретную строку и указать страницу, где она видна. [Шаблоны задач GitHub](https://github.com/poberezkij/OctoRU/issues/new/choose)

**Что отправляется в интернет?** Перевод и сбор работают локально. По кнопке сообщения о пропуске OctoRU открывает черновик на GitHub с выбранной UI-строкой и контекстом страницы. [Подробности о данных](docs/PRIVACY.md)

[Полный FAQ](docs/FAQ.md) объясняет совместимость Edge и Brave, обновление, удаление и отправку предложений.

## Проект создаётся одним человеком

OctoRU разрабатывает и поддерживает один независимый автор, [poberezkij](https://github.com/poberezkij). Если расширение вам пригодилось, звезда показывает, что разработка нужна. Особенно помогают отзывы, сообщения о непереведённых кнопках и короткие отчёты о работе в вашем браузере.

[Поставить звезду](https://github.com/poberezkij/OctoRU) · [Предложить улучшение или сообщить о баге](https://github.com/poberezkij/OctoRU/issues/new/choose) · [Как помочь проекту](CONTRIBUTING.md)

## Разработка и лицензия

Исходный код открыт под лицензией MIT. Изначальная база — GitHub Ru Extension. Авторство и сведения о лицензии сохранены в репозитории. [Лицензия](LICENSE) · [Атрибуция](NOTICE.md) · [Исходный проект](https://github.com/alekseysafronov/GitHub-Ru-Extension)

[Инструкции разработчика](docs/DEVELOPMENT.md) · [Архитектура](docs/ARCHITECTURE.md) · [История изменений](CHANGELOG.md) · [Политика безопасности](SECURITY.md) · [Изученные проекты](docs/PROJECT_RESEARCH.md)
