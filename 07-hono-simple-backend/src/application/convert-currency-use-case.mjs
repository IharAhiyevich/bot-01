const CURRENCY_PATTERN = /^[a-z]{3}$/i;

export const convertCurrencyUseCase = {
    // input: {amount: number, from: string, to: string} — currency codes in any case, e.g. "usd".
    // currencyRates: adapter with getRate(from, to) → {status: "ok" | "unknown-currency" | "unavailable", ...}
    // Returns what happened, never a text:
    //   {status: "ok", amount, from, to, converted, rate, date}
    //   {status: "invalid-request"}
    //   {status: "unknown-currency", currency?, from, to}  — currency is missing when the service does not name it
    //   {status: "unavailable"}
    async execute({amount, from, to}, {currencyRates}) {
        const request = validateRequest({amount, from, to});
        if (!request) return {status: "invalid-request"};

        const result = await currencyRates.getRate(request.from, request.to);

        if (result.status === "unknown-currency") {
            return {status: "unknown-currency", currency: result.currency, from: request.from, to: request.to};
        }
        if (result.status !== "ok") return {status: "unavailable"};

        return {
            status: "ok",
            ...request,
            converted: request.amount * result.rate,
            rate: result.rate,
            date: result.date,
        };
    },
};

// Positive finite amount and two three-letter codes; codes come back upper-cased. null when invalid.
function validateRequest({amount, from, to}) {
    if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) return null;
    if (!CURRENCY_PATTERN.test(from ?? "") || !CURRENCY_PATTERN.test(to ?? "")) return null;

    return {amount, from: from.toUpperCase(), to: to.toUpperCase()};
}
