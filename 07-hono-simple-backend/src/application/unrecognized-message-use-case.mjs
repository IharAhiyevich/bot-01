export const unrecognizedMessageUseCase = {
    // Only commands that do something useful are listed; /start is intentionally left out
    async execute() {
        return "Рад буду помочь, выбери команду:\n"
            + "/convert <сумма> <из валюты> <в валюту> — конвертация, например /convert 100 USD EUR\n"
            + "/weather <город> — погода сейчас, например /weather Минск";
    },
};
