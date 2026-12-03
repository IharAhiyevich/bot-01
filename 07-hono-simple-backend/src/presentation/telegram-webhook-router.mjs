import {Hono} from "hono";
import {WEBHOOK_SECRET} from "../../../token.mjs";
import {echoMessageUseCase} from "../application/echo-message-use-case.mjs";
import {telegramApiClient} from "../adapters/telegram-api-client.mjs";

// Mounted under /telegram in httpApp, so this route is POST /telegram/webhook
export const telegramWebhookRouter = new Hono();

telegramWebhookRouter.post("/webhook", async (c) => {
    if (c.req.header("X-Telegram-Bot-Api-Secret-Token") !== WEBHOOK_SECRET) {
        return c.json({message: "Unauthorized"}, 401);
    }

    const update = await c.req.json();

    await echoMessageUseCase.execute({
        messenger: telegramApiClient,
        chatId: update.message.chat.id,
        text: update.message.text,
    });

    return c.json({});
});
