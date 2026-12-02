import {Hono} from "hono";
import {telegramWebhookRouter} from "./telegram-webhook-router.mjs";
import {instagramWebhookRouter} from "./instagram-webhook-router.mjs";
import {whatsappWebhookRouter} from "./whatsapp-webhook-router.mjs";

export const httpApp = new Hono();

httpApp.route("/telegram", telegramWebhookRouter);
httpApp.route("/instagram", instagramWebhookRouter);
httpApp.route("/whatsapp", whatsappWebhookRouter);

httpApp.notFound((c) => c.json({message: "Not Found ☕️", code: "404"}, 404));
