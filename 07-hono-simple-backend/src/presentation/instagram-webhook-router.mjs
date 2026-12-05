import {createHmac, timingSafeEqual} from "node:crypto";
import {Hono} from "hono";
import * as secrets from "../../../token.mjs";
import {instagramApiClient} from "../adapters/instagram-api-client.mjs";
import {chatCommandController} from "./chat-command-controller.mjs";

// Mounted under /instagram in httpApp, so these routes are GET/POST /instagram/webhook
export const instagramWebhookRouter = new Hono();

// Meta checks the webhook URL once with a GET request when you save it in the App Dashboard
instagramWebhookRouter.get("/webhook", (c) => {
    const mode = c.req.query("hub.mode");
    const token = c.req.query("hub.verify_token");

    if (mode !== "subscribe" || !secrets.INSTAGRAM_VERIFY_TOKEN || token !== secrets.INSTAGRAM_VERIFY_TOKEN) {
        return c.text("Forbidden", 403);
    }

    return c.text(c.req.query("hub.challenge") ?? "");
});

instagramWebhookRouter.post("/webhook", async (c) => {
    // Signature is computed over the raw body, so read it as text before parsing
    const rawBody = await c.req.text();

    if (!isValidSignature(rawBody, c.req.header("X-Hub-Signature-256"), secrets.INSTAGRAM_APP_SECRET)) {
        return c.json({message: "Unauthorized"}, 401);
    }

    const payload = JSON.parse(rawBody);

    for (const entry of payload.entry ?? []) {
        for (const event of entry.messaging ?? []) {
            // Reactions and read receipts carry no "message".
            // Instagram also delivers our own outgoing messages; replying to them would loop forever.
            if (!event.message || event.message.is_echo) continue;
            console.log("eventInsta:", event);

            try {
                // Photos and stickers have no text and get the default reply.
                // Instagram does not send the user's name, so /start greets without it.
                await chatCommandController.handle({
                    messenger: instagramApiClient,
                    chatId: event.sender.id,
                    text: event.message.text,
                });
            } catch (error) {
                console.error("Instagram event handling failed:", error);
            }
        }
    }

    // Meta retries delivery unless it gets 200 quickly
    return c.text("EVENT_RECEIVED");
});

// X-Hub-Signature-256 is "sha256=" + HMAC-SHA256 of the raw request body, keyed with the app secret
function isValidSignature(rawBody, signatureHeader, appSecret) {
    if (!appSecret || !signatureHeader?.startsWith("sha256=")) return false;

    const expected = createHmac("sha256", appSecret).update(rawBody).digest("hex");
    const received = signatureHeader.slice("sha256=".length);

    return expected.length === received.length
        && timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}
