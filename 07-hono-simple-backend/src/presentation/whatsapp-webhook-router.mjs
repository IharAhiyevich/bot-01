import {Hono} from "hono";
import * as secrets from "../../../token.mjs";
import {whatsappApiClient} from "../adapters/whatsapp-api-client.mjs";
import {echoMessageUseCase} from "../application/echo-message-use-case.mjs";
import {handleSubscriptionCheck, isValidSignature} from "./meta-webhook.mjs";

// Mounted under /whatsapp in httpApp, so these routes are GET/POST /whatsapp/webhook
export const whatsappWebhookRouter = new Hono();

whatsappWebhookRouter.get("/webhook", (c) => handleSubscriptionCheck(c, secrets.WHATSAPP_VERIFY_TOKEN));

whatsappWebhookRouter.post("/webhook", async (c) => {
    // Signature is computed over the raw body, so read it as text before parsing
    const rawBody = await c.req.text();

    if (!isValidSignature(rawBody, c.req.header("X-Hub-Signature-256"), secrets.WHATSAPP_APP_SECRET)) {
        return c.json({message: "Unauthorized"}, 401);
    }

    const payload = JSON.parse(rawBody);

    for (const entry of payload.entry ?? []) {
        for (const change of entry.changes ?? []) {
            if (change.field !== "messages") continue;

            // Delivery/read statuses arrive in value.statuses, not value.messages, so they are skipped here
            for (const message of change.value?.messages ?? []) {
                if (message.type !== "text") continue;

                await echoMessageUseCase.execute({
                    messenger: whatsappApiClient,
                    chatId: message.from,
                    text: message.text.body,
                });
            }
        }
    }

    // Meta retries delivery unless it gets 200 quickly
    return c.text("EVENT_RECEIVED");
});
