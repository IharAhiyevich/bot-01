// Single place that reads environment variables.
// Locally values come from .env (secrets) and .env.local (tunnel address) in the project folder, loaded here if the files exist.
// On Render .env may also be uploaded as a Secret File: it lands in the project folder too.
// On a hosting (Render) the files are absent and the variables are set in the hosting's environment settings.
// A variable already present in the environment is not overridden by the files.
// A key without a value (absent or empty) is reported at startup:
// - required keys stop the app with one error listing every missing key;
// - optional keys only print a warning: the bot starts, the feature that needs the key is turned off.

import {existsSync} from "node:fs";

for (const file of ["../.env", "../.env.local"]) {
    const path = new URL(file, import.meta.url);
    if (existsSync(path)) {
        process.loadEnvFile(path);
    }
}

const missingRequired = [];

function readEnv(name, {required}) {
    const value = process.env[name]?.trim();
    if (value) {
        return value;
    }

    if (required) {
        missingRequired.push(name);
    } else {
        console.warn(`Missing config value: ${name}. Check environment variables (.env, .env.local or hosting settings); the feature that needs it is turned off`);
    }
    return undefined;
}

export const config = {
    // .env — Telegram (required: the bot cannot work without them)
    TELEGRAM_TOKEN: readEnv("TELEGRAM_TOKEN", {required: true}),
    WEBHOOK_SECRET: readEnv("WEBHOOK_SECRET", {required: true}),

    // .env — Instagram (optional: without them only the Telegram bot works)
    INSTAGRAM_ACCESS_TOKEN: readEnv("INSTAGRAM_ACCESS_TOKEN", {required: false}),
    INSTAGRAM_ACCOUNT_ID: readEnv("INSTAGRAM_ACCOUNT_ID", {required: false}),
    INSTAGRAM_APP_SECRET: readEnv("INSTAGRAM_APP_SECRET", {required: false}),
    INSTAGRAM_VERIFY_TOKEN: readEnv("INSTAGRAM_VERIFY_TOKEN", {required: false}),

    // .env — WeatherAPI.com (optional: without it /weather answers "service unavailable")
    WEATHER_API_KEY: readEnv("WEATHER_API_KEY", {required: false}),

    // .env.local — public tunnel address (optional: without it the Telegram webhook is not registered)
    WEBHOOK_BASE_URL: readEnv("WEBHOOK_BASE_URL", {required: false}),

    // HTTP server port, 3111 by default
    PORT: Number(process.env.PORT ?? 3111),
};

if (missingRequired.length > 0) {
    throw new Error(`Missing config value: ${missingRequired.join(", ")}. Check environment variables (.env, .env.local or hosting settings)`);
}
