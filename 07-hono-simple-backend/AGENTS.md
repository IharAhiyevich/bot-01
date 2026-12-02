# Архитектура ping-pong-бота (Hono + webhook)

Бот разделён на три слоя. Зависимости идут только сверху вниз:
`presentation` → `application` → `adapters`.
Фреймворк (Hono) подключается только в `presentation`; `application` и `adapters` от него не зависят.

## src/presentation/
Primary (driving) адаптеры: то, что «пинает» приложение (сейчас — Hono через HTTP).
- `src/presentation/http-app.mjs` — `httpApp` (Hono): подключает роутеры через `route` и отвечает 404 в `notFound`.
- `src/presentation/telegram-webhook-router.mjs` — `telegramWebhookRouter`, смонтирован на `/telegram`,
  итоговый адрес `POST /telegram/webhook`: проверяет заголовок `X-Telegram-Bot-Api-Secret-Token`
  (иначе 401), маппит `update` → `{chatId, text}` и вызывает use case.
- Здесь живут транспортные детали входа: HTTP, роутинг, адреса, порты, публичный URL webhook'а.
- Бизнес-логику сюда не кладём.

## src/application/
Use case'ы — бизнес-логика бота.
- `src/application/echo-message-use-case.mjs` — `echoMessageUseCase.execute({chatId, text})`:
  ждёт `replyDelayMs` (5 с) и отвечает `🐒 I repeat after you: <text>`.
- Use case получает простые данные (`chatId`, `text`), а не «сырой» объект Telegram.
- Не знает про HTTP, URL и формат Telegram Bot API.

## src/adapters/
Secondary (driven) адаптеры: низкоуровневая работа с внешними системами.
- `src/adapters/telegram-api-client.mjs` — `telegramApiClient`: `getUpdates(offset)`, `sendMessage(chatId, text)`,
  `setWebhook(webhookUrl)` (URL передаёт presentation параметром, секрет берётся из `token.mjs`).
- Все детали Telegram Bot API (endpoint'ы, Content-Type, JSON) — только здесь.

## Секреты
`TELEGRAM_TOKEN` и `WEBHOOK_SECRET` импортируются из `../token.mjs` (корень репозитория курса,
на уровень выше этой папки). Не коммитить `token.mjs`.

## Точка входа и запуск
- `src/index.mjs` запускает `serve` с `httpApp.fetch` и в колбэке регистрирует webhook через `telegramApiClient.setWebhook`.
- Сначала `npm run tunnel`, адрес `https://...trycloudflare.com` подставить в `src/index.mjs`, затем `npm start`.
