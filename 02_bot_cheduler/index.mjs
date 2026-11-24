import TOKEN from '../token.mjs';

const apiUrl = `https://api.telegram.org/bot${TOKEN}`;
const url = `${apiUrl}/getUpdates`;

// Отвечаем на сообщение, повторяя его текст.
async function replyEcho(message) {
  // У стикеров, фото и т.п. нет text — берём подпись или пишем заглушку.
  const text = message.text ?? message.caption ?? '(не текстовое сообщение)';

  const response = await fetch(`${apiUrl}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: message.chat.id,
      text: `Ха-ха, я за тобой повторяю: ${text}`,
    }),
  });

  const data = await response.json();
  if (!data.ok) {
    console.error('Ошибка отправки:', data.description);
  }
}

// update_id следующего обновления, которое мы ещё не видели.
// Telegram отдаёт только обновления с update_id >= offset.
let offset = 0;

async function checkUpdates() {
  try {
    const response = await fetch(`${url}?offset=${offset}`);
    const data = await response.json();

    if (!data.ok) {
      console.error('Ошибка Telegram:', data.description);
      return;
    }

    for (const update of data.result) {
      offset = update.update_id + 1;

      if (update.message) {
        console.dir(update.message, { depth: null });
        await replyEcho(update.message);
      }
    }
  } catch (error) {
    console.error('Ошибка запроса:', error.message);
  }
}

await checkUpdates();
setInterval(checkUpdates, 5000);
