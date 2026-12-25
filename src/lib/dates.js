// How every page reads and writes a date.

/** The day that a text begins with, as YYYY-MM-DD, or undefined. 2027-02-31 is no day. */
export function toDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (!match) return undefined;
  const date = new Date(`${match[0]}T00:00:00Z`);
  // Such a day rolls over into the next month, so compare it with what was written.
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === match[0] ? match[0] : undefined;
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** A date with the day first, as British sheets have it, as YYYY-MM-DD: "1/2/2027", "01.02.27", "1-Feb-27" or "1 February 2027". Any other text stays as it is. */
export function dayFirst(text) {
  const [, day, name, year] = /^(\d{1,2})(?:st|nd|rd|th)?[ ./-]+(\d{1,2}|[a-z]{3,9})[ .,/-]+(\d{4}|\d{2})(?: \d{1,2}:\d{2}(?::\d{2})?)?$/i.exec(text) ?? [];
  if (!day) return text;
  const month = Number(name) || MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
  return `${year.length === 2 ? "20" : ""}${year}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

/** The day that it is where the visitor is, or some days later, as YYYY-MM-DD. */
export function today(now = new Date(), later = 0) {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + later);
  return [day.getFullYear(), day.getMonth() + 1, day.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}

/**
 * Write a YYYY-MM-DD date as people do, such as "1 February 2027".
 *
 * @param {string} date the date; without one, any day will do
 * @param {{month?:string, year?:string}} options "short" for "Feb", and `year: undefined`
 *   to leave the year out
 */
export function dayWords(date, options = {}) {
  if (!date) return "any day";
  // A date without an hour is the same day everywhere, also in New Zealand.
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC", ...options });
}

/** When a ring can move: "between 1 February 2027 and 31 March 2027", or less when nobody in it has said a first or a last day. */
export function spanWords({ from, to }) {
  if (from && to) return `between ${dayWords(from)} and ${dayWords(to)}`;
  return from ? `on any day from ${dayWords(from)}` : to ? `on any day until ${dayWords(to)}` : "on any day that suits everybody";
}
