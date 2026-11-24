import TOKEN from '../token.mjs';

const url = `https://api.telegram.org/bot${TOKEN}/getUpdates`;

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
      }
    }
  } catch (error) {
    console.error('Ошибка запроса:', error.message);
  }
}

await checkUpdates();
setInterval(checkUpdates, 5000);
