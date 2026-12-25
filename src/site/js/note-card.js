// A stranger's note as the page shows it: the writer's own words, with a mark on each of
// them that a fact or a warning was filed from.

import { dayWords } from "../lib/dates.js";
import { h } from "../lib/dom.js";
import { languageName } from "../lib/language.js";
import { WARNINGS } from "../lib/quotes.js";
import { FIELDS } from "../lib/swap-card.js";

/** A card value as people say it. */
export function valueWords(field, value, areas) {
  if (value === null) return "";
  if (value === true) return "yes";
  if (value === false) return "no";
  if (Array.isArray(value)) return value.length ? value.map((slug) => areas[slug] || slug).join(", ") : "anywhere";
  if (field === "home_area") return areas[value] || value;
  if (/rent/.test(field)) return `£${value}`;
  if (/^move/.test(field)) return dayWords(value);
  if (field === "want_stairs_max" && value >= 9) return "any number";
  if (/_beds/.test(field) && value === 0) return "studio";
  return String(value);
}

/** Split a text at its quotes, and mark them. Text stays text: nothing here is HTML. */
function marked(text, quotes) {
  const spans = [];
  for (const { quote, title, bad } of quotes) {
    const at = text.indexOf(quote);
    if (at < 0) continue;
    const end = at + quote.length;
    const same = spans.find((span) => at < span.end && end > span.at);
    if (same) { same.title += `. ${title}`; same.end = Math.max(same.end, end); same.at = Math.min(same.at, at); same.bad ||= bad; } else spans.push({ at, end, title, bad });
  }
  const out = [];
  let here = 0;
  for (const { at, end, title, bad } of spans.sort((a, b) => a.at - b.at)) {
    out.push(text.slice(here, at), h("mark", { class: bad ? "bg-warn text-panel" : "bg-mark text-ink", title }, text.slice(at, end)));
    here = end;
  }
  out.push(text.slice(here));
  return out;
}

/** Which note it is, and in which language: "CQ-05 Portuguese". */
export const noteTitle = ({ id, lang }) => h("span", {}, h("strong", {}, id), lang && lang !== "und" ? h("span", { class: "text-soft" }, ` ${languageName(lang)}`) : null);

/** The note in its writer's hand. What nobody has read yet has no marks. */
export function noteWords({ note, lang, warnings, facts }, areas, size = "text-lg") {
  const quotes = [...warnings.map(({ kind, quote }) => ({ quote, title: WARNINGS[kind].label, bad: true })), ...facts.map(({ field, value, quote }) => ({ quote, title: `${FIELDS[field].label}: ${valueWords(field, value, areas)}` }))];
  return h("p", { class: `font-hand ${size} leading-snug text-ink`, dir: "auto", lang: lang || null }, marked(note, quotes));
}
