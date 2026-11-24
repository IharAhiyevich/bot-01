// Presentation: тексты, которые видит пользователь.

export const replies = {
  echo(text) {
    return `Ха-ха, я за тобой повторяю: ${text ?? '(не текстовое сообщение)'}`;
  },
};
