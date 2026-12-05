import {serve} from "@hono/node-server";
import {httpApp} from "./presentation/http-app.mjs";
import {telegramApiClient} from "./adapters/telegram-api-client.mjs";
import {config} from "./config.mjs";

serve({fetch: httpApp.fetch, port: config.PORT}, async (info) => {
    console.log(`Server is running on http://localhost:${info.port}`);

    const baseUrl = config.WEBHOOK_BASE_URL;
    if (!baseUrl) {
        console.error("setWebhook skipped: WEBHOOK_BASE_URL is not set in .env.local");
        return;
    }

    const webhookUrl = new URL("/telegram/webhook", baseUrl).toString();
    const result = await telegramApiClient.setWebhook(webhookUrl);
    console.log("setWebhook:", result);
});
