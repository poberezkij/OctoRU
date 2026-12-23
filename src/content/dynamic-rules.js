(function () {
  "use strict";

  function ruPlural(n, one, few, many) {
    const nn = Math.abs(n) % 100;
    const n1 = nn % 10;
    if (nn > 10 && nn < 20) return many;
    if (n1 > 1 && n1 < 5) return few;
    if (n1 === 1) return one;
    return many;
  }

  function countWord(raw, one, few, many) {
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?[km]?$/i.test(raw)) return null;
    // A compact count is approximate. Its suffix stays visible, followed by the genitive plural.
    if (/[km]$/i.test(raw)) return many;
    const exact = raw.replace(/,/g, "");
    if (exact.includes(".")) return few;
    // Inflection only needs the last two integer digits, even for counts beyond Number.MAX_SAFE_INTEGER.
    return ruPlural(Number(exact.slice(-2)), one, few, many);
  }

  const CONTRIBUTIONS = ["вклад", "вклада", "вкладов"];
  const STARS = ["звезда", "звезды", "звёзд"];
  const WATCHERS = ["наблюдатель", "наблюдателя", "наблюдателей"];
  const REPOSITORIES = ["репозиторий", "репозитория", "репозиториев"];
  const CHARACTERS = ["символ", "символа", "символов"];
  const ACCOUNTS = ["аккаунт", "аккаунта", "аккаунтов"];
  const COUNT_LABELS = [
    [/^authors?$/i, ["автор", "автора", "авторов"]],
    [/^comments?$/i, ["комментарий", "комментария", "комментариев"]],
    [/^files?$/i, ["файл", "файла", "файлов"]],
    [/^clones?$/i, ["клонирование", "клонирования", "клонирований"]],
    [/^views?$/i, ["просмотр", "просмотра", "просмотров"]],
    [/^unique visitors?$/i, ["уникальный посетитель", "уникальных посетителя", "уникальных посетителей"]],
    [/^unique cloners?$/i, ["пользователь", "пользователя", "пользователей"]],
    [/^(?:person|people)$/i, ["участник", "участника", "участников"]],
    [/^additions?$/i, ["добавленная строка", "добавленные строки", "добавленных строк"]],
    [/^deletions?$/i, ["удалённая строка", "удалённые строки", "удалённых строк"]],
    [/^releases? published(?: by)?$/i, ["опубликованный релиз", "опубликованных релиза", "опубликованных релизов"]],
    [/^pull requests? merged(?: by)?$/i, ["объединённый запрос на слияние", "объединённых запроса на слияние", "объединённых запросов на слияние"]],
    [/^pull requests? opened(?: by)?$/i, ["открытый запрос на слияние", "открытых запроса на слияние", "открытых запросов на слияние"]],
    [/^issues? closed(?: by)?$/i, ["закрытая задача", "закрытые задачи", "закрытых задач"]],
    [/^issues? opened(?: by)?$/i, ["открытая задача", "открытые задачи", "открытых задач"]],
    [/^stargazers?$/i, STARS],
    [/^suggestions?$/i, ["предложение", "предложения", "предложений"]],
    [/^followers?$/i, ["подписчик", "подписчика", "подписчиков"]],
    [/^following$/i, ["подписка", "подписки", "подписок"]],
    [/^results?$/i, ["результат", "результата", "результатов"]],
    [/^repositor(?:y|ies)$/i, REPOSITORIES, ["репозиторий", "репозиториев"]],
    [/^commits?$/i, ["коммит", "коммита", "коммитов"], ["коммит", "коммитов"]],
    [/^branch(?:es)?$/i, ["ветка", "ветки", "веток"], ["ветка", "веток"]],
    [/^tags?$/i, ["тег", "тега", "тегов"], ["тег", "тегов"]],
    [/^stars?$/i, STARS, ["звёзд"]],
    [/^forks?$/i, ["форк", "форка", "форков"], ["форков"]],
    [/^watch(?:ers?|ing)$/i, WATCHERS, ["наблюдателей", "отслеживаний", "отслеживают"]],
    [/^issues?$/i, ["задача", "задачи", "задач"], ["issues", "задач"]],
    [/^pull requests?$/i, ["запрос на слияние", "запроса на слияние", "запросов на слияние"],
      ["пул-реквестов", "запросов на слияние"]],
    [/^contributors?$/i, ["участник", "участника", "участников"], []],
    [/^collaborators?$/i, ["соавтор", "соавтора", "соавторов"], ["соавторов"]],
    [/^labels?$/i, ["метка", "метки", "меток"], ["меток"]],
    [/^branch protection rules?$/i, ["правило защиты веток", "правила защиты веток", "правил защиты веток"],
      ["правил защиты веток"]],
    [/^starred repositor(?:y|ies)$/i, REPOSITORIES.map((form) => form + " в избранном"), ["репозиториев в избранном"]],
    [/^starred topics?$/i, ["тема в избранном", "темы в избранном", "тем в избранном"], ["тем в избранном"]]
  ];

  function formatCount(raw, forms) {
    const noun = countWord(raw, ...forms);
    return noun ? raw + " " + noun : null;
  }

  function monthToRuGenitive(monthRaw) {
    const m = String(monthRaw || "").toLowerCase();
    const map = {
      jan: "января",
      january: "января",
      feb: "февраля",
      february: "февраля",
      mar: "марта",
      march: "марта",
      apr: "апреля",
      april: "апреля",
      may: "мая",
      jun: "июня",
      june: "июня",
      jul: "июля",
      july: "июля",
      aug: "августа",
      august: "августа",
      sep: "сентября",
      sept: "сентября",
      september: "сентября",
      oct: "октября",
      october: "октября",
      nov: "ноября",
      november: "ноября",
      dec: "декабря",
      december: "декабря"
    };
    return map[m] || null;
  }

  function translateMonthToken(monthRaw, translations, translationsCI) {
    const genitive = monthToRuGenitive(monthRaw);
    if (!genitive) return null;
    const nominatives = {
      января: "январь", февраля: "февраль", марта: "март", апреля: "апрель", мая: "май", июня: "июнь",
      июля: "июль", августа: "август", сентября: "сентябрь", октября: "октябрь", ноября: "ноябрь", декабря: "декабрь"
    };
    return translations?.get(monthRaw) || translationsCI?.get(monthRaw.toLowerCase()) || nominatives[genitive];
  }

  function ghruApplyDynamicRules(key, ctx) {
    const norm = ctx && typeof ctx.norm === "function" ? ctx.norm : String;
    const { translations, translationsCI, getCountTemplate } = ctx || {};

    const t = norm(key);
    if (!t) return null;

    let m;

    m = t.match(/^Filter contains (\d+) issues?$/i);
    if (m) return "Ошибки в фильтре (" + m[1] + ")";

    m = t.match(/^All (\d+) file types? selected$/i);
    if (m) return "Выбраны все типы файлов (" + m[1] + ")";

    m = t.match(/^(\d+) changes?: (\d+) additions? & (\d+) deletions?$/i);
    if (m) {
      const changes = formatCount(m[1], ["изменение", "изменения", "изменений"]);
      return changes + ", добавлено строк: " + m[2] + ", удалено строк: " + m[3];
    }

    m = t.match(/^Weekly from (\d.+) to (\d.+)$/i);
    if (m) return `По неделям с ${m[1]} по ${m[2]}`;

    m = t.match(/^Welcome to the ([A-Za-z0-9_.-]+) wiki(!?)$/i);
    if (m) return `Добро пожаловать в вики ${m[1]}${m[2]}`;

    m = t.match(/^(· )?Opened by ([A-Za-z0-9][A-Za-z0-9-]{0,38}(?:\[bot\])?)( · Updated)?$/i);
    if (m) return `${m[1] || ""}Открыто пользователем ${m[2]}${m[3] ? " · Обновлено" : ""}`;

    m = t.match(/^\[dashboard\] published (\d[\d,]*) releases?$/i);
    if (m) {
      const count = formatCount(m[1], ["релиз", "релиза", "релизов"]);
      if (count) return `опубликовано ${count}`;
    }

    m = t.match(/^\[release_asset\] ((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?) (bytes?|[KMGT]B)$/i);
    if (m) {
      const [, amount, unit] = m;
      const sizes = { KB: "КБ", MB: "МБ", GB: "ГБ", TB: "ТБ" };
      const label = sizes[unit.toUpperCase()] || countWord(amount, "байт", "байта", "байт");
      return amount.replace(/,/g, "\u00a0").replace(".", ",") + " " + label;
    }

    m = t.match(/^Here (?:are|is)\s+(\d+(?:,\d{3})*)\s+public repositor(?:y|ies) matching this topic$/i);
    if (m) return "Публичные репозитории по этой теме: " + m[1];

    m = t.match(/^(\d[0-9.,]*[km]?)\s+(stars?|forks?|issues?|pull requests?)\s+in\s+([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)$/i);
    if (m) {
      const label = COUNT_LABELS.find(([pattern]) => pattern.test(m[2]));
      const translated = label && formatCount(m[1], label[1]);
      if (translated) return translated + " в " + m[3];
    }

    m = t.match(/^Pin ([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+) to your profile$/i);
    if (m) return "Закрепить " + m[1] + " в профиле";

    m = t.match(/^Unpin ([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+) from your profile$/i);
    if (m) return "Открепить " + m[1] + " от профиля";

    m = t.match(/^(Star|Unstar) ([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)$/i);
    if (m) return (m[1].toLowerCase() === "star" ? "Поставить звезду репозиторию " : "Убрать звезду у ") + m[2];

    m = t.match(/^You own ([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+) and are not a member of any organizations$/i);
    if (m) return "Вы владеете " + m[1] + " и не состоите ни в одной организации";

    m = t.match(/^(\d+)\s*\/\s*(\d+)\s+complete$/i);
    if (m) return `Выполнено ${m[1]} из ${m[2]}`;

    m = t.match(/^Read\s*[\u00b7\u2022]\s*Est\.\s*(\d+)m$/i);
    if (m) return "Читать · примерно " + formatCount(m[1], ["минута", "минуты", "минут"]);

    m = t.match(/^([A-Za-z0-9_.-]{2,})\s+had no activity during this period\.?$/i);
    if (m) return m[1] + ": за этот период не было активности";

    m = t.match(/^Created (\d[\d,]*) commits? in (\d[\d,]*) repositor(?:y|ies)$/i);
    if (m) {
      const commits = formatCount(m[1], ["коммит", "коммита", "коммитов"]);
      const repositories = formatCount(m[2], ["репозитории", "репозиториях", "репозиториях"]);
      if (commits && repositories) return `${commits.endsWith(" коммит") ? "Создан" : "Создано"} ${commits} в ${repositories}`;
    }

    m = t.match(/^Opened (\d[\d,]*) other pull requests? in (\d[\d,]*) repositor(?:y|ies)$/i);
    if (m) {
      const requests = formatCount(m[1], ["другой запрос на слияние", "других запроса на слияние", "других запросов на слияние"]);
      const repositories = formatCount(m[2], ["репозитории", "репозиториях", "репозиториях"]);
      if (requests && repositories) return `${requests.endsWith(" другой запрос на слияние") ? "Открыт" : "Открыто"} ${requests} в ${repositories}`;
    }

    m = t.match(/^([A-Za-z0-9_.-]{2,})\s+has no activity yet for this period\.?$/i);
    if (m) return m[1] + ": пока нет активности за этот период";


    m = t.match(/^([A-Za-z0-9_.-]{2,})\s+doesn't have any public repositories yet\.?$/i);
    if (m) return m[1] + ": пока нет публичных репозиториев";
    m = t.match(/^([A-Za-z0-9_.-]{2,})\s*[\u00B7\u2022]$/);
    if (m) return m[1] + " ·";

    m = t.match(/^No contributions on\s+([A-Za-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?$/i);
    if (m) {
      const monthRu = monthToRuGenitive(m[1]);
      if (monthRu) return "Нет вкладов " + m[2] + " " + monthRu;
    }

    m = t.match(/^(\d[\d.,]*[kKmM]?)\s+contributions?\s+on\s+([A-Za-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?$/i);
    if (m) {
      const monthRu = monthToRuGenitive(m[2]);
      const count = formatCount(m[1], CONTRIBUTIONS);
      if (monthRu && count) return count + " " + m[3] + " " + monthRu;
    }

    m = t.match(/^Yowza,\s+that's a big file\.\s+Try again with a file smaller than\s+(\d+)\s*MB$/i);
    if (m) return "Файл слишком большой. Выберите файл размером меньше " + m[1] + " МБ";

    m = t.match(/^(\d+)\s*GB of Codespaces storage per developer$/i);
    if (m) return m[1] + " ГБ хранилища Codespaces на разработчика";

    m = t.match(/^(\d+)\s*MB of Packages storage$/i);
    if (m) return m[1] + " МБ хранилища Packages";

    m = t.match(/^Images should be at least\s+(\d[\d.,]*)\s*[×x]\s*(\d[\d.,]*)px\s+\((\d[\d.,]*)\s*[×x]\s*(\d[\d.,]*)px for best display\)$/i);
    if (m) {
      return `Минимальный размер изображения — ${m[1]}×${m[2]}px (рекомендуемый — ${m[3]}×${m[4]}px)`;
    }

    m = t.match(/^Please upload a picture smaller than\s+(\d[\d.,]*)\s*[×x]\s*(\d[\d.,]*)$/i);
    if (m) return "Загрузите изображение размером меньше " + m[1] + "×" + m[2];

    m = t.match(/^Link to social profile\s+(\d+)$/i);
    if (m) return "Ссылка на профиль в соцсети " + m[1];

    m = t.match(/^(\d[\d.,]*[kKmM]?)\s+contributions? in the last year$/i);
    if (m) {
      const count = formatCount(m[1], CONTRIBUTIONS);
      if (count) return count + " за последний год";
    }

    m = t.match(/^\u00a9\s*(\d{4})\s+GitHub,\s+Inc$/i);
    if (m) return "\u00a9 " + m[1] + " GitHub, Inc";

    m = t.match(/^([A-Za-z]{3,9})\.?\s+(\d{4})$/i);
    if (m) {
      const monthRu = translateMonthToken(m[1], translations, translationsCI);
      if (monthRu) return monthRu + " " + m[2];
    }

    m = t.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2})\s*[-\u2013\u2014]\s*(?:([A-Za-z]{3,9})\.?\s+)?(\d{1,2}),\s*(\d{4})$/i);
    if (m) {
      const from = monthToRuGenitive(m[1]);
      const to = monthToRuGenitive(m[3] || m[1]);
      if (from && to) {
        return from === to
          ? `${m[2]}–${m[4]} ${to} ${m[5]}`
          : `${m[2]} ${from} — ${m[4]} ${to} ${m[5]}`;
      }
    }

    m = t.match(/^Contribution activity in\s+(\d{4})$/i);
    if (m) return "Активность за " + m[1] + " год";

    m = t.match(/^(?:(Commits on)\s+|on\s+)?([A-Za-z]{3,9})\.?\s+(0?[1-9]|[12]\d|3[01])(?:,\s*(\d{4}))?$/i);
    if (m) {
      const month = monthToRuGenitive(m[2]);
      if (month) return (m[1] ? "Коммиты за " : "") + Number(m[3]) + " " + month + (m[4] ? " " + m[4] : "");
    }

    m = t.match(/^To continue protecting tags, please migrate to a tag ruleset by ([A-Za-z]{3,9}) (0?[1-9]|[12]\d|3[01])(?:st|nd|rd|th)?$/i);
    if (m) {
      const month = monthToRuGenitive(m[1]);
      if (month) return `Чтобы и дальше защищать теги, перейдите на набор правил для тегов до ${Number(m[2])} ${month}`;
    }

    m = t.match(/^(0?[1-9]|[12]\d|3[01])\s+([A-Za-z]{3,9})\s+([01]?\d:\d{2}|2[0-3]:\d{2})$/i);
    if (m) {
      const month = monthToRuGenitive(m[2]);
      if (month) return Number(m[1]) + " " + month + ", " + m[3];
    }

    m = t.match(/^merged\s+(\d[\d,]*)\s+commits?\s+into$/i);
    if (m) {
      const count = formatCount(m[1], ["коммит", "коммита", "коммитов"]);
      if (count) return "объединил(а) " + count + " в";
    }

    m = t.match(/^\+\s*(\d[\d,]*)\s+releases?$/i);
    if (m) {
      const count = formatCount(m[1], ["релиз", "релиза", "релизов"]);
      if (count) return "Ещё " + count;
    }

    m = t.match(/^(\d[\d,]*)\s+changes?:\s+(\d[\d,]*)\s+additions?\s+&\s+(\d[\d,]*)\s+deletions?$/i);
    if (m) return "Изменений: " + m[1] + ", добавлено " + m[2] + ", удалено " + m[3];

    m = t.match(/^Lines changed:\s+(\d[\d,]*)\s+additions?\s+&\s+(\d[\d,]*)\s+deletions?$/i);
    if (m) return "Изменения строк: добавлено " + m[1] + ", удалено " + m[2];

    m = t.match(/^(\d[\d.,]*[kKmM]?)\s+characters? remaining$/i);
    if (m) {
      const noun = countWord(m[1], ...CHARACTERS);
      if (noun) return (noun === CHARACTERS[0] ? "Остался " : "Осталось ") + m[1] + " " + noun;
    }

    m = t.match(/^(\d[\d.,]*[kKmM]?)\s+([a-z][a-z ]*)$/i);
    if (m) {
      const label = COUNT_LABELS.find(([pattern]) => pattern.test(m[2]));
      if (label) {
        const [, forms, previousFallbacks] = label;
        const template = previousFallbacks && getCountTemplate?.("{N} " + m[2]);
        // The stock templates provided one fixed form. Keep a distinct user or route template ahead of the new rule.
        const fallbackWords = previousFallbacks && [...forms, ...previousFallbacks];
        if (template && !fallbackWords.some((word) => template === "{N} " + word)) return null;
        const count = formatCount(m[1], forms);
        if (count) return / by$/i.test(m[2]) ? `${count} ·` : count;
      }
    }

    m = t.match(/^(\d[\d.,]*[kKmM]?)\s+remaining$/i);
    if (m) return "Осталось " + m[1];

    m = t.match(/^(\d[\d.,]*[kKmM]?)\s+updated$/i);
    if (m) return "Обновлено " + m[1];

    m = t.match(/^(\d[\d.,]*[kKmM]?)\s+Open$/i);
    if (m) return m[1] + " открыто";

    m = t.match(/^(\d[\d.,]*[kKmM]?)\s+Closed$/i);
    if (m) return m[1] + " закрыто";

    m = t.match(/^(\d[\d.,]*[kKmM]?)\s+accounts? connected$/i);
    if (m) {
      const noun = countWord(m[1], ...ACCOUNTS);
      if (noun) return (noun === ACCOUNTS[0] ? "Подключён " : "Подключено ") + m[1] + " " + noun;
    }

    m = t.match(/^(\d[\d.,]*[kKmM]?)\s+verified emails? configured$/i);
    if (m) {
      const noun = countWord(m[1], "подтверждённый адрес", "подтверждённых адреса", "подтверждённых адресов");
      if (noun) return (noun === "подтверждённый адрес" ? "Настроен " : "Настроено ") + m[1] + " " + noun + " электронной почты";
    }

    m = t.match(/^Selected\s+(\d[\d.,]*[kKmM]?)\s+repositor(?:y|ies)$/i);
    if (m) {
      const noun = countWord(m[1], ...REPOSITORIES);
      if (noun) return (noun === REPOSITORIES[0] ? "Выбран " : "Выбрано ") + m[1] + " " + noun;
    }

    m = t.match(/^at least\s+(\d+)\s+characters?$/i);
    if (m) return "минимум " + formatCount(m[1], CHARACTERS);

    m = t.match(/^(\d+)\s+days?$/i);
    if (m) return formatCount(m[1], ["день", "дня", "дней"]);

    m = t.match(/^(\d+)\s+hours?$/i);
    if (m) return formatCount(m[1], ["час", "часа", "часов"]);

    m = t.match(/^(\d+)\s+weeks?$/i);
    if (m) return formatCount(m[1], ["неделя", "недели", "недель"]);

    m = t.match(/^(\d+)\s+months?$/i);
    if (m) return formatCount(m[1], ["месяц", "месяца", "месяцев"]);

    m = t.match(/^(\d+)\s+years?$/i);
    if (m) return formatCount(m[1], ["год", "года", "лет"]);

    m = t.match(/^In\s+(\d+)\s+minutes?$/i);
    if (m) return "Через " + formatCount(m[1], ["минуту", "минуты", "минут"]);

    m = t.match(/^In\s+(\d+)\s+hours?$/i);
    if (m) return "Через " + formatCount(m[1], ["час", "часа", "часов"]);

    return null;
  }

  window.ghruApplyDynamicRules = ghruApplyDynamicRules;
})();
