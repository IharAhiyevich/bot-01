// Точка входа: собирает слои вместе и запускает бота.

import TOKEN from '../token.mjs';
import { createTelegramApi } from './adapters/telegramApi.mjs';
import { createUpdatesService } from './application/updatesService.mjs';
import { echoService } from './application/echoService.mjs';
import { createBotController } from './presentation/botController.mjs';

const telegramApi = createTelegramApi(TOKEN);
const updatesService = createUpdatesService({ telegramApi });
const bot = createBotController({ updatesService, echoService, telegramApi });

await bot.start(5000);
