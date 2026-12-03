# Архитектура ping-pong-бота (Hono + webhook)

Бот разделён на три слоя: `presentation`, `application`, `adapters`.
Фреймворк (Hono) подключается только в `presentation`; `application` и `adapters` от него не зависят.
`application` не импортирует адаптеры: нужный адаптер передаёт ему `presentation` параметром.

Бот работает в трёх мессенджерах: Telegram, Instagram, WhatsApp. Логика ответа одна на всех.

## src/presentation/
Primary (driving) адаптеры: то, что «пинает» приложение (сейчас — Hono через HTTP).
- `src/presentation/http-app.mjs` — `httpApp` (Hono): подключает роутеры через `route` и отвечает 404 в `notFound`.
- `src/presentation/telegram-webhook-router.mjs` — `telegramWebhookRouter`, смонтирован на `/telegram`,
  итоговый адрес `POST /telegram/webhook`: проверяет заголовок `X-Telegram-Bot-Api-Secret-Token`
  (иначе 401), маппит `update` → `{chatId, text}` и вызывает use case с `telegramApiClient`.
- `src/presentation/instagram-webhook-router.mjs` — `instagramWebhookRouter`, смонтирован на `/instagram`:
  `GET /instagram/webhook` — проверка адреса от Meta, `POST /instagram/webhook` — проверяет подпись,
  пропускает собственные исходящие сообщения (`is_echo`), маппит `entry[].messaging[]` → `{chatId, text}`
  и вызывает use case с `instagramApiClient`.
- `src/presentation/whatsapp-webhook-router.mjs` — `whatsappWebhookRouter`, смонтирован на `/whatsapp`:
  то же для WhatsApp, маппит `entry[].changes[].value.messages[]` → `{chatId, text}`, статусы доставки пропускает.
- `src/presentation/meta-webhook.mjs` — общее для Meta (Instagram, WhatsApp): `handleSubscriptionCheck`
  (ответ на GET-проверку с `hub.verify_token` / `hub.challenge`) и `isValidSignature`
  (проверка `X-Hub-Signature-256` — HMAC-SHA256 «сырого» тела запроса с секретом приложения).
- Здесь живут транспортные детали входа: HTTP, роутинг, адреса, порты, публичный URL webhook'а.
- Бизнес-логику сюда не кладём.

## src/application/
Use case'ы — бизнес-логика бота.
- `src/application/echo-message-use-case.mjs` — `echoMessageUseCase.execute({messenger, chatId, text})`:
  ждёт `replyDelayMs` (5 с) и отвечает `🐒 I repeat after you: <text>` через `messenger.sendMessage(chatId, text)`.
- `messenger` — любой адаптер с методом `sendMessage(chatId, text)`; use case не знает, какой это мессенджер.
- Use case получает простые данные (`chatId`, `text`), а не «сырой» объект мессенджера.
- Не знает про HTTP, URL и форматы API мессенджеров.

## src/adapters/
Secondary (driven) адаптеры: низкоуровневая работа с внешними системами. У каждого есть `sendMessage(chatId, text)`.
- `src/adapters/telegram-api-client.mjs` — `telegramApiClient`: `getUpdates(offset)`, `sendMessage(chatId, text)`,
  `setWebhook(webhookUrl)` (URL передаёт presentation параметром, секрет берётся из `token.mjs`).
- `src/adapters/instagram-api-client.mjs` — `instagramApiClient.sendMessage(recipientId, text)`:
  `POST graph.facebook.com/v23.0/<INSTAGRAM_ACCOUNT_ID>/messages` (токен системного пользователя, «Unified login»).
- `src/adapters/whatsapp-api-client.mjs` — `whatsappApiClient.sendMessage(to, text)`:
  `POST graph.facebook.com/v23.0/<WHATSAPP_PHONE_NUMBER_ID>/messages`.
- Все детали API мессенджеров (endpoint'ы, Content-Type, JSON) — только здесь.

## Секреты
Импортируются из `../token.mjs` (корень репозитория курса, на уровень выше этой папки). Не коммитить `token.mjs`.
- Telegram: `TELEGRAM_TOKEN`, `WEBHOOK_SECRET`.
- Instagram: `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_ACCOUNT_ID`, `INSTAGRAM_APP_SECRET`, `INSTAGRAM_VERIFY_TOKEN`.
- WhatsApp: `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`.
Ключи Instagram и WhatsApp необязательны: их импортируют через `import * as secrets`, без них Telegram-бот всё равно запускается.

## Точка входа и запуск
- `src/index.mjs` запускает `serve` с `httpApp.fetch` и в колбэке регистрирует webhook Telegram через `telegramApiClient.setWebhook`.
- Сначала `npm run tunnel`, адрес `https://...trycloudflare.com` подставить в `src/index.mjs`, затем `npm start`.
- Вебхуки Instagram и WhatsApp регистрируются вручную в панели Meta: `https://<туннель>/instagram/webhook`,
  `https://<туннель>/whatsapp/webhook`. После перезапуска туннеля адрес нужно обновить и там.
