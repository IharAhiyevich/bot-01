const FORMAT_HINT = "Формат: /convert <сумма> <из валюты> <в валюту>\nНапример: /convert 100 USD EUR";

const CURRENCY_PATTERN = /^[a-z]{3}$/i;

const resultFormat = new Intl.NumberFormat("en-US", {maximumFractionDigits: 4});
const amountFormat = new Intl.NumberFormat("en-US", {maximumFractionDigits: 10});

export const convertCurrencyUseCase = {
    // input: {amount: number, from: string, to: string} — currency codes in any case, e.g. "usd".
    // currencyRates: adapter with getRate(from, to) → {status: "ok" | "unknown-currency" | "unavailable", ...}
    async execute({amount, from, to}, {currencyRates}) {
        const request = validateRequest({amount, from, to});
        if (!request) return `🤔 Не понял запрос.\n${FORMAT_HINT}`;

        const result = await currencyRates.getRate(request.from, request.to);

        if (result.status === "unknown-currency") {
            return `❌ Не знаю такую валюту (${result.currency ?? `${request.from}, ${request.to}`}).\n${FORMAT_HINT}`;
        }
        if (result.status !== "ok") return "⚠️ Сервис курсов сейчас недоступен, попробуй позже.";

        return `💱 ${amountFormat.format(request.amount)} ${request.from} = `
            + `${resultFormat.format(request.amount * result.rate)} ${request.to}\n`
            + `Курс на ${result.date}: 1 ${request.from} = ${result.rate} ${request.to}`;
    },
};

// Positive finite amount and two three-letter codes; codes come back upper-cased. null when invalid.
function validateRequest({amount, from, to}) {
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) return null;
    if (!CURRENCY_PATTERN.test(from ?? "") || !CURRENCY_PATTERN.test(to ?? "")) return null;

    return {amount, from: from.toUpperCase(), to: to.toUpperCase()};
}
