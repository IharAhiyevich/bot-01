const FORMAT_HINT = "Формат: /weather <город>\nНапример: /weather Минск";

export const getWeatherUseCase = {
    // input: {city: string}
    // weatherReports: adapter with getCurrentWeather(city) → {status: "ok" | "city-not-found" | "unavailable", ...}
    async execute({city}, {weatherReports}) {
        const cityName = (city ?? "").trim();
        if (!cityName) return `🤔 Не указан город.\n${FORMAT_HINT}`;

        const result = await weatherReports.getCurrentWeather(cityName);

        if (result.status === "city-not-found") return `❌ Не нашёл город «${cityName}».\n${FORMAT_HINT}`;
        // The reason of the failure (bad key, outage) is never shown to the user
        if (result.status !== "ok") return "⚠️ Сервис погоды сейчас недоступен, попробуй позже.";

        const weather = result.weather;

        return `🌤 ${weather.city}, ${weather.country} (${weather.localTime})\n`
            + `${weather.description}, ${weather.tempC}°C (ощущается как ${weather.feelsLikeC}°C)\n`
            + `Ветер ${weather.windKph} км/ч, влажность ${weather.humidity}%`;
    },
};
