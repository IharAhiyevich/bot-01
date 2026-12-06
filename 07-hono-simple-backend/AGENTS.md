# Архитектура бота «валюты и погода» (Hono + webhook)

Бот разделён на три слоя: `presentation`, `application`, `adapters`.
Фреймворк (Hono) подключается только в `presentation`; `application` и `adapters` от него не зависят.
`application` не импортирует адаптеры: нужные адаптеры передаёт ему `presentation` параметрами.

Бот работает в двух мессенджерах: Telegram и Instagram. Логика ответа одна на оба.
Требования: `docs/specs/01-currency-exchange.md`, `docs/specs/02-weather.md`; сценарии: `docs/use-cases/user/`;
архитектура: `docs/c4/`.

## Границы слоёв — обязательные правила
Нарушение любого пункта — ошибка, даже если код работает и тесты проходят.

1. **Use case не знает, как пользователь ввёл данные.** Синтаксис ввода — это текстовые команды
   (`/convert 12,5 eur rub`), слова через пробел, `@имя_бота`, запятая в числе, `callback_data` кнопок,
   payload'ы quick reply, query-параметры. Всё это разбирает только `presentation`.
   В use case приходит типизированный вход: числа — числами, поля — по именам.
   - Плохо: `convertCurrencyUseCase.execute({args: ["12,5", "eur", "rub"]})`, `execute({text})`.
   - Хорошо: `convertCurrencyUseCase.execute({amount: 12.5, from: "eur", to: "rub"}, deps)`.
   - Проверка: можно ли вызвать use case из кнопки, HTTP API или теста без строки команды
     и без сборки фальшивого массива слов? Если нет — граница проведена неверно.
2. **Use case не знает транспорт и мессенджер.** Никаких HTTP, URL, заголовков, `update`/`entry[]`,
   `chat.id`, JSON внешних API. Мессенджер приходит как абстракция `messenger.sendMessage(chatId, text)`.
3. **Use case валидирует смысл, presentation — форму.** Presentation превращает строку в число и
   раскладывает слова по полям. Use case проверяет бизнес-правила: сумма > 0, код валюты — три буквы,
   город не пустой. Кривой ввод presentation передаёт как пустые/`NaN` поля, а не отвечает сам.
4. **Зависимости — параметром.** `application` не импортирует `adapters` и `presentation`:
   адаптеры данных приходят вторым аргументом `execute(input, {currencyRates, weatherReports})`.
5. **Направление импортов:** `presentation → application`, `presentation → adapters`. Обратных нет.
   Перед коммитом проверить: `grep -rn "from \"\.\./\(presentation\|adapters\)" src/application` должен быть пуст.
6. **Use case возвращает результат, а не текст.** Результат — объект «что произошло» со `status`
   и данными: `{status: "ok", amount, from, to, converted, rate, date}`, `{status: "city-not-found", city}`.
   Тексты ответов, язык, эмодзи, форматирование чисел (`Intl.NumberFormat`, число знаков), подсказки
   синтаксиса команд (`Формат: /convert …`), список команд — только в `presentation` (presenter).
   - Плохо: `return "❌ Не нашёл город «…»"` в use case; `toFixed`/`Intl.NumberFormat` в use case.
   - Хорошо: use case `return {status: "city-not-found", city}`, presenter превращает это в строку.
   - Расчёт — логика (`converted = amount * rate` в use case), округление для показа — отображение (в presenter).
   - Проверка: можно ли поменять формулировку, язык или канал (Telegram → Instagram → HTTP API),
     не трогая `src/application/`? Если нет — граница проведена неверно.
   - Перед коммитом проверить: `grep -rn -E "[А-Яа-яЁё]|💱|🌤|⚠️|❌|🤔|👋" src/application` должен быть пуст
     (русский допустим только в тексте ответов, а он живёт в presentation).
7. **Нет логики — нет use case.** Если сценарий только отвечает фиксированным текстом (`/start`,
   ответ на непонятное сообщение), контроллер берёт текст из presenter напрямую. Use case появляется,
   когда появляется бизнес-логика (обращение к данным, правила, решения).

