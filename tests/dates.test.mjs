// Days as the pages read and write them.

import { test } from "node:test";
import assert from "node:assert/strict";
import { dayFirst, dayWords, spanWords, toDate, today } from "../src/lib/dates.js";

test("only a real day counts as a date", () => {
  assert.deepEqual(["2027-03-01", "2027-03-01T10:00:00Z", "2028-02-29", "2027-02-31", "2027-13-01", "1 March", "", null].map(toDate), ["2027-03-01", "2027-03-01", "2028-02-29", undefined, undefined, undefined, undefined, undefined]);
});

test("a British date has the day first", () => {
  for (const text of ["1/2/2027", "01/02/2027", "01.02.27", "1-2-2027", "1-Feb-27", "1 February 2027", "1st Feb 2027", "01/02/2027 00:00"]) assert.equal(toDate(dayFirst(text)), "2027-02-01", text);
  assert.equal(toDate(dayFirst("4/30/2027")), undefined, "there is no 30th month");
  for (const text of ["2027-02-01", "soon", ""]) assert.equal(dayFirst(text), text);
});

test("a ring moves between two days, or whenever it suits everybody", () => {
  const [from, to] = ["2027-02-01", "2027-03-31"];
  assert.deepEqual([{ from, to }, { from }, { to, from: null }, {}].map(spanWords), ["between 1 February 2027 and 31 March 2027", "on any day from 1 February 2027", "on any day until 31 March 2027", "on any day that suits everybody"]);
});

test("a date is the same day in every time zone", () => {
  const here = process.env.TZ;
  for (const zone of ["Pacific/Auckland", "America/Los_Angeles", "Asia/Tehran"]) {
    process.env.TZ = zone;
    assert.equal(dayWords("2027-02-01"), "1 February 2027", zone);
  }
  if (here === undefined) delete process.env.TZ;
  else process.env.TZ = here;
});

test("a receipt carries the day of the place where it is given", () => {
  // Late in the evening it is already the next day somewhere else.
  assert.equal(today(new Date(2027, 0, 11, 23, 30)), "2027-01-11");
  assert.equal(today(new Date(2027, 0, 11, 0, 30)), "2027-01-11");
  assert.equal(today(new Date(2026, 11, 30, 12), 28), "2027-01-27");
});
