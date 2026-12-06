# Как другие проекты представляют русификацию

[← К оглавлению](README.md)

Три публичных примера показывают, как объяснить установку, показать результат и принимать полезные отчёты. Сравнение сделано **2 декабря 2026 года** по README, деревьям исходников, инструкциям, медиа, Issues, релизам и лицензиям. Ссылки на исходники закреплены на проверенных коммитах.

## GitHub Desktop Russian Patch

**Что видно сразу.** Снимок результата, совместимая версия GitHub Desktop на Windows и ссылка на готовый ZIP в Releases. Инструкция ведёт от распаковки к запуску и объясняет, как вернуть английский интерфейс. Вопросы о границах перевода и обновлении приложения разнесены по темам. [README и снимок](https://github.com/formulamebel23/github-desktop-russian-patch/blob/84906084fd028d2ed67ade943028e83ab041b04e/README.md)

**Как устроена проверка.** В `src/` находятся словарь и инструменты подготовки патча, в корне — сценарии установки и отката. Установщик проверяет версию и контрольные суммы, затем сохраняет резервную копию. В отчёте указано окружение и результаты установки и отката. В выпуске v1.3.0 перечислены версия приложения, шаги и SHA‑256 архива. [Дерево и лицензия MIT](https://github.com/formulamebel23/github-desktop-russian-patch/tree/84906084fd028d2ed67ade943028e83ab041b04e) · [Отчёт о проверке](https://github.com/formulamebel23/github-desktop-russian-patch/blob/84906084fd028d2ed67ade943028e83ab041b04e/docs/VERIFICATION.md) · [Выпуск v1.3.0](https://github.com/formulamebel23/github-desktop-russian-patch/releases/tag/v1.3.0)

**Как принимают замечания.** Через Issues. Требования описаны в CONTRIBUTING. В проверенном дереве форм Issues нет. [CONTRIBUTING](https://github.com/formulamebel23/github-desktop-russian-patch/blob/84906084fd028d2ed67ade943028e83ab041b04e/CONTRIBUTING.md)

**Для OctoRU.** Держать совместимость, ZIP и установку рядом. Объяснять первую проверку, отключение, резервную копию и обновление в той же папке. Записывать окружение и результат теста для каждого проверенного браузера.

## GitHub Russian Translation

**Что видно сразу.** Это userscript для Tampermonkey. Установка разбита на настройку менеджера скриптов, загрузку и первый запуск. Отдельно показаны настройка словаря, области перевода и исключения. В проверенном дереве есть логотип. Парных снимков, видео, отдельного FAQ и форм Issues там нет. [README](https://github.com/smi-falcon/GitHub-Russian-Translation/blob/765e2cae9c8cb371a87fea6a328c49b6094b53c7/Readme.md) · [Дерево и лицензия MIT](https://github.com/smi-falcon/GitHub-Russian-Translation/tree/765e2cae9c8cb371a87fea6a328c49b6094b53c7)

**Как устроена проверка.** Рабочие скрипты и инструменты проверки лежат в разных каталогах. Сканер обходит маршруты, классифицирует строки интерфейса и пользовательского содержимого. Он отличает пробелы в словаре от сбоев применения существующего перевода. [Документация сканера](https://github.com/smi-falcon/GitHub-Russian-Translation/blob/765e2cae9c8cb371a87fea6a328c49b6094b53c7/scanner/README.md)

**Как принимают замечания.** Через Issues и Pull Requests. Раздел GitHub Releases на дату проверки пуст. [Issues](https://github.com/smi-falcon/GitHub-Russian-Translation/issues) · [Releases](https://github.com/smi-falcon/GitHub-Russian-Translation/releases)

**Для OctoRU.** Разделять пропущенный перевод, неверный перевод и технический сбой. Просить точную строку и маршрут страницы. В справке показывать настройки словаря и примеры пользовательского содержимого, которое остаётся в оригинале.

## Game Russificator

**Что видно сразу.** README открывается собственным GIF, галереей сценариев и ссылкой на последний ZIP. В дереве есть видео и изображение «до и после». Оглавление ведёт к сценариям, ограничениям, приватности, обратной связи и разработке. Ответы на частые вопросы находятся в этих разделах. Отдельного FAQ в проверенном дереве нет. [README](https://github.com/sgfsd/game-russificator/blob/31c654408f56778c8c83c8abe4f1a76ee222b1b8/README.md) · [Медиа](https://github.com/sgfsd/game-russificator/tree/31c654408f56778c8c83c8abe4f1a76ee222b1b8/docs/media)

**Где подробности.** Функции разнесены по пакетам Python, документация лежит в `docs/`. Лицензия согласно README — GPL v3 или более поздняя. Выпуск v2.6.0 описывает загрузку, требования и пользу изменений для пользователя. Подробности есть в отдельном файле заметок. [Техническое описание](https://github.com/sgfsd/game-russificator/blob/31c654408f56778c8c83c8abe4f1a76ee222b1b8/docs/HOW-IT-WORKS.md) · [LICENSE](https://github.com/sgfsd/game-russificator/blob/31c654408f56778c8c83c8abe4f1a76ee222b1b8/LICENSE) · [Выпуск v2.6.0](https://github.com/sgfsd/game-russificator/releases/tag/v2.6.0) · [Заметки о выпусках](https://github.com/sgfsd/game-russificator/blob/31c654408f56778c8c83c8abe4f1a76ee222b1b8/docs/RELEASE_NOTES.md)

**Как принимают замечания.** Для воспроизводимой ошибки просят версию, окружение и сценарий. Для общих вопросов есть короткая форма. README объясняет содержимое диагностического отчёта и границы доступа к данным. [Формы Issues](https://github.com/sgfsd/game-russificator/tree/31c654408f56778c8c83c8abe4f1a76ee222b1b8/.github/ISSUE_TEMPLATE)

**Для OctoRU.** Показывать один и тот же экран с выключенным и включённым переводом. Пояснять ограничения и указывать, что приложить к Issue. Начинать заметки к выпуску с пользовательских изменений.

Из этих проектов OctoRU использует общие подходы к представлению, документации и обратной связи.