### Как работать с этими правилами
- **Перед изменением кода:** определить, в каком слое находится каждая новая обязанность. Если
  обязанность про «как пришли данные», она в `presentation`; если про «что делаем с данными»,
  она в `application`.
- **Существующий код — не образец, если он нарушает правило.** Не расширять неправильную схему
  «по аналогии». Сначала сказать пользователю о нарушении и предложить исправление.
- **Документация описывает правила, а не подстраивается под код.** Нельзя переписывать этот файл так,
  чтобы он описывал нарушение как норму. Если код и правила расходятся, исправляется код
  (или правило меняется явно, с согласия пользователя).
- **Правила читать по смыслу, а не буквально.** Если случай не назван здесь явно, но противоречит
  цели правила (use case переиспользуется из любого канала ввода), это всё равно нарушение.
- **Перед завершением задачи** пройти пункты 1–7 по каждому изменённому файлу в `src/application/`
  и `src/presentation/` и в ответе пользователю явно написать, что проверка пройдена или что нарушено.
- **Диаграммы обновляются в той же задаче.** Изменился состав компонентов, сигнатура `execute`, формат
  результата или текст ответа — обновить `docs/c4/` и `docs/use-cases/user/`, иначе задача не закончена.

## src/presentation/
Primary (driving) адаптеры: то, что «пинает» приложение (сейчас — Hono через HTTP).
- `src/presentation/http-app.mjs` — `httpApp` (Hono): подключает роутеры через `route` и отвечает 404 в `notFound`.
- `src/presentation/telegram-webhook-router.mjs` — `telegramWebhookRouter`, смонтирован на `/telegram`,
  итоговый адрес `POST /telegram/webhook`: проверяет заголовок `X-Telegram-Bot-Api-Secret-Token`
  (иначе 401), игнорирует update без `message` (например, `edited_message`), маппит
  `message` → `{chatId, text, firstName}` и вызывает `chatCommandController.handle` с `telegramApiClient`.
  Всегда отвечает 200.
- `src/presentation/instagram-webhook-router.mjs` — `instagramWebhookRouter`, смонтирован на `/instagram`:
  `GET /instagram/webhook` — проверка адреса от Meta (`hub.verify_token` / `hub.challenge`),
  `POST /instagram/webhook` — проверяет подпись `X-Hub-Signature-256` (HMAC-SHA256 «сырого» тела запроса
  с секретом приложения, функция `isValidSignature` в этом же файле), пропускает события без `message`
  и собственные исходящие сообщения (`is_echo`), маппит `entry[].messaging[]` → `{chatId, text}`
  и вызывает `chatCommandController.handle` с `instagramApiClient`. Имени пользователя Instagram не присылает.
- `src/presentation/chat-command-controller.mjs` — `chatCommandController.handle({messenger, chatId, text, firstName})`:
  единственное место, которое знает синтаксис текстовых команд. Поток: разобрать текст → вызвать use case
  с типизированным входом → отдать результат presenter'у → отправить `messenger.sendMessage(chatId, reply)`.
  Берёт первое слово (регистр не важен, `@имя_бота` отрезается, лишние пробелы игнорируются) и выбирает
  маршрут в `commandRoutes`:
  - `/start` → `chatReplyPresenter.greeting(firstName)` (без use case);
  - `/convert 12,5 eur rub` → `convertCurrencyUseCase.execute({amount: 12.5, from, to}, dataProviders)`
    → `chatReplyPresenter.currencyConversion(result)`;
  - `/weather Нижний Новгород` → `getWeatherUseCase.execute({city}, dataProviders)` → `chatReplyPresenter.weather(result)`;
  - всё остальное (текст, неизвестная команда, стикер, фото) → `chatReplyPresenter.commandList()` (без use case).
  Кривой ввод передаётся в use case как пустые/`NaN` поля — решает use case.
  Новая команда = use case (если есть логика) + метод presenter'а + одна строка в `commandRoutes`.
