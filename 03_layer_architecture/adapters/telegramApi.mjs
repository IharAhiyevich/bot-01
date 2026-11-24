// Adapter: единственное место, которое знает про HTTP и формат Telegram Bot API.
// Остальные слои работают с ним через методы getUpdates и sendMessage.

export function createTelegramApi(token) {
  const apiUrl = `https://api.telegram.org/bot${token}`;

  async function call(method, params) {
    const response = await fetch(`${apiUrl}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await response.json();

    if (!data.ok) {
      throw new Error(`Telegram ${method}: ${data.description}`);
    }
    return data.result;
  }

  return {
    getUpdates(offset) {
      return call('getUpdates', { offset });
    },

    sendMessage(chatId, text) {
      return call('sendMessage', { chat_id: chatId, text });
    },
  };
}
