import TOKEN from '../token.mjs';

const url = `https://api.telegram.org/bot${TOKEN}/getUpdates`;

const response = await fetch(url);
const data = await response.json();

console.dir(data, { depth: null });
