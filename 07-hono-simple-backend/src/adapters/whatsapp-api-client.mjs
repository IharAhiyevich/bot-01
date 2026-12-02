// Namespace import: WhatsApp keys are optional, so the Telegram bot still starts without them
import * as secrets from "../../../token.mjs";

export const whatsappApiClient = {
    baseUrl: "https://graph.facebook.com/v23.0",

    // Free-form text is allowed only within 24 hours after the user's last message;
    // outside that window WhatsApp accepts approved templates only
    async sendMessage(to, text) {
        const response = await fetch(`${this.baseUrl}/${secrets.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${secrets.WHATSAPP_ACCESS_TOKEN}`,
            },
            body: JSON.stringify({
                messaging_product: "whatsapp",
                to,
                type: "text",
                text: {body: text},
            }),
        });

        if (!response.ok) {
            console.error("WhatsApp sendMessage failed:", response.status, await response.text());
        }
    },
};
