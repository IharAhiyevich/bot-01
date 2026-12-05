// Namespace import: WEATHER_API_KEY is optional, so the bot still starts without it
import * as secrets from "../../../token.mjs";

// WeatherAPI.com error code for "No matching location found"
const LOCATION_NOT_FOUND = 1006;

export const weatherApiClient = {
    baseUrl: "https://api.weatherapi.com/v1",
    timeoutMs: 5000,

    // getCurrentWeather("Минск") → {status: "ok", weather: {city, country, localTime, description, ...}}
    async getCurrentWeather(city) {
        if (!secrets.WEATHER_API_KEY) {
            console.error("WeatherAPI request skipped: WEATHER_API_KEY is not set in token.mjs");
            return {status: "unavailable"};
        }

        const url = new URL(`${this.baseUrl}/current.json`);
        url.search = new URLSearchParams({key: secrets.WEATHER_API_KEY, q: city, lang: "ru"}).toString();

        try {
            const response = await fetch(url, {signal: AbortSignal.timeout(this.timeoutMs)});
            const body = await response.json().catch(() => null);

            if (response.status === 400 && body?.error?.code === LOCATION_NOT_FOUND) {
                return {status: "city-not-found"};
            }

            if (!response.ok || !body?.current) {
                // Never log the URL: the API key is in its query string
                console.error("WeatherAPI request failed:", response.status, body?.error?.code);
                return {status: "unavailable"};
            }

            return {
                status: "ok",
                weather: {
                    city: body.location.name,
                    country: body.location.country,
                    localTime: body.location.localtime,
                    description: body.current.condition.text,
                    tempC: body.current.temp_c,
                    feelsLikeC: body.current.feelslike_c,
                    windKph: body.current.wind_kph,
                    humidity: body.current.humidity,
                },
            };
        } catch (error) {
            console.error("WeatherAPI request failed:", error.cause?.code ?? error.name);
            return {status: "unavailable"};
        }
    },
};
