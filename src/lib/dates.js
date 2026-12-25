// How every page reads and writes a date.

/** The day that a text begins with, as YYYY-MM-DD, or undefined. 2027-02-31 is no day. */
export function toDate(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (!match) return undefined;
  const date = new Date(`${match[0]}T00:00:00Z`);
  // Such a day rolls over into the next month, so compare it with what was written.
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === match[0] ? match[0] : undefined;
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
  // Noon keeps the day the same in the visitor's own time zone, in summer and winter.
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", ...options });
}

/** When a ring can move: "between 1 February 2027 and 31 March 2027", or less when nobody in it has said a first or a last day. */
export function spanWords({ from, to }) {
  if (from && to) return `between ${dayWords(from)} and ${dayWords(to)}`;
  return from ? `on any day from ${dayWords(from)}` : to ? `on any day until ${dayWords(to)}` : "on any day that suits everybody";
}
