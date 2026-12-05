export const getWeatherUseCase = {
    // input: {city: string}
    // weatherReports: adapter with getCurrentWeather(city) → {status: "ok" | "city-not-found" | "unavailable", ...}
    // Returns what happened, never a text:
    //   {status: "ok", weather: {city, country, localTime, description, tempC, feelsLikeC, windKph, humidity}}
    //   {status: "invalid-request"}           — no city given
    //   {status: "city-not-found", city}
    //   {status: "unavailable"}               — the reason (bad key, outage) is not passed on
    async execute({city}, {weatherReports}) {
        const cityName = (city ?? "").trim();
        if (!cityName) return {status: "invalid-request"};

        const result = await weatherReports.getCurrentWeather(cityName);

        if (result.status === "city-not-found") return {status: "city-not-found", city: cityName};
        if (result.status !== "ok") return {status: "unavailable"};

        return {status: "ok", weather: result.weather};
    },
};
