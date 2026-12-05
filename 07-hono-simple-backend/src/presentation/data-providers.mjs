import {frankfurterApiClient} from "../adapters/frankfurter-api-client.mjs";
import {weatherApiClient} from "../adapters/weather-api-client.mjs";

// Data adapters the chat command controller hands to every use case as its second argument
export const dataProviders = {
    currencyRates: frankfurterApiClient,
    weatherReports: weatherApiClient,
};