- `src/presentation/chat-reply-presenter.mjs` — `chatReplyPresenter`: все тексты, которые видит пользователь
  в чате (на русском): `greeting(firstName?)`, `commandList()` (без `/start`), `currencyConversion(result)`,
  `weather(result)`. Превращает `status` результата в строку, форматирует числа (`Intl.NumberFormat`,
  результат конвертации до 4 знаков с разделителем тысяч), добавляет подсказки формата команд и эмодзи.
  Неизвестный `status` показывается как «сервис недоступен».
- `src/presentation/data-providers.mjs` — `dataProviders = {currencyRates, weatherReports}`: адаптеры данных,
  которые контроллер передаёт в каждый use case вторым аргументом.
- Здесь живут транспортные детали входа: HTTP, роутинг, адреса, порты, публичный URL webhook'а,
  а также синтаксис команд и тексты ответов.
- Бизнес-логику сюда не кладём.

## src/application/
Use case'ы — бизнес-логика бота. Не знают про HTTP, URL, форматы API, синтаксис команд и тексты ответов:
получают типизированный вход `execute(input, {currencyRates, weatherReports})` и возвращают объект-результат
со `status`. Сами ничего не отправляют и не формируют строк для пользователя.
- `convert-currency-use-case.mjs` — `execute({amount, from, to}, {currencyRates})`: валидация (сумма — конечное
  число > 0, коды — три буквы в любом регистре, приводятся к верхнему), курс через `currencyRates.getRate`
  → `{status: "ok", amount, from, to, converted, rate, date}` | `{status: "invalid-request"}`
  | `{status: "unknown-currency", currency?, from, to}` | `{status: "unavailable"}`.
- `get-weather-use-case.mjs` — `execute({city}, {weatherReports})`: город не пустой, данные через
  `weatherReports.getCurrentWeather` → `{status: "ok", weather}` | `{status: "invalid-request"}`
  | `{status: "city-not-found", city}` | `{status: "unavailable"}` (причину сбоя не передаёт).

## src/adapters/
Secondary (driven) адаптеры: низкоуровневая работа с внешними системами.
- `telegram-api-client.mjs` — `telegramApiClient`: `getUpdates(offset)`, `sendMessage(chatId, text)`,
  `setWebhook(webhookUrl)` (URL передаёт presentation параметром, секрет берётся из `config`).
- `instagram-api-client.mjs` — `instagramApiClient.sendMessage(recipientId, text)`:
  `POST graph.facebook.com/v23.0/<INSTAGRAM_ACCOUNT_ID>/messages` (токен системного пользователя, «Unified login»).
- `frankfurter-api-client.mjs` — `frankfurterApiClient.getRate(from, to)`: `GET api.frankfurter.dev/v2/rate/{from}/{to}`
  → `{status: "ok", date, rate}` | `{status: "unknown-currency", currency}` (HTTP 422) | `{status: "unavailable"}`.
- `weather-api-client.mjs` — `weatherApiClient.getCurrentWeather(city)`:
  `GET api.weatherapi.com/v1/current.json?key=…&q=<город>&lang=ru`
  → `{status: "ok", weather: {city, country, localTime, description, tempC, feelsLikeC, windKph, humidity}}`
  | `{status: "city-not-found"}` (HTTP 400, код 1006) | `{status: "unavailable"}` (ключ, сеть, любая другая ошибка).
  URL с ключом в логи не пишется.
