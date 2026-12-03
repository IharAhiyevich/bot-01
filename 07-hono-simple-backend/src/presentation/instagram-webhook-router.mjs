import {Hono} from "hono";
import * as secrets from "../../../token.mjs";
import {instagramApiClient} from "../adapters/instagram-api-client.mjs";
import {echoMessageUseCase} from "../application/echo-message-use-case.mjs";
import {handleSubscriptionCheck, isValidSignature} from "./meta-webhook.mjs";

// Mounted under /instagram in httpApp, so these routes are GET/POST /instagram/webhook
export const instagramWebhookRouter = new Hono();

instagramWebhookRouter.get("/webhook", (c) => handleSubscriptionCheck(c, secrets.INSTAGRAM_VERIFY_TOKEN));

instagramWebhookRouter.post("/webhook", async (c) => {
    // Signature is computed over the raw body, so read it as text before parsing
    const rawBody = await c.req.text();

    if (!isValidSignature(rawBody, c.req.header("X-Hub-Signature-256"), secrets.INSTAGRAM_APP_SECRET)) {
        return c.json({message: "Unauthorized"}, 401);
    }

    const payload = JSON.parse(rawBody);

    for (const entry of payload.entry ?? []) {
        for (const event of entry.messaging ?? []) {
            // Instagram also delivers our own outgoing messages; replying to them would loop forever
            if (event.message?.is_echo || !event.message?.text) continue;
            console.log("eventInsta:", event);

            await echoMessageUseCase.execute({
                messenger: instagramApiClient,
                chatId: event.sender.id,
                text: event.message.text,
            });
        }
    }

    // Meta retries delivery unless it gets 200 quickly
    return c.text("EVENT_RECEIVED");
});
