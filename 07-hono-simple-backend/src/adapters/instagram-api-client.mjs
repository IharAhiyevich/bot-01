import {config} from "../config.mjs";

export const instagramApiClient = {
    // "Unified login" issues a Facebook system user token (EAA...), which graph.instagram.com rejects
    baseUrl: "https://graph.facebook.com/v23.0",

    // Replies are allowed only within 24 hours after the user's last message
    async sendMessage(recipientId, text) {
        const response = await fetch(`${this.baseUrl}/${config.INSTAGRAM_ACCOUNT_ID}/messages`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${config.INSTAGRAM_ACCESS_TOKEN}`,
            },
            body: JSON.stringify({recipient: {id: recipientId}, message: {text}}),
        });

        if (!response.ok) {
            console.error("Instagram sendMessage failed:", response.status, await response.text());
        }
    },
};
