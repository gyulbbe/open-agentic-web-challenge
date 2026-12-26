// How the pages write a small number, and read the digits of other scripts.

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

/** "1 ring", "3 rings" or "2,000 rings". */
export const count = (n, one, many = `${one}s`) => `${n.toLocaleString("en-GB")} ${n === 1 ? one : many}`;

/** A small number as a word, such as "four". */
export const countWord = (n) => WORDS[n] ?? String(n);

/** "a, b and c" */
export const joined = (parts) => parts.join(", ").replace(/, ([^,]*)$/, " and $1");

/** How often each name stands in a list: "2 to Harbour Row Homes and 1 to Millrace". */
export const shares = (names) => joined([...new Set(names)].map((name) => `${names.filter((one) => one === name).length} to ${name}`));

/** An amount without the sign that groups its thousands: "£1,100" is £1100. */
export const joinThousands = (text) => text.replace(/(?<=\d),(?=\d{3}(?!\d))/g, "");

/** The nought of Arabic, Persian, Hindi, Bengali, Punjabi, Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam, Thai and Burmese, and of wide digits. Nine more follow each. */
const NOUGHTS = [0x660, 0x6f0, 0x966, 0x9e6, 0xa66, 0xae6, 0xb66, 0xbe6, 0xc66, 0xce6, 0xd66, 0xe50, 0x1040, 0xff10];
/** The same text with digits that code can count with: "٤٢٨" is 428. Every sign keeps its place. */
export const plainDigits = (text) => text.replace(/\p{Nd}/gu, (digit) => {
  const nought = NOUGHTS.find((first) => digit.codePointAt(0) >= first && digit.codePointAt(0) < first + 10);
  return nought ? String(digit.codePointAt(0) - nought) : digit;
});
