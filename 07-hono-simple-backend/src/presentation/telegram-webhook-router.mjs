import {Hono} from "hono";
import {telegramApiClient} from "../adapters/telegram-api-client.mjs";
import {chatCommandController} from "./chat-command-controller.mjs";
import {config} from "../config.mjs";

// Mounted under /telegram in httpApp, so this route is POST /telegram/webhook
export const telegramWebhookRouter = new Hono();

telegramWebhookRouter.post("/webhook", async (c) => {
    if (c.req.header("X-Telegram-Bot-Api-Secret-Token") !== config.WEBHOOK_SECRET) {
        return c.json({message: "Unauthorized"}, 401);
    }

    const update = await c.req.json().catch(() => null);
    const message = update?.message;

    // Edited messages, channel posts and other updates carry no "message": ignore them without a reply
    if (!message) return c.json({});

    try {
        await chatCommandController.handle({
            messenger: telegramApiClient,
            chatId: message.chat.id,
            text: message.text,
            firstName: message.from?.first_name,
        });
    } catch (error) {
        console.error("Telegram update handling failed:", error);
    }

    // Always 200: otherwise Telegram keeps re-delivering the same update
    return c.json({});
});
