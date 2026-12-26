// One line that the page adds under a visitor's message for the front agent: which step is
// next, as a tool to call. The page knows that for sure, a small model has to guess it.
// Measured with a 4B model and six different offers, each answered with a plain yes: it did
// the right thing in 20 of 36 tries without the line, and in 34 of 36 with it.

const NOTE = /\n\n\[From the page: ([^]*)\]$/;

/** The visitor's words with the page's line under them. */
export const withNote = (text, note) => (note ? `${text}\n\n[From the page: ${note}]` : text);

/** An answer without the page's line. A small model now and then says that again and nothing else. */
export const withoutNote = (answer) => String(answer ?? "").replace(/\[From the page:[^\]]*\]?/g, "").trim();

/** The visitor's words and the page's line, apart again. */
export function splitNote(content) {
  const text = String(content ?? "");
  return { text: text.replace(NOTE, ""), note: NOTE.exec(text)?.[1] || "" };
}