- Адаптеры не бросают исключений наружу при сбое сервиса: возвращают `status`, таймаут запроса 5 с.
- Все детали внешних API (endpoint'ы, Content-Type, JSON, коды ошибок) — только здесь.

## Секреты
Хранятся в `.env` в этой папке (в `.gitignore`), формат `ИМЯ="значение"`.
`src/config.mjs` загружает его вместе с `.env.local` через `process.loadEnvFile`, если файлы существуют
(переменная, уже заданная в окружении, не перезаписывается). Не коммитить `.env`.
На хостинге (Render) переменные задаются в Environment сервиса или `.env` загружается как Secret File
(Render кладёт его в корень приложения, то есть в эту папку).
`process.env` читает только `src/config.mjs`: он собирает все переменные из окружения, `.env` и `.env.local`
(и `PORT`, по умолчанию 3111) в объект `config`. Остальной код импортирует `config` и берёт значения
оттуда (`config.WEBHOOK_SECRET`); `src/application/` его не импортирует. Новая переменная = строка в `.env`/`.env.local`
+ ключ в `config`.
Ключ без значения (нет в файлах или пустая строка) `config.mjs` проверяет при старте: если не хватает
обязательных `TELEGRAM_TOKEN`, `WEBHOOK_SECRET`, приложение падает с одной ошибкой
`Missing config value: <ключи>. Check environment variables …`; для необязательных (Instagram, `WEATHER_API_KEY`,
`WEBHOOK_BASE_URL`) печатается предупреждение с тем же текстом, а бот запускается без этой функции.
- Telegram: `TELEGRAM_TOKEN`, `WEBHOOK_SECRET`.
- Instagram: `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_ACCOUNT_ID`, `INSTAGRAM_APP_SECRET`, `INSTAGRAM_VERIFY_TOKEN`.
- Погода: `WEATHER_API_KEY` (бесплатный ключ на https://www.weatherapi.com/my/).
Ключи Instagram и погоды необязательны: без них Telegram-бот
запускается, а `/weather` отвечает «Сервис погоды сейчас недоступен».

## Точка входа и запуск
- `src/index.mjs` запускает `serve` с `httpApp.fetch` на `config.PORT` и в колбэке регистрирует webhook Telegram через `telegramApiClient.setWebhook`.
- Публичный адрес бота — переменная `WEBHOOK_BASE_URL`; `src/index.mjs` добавляет к нему `/telegram/webhook`.
  Без неё сервер стартует, но webhook не регистрирует.
- Node 24 (`.nvmrc`), менеджер пакетов pnpm (`packageManager` в `package.json`, включается `corepack enable`).
- Два окружения (диаграммы: `docs/c4/c4-deployment-production.puml`, `docs/c4/c4-deployment-staging.puml`):
  - **production — Render** (render.com, Web Service `bot-01`, регион Virginia, бесплатный тариф). Настройки сервиса
    описаны в Blueprint `../render.yaml` (корень репозитория): Root Directory `07-hono-simple-backend`,
    Build Command `pnpm install --frozen-lockfile`, Start Command `pnpm run start`, Build Filter — коммиты, которые
    меняют только `docs/**` и `*.md`, не деплоятся. Render применяет файл при каждом пуше в `main`; поля из него
    в панели не менять — перезапишутся. Адрес сервиса `https://bot-01-pgeq.onrender.com` (не секрет) задан
    в `render.yaml` как `WEBHOOK_BASE_URL`. Секреты в `render.yaml` не пишутся: они в Environment сервиса
    или Secret File `.env` в панели; `PORT` задаёт Render.
    Вебхук Instagram в панели Meta: `https://bot-01-pgeq.onrender.com/instagram/webhook`.
  - **staging — ноутбук разработчика + Cloudflare Tunnel**: сначала `pnpm run tunnel`, адрес `https://...trycloudflare.com`
    записать в `WEBHOOK_BASE_URL` в `.env.local`, затем `pnpm start` (`node src/index.mjs`; `.env` и `.env.local`
    подхватывает `config.mjs`). Вебхук Instagram в панели Meta: `https://<туннель>/instagram/webhook`;
    после перезапуска туннеля адрес нужно обновить и там.
- Бот один (один `TELEGRAM_TOKEN`, одно приложение Meta), поэтому webhook указывает только на одно окружение:
  запуск staging перенаправляет Telegram на туннель, и production перестаёт получать сообщения.
  Чтобы вернуть production, перезапустить сервис на Render; адрес в панели Meta поменять обратно вручную.
