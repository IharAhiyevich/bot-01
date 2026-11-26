# Архитектура ping-pong-бота

Бот разделён на три слоя. Зависимости идут только сверху вниз:
`presentation` → `application` → `adapters`.

## presentation/
Primary (driving) адаптеры: то, что «пинает» приложение.
- `presentation/telegram-polling-server.mjs` — таймер polling'а: хранит `offset`,
  получает апдейты, пропускает апдейты без текста (`if (!update.message?.text) continue;`),
  маппит `update` → `{chatId, text}` и вызывает use case.
- Здесь живут транспортные детали входа: таймеры, HTTP, роутинг, адреса, порты.
- Бизнес-логику сюда не кладём.

## application/
Use case'ы — бизнес-логика бота.
- `application/echo-message-use-case.mjs` — `echoMessageUseCase.execute({chatId, text})`:
  ждёт `replyDelayMs` (5 с) и отвечает `🐒 I repeat after you: <text>`.
- Use case получает простые данные (`chatId`, `text`), а не «сырой» объект Telegram.
- Не знает про HTTP, URL и формат Telegram Bot API.

## adapters/
Secondary (driven) адаптеры: низкоуровневая работа с внешними системами.
- `adapters/telegram-api-client.mjs` — `telegramApiClient`: `getUpdates(offset)`, `sendMessage(chatId, text)`.
- Все детали Telegram Bot API (endpoint'ы, Content-Type, JSON) — только здесь.

## Секреты
`TELEGRAM_TOKEN` (и `WEBHOOK_SECRET`) импортируются из `token.mjs` в корне репозитория курса.
Не коммитить `token.mjs`.

## Точка входа
`index.mjs` только запускает presentation: `telegramPollingServer.start()`.
