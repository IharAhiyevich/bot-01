// Application: получение новых сообщений.
// Хранит offset, чтобы каждое обновление обрабатывалось ровно один раз.

export function createUpdatesService({ telegramApi }) {
  // update_id следующего обновления, которое мы ещё не видели.
  let offset = 0;

  return {
    async fetchNewMessages() {
      const updates = await telegramApi.getUpdates(offset);
      const messages = [];

      for (const update of updates) {
        offset = update.update_id + 1;

        if (update.message) {
          messages.push(update.message);
        }
      }

      return messages;
    },
  };
}
