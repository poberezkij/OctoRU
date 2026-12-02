# Совместимость браузеров

[← К оглавлению](README.md)

OctoRU нужен **настольный браузер на Chromium с Manifest V3**, который позволяет загружать расширения из папки. Доступность этого способа зависит от сборки, платформы и политик устройства. [Пошаговая установка](INSTALLATION.md)

## Проверено 2 декабря 2026 года

| Браузер | Проверенная сборка на Windows | Страница расширений |
| --- | --- | --- |
| Chrome for Testing | 158.0.8127.18. Стабильную сборку Chrome отдельно не проверяли | `chrome://extensions/` · [Справка Google](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world) |
| Microsoft Edge | 158.0.4370.45 | `edge://extensions/` · [Справка Microsoft](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading) |

Проверка относится к **OctoRU v3.0.0**. Мобильные браузеры, macOS и Linux отдельно не проверяли.

### Где ещё можно попробовать

| Браузер | Как открыть расширения |
| --- | --- |
| Brave | `brave://extensions/`, если доступен режим разработчика. [Справка Brave](https://support.brave.app/hc/en-us/articles/360017909112-How-can-I-add-extensions-to-Brave) · [Пример загрузки из папки](https://github.com/brave/brave-browser/issues/37166) |
| Opera | `opera://extensions/` или `opera:extensions`. [Справка Opera](https://help.opera.com/en/extensions/testing/) |
| Opera GX | Менеджер расширений, если сборка позволяет загружать распакованные расширения. [Управление расширениями Opera](https://help.opera.com/en/latest/customization/#extensions) |
| Vivaldi | `vivaldi://extensions/`. [Справка Vivaldi](https://help.vivaldi.com/desktop/appearance-customization/extensions/) |

Совместимость этих браузеров ожидается. Для них и других Chromium-браузеров результат подтверждает запуск OctoRU в конкретной сборке с нужными API Manifest V3.

**Яндекс Браузер.** Автоматическая загрузка в Windows-версии **26.11.1.1152** не запустила фоновый модуль OctoRU. Результат установки из папки через `browser://extensions/` зависит от сборки и проверок браузера. [Расширения Яндекс Браузера](https://browser.yandex.ru/help/ru/personalization/extension) · [Проверка расширений](https://browser.yandex.ru/help/ru/security/check-extensions)

## Что проверяли

В Chrome for Testing и Edge запустили файлы из итоговой тестовой сборки ZIP в отдельных профилях. Тест использовал контролируемую страницу GitHub без входа в аккаунт.

- **Запуск.** Manifest V3 и модульный фоновый service worker.
- **Данные.** Работа `chrome.storage.local` и `chrome.storage.sync` в тестовом профиле, чтение версии словаря и настроек.
- **Обмен сообщениями.** Связь интерфейса с фоновым модулем через `chrome.runtime`.
- **Перевод.** Content script переводил кнопку и её атрибут. Динамически добавленная кнопка переводилась через `MutationObserver`. Исходная строка в области README сохранялась.
- **Управление.** Открывались всплывающее окно и настройки. Переключатель менял состояние расширения и восстанавливал исходную надпись.

За рамками сценария остались ручной выбор папки, значок в панели браузера, синхронизация между устройствами и установка из магазинов.

## Firefox и Safari

- **Firefox** требует адаптации фонового запуска или отдельного манифеста. Пакет OctoRU использует `background.service_worker`, а Firefox запускает фоновые страницы или скрипты. [Фоновые скрипты Firefox](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/manifest.json/background) · [Модель фоновых скриптов Firefox](https://developer.mozilla.org/en-US/docs/Mozilla/Add-ons/WebExtensions/Background_scripts)
- **Safari** требует отдельной упаковки. Apple задаёт собственный процесс установки и проверки Web Extensions. [Упаковка расширения Safari](https://developer.apple.com/documentation/safariservices/packaging-a-web-extension-for-safari) · [Тестирование расширений в Safari](https://developer.apple.com/documentation/safariservices/running-your-safari-web-extension)

Для обоих браузеров потребуются отдельные проверки перевода, обмена сообщениями и хранилища.

Уже пробовали OctoRU в другой сборке? Укажите версию браузера, ОС и способ установки. [Формы обратной связи](https://github.com/poberezkij/OctoRU/issues/new/choose)
