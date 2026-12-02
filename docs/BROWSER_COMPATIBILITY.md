# Совместимость браузеров

OctoRU разработан для настольных Chromium-браузеров с поддержкой расширений Manifest V3. Для запуска требуется возможность загрузить расширение из папки. Такой способ установки может зависеть от версии браузера, платформы и политик устройства. [Установка OctoRU](INSTALLATION.md)

## Проверено 2 декабря 2026 года

| Браузер | Статус OctoRU v3.0.0 | Установка из ZIP |
| --- | --- | --- |
| Google Chrome | Проверено в Google Chrome for Testing **158.0.8127.18**, Windows. Отдельная проверка обычной стабильной сборки не проводилась | Из папки через `chrome://extensions/`. [Инструкция Google](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world) |
| Microsoft Edge | Проверено в Microsoft Edge **158.0.4370.45**, Windows | Из папки через `edge://extensions/`. [Инструкция Microsoft](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading) |
| Brave | Совместимость ожидается, OctoRU не проверен в этом браузере | Из папки через `brave://extensions/`, если доступен режим разработчика. [Справка Brave](https://support.brave.app/hc/en-us/articles/360017909112-How-can-I-add-extensions-to-Brave) · [Пример загрузки из папки](https://github.com/brave/brave-browser/issues/37166) |
| Opera | Совместимость ожидается, OctoRU не проверен в этом браузере | Из папки через `opera://extensions/` или `opera:extensions`. [Инструкция Opera](https://help.opera.com/en/extensions/testing/) |
| Opera GX | Совместимость ожидается, OctoRU не проверен в этом браузере | В менеджере расширений, если в вашей версии доступна загрузка из папки. [Управление расширениями Opera](https://help.opera.com/en/latest/customization/#extensions) |
| Vivaldi | Совместимость ожидается, OctoRU не проверен в этом браузере | Из папки через `vivaldi://extensions/`. [Инструкция Vivaldi](https://help.vivaldi.com/desktop/appearance-customization/extensions/) |
| Яндекс Браузер | Совместимость не подтверждена. Тест с автоматической загрузкой расширения в Windows-версии **26.11.1.1152** не запустил фоновый модуль OctoRU | `browser://extensions/`. Локальная установка зависит от сборки и проверок браузера. [Расширения Яндекс Браузера](https://browser.yandex.ru/help/ru/personalization/extension) · [Отключение непроверенных расширений](https://browser.yandex.ru/help/ru/security/check-extensions) |
| Другие Chromium-браузеры | Совместимость возможна, требуется проверка конкретной сборки | Из папки, если браузер поддерживает установку и необходимые API Manifest V3 |
| Firefox | Текущий ZIP требует адаптации | У Firefox другая модель фоновых скриптов расширения. [MDN о фоновых скриптах](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/background) |
| Safari | Текущий ZIP требует адаптации и отдельной упаковки | Apple предоставляет собственный процесс тестирования и распространения Web Extensions. [Упаковка расширения Safari](https://developer.apple.com/documentation/safariservices/packaging-a-web-extension-for-safari) |

Для браузеров с ожидаемой совместимостью наличие Chromium и режима разработчика означает, что установку можно попробовать. Работу конкретной версии OctoRU подтверждает запуск на этой версии браузера. Проверки ниже выполнялись на Windows. Мобильные браузеры, macOS и Linux отдельно не проверялись.

## Что проверяли

В двух прошедших проверку браузерах файлы извлекались из итоговой тестовой сборки ZIP OctoRU v3.0.0 и запускались в отдельных профилях. Страница GitHub в тесте использовала контролируемый HTML без входа в аккаунт.

- Запуск Manifest V3 и модульного фонового service worker.
- Работа `chrome.storage.local` и `chrome.storage.sync` в тестовом профиле, чтение версии словаря и настроек.
- Обмен сообщениями через `chrome.runtime` между интерфейсом и фоновым модулем.
- Перевод кнопки и её атрибута content script, а также перевод динамически добавленной кнопки через `MutationObserver`.
- Сохранение исходной строки в области README.
- Загрузка всплывающего окна и страницы настроек как страниц расширения. Переключатель изменял состояние расширения и восстанавливал исходную надпись на странице.

Сценарий проверяет запуск распакованного расширения и основные функции. Ручной выбор папки, значок на панели браузера, поведение при синхронизации между устройствами и установка из магазинов в этот сценарий не входят.

## Firefox и Safari

В Chromium-пакете фоновый модуль объявлен через `background.service_worker`. Firefox использует фоновую страницу или скрипты и требует отдельного манифеста либо адаптации фонового запуска. Safari поддерживает Web Extensions, но у него собственный процесс упаковки, установки и проверки API. Для каждого браузера нужна отдельная проверка перевода, обмена сообщениями и хранилища. [Модель фоновых скриптов Firefox](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Background_scripts) · [Тестирование расширений в Safari](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension)

Если OctoRU работает или выдаёт ошибку в другой сборке, укажите её версию, ОС и способ установки. [Формы обратной связи](https://github.com/poberezkij/OctoRU/issues/new/choose)
