// How the pages write a small number.

const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];

/** "1 ring" or "3 rings". */
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A small number as a word, such as "four". */
export const countWord = (n) => WORDS[n] ?? String(n);
