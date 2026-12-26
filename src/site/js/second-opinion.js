// A second pair of eyes for a small model. It often copies the right words and then writes no
// usable value, or a wrong one. So code reads the same words once more: with the patterns for
// English in plain-reader.js, and here with a few for other languages.

import { areaPattern } from "../lib/areas.js";
import { bare, LIFT } from "../lib/home-words.js";
import { householdOf } from "../lib/household.js";
import { languageOf } from "../lib/language.js";
import { dayBefore, monthDay, namesOneMonth } from "../lib/months.js";
import { saysNot } from "../lib/not.js";
import { nowOrNext } from "../lib/now-or-next.js";
import { plainDigits } from "../lib/numbers.js";
import { PlainEnglish } from "../lib/plain-english.js";
import { bedroomsIn, namesStudio } from "../lib/rooms.js";
import { sentencesOf } from "../lib/sentences.js";
import { parseValue } from "../lib/swap-card.js";
import { bedroomsTold, flightsTo, reliesOnNone, theirWords } from "../lib/their-words.js";
import { areaNames } from "./area-names.js";
import { endsAsking } from "./asking.js";
import { householdIn } from "./people.js";
import { readPlainly, valueIn, WITHOUT } from "./plain-reader.js";

/**
 * The first to the fifth floor in languages that count from the one above the ground, as people
 * do in Britain. In Ukrainian, Finnish or Korean the first floor is the ground, see flightsTo.
 */
