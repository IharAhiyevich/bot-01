export const startGreetingUseCase = {
    // input: {firstName?: string} — may be missing (Instagram never sends it)
    async execute({firstName}) {
        const greeting = firstName ? `👋 Привет, ${firstName}!` : "👋 Привет!";

        return `${greeting} Я умею конвертировать валюты и показывать погоду.\n`
            + "Попробуй, например:\n"
            + "/convert 100 USD EUR\n"
            + "/weather Минск";
    },
};
