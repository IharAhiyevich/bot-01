export const frankfurterApiClient = {
    // Free currency rates, no API key needed
    baseUrl: "https://api.frankfurter.dev/v2",
    timeoutMs: 5000,

    // getRate("USD", "EUR") → {status: "ok", date: "2026-11-10", rate: 0.89318}
    async getRate(from, to) {
        try {
            const response = await fetch(
                `${this.baseUrl}/rate/${encodeURIComponent(from)}/${encodeURIComponent(to)}`,
                {signal: AbortSignal.timeout(this.timeoutMs)},
            );

            // 422 {"message": "invalid currency: XXX"} — the service does not know one of the codes
            if (response.status === 422) {
                const body = await response.json().catch(() => ({}));
                const currency = /invalid currency:\s*(\S+)/i.exec(body.message ?? "")?.[1];
                return {status: "unknown-currency", currency};
            }

            if (!response.ok) {
                console.error("Frankfurter getRate failed:", response.status, await response.text());
                return {status: "unavailable"};
            }

            const {date, rate} = await response.json();
            if (typeof rate !== "number") return {status: "unavailable"};

            return {status: "ok", date, rate};
        } catch (error) {
            console.error("Frankfurter getRate failed:", error.cause?.code ?? error.name);
            return {status: "unavailable"};
        }
    },
};
