import {convertCurrencyUseCase} from "../application/convert-currency-use-case.mjs";
import {getWeatherUseCase} from "../application/get-weather-use-case.mjs";
import {chatReplyPresenter} from "./chat-reply-presenter.mjs";
import {dataProviders} from "./data-providers.mjs";

// Chat flow: parse the text command → call a use case with typed input → turn its result into a reply → send it.
// The text command syntax lives only here; reply texts live only in chatReplyPresenter.
// The first word of a message picks the route; a new command is one more line here.
// /start and the fallback have no business logic, so they go straight to the presenter without a use case.
const commandRoutes = new Map([
    ["/start", async (args, {firstName}) => chatReplyPresenter.greeting(firstName)],
    ["/convert", async (args) => chatReplyPresenter.currencyConversion(
        await convertCurrencyUseCase.execute(parseConvertArgs(args), dataProviders),
    )],
    // The whole text after the command is the city: "New York", "Нижний Новгород"
    ["/weather", async (args) => chatReplyPresenter.weather(
        await getWeatherUseCase.execute({city: args.join(" ")}, dataProviders),
    )],
]);

const fallbackRoute = async () => chatReplyPresenter.commandList();

const AMOUNT_PATTERN = /^\d+(?:[.,]\d+)?$/;

export const chatCommandController = {
    // messenger: any adapter with sendMessage(chatId, text) — Telegram, Instagram.
    // text is undefined for stickers, photos and other non-text messages.
    // firstName comes from the messenger profile and may be missing (Instagram never sends it).
    async handle({messenger, chatId, text, firstName}) {
        const {command, args} = parseCommand(text);
        const route = commandRoutes.get(command) ?? fallbackRoute;

        const reply = await route(args, {firstName});

        await messenger.sendMessage(chatId, reply);
    },
};

function parseCommand(text) {
    // Extra spaces anywhere do not matter
    const words = (text ?? "").trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return {command: null, args: []};

    // "/Convert@MyBot" in a group means the same as "/convert"
    const command = words[0].toLowerCase().split("@")[0];

    return {command, args: words.slice(1)};
}

// "/convert 12,5 eur rub" → {amount: 12.5, from: "eur", to: "rub"}.
// Malformed input is passed on as missing or NaN fields: the use case decides what is valid.
function parseConvertArgs(args) {
    if (args.length !== 3) return {};

    const [rawAmount, from, to] = args;
    const amount = AMOUNT_PATTERN.test(rawAmount) ? Number(rawAmount.replace(",", ".")) : NaN;

    return {amount, from, to};
}
