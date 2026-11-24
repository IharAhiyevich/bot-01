// Presentation: связывает пользователя (чат) с логикой приложения.
// Опрашивает новые сообщения, спрашивает у application, что ответить,
// оформляет ответ и отправляет его.

import { replies } from './replies.mjs';

export function createBotController({ updatesService, echoService, telegramApi }) {
  async function handleMessage(message) {
    console.dir(message, { depth: null });

    const text = echoService.getEchoText(message);
    await telegramApi.sendMessage(message.chat.id, replies.echo(text));
  }

  async function tick() {
    try {
      const messages = await updatesService.fetchNewMessages();
      for (const message of messages) {
        await handleMessage(message);
      }
    } catch (error) {
      console.error('Ошибка:', error.message);
    }
  }

  return {
    async start(intervalMs = 5000) {
      await tick();
      setInterval(tick, intervalMs);
    },
  };
}
