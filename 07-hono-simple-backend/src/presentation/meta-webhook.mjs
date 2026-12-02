import {createHmac, timingSafeEqual} from "node:crypto";

// Shared helpers for Meta webhooks (Instagram, WhatsApp): same verification handshake and signature scheme

// Meta checks the webhook URL once with a GET request when you save it in the App Dashboard
export function handleSubscriptionCheck(c, verifyToken) {
    const mode = c.req.query("hub.mode");
    const token = c.req.query("hub.verify_token");

    if (mode !== "subscribe" || !verifyToken || token !== verifyToken) {
        return c.text("Forbidden", 403);
    }

    return c.text(c.req.query("hub.challenge") ?? "");
}

// X-Hub-Signature-256 is "sha256=" + HMAC-SHA256 of the raw request body, keyed with the app secret
export function isValidSignature(rawBody, signatureHeader, appSecret) {
    if (!appSecret || !signatureHeader?.startsWith("sha256=")) return false;

    const expected = createHmac("sha256", appSecret).update(rawBody).digest("hex");
    const received = signatureHeader.slice("sha256=".length);

    return expected.length === received.length
        && timingSafeEqual(Buffer.from(expected), Buffer.from(received));
}