const FLOOR_NAMES = [
  "first|1st|erste[nrs]?|premier|1er|primer[oa]?|primeiro|primo|eerste|pierwsz\\p{L}+|první\\p{L}*|első\\p{L}*|birinci",
  "second|2nd|zweite[nrs]?|deuxième|2e|segund[oa]|secondo|tweede|drugi\\p{L}*|druh\\p{L}+|második\\p{L}*|ikinci",
  "third|3rd|dritte[nrs]?|troisième|3e|tercer[oa]?|terceiro|terzo|derde|trzeci\\p{L}*|třetí\\p{L}*|harmadik\\p{L}*|üçüncü",
  "fourth|4th|vierte[nrs]?|quatrième|4e|cuart[oa]|quarto|vierde|czwart\\p{L}+|čtvrt\\p{L}+|negyedik\\p{L}*|dördüncü",
  "fifth|5th|fünfte[nrs]?|cinquième|5e|quint[oa]|vijfde|piąt\\p{L}+|pát\\p{L}+|ötödik\\p{L}*|beşinci",
].map((names) => new RegExp(`(?<!\\p{L})(?:${names})(?!\\p{L})`, "iu"));
/** "One flight", "un piso de escaleras", "jedno piętro": how many floors somebody could climb. */
const FLOOR_COUNTS = [
  "one|1|ein(?:e[nrms]?)?|une?|uno|uma?|jedn\\p{L}+|één|een|yksi|yhden|egy|bir",
  "two|2|zwei|deux|dos|due|dois|duas|dwa|dwie|twee|dvě|kaksi|kahden|két|iki",
  "three|3|drei|trois|tres|tre|três|trzy|drie|tři|kolme|kolmen|három|üç",
  "four|4|vier|quatre|cuatro|quattro|quatro|cztery|čtyři|neljä|neljän|négy|dört",
].map((names) => new RegExp(`(?<![\\p{L}\\d])(?:${names}) (?:flights?|floors?|treppen?|stockwerke?|etagen?|étages?|pisos?|tramos?|lances?|andar(?:es)?|pian[io]|ramp[ae]|pi[eę]tr\\p{L}+|verdieping(?:en)?|trap(?:pen)?|patr\\p{L}+|kerros\\p{L}*|kerrok\\p{L}+|emelet\\p{L}*|kat)(?!\\p{L})`, "iu"));
const NO_STAIRS = /(?<!\p{L})(?:no|without|keine?|ohne|sin|sans|senza|sem|bez|geen|zonder) (?:stairs|steps|treppen?|stufen|escaleras|escaliers?|scale|escadas|schod\p{L}+|trap(?:pen)?)(?!\p{L})/iu;
const ANY_FLOOR = /\bany (?:floor|number of (?:stairs|flights))\b|\bstairs (?:(?:don't|don’t|dont|do not) (?:matter|bother)|are (?:fine|ok|no problem|not a problem))|\b(?:don't|don’t|dont|do not) mind (?:the )?stairs\b/i;
const ANY_LIFT = /(?<!\p{L})(?:lift|elevator|aufzug|fahrstuhl|ascens\p{L}+|elevador|wind[aąy])(?!\p{L})/iu;
/** Words that tell of a lift and of nothing else, such as "there's a lift". */
const ONLY_A_LIFT = /^\W*(?:(?:yes|but|and|aber|und|pero|ma|mais|mas|ale),? )?(?:(?:there(?:['’]s| is)|it has|we have|with|mit|es gibt|con|hay|avec|com|tem|jest|z) )?(?:(?:an?|the|einen?|einem|une?|una?|um) )?(?:lift|elevator|aufzug|fahrstuhl|ascens\p{L}+|elevador|wind[aąy])(?: to the (?:front )?door)?\W*$/iu;
/** Where people name the one thing that would make stairs all right. */
const UNLESS = /(?<!\p{L})(?:unless|es sei denn|außer|ausser|tenzij|behalve|tensy|à moins|sauf|salvo|a menos|a no ser|excepto|a meno|tranne|chyba|decât|medmindre|med mindre|hacsak|ellei|jollei|osim|razen|осим|освен|кроме|крім|εκτός|אלא אם|إلا إذا|مگر|除非|trừ khi|kecuali|maliban|isipokuwa)(?!\p{L})|除非/iu;
/** Words that count the stairs themselves, whatever floor it is. */
const FLIGHTS = /\bflights?\b|trepp|tramos?\b|lances?\b/i;
/** So far away from the month that somebody has written, a day is no other way to say it. */
const SIX_WEEKS = 6 * 7 * 86_400_000;
/** Nobody but the writer, and perhaps a pet. */
const ALONE = /^(?:it'?s )?just me(?: now)?(?:(?: and|,| with) (?:the|my|our|a) (?:cat|dog|pet)s?)?$/i;

/**
 * What code reads better than a small model in the words that the model chose: which floor
 * they name, how many somebody can climb, that "just me and the cat" is one person, which day
 * "before October" is, and that a "2-Zimmer-Wohnung" has one bedroom. Undefined when it is not
 * sure, and null when the value cannot be right.
 */
export function readBetter(field, said, value) {
  const words = plainDigits(said);
  // "No stairs unless there's a lift": whoever says so is glad of one.
  if (field === "want_lift_ok" && UNLESS.test(words) && LIFT.test(bare(words)) && !saysNot(words.replace(UNLESS, ""))) return true;
  if (field === "want_lift_ok" && languageOf(words) !== "en" && reliesOnNone(words)) return false;
  if (/_beds/.test(field)) {
    const counts = bedroomsIn(words);
    // "Tek yatak odalı" has one bedroom. Nought is for a studio, and for "none". Small models also write it when they cannot read a number.
    const none = namesStudio(words) || /^\W*(?:0|no(?:ne)?|zero)\b/i.test(words);
    if (!counts.length && !none) return bedroomsTold(words, value === 0) ?? (value === 0 ? null : undefined);
    return field === "want_beds_min" || counts.length < 2 ? counts[0] : field === "want_beds_max" ? counts.at(-1) : undefined;
  }
  if (field === "people") {
    if (ALONE.test(words.trim())) return 1;
    // "Couple + 1 toddler" names three people. The model may know of more, but not of fewer.
    const named = householdIn(new PlainEnglish(words).text)?.people;
    return named > (Number(value) || 0) ? named : undefined;
  }
  if (field.startsWith("move_")) {
    const [last, before] = [field === "move_to", /\bbefore\b/i.test(words)];
    if (last && before) return valueIn(field, words);
    const day = (last && !saysNot(words) && dayBefore(words)) || undefined;
    // "Deri në fund të shkurtit" is the end of February. A small model that writes May has misread the name.
    const named = !before && namesOneMonth(words) ? monthDay(words, last) : undefined;
    return day ?? (named && Math.abs(Date.parse(named) - Date.parse(value)) > SIX_WEEKS ? named : undefined);
  }
  if (!/_stairs/.test(field)) return undefined;
  const only = (names) => { const found = names.flatMap((name, at) => (name.test(words) ? [at + 1] : [])); return found.length === 1 ? found[0] : undefined; };
  const named = flightsTo(words) ?? only(FLOOR_NAMES);
  if (field === "want_stairs_max") {
    // "Even one flight is too many", "the third floor or higher".
    if (/\btoo (?:many|much|high|far)\b|\b(?:or|and) (?:higher|above|up(?:wards)?|more)\b/i.test(words)) return undefined;
    if (NO_STAIRS.test(words)) return 0;
    if (ANY_FLOOR.test(words) && !ANY_LIFT.test(words)) return 9;
    // "Mai sus dacă e lift": somebody who takes any floor with a lift climbs no stairs.
    if (value === 9 && LIFT.test(bare(words)) && !saysNot(words) && !FLOOR_COUNTS.some((count) => count.test(words))) return 0;
    const most = ANY_LIFT.test(words) ? undefined : only(FLOOR_COUNTS);
    if (most) return most;
  } else if (ONLY_A_LIFT.test(words)) return 0;
  // No stairs at all: then it is the ground floor, or there is a lift.
  return value === 0 || FLIGHTS.test(words) ? undefined : named;
}

/** Where a lift may begin in the words for a floor: "third floor, lift", "secondo piano con ascensore". */
const AND_A_LIFT = /,|\s(?=(?:with|mit|con|avec|com|z|and|und|et|y|e|i)\s)/giu;

/**
 * "Secondo piano con ascensore" tells of a lift too, also when a small model files the floor
 * only. Returns the words that say so, or "". A new sentence or a comma ends the search.
 */
export function liftBeside(words, text) {
  if (ONLY_A_LIFT.test(words) || [...words.matchAll(AND_A_LIFT)].some(({ index }) => ONLY_A_LIFT.test(words.slice(index)))) return words;
  const at = text.indexOf(words);
  const [rest] = at < 0 ? [""] : /^[^.,;!?\n]*/.exec(text.slice(at + words.length));
  return ONLY_A_LIFT.test(rest) ? words + rest : "";
}

/**
 * The words that say what a small model has read rightly but quoted in words of its own, such as
 * "1" for "vivo sola". Code has to read the same value there by itself. Otherwise "".
 */
export function wordsFor(field, value, text) {
  const [, people] = field === "people" ? /^\D*([1-6])\D*$/.exec(plainDigits(String(value))) || [] : [];
  // "Hill" for "Hillille": many languages add an ending to a name.
  const [area, ...more] = /_areas?$/.test(field) ? areasNamed(String(value)) : [];
  if (area && !more.length) return new RegExp(`(?<!\\p{Script=Latin})${areaPattern(area)}\\p{L}*`, "iu").exec(text)?.[0] ?? "";
  if (area && languageOf(text) !== "en") return together([area, ...more], text);
  const plain = String(value).trim().toLowerCase();
  if (people) { const said = householdOf(people, text); if (said) return said; }
  // The reader for English takes "elevador" for a lift, but it does not hear the "não" beside it.
  if (languageOf(text) !== "en") return theirWords(field, plain === "any" ? plain : parseValue(field, plain), text);
  return readPlainly(text).find((one) => one.field === field && one.value === plain)?.quote ?? "";
}

/** The words from the first to the last of some areas in the last sentence that names them all: "Hill ou em Millrace" for "Hill ou Millrace". Otherwise "". */
function together(names, text) {
  for (const sentence of sentencesOf(text).reverse()) {
    const places = names.map((name) => new RegExp(`(?<!\\p{Script=Latin})${areaPattern(name)}\\p{L}*`, "iu").exec(sentence));
    if (places.every(Boolean)) return sentence.slice(Math.min(...places.map(({ index }) => index)), Math.max(...places.map(({ index, 0: name }) => index + name.length)));
  }
  return "";
}

/** The areas that a text in any language names, in its own words: the "Harbour" of "Harbourissa". */
export const areasNamed = (text) => [...new Set(areaNames.map((name) => new RegExp(`(?<!\\p{Script=Latin})${areaPattern(name)}`, "iu").exec(text)?.[0]).filter(Boolean))];

/**
 * The areas in a short message that is not about the home now. Whether they are wanted for the
 * next one, code can tell in English only: "Harbour ist uns zu laut", "Emme halua asua Harbourissa".
 */
export const placesIn = (text) => (text.length > 100 || endsAsking(text) || nowOrNext(text) === "home" ? [] : areasNamed(text));

/** True for the names of areas and nothing else but an "and": "Hill ou Harbour". */
export const onlyPlaces = (text) => areaNames.reduce((rest, name) => rest.replace(new RegExp(`(?:(?<!\\p{L})the )?${areaPattern(name)}`, "giu"), ""), text).replace(/(?<!\p{L})\p{L}{1,4}(?!\p{L})/u, "").match(/\p{L}/u) === null;

const OUTDOORS = {
  garden: /garden|garten|gärten|jard[ií]n|jardim|giardin|\btuin|ogr[óo]d|gr[ăa]din|bahçe|(?<!\p{L})сад|حديقة|باغ|باغیچہ|बगीच|বাগান|정원|花园|花園|vườn/iu,
  balcony: /balcon|balcón|balkon|varanda|veranda|terra[sz]|балкон|شرفة|بلكونة|بالکن|बालकनी|বারান্দা|발코니|阳台|陽台|ban công/iu,
};

/** The value of one field in a few words about it, or undefined. */
export function readValue(field, words) {
  if (field === "home_outdoor") {
    // "Balcony or garden" repeats the question.
    const named = Object.keys(OUTDOORS).filter((one) => OUTDOORS[one].test(words));
    return named.length === 1 && !WITHOUT.test(words) ? named[0] : undefined;
  }
  const plain = valueIn(field, words);
  if (plain !== undefined) return plain;
  if (field === "want_areas") return areasNamed(words).join(", ") || undefined;
  if (/_(?:lift|pets|lift_ok)$/.test(field) && /\b(?:pets?|cats?|dogs?|lift)\b/i.test(words)) return /\b(?:no|not|without|never)\b|n't\b/i.test(words) ? "no" : "yes";
  return field.startsWith("move_") ? monthDay(words, field === "move_to") : undefined;
}
