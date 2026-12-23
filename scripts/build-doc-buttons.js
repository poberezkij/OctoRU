"use strict";

// Rebuild the static links in the three Markdown guides with node scripts/build-doc-buttons.js.
const fs = require("node:fs");
const path = require("node:path");
const out = path.resolve(__dirname, "../docs/buttons");
fs.mkdirSync(out, { recursive: true });

const download = "M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4";
const star = "M12 2.5 15 9l7 .8-5.2 4.9 1.4 7-6.2-3.5-6.2 3.5 1.4-7L2 9.8 9 9Z";
const buttons = [
  ["download", "Скачать OctoRU", download],
  ["install", "Как установить", "M4 4h16q1 0 1 1v14q0 1-1 1H4q-1 0-1-1V5q0-1 1-1ZM3 9h18m-9 2.5v6m-3-3h6"],
  ["check", "Как проверить", "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7.5 12l3 3 6-6"],
  ["star-guide", "Звезда на GitHub", star],
  ["star", "Открыть на GitHub", star],
  ["feedback", "Отправить отзыв", "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-1-2V6a2 2 0 0 1 2-2ZM7 9h10M7 13h6"],
  ["faq", "Частые вопросы", "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9 9a3 3 0 1 1 4.6 2.5Q12 12.5 12 14m0 3v.1"],
  ["update", "Как обновить", "M21 5v6h-6M3 19v-6h6M21 11a9 9 0 0 0-16-5M3 13a9 9 0 0 0 16 5"],
  ["home", "К началу проекта", "M21 12H3m8-8-8 8 8 8"],
  ["troubleshooting", "Решение проблем", "M14 4a6 6 0 0 0-6 7L3 16a3.5 3.5 0 0 0 5 5l5-5a6 6 0 0 0 7-8l-4 4-4-4 4-4Z"],
  ["browser", "Браузеры", "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM2 12h20M12 2q-8 10 0 20 8-10 0-20Z"],
  ["migration", "Переход на V3", "M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"],
  ["privacy", "Защита данных", "M12 2 4 5v6q0 7 8 11 8-4 8-11V5ZM8.5 12l2.5 2.5 5-5"],
  ["development", "Разработка и тесты", "m7 6-5 6 5 6m10-12 5 6-5 6M14 3l-4 18"],
  ["dictionary-guide", "Правила словаря", "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1ZM12 6v14"],
  ["architecture", "Архитектура", "M12 2 2 7l10 5 10-5ZM2 12l10 5 10-5M2 17l10 5 10-5"],
  ["report", "Отчёт о V3", "M4 3v17h17M9 15v-4m5 4V5m5 10V8"],
  ["research", "Обзор проектов", "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6"],
  ["contribute", "Как помочь", "M12 21 3.5 12A5.6 5.6 0 0 1 12 5a5.6 5.6 0 0 1 8.5 7Z"]
];

for (const [id, label, icon] of buttons) {
  const width = 200;
  const primary = id === "download";
  const light = primary ? ["#4947c7", "#4947c7", "#fff", "#fff"] : ["#fcfcfd", "#818394", "#20212b", "#4947c7"];
  const dark = primary ? ["#b0afff", "#b0afff", "#1c1c50", "#1c1c50"] : ["#222328", "#777989", "#f4f4f8", "#b0afff"];
  const theme = ([fill, edge, text, glyph]) =>
    `rect{fill:${fill};stroke:${edge}}text{fill:${text}}path{stroke:${glyph}}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="50" viewBox="0 0 ${width} 50">
  <title>${label}${primary ? " (ZIP)" : ""}</title>
  <style>
    ${theme(light)}
    @media (prefers-color-scheme: dark){${theme(dark)}}
    @media (forced-colors: active){${theme(["Canvas", "LinkText", "LinkText", "LinkText"])}}
  </style>
  <rect x=".5" y="3.5" width="${width - 1}" height="43" rx="8"/>
  <path d="${icon}" transform="translate(14 15) scale(.833333)" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <g font-family="Segoe UI, Arial, sans-serif" font-weight="600">
    <text x="42" y="30" font-size="15"${primary ? ' textLength="109" lengthAdjust="spacingAndGlyphs"' : ""}>${label}</text>${primary ? `
    <path d="M160 17v16" opacity=".55"/>
    <text x="169" y="29.5" font-size="12">ZIP</text>` : ""}
  </g>
</svg>
`;
  fs.writeFileSync(path.join(out, `${id}.svg`), svg);
}
