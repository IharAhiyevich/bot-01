// Application: бизнес-правило «что именно бот повторяет».
// Чистая логика — без сети и без форматирования ответа.

export const echoService = {
  getEchoText(message) {
    // У стикеров, фото и т.п. нет text — берём подпись или null.
    return message.text ?? message.caption ?? null;
  },
};
