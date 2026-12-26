// While a card is filed, the same few words are looked at again and again: once for each fact, each
// topic and each home. Reading them means trying the words of more than sixty languages, so each is read once.

/** The same pure function of a text, which keeps its last `most` answers. Nobody may change an answer. */
export function remember(answer, most = 200) {
  const kept = new Map();
  return (text) => {
    if (!kept.has(text)) {
      if (kept.size >= most) kept.delete(kept.keys().next().value);
      kept.set(text, answer(text));
    }
    return kept.get(text);
  };
}
