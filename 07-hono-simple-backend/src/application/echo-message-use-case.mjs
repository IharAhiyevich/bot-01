export const echoMessageUseCase = {
    replyDelayMs: 5000,

    // messenger: any adapter with sendMessage(chatId, text) — Telegram, Instagram, WhatsApp
    async execute({messenger, chatId, text}) {
        await new Promise((resolve) => setTimeout(resolve, this.replyDelayMs));

        await messenger.sendMessage(chatId, `🐒 I repeat after you: ${text}`);
    },
};
