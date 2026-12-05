import {startGreetingUseCase} from "../application/start-greeting-use-case.mjs";
import {convertCurrencyUseCase} from "../application/convert-currency-use-case.mjs";
import {getWeatherUseCase} from "../application/get-weather-use-case.mjs";
import {unrecognizedMessageUseCase} from "../application/unrecognized-message-use-case.mjs";
import {dataProviders} from "./data-providers.mjs";

// The text command syntax lives only here: use cases get typed input and never see raw words.
// A button, a quick reply or an HTTP API would build the same input with its own small parser.
// The first word of a message picks the route; a new command is one more line here.
const commandRoutes = new Map([
    ["/start", {useCase: startGreetingUseCase, toInput: (args, {firstName}) => ({firstName})}],
    ["/convert", {useCase: convertCurrencyUseCase, toInput: parseConvertArgs}],
    // The whole text after the command is the city: "New York", "Нижний Новгород"
    ["/weather", {useCase: getWeatherUseCase, toInput: (args) => ({city: args.join(" ")})}],
]);

const fallbackRoute = {useCase: unrecognizedMessageUseCase, toInput: () => ({})};

const AMOUNT_PATTERN = /^\d+(?:[.,]\d+)?$/;

export const chatCommandController = {
    // messenger: any adapter with sendMessage(chatId, text) — Telegram, Instagram.
    // text is undefined for stickers, photos and other non-text messages.
    // firstName comes from the messenger profile and may be missing (Instagram never sends it).
    async handle({messenger, chatId, text, firstName}) {
        const {command, args} = parseCommand(text);
        const route = commandRoutes.get(command) ?? fallbackRoute;

        const reply = await route.useCase.execute(route.toInput(args, {firstName}), dataProviders);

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
// Malformed input is passed on as missing or NaN fields: the use case decides what is valid and how to answer.
function parseConvertArgs(args) {
    if (args.length !== 3) return {};

    const [rawAmount, from, to] = args;
    const amount = AMOUNT_PATTERN.test(rawAmount) ? Number(rawAmount.replace(",", ".")) : NaN;

    return {amount, from, to};
}
