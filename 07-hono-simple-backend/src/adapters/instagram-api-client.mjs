// Namespace import: Instagram keys are optional, so the Telegram bot still starts without them
import * as secrets from "../../../token.mjs";

export const instagramApiClient = {
    // "Unified login" issues a Facebook system user token (EAA...), which graph.instagram.com rejects
    baseUrl: "https://graph.facebook.com/v23.0",

    // Replies are allowed only within 24 hours after the user's last message
    async sendMessage(recipientId, text) {
        const response = await fetch(`${this.baseUrl}/${secrets.INSTAGRAM_ACCOUNT_ID}/messages`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${secrets.INSTAGRAM_ACCESS_TOKEN}`,
            },
            body: JSON.stringify({recipient: {id: recipientId}, message: {text}}),
        });

        if (!response.ok) {
            console.error("Instagram sendMessage failed:", response.status, await response.text());
        }
    },
};
