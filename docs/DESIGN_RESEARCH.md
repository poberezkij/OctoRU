# Дизайн OctoRU и выбор инструментов

Проверка 23 декабря 2026 года. Цель — улучшить управление переводом в Chromium на Windows. Решения собраны в [DESIGN.md](../DESIGN.md) и [локальном навыке](../.agents/skills/apple-hig/SKILL.md). Изменения касаются окна расширения и настроек.

## Как применены источники

| Источник | Решение |
| --- | --- |
| [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/) · [компоновка](https://developer.apple.com/design/human-interface-guidelines/layout) · [цвет](https://developer.apple.com/design/human-interface-guidelines/color) | Один переключатель в начале, затем данные и настройки для опытных пользователей. Повторяем статус словами и положением ручки. |
| [Apple Design Resources](https://developer.apple.com/design/resources/) | Сверили подход к состояниям, типографике и масштабу. Оставили системный шрифт Windows, знак из проекта и собственную SVG-графику. Ресурсы Apple в ZIP не входят. |
| [Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/liquid-glass) · [материалы](https://developer.apple.com/design/human-interface-guidelines/materials) | У управления и данных разные уровни контраста. Прозрачность поверх случайного фона сайта не даёт преимуществ. Взяли непрозрачный акцентный фон. |
| [Microsoft Fluent 2](https://fluent2.microsoft.design/) · [токены](https://fluent2.microsoft.design/design-tokens) · [доступность](https://fluent2.microsoft.design/accessibility) · [клавиатура Windows](https://learn.microsoft.com/en-us/windows/apps/design/input/keyboard-interactions) | Смысловые переменные двух тем, нативные элементы, фокус после ответа, клавиатурный поиск, отмена без потери данных. Проверяем по [WCAG 2.2](https://www.w3.org/TR/WCAG22/). |
| [Awesome Design Systems](https://github.com/alexpate/awesome-design-systems) | Сопоставили системы для веба и Windows. Взяли Fluent как ориентир для ввода, сохранили привычные названия действий GitHub. Библиотеку компонентов не добавляли. |
| [Awesome Design Tools](https://github.com/goabstract/Awesome-Design-Tools) | Из категории доступности выбрали [axe-core](https://github.com/dequelabs/axe-core) как дополнительную проверку в тестовом профиле. Действия пользователя и скриншоты проверяем отдельно. |

## Что нашлось на GitHub

Проверены публичные README, деревья, метаданные GitHub, лицензии и наиболее важные файлы. Сведения о полноте — заявления проектов на указанных срезах. Код сторонних навыков и серверов не запускался. Совместимость по формату не гарантирует работу на конкретной машине. Проверка не заменяет аудит каждой зависимости.

| Проект и актуальность | Полнота, права и риск | Применимость в Codex |
| --- | --- | --- |
| [apple-human-interface-skills](https://github.com/AyushRajSinghParihar/apple-human-interface-skills/tree/223d32eed2d21409fee2cc93b2615ec4f3273b32/skills/apple-hig), 09.11.2026 | [Отчёт авторов](https://github.com/AyushRajSinghParihar/apple-human-interface-skills/blob/223d32eed2d21409fee2cc93b2615ec4f3273b32/coverage/REPORT.md) охватывает 158 статей из 173 страниц. [MIT для собственной части](https://github.com/AyushRajSinghParihar/apple-human-interface-skills/blob/223d32eed2d21409fee2cc93b2615ec4f3273b32/LICENSE), ресурсы Apple исключены. Основной маршрут текстовый, скрипты сопровождения отдельно. | У авторов есть тест загрузки в Codex CLI 0.164.0. Имя apple-hig совпадает с локальным. Установка второй копии создаст неоднозначность. Можно сверяться со ссылками на отдельные статьи. |
| [HIGAgentSkills](https://github.com/justinwetch/HIGAgentSkills/tree/2206ff935b), снимок 12.09.2026 | 157 справочных тем. [MIT на оригинальные материалы с оговоркой](https://github.com/justinwetch/HIGAgentSkills/blob/2206ff935b4affa9ad249a5399a3e8e29f5f6edd/NOTICE). Дополнительные сценарии с Python, файлами запроса и агентами требуют отдельной проверки. | Структурированная база Markdown и SKILL.md. Акцент на продуктах Apple, команды других клиентов не переносили. Дублирует имя локального навыка. |
| [hig-mcp](https://github.com/aka-kika/hig-mcp/tree/8d69c6e9f1), 31.10.2026, 0.3.0 | MIT, шесть JSON-категорий и четыре инструмента. [Сервер](https://github.com/aka-kika/hig-mcp/blob/8d69c6e9f1c598a19e87faffa77a199b41c8cecb/src/hig_mcp/server.py) пишет время, клиента и название инструмента локально. Получение текста обращается к sosumi.ai. JSON не охватывает всю HIG. | Python ≥3.10, SDK MCP 2.x, stdio совместим с [Codex MCP](https://developers.openai.com/codex/mcp/). Реальное соединение не проверялось. Для OctoRU лишняя зависимость и внешний посредник. |
| [apple-dev-mcp](https://github.com/tmaasen/apple-dev-mcp), архив, последнее обновление 01.08.2025 | Более 113 разделов по оценке авторов. MIT для проекта. Устаревший набор и исполняемые npm-зависимости требуют повторной проверки. | Не выбран из-за архивации. |
| [human-interface-markdown](https://github.com/johnzfitch/human-interface-markdown), обновление 27.03.2026 | Исторические 35 документов за 1980–2014 годы. В корне нет явной лицензии. Новые материалы отсутствуют. | Читаемый Markdown, историческая справка. Тексты не включали. |

## Связь с четырьмя навыками

[Порядок работы](../.agents/skills/apple-hig/references/workflow.md) передаёт между этапами ограничения, сценарии, скриншоты и замечания. В текущей сессии внешние навыки отсутствовали. Реализованы локальные проверки и условный вызов по имени при наличии в Codex. Глобальные настройки, каталог плагинов и MCP не менялись.

| Совместимый проект | Проверенная точка входа и ограничения |
| --- | --- |
| [UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill/tree/da1055ec70) | MIT, заявлен Codex. Для выбора паттернов и состояний. Установщик и Python-поиск не нужны для готовых токенов. |
| [Impeccable](https://github.com/pbakaus/impeccable/tree/e5dff61ece40654c2c8e7eb0b8149eab3c3b25f7/.agents/skills/impeccable) | Apache-2.0, есть SKILL.md для Codex. Применим анализ иерархии. Не позволять автоматической инициализации заменять правила проекта. |
| [Design Director](https://github.com/bbmw96/design-director/tree/d56e44dd/skills/design-director) | MIT, формат SKILL.md, дополнительно Python. Из нескольких одноимённых репозиториев для совместимости выбран вариант, ориентированный на продуктовый интерфейс. Генераторы не запускались. |
| [UX Quality Check](https://github.com/ktmud/ux-quality-check-skill/tree/dd29204a497e02c46574d4feb592c3e65ce0472f/skills/ux-quality-check) | MIT, есть манифест Codex и сценарий измерения DOM. Анализировать только тестовые данные в изолированном профиле. |

[Codex](https://developers.openai.com/codex/skills/) обнаруживает проектные навыки в `.agents/skills`. Для этого проекта служит короткое условие в AGENTS.md. Полные правила читаются при работе над UI. Ручной вызов — `$apple-hig`. Выбор модели по умолчанию не является жёстким фильтром. Для изменения словаря, фоновых сообщений и сборки без UI этого навыка не требуется.
