// How every page writes a date.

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
