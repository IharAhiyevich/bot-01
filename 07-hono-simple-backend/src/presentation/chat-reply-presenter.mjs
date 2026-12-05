// Every text the user sees in a chat lives here: wording, emoji, number formatting and command syntax hints.
// Use cases return what happened ({status, ...}); this module decides how it reads in a messenger.
// Bot texts stay in Russian.

const CONVERT_FORMAT_HINT = "Формат: /convert <сумма> <из валюты> <в валюту>\nНапример: /convert 100 USD EUR";
const WEATHER_FORMAT_HINT = "Формат: /weather <город>\nНапример: /weather Минск";

const convertedFormat = new Intl.NumberFormat("en-US", {maximumFractionDigits: 4});
const amountFormat = new Intl.NumberFormat("en-US", {maximumFractionDigits: 10});

export const chatReplyPresenter = {
    // firstName comes from the messenger profile and may be missing (Instagram never sends it)
    greeting(firstName) {
        const greeting = firstName ? `👋 Привет, ${firstName}!` : "👋 Привет!";

        return `${greeting} Я умею конвертировать валюты и показывать погоду.\n`
            + "Попробуй, например:\n"
            + "/convert 100 USD EUR\n"
            + "/weather Минск";
    },

    // Reply to anything that is not a known command. Only useful commands are listed; /start is left out on purpose
    commandList() {
        return "Рад буду помочь, выбери команду:\n"
            + "/convert <сумма> <из валюты> <в валюту> — конвертация, например /convert 100 USD EUR\n"
            + "/weather <город> — погода сейчас, например /weather Минск";
    },

    // result: what convertCurrencyUseCase returned
    currencyConversion(result) {
        switch (result.status) {
            case "ok":
                return `💱 ${amountFormat.format(result.amount)} ${result.from} = `
                    + `${convertedFormat.format(result.converted)} ${result.to}\n`
                    + `Курс на ${result.date}: 1 ${result.from} = ${result.rate} ${result.to}`;
            case "invalid-request":
                return `🤔 Не понял запрос.\n${CONVERT_FORMAT_HINT}`;
            case "unknown-currency":
                return `❌ Не знаю такую валюту (${result.currency ?? `${result.from}, ${result.to}`}).\n${CONVERT_FORMAT_HINT}`;
            default:
                return "⚠️ Сервис курсов сейчас недоступен, попробуй позже.";
        }
    },

    // result: what getWeatherUseCase returned
    weather(result) {
        switch (result.status) {
            case "ok": {
                const weather = result.weather;
                return `🌤 ${weather.city}, ${weather.country} (${weather.localTime})\n`
                    + `${weather.description}, ${weather.tempC}°C (ощущается как ${weather.feelsLikeC}°C)\n`
                    + `Ветер ${weather.windKph} км/ч, влажность ${weather.humidity}%`;
            }
            case "invalid-request":
                return `🤔 Не указан город.\n${WEATHER_FORMAT_HINT}`;
            case "city-not-found":
                return `❌ Не нашёл город «${result.city}».\n${WEATHER_FORMAT_HINT}`;
            default:
                // The reason of the failure is never shown to the user
                return "⚠️ Сервис погоды сейчас недоступен, попробуй позже.";
        }
    },
};
