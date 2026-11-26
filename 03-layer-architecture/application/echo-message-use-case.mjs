import {telegramApiClient} from "../adapters/telegram-api-client.mjs";

export const echoMessageUseCase = {
    replyDelayMs: 5000,

    async execute({chatId, text}) {
        await new Promise((resolve) => setTimeout(resolve, this.replyDelayMs));

        await telegramApiClient.sendMessage(chatId, `🐒 I repeat after you: ${text}`);
    },
};
