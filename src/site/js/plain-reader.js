// Reads simple English about a home with patterns. The demo voice reads with it, so that
// people without a model can still type their own words. It also gives a second opinion when
// a small model copies the right words but writes no usable value. A real model reads more.

import { areaPattern } from "../lib/areas.js";
import { householdOf } from "../lib/household.js";
import { monthDay } from "../lib/months.js";
import { nowOrNext } from "../lib/now-or-next.js";
import { joinThousands, plainDigits } from "../lib/numbers.js";
import { bedroomsIn } from "../lib/rooms.js";
import { FIELDS, homeNumbersIn, openIn } from "../lib/swap-card.js";

const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };
const N = "(\\d+|one|two|three|four|five|six)";
/** "2 bed", "two bedrooms", "2BR". */
const BED = "(?:bed(?:room)?s?|brs?\\b)";
const NOT = "\\b(?:not|never|cannot|\\w+n['’]t|dont|cant|wont)";
/** One room for everything has no bedroom. "Not a studio" and "I don't want to live in a studio" ask for more. */
const STUDIO = `(?<!(?:\\bno|${NOT})(?: (?:really|live|living|want|need|like|be|to|in|an?|another))* |\\b(?:more|bigger|larger) than (?:an? )?)\\b(?:studio|bed-?sit(?:ter)?)\\b`;
const SMALL = "(?:[1-9]|one|two|three|four|five|six)";
const FEW = "(?<![\\d£a-z])([1-9]|one|two|three|four|five|six)(?!\\d)";
/** "2 or 3", "2-3" and "between two and three". The last group is the higher number, and one of the others the lower. */
const upTo = (one) => `(?:${one} ?(?:to|or|-|–) ?|between ${one} and )?${one}`;
/** What Saltmere calls its areas, and how its home numbers begin. */
const areaNames = ["harbour", "ropewalks", "canalside", "millrace", "northgate", "hill"];
const prefixes = ["HR", "MC", "SB", "CQ"];
/** A desk that the visitor adds brings its own. Longer names go first: "Hill Street" is not the Hill. */
export function learnDesk({ prefix, areas }) {
  prefixes.push(prefix);
  areaNames.push(...Object.values(areas).map((name) => name.toLowerCase()));
  areaNames.sort((a, b) => b.length - a.length);
}
/** Harbour Row Homes and Millrace Housing Co-op are landlords, not places to live. */
const anArea = () => `(${areaNames.map(areaPattern).join("|")})(?! (?:row|housing)\\b)`;
/** The areas that a stretch of words names. */
const namedIn = (words) => areaNames.filter((name) => new RegExp(`\\b${areaPattern(name)}\\b`, "i").test(words));
/** The first home number in a text, also when somebody writes "HR 12" or "hr-12". */
const homeNumberIn = (text) => new RegExp(`\\b(?:${prefixes.join("|")})[ -]?\\d{1,5}\\b(?!-)`, "i").exec(text)?.[0];
const asNumber = (written) => written.toUpperCase().replace(/[ -]?(?=\d)/, "-");
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const MONTH = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b";
const DAY = "(?:the )?(\\d{1,2})?(?:st|nd|rd|th)?(?: of)? ?";
const FLOORS = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, "1st": 1, "2nd": 2, "3rd": 3, "4th": 4, "5th": 5 };
const FLOOR = `(${Object.keys(FLOORS).join("|")}) floor`;
const number = (text) => COUNT[text.toLowerCase()] ?? Number(text);
const rule = (field, pattern, value) => ({ field, pattern: new RegExp(pattern, "i"), value: typeof value === "function" ? value : () => value });
const areaRule = (field, before) => ({ field, get pattern() { return new RegExp(`${before}${anArea()}\\b`, "i"); }, value: (m) => m[1] });

/** The day a month name stands for: its first day, or its last after "end of". */
function dayOf(day, month, end) {
  const at = MONTHS.findIndex((name) => name.startsWith(month.toLowerCase().slice(0, 3))) + 1;
  const last = new Date(Date.UTC(2027, at, 0)).getUTCDate();
  return `2027-${String(at).padStart(2, "0")}-${String(day ? Number(day) : end ? last : 1).padStart(2, "0")}`;
}

/** Before October is until the end of September. "Not before October" is from October. */
const NOT_BEFORE = `${NOT}\\b[^.,;]{0,30}\\bbefore (?:the )?(?:start of |beginning of )?${MONTH}`;
const BEFORE = `(?<!${NOT}\\b[^.,;]{0,30}\\b)before (?:the )?(?:start of |beginning of )?(${MONTHS.slice(1).join("|")})`;
const endBefore = (match) => dayOf("", MONTHS[MONTHS.indexOf(match[1].toLowerCase()) - 1], true);

/** Words that ask for a home. "Tell me about MC-08" does not say where the writer lives. */
const ASKS_FOR = new RegExp([
  "\\b(?:tell|show|give) (?:me|us)\\b", "\\babout (?:home |flat )?[A-Z]{1,4}-\\d", "^\\W*(?:please |(?:can|could|would) you (?:please )?)?ask\\b",
  "(?<!\\p{L})(?:zeig|erzähl|muéstr|enséñ|cuént|montrez|mostr|pokaż|powiedz|vertel)\\p{L}*", "(?<!\\p{L})(?:sag|sagen|montre|dime|dimmi|dis-moi|dites-moi|diga-me|toon|laat)(?!\\p{L})",
].join("|"), "iu");
const clauses = (text) => text.split(/[.!?,;\n]/);

/** True when a text says that the writer lives in this home. "HR 12" is HR-12. */
export function namesOwnHome(text, number) {
  const named = new RegExp(`\\b${number.replace("-", "[ -]?")}\\b`, "i");
  return clauses(text).some((part) => named.test(part) && !ASKS_FOR.test(part));
}

/** What somebody says of the home "#" when it is their own. "Can I live in MC-08?" asks for another one. */
const THEIRS = new RegExp([
  "(?<!\\b(?:can|could|may|might|would|will|shall|should|do|did|if|when|to|where) )\\b(?:i|we)(?:['’]m| am|['’]re| are)?(?: (?:now|currently|still|also|just))*(?: (?:the )?(?:live|living|rent|renting|stay|staying|tenants?)\\b[^#]{0,25}| (?:in|at) )(?:(?:home|flat|house|number) )*#",
  "\\b(?:my|our) (?:(?:own|current|present) )?(?:home|flat|house|place|address|door|number)(?: (?:now|number))?(?:['’]s| is)?(?: (?:number|in|at))?[: ]*#",
  "#(?: is|['’]s) (?:mine|ours|(?:my|our) (?:(?:own|current|present) )?(?:home|flat|house|place)|where (?:i|we) live)\\b",
].join("|"), "i");

/** The number of the home in which an English text says that the writer lives, or "". The landlord may be nobody we know. */
export function livesIn(text) {
  for (const part of clauses(text)) {
    const written = homeNumberIn(part) ?? homeNumbersIn(part)[0];
    if (written && !ASKS_FOR.test(part) && THEIRS.test(part.replace(written, "#"))) return asNumber(written);
  }
  return "";
}

/** People whom somebody lives with. A baby on the way is not there yet. */
const KIN = "(?:partner|wife|husband|girlfriend|boyfriend|fianc[ée]e?|spouse|sons?|daughters?|kids?|child(?:ren)?|bab(?:y|ies)|toddlers?|teen(?:ager)?s?|twins|mum|mom|mother|dad|father|parents?|sisters?|brothers?|grand(?:son|daughter|mother|father|child|children|parents|ma|pa)s?|nan|gran|nieces?|nephews?|aunt|uncle|cousins?|friends?|flatmates?|lodger|boys?|girls?|adults?)\\b(?!\\W+(?:is |are )?(?:on the way|due|coming))";
const MEMBER = `(?:me|myself|i|(?:an? )?couple(?! of)|(?:an? )?single (?:mum|mom|mother|dad|father|parent)|(?:the )?${SMALL} of us|(?:(?:my|our|an?|the|other|grown-up|adult|teenage|little|young|older|elderly|${SMALL}) ){0,4}${KIN})\\b`;
const TOGETHER = "(?:,? (?:and|with|plus|have|have got|(?:live|living)(?: here| alone| together)? with) |, | & | ?\\+ ?)";
/** "Me and my two kids", "a couple with a baby", "two adults and one child". */
const HOUSEHOLD = `\\b${MEMBER}(?:${TOGETHER}${MEMBER})+`;
/** These words alone leave open how many there are. */
const SEVERAL = /\b(?:sons|daughters|kids|children|babies|toddlers|teens|teenagers|sisters|brothers|grand\w+s|grandchildren|nieces|nephews|cousins|friends|flatmates|boys|girls|adults)\b/i;

/** How many people such a list names, or undefined. "My kids and me" can be any number, and "I have two kids" leaves a partner open. */
function headcount(list) {
  if (/^i have\b/i.test(list)) return undefined;
  const members = list.match(new RegExp(MEMBER, "gi"));
  // Two brothers are not the writer's household unless the writer is in it.
  if (!members.some((one) => /^(?:me|myself|i)$|couple|single|\bus$|\badults?$/i.test(one))) return undefined;
  const counts = members.map((one) => {
    const named = new RegExp(`\\b${N}\\b`, "i").exec(one);
    return named ? number(named[1]) : /couple|twins|parents$/i.test(one) ? 2 : SEVERAL.test(one) ? NaN : 1;
  });
  const sum = counts.reduce((all, one) => all + one, 0);
  return Number.isNaN(sum) ? undefined : sum;
}

const PET = "(?:pets?|cats?|dogs?|animals?)";
/** "I can't leave my dog", "not without the cat". */
const KEEPS_PET = `${NOT}\\b[^.,;]{0,24}\\b(?:without|leave|leaving|give up|give|giving up|part with) (?:the|my|our) (?:cat|dog|pet)s?\\b`;
/** A pet that is gone, or stays behind. "We don't have a cat any more" and "the dog died" tell of no pet. */
const NO_PET = [
  "(?:don['’]?t|dont|do not|doesn['’]?t|no longer|never) (?:really |actually |even )?(?:have|own|keep|got) (?:an? |any |the |our |my |that )?(?:pets?|cats?|dogs?)\\b",
  "(?:haven['’]?t|have not|hasn['’]?t|ain['’]?t) (?:got )?(?:an? |any )?(?:pets?|cats?|dogs?)\\b",
  "\\b(?:the|my|our|his|her) (?:old |little |poor )?(?:cat|dog|pet)s? (?:(?:has|have|had|is|was|sadly|just|recently|already) )*(?:died|dead|gone|put down|rehomed|given away|passed (?:away|on)|(?:stay|live)(?:s|ing)? (?:here|behind|with(?! (?:me|us)\\b)))\\b",
  "\\b(?:the|my|our) (?:cat|dog|pet)s? (?:won['’]?t|will not|isn['’]?t|is not|aren['’]?t|are not|doesn['’]?t|does not|can['’]?t|cannot) (?:be )?(?:com(?:e|ing)|mov(?:e|ing)|with)\\b",
  "\\b(?:gave|given|giving|give|lost|rehomed|rehoming|got rid of|leave|leaving|left) (?:the|my|our) (?:cat|dog|pet)s?\\b(?: (?:away|up|behind))?",
  "(?:won['’]?t|will not|not) (?:be )?(?:bring(?:ing)?|tak(?:e|ing)|hav(?:e|ing)|get(?:ting)?) (?:an? |any |the |our |my )?(?:pets?|cats?|dogs?)\\b",
  "\\bwithout (?:an? |any |the |our |my )?(?:pets?|cats?|dogs?)\\b", "\\bno (?:more )?(?:pets?|cats?|dogs?) (?:any ?more|now|with (?:me|us)|of (?:my|our) own|(?:is |are )?com(?:es?|ing))\\b",
].join("|");
const LIFT = "(?:lift|elevator)\\b";
/** Behind an amount. The sum for the month is done in rents.js. */
const A_WEEK = "(?: ?(?:pounds |quid )?(?:(?:a|per|each|every|/) ?(?:week|wk)|p/?w|weekly)\\b)";
/** "We can't do without a garden" asks for one. */
const CANNOT_DO = `${NOT} (?:(?:do|live|manage|cope|be|go|move) )?`;
const WITHOUT_IT = `(?<!${CANNOT_DO})\\bwithout`;
const ALWAYS = [
  rule("people", HOUSEHOLD, (m) => headcount(m[0])),
  rule("people", `${N} of us|${N} people|family of ${N}`, (m) => number(m[1] || m[2] || m[3])),
  rule("people", "\\b(?:retired|young|old(?:er)?|elderly|married|(?:we're|we are|as) an?) couple\\b(?! (?:of|with|and)\\b| ?\\+)", 2),
  rule("people", `${N} adults?(?:,? (?:and |with )?${N} (?:children|child|kids?))?`, (m) => number(m[1]) + (m[2] ? number(m[2]) : 0)),
  rule("people", `\\b(?:it's |its )?just me\\b(?!${TOGETHER}${MEMBER})|\\b(?:on my own|live alone)\\b(?! with (?!(?:\\w+ )?(?:cat|dog)))`, 1),
  rule("want_pets", KEEPS_PET, "yes"),
  rule("want_pets", NO_PET, "no"),
  rule("want_pets", "pets must be allowed|(?:the|my|our|a) (?:cat|dog) (?:comes|is coming)(?: too)?", "yes"),
  rule("want_pets", "\\b(?:bring|take|add) (?:my|our) (?:cat|dog)s?\\b", "yes"),
  rule("want_stairs_max", "\\b(?:i|we)(?:'m| am| are)? (?:use|in|need|have) a wheelchair\\b", 0),
  rule("want_pets", "(?:have|got|getting|get|adopted|adopting)(?: (?:just|now|also))? (?:an? |two |2 |three |3 )(?:\\w+ )?(?:cat|dog)s?\\b", "yes"),
  rule("move_from", NOT_BEFORE, (m) => dayOf("", m[1], false)),
  rule("want_outdoor", "\\bno (?:balcony|garden|outside space) (?:is )?(?:needed|necessary|required)\\b|\\b(?:don['’]?t|do not|no longer) (?:really )?(?:need|want) (?:an? |any |the )?(?:balcony|garden|outside space)\\b", "no"),
  rule("want_outdoor", `${CANNOT_DO}without (?:an? |my |our )?(?:balcony|garden|outside space)`, "yes"),
  rule("move_from", `(?:from |between )?${DAY}${MONTH} ?(?:to|until|till|and|-|–) ?(?:the )?(?:end of )?(?:\\d{1,2} )?${MONTH}`, (m) => dayOf(m[1], m[2], false)),
  rule("move_to", `${MONTH} ?(?:to|until|till|and|-|–) ?(?:the )?(end of )?${DAY}${MONTH}`, (m) => dayOf(m[3], m[4], !m[3])),
  rule("move_from", `from ${DAY}${MONTH}`, (m) => dayOf(m[1], m[2], false)),
  rule("move_to", `(?:until|till|to) (?:the )?(end of )?${DAY}${MONTH}`, (m) => dayOf(m[2], m[3], !m[2])),
  ...["move_from", "move_to"].map((field, last) => rule(field, `\\bmove (?:out |home |at (?:the )?(?:last (?:minute|moment)|short notice) )?in ${MONTH}`, (m) => dayOf("", m[1], last))),
  rule("move_to", BEFORE, endBefore),
];

/** "I earn £400 a week" tells no rent. */
const EARNS = "\\b(?:(?:earn(?:s|ing)?|make(?! do)|take home|wages?|salary|income|pension|(?<!after )benefits?|allowance|(?:am|are|get|gets|['’]m|['’]re) paid)\\b(?:(?!\\b(?:and|but|pay|rent)\\b)[^.,;!?£\\d]){0,24}|(?:gets?|spend) (?:(?:about|around|only|just) )*)(?:£ ?)?";
/** The words in front of "garden" in "no garden", "we haven't got a garden" and, with other verbs, "I don't need a garden". */
const noSuch = (verbs) => `(?:\\b(?:no|neither|nor)|${WITHOUT_IT}|${NOT})(?: (?:${verbs}|an?|any|the|its|our|own|private|shared|balcony or|garden or))* `;

/** Somebody's work or family is not where they live. */
const ELSEWHERE = "\\b(?:work|works|working|job|school|nursery|hospital|office|daughter|son|sister|brother|mum|mother|dad|father|parents|family|friends?)\\b.{0,16}";

const HOME = [
  rule("home_beds", `${N}[ -]?${BED}`, (m) => number(m[1])),
  rule("home_beds", STUDIO, 0),
  rule("home_lift", `(?:with|there is|there's|by) (?:an? )?${LIFT}|lift to the door`, "yes"),
  rule("home_stairs", `(?:with|there is|there's|by) (?:an? )?${LIFT}|lift to the door`, 0),
  rule("home_stairs", `${N} flights?(?: of stairs)? up`, (m) => number(m[1])),
  // A home has one floor, so the first one named counts.
  rule("home_stairs", `ground floor|no steps|step-free|top floor[ ,]*\\(?(?:the )?(${Object.keys(FLOORS).join("|")})\\b|${FLOOR}|\\bfloor ([1-9])\\b`, (m) => FLOORS[(m[1] || m[2])?.toLowerCase()] ?? Number(m[3] || 0)),
  rule("home_lift", `(?:no|without(?: an?)?) ${LIFT}`, "no"),
  areaRule("home_area", `(?:\\b(?:live|living|rent|renting|flat|house|apartment|place|home|bungalow)|${BED})(?: is| are|,)? (?:in|on|at|by) (?:the )?`),
  areaRule("home_area", `(?<!${ELSEWHERE})(?:in|on|by|near) (?:the )?`),
  rule("home_rent", `(?<!${EARNS})£\\s?(\\d{2,4})(?:\\.\\d\\d?)?(?: a month| ?pcm| per month| ?/ ?month|${A_WEEK})?|(?<!\\b(?:up to|max(?:imum)?|at most) |${EARNS})\\b(\\d{2,3})(?:\\.\\d\\d?)?${A_WEEK}`, (m) => m[1] || m[2]),
  rule("home_rent", `(?<!\\b(?:max(?:imum)?|top|highest|most|new|next) )\\brent(?:['’]s)?,? (?:(?:is|was|to|at|of|now|actually|only|about|around|should be|will be|has|gone|went|goes|going|up|down|rose|risen|increased|changed|wrong|it|it['’]s),? )*£?\\s?(\\d{3,4})\\b`, (m) => m[1]),
  rule("home_rent", "\\b(?:i|we)(?:['’]m| am|['’]re| are)?(?: (?:now|currently|only|already|just|still))* pay(?:ing)?(?: (?:about|around|roughly|only|just|now|rent of|a rent of))* £?\\s?(\\d{3,4})\\b", (m) => m[1]),
  rule("home_pets", `${PET} (?:(?:(?:are|is) )?not|(?:are|is)n['’]?t) (?:allowed|permitted|welcome)|\\bno ${PET}(?:,? (?:or|and) ${PET})? (?:(?:are|is) )?(?:allowed|permitted)|(?<!\\b(?:which|what|any|who)\\b[^.,;!?]{0,24})n['’]t (?:allow|permit) (?:any )?${PET}`, "no"),
  rule("home_pets", `${PET} (?:are )?(?:allowed|ok|welcome|fine)`, "yes"),
  rule("home_outdoor", `(?<!${noSuch("have|got|need|want|mind|use")}|\\bwithout (?:an? |my |our )?)\\b(?:garden|balcony)`, (m) => m[0].toLowerCase()),
  rule("home_outdoor", `${noSuch("have|got")}(?:garden|balcony|outside space)\\b(?! (?:is |are )?(?:needed|necessary|required))`, "none"),
];

const WANT = [
  rule("want_beds_max", `${N}[ -]?${BED},? (?:or|to) (?:even |maybe |perhaps |an? )?${N}(?:[ -]?${BED}|(?=\\W*$))`, (m) => number(m[2])),
  rule("want_beds_max", `${upTo(N)}[ -]?${BED}`, (m) => number(m[3])),
  rule("want_beds_min", `at least ${N}\\b(?! ?(?:flights?|people|pets?|weeks?|months?))`, (m) => number(m[1])),
  rule("want_beds_min", `${STUDIO} ?(?:or|to|/)|(?:or|/) ?(?:an? )?${STUDIO}`, 0),
  rule("want_beds_min", `${upTo(N)}[ -]?${BED}`, (m) => number(m[1] || m[2] || m[3])),
  ...["want_beds_max", "want_beds_min"].map((field) => rule(field, STUDIO, 0)),
  rule("want_stairs_max", `(?:up to|manage|accept) ${N} flights?|${N} flights?(?: of stairs)? (?:at most|max|(?:(?:is|are|would be) )?(?:fine|ok))`, (m) => number(m[1] || m[2])),
  rule("want_stairs_max", "\\b(?:max(?:imum)?|up to) floor ([1-9])\\b", (m) => Number(m[1])),
  rule("want_stairs_max", `\\b(?:otherwise|if not,?) (?:the )?${FLOOR}`, (m) => FLOORS[m[1].toLowerCase()]),
  rule("want_stairs_max", `\\b(?:lower than|below|under) (?:the )?${FLOOR}`, (m) => FLOORS[m[1].toLowerCase()] - 1),
  rule("want_stairs_max", "\\ba flight or two\\b", 2),
  rule("want_stairs_max", "any floor(?! (?:with|if|as long|so long))|stairs (?:don't|do not) (?:matter|bother)", 9),
  rule("want_stairs_max", `\\bground(?: floor)? or (?:the |an? )?${FLOOR}`, (m) => FLOORS[m[1].toLowerCase()]),
  rule("want_stairs_max", `\\bor (?:just |only )?${N} (?:(?:floors?|flights?) )?up\\b`, (m) => number(m[1])),
  rule("want_stairs_max", "\\b(?:no|0) (?:stairs|steps)\\b|step-free|ground floor", 0),
  rule("want_lift_ok", `\\bno ${LIFT}`, "no"),
  rule("want_lift_ok", `(?:an? )?${LIFT} (?:is |would be )?(?:fine|ok|good|essential|needed|required|a must)|(?:or|with) an? ${LIFT}`, "yes"),
  rule("want_rent_max", `(?:up to|at most|no more than|(?:not|n['’]t) (?:pay|afford|spend|go) (?:any )?(?:more than|over|above|higher than)) £\\s?(\\d{2,4})|£\\s?(\\d{2,4}) (?:at most|max|tops)|\\b(\\d{2,3})(?:\\.\\d\\d?)?${A_WEEK}`, (m) => m[1] || m[2] || m[3]),
  rule("want_rent_max", "\\b(?:pay|afford|spend|manage|go(?: up)? to|stretch(?: up)? to)(?: (?:up to|about|around|maybe|at most|as much as|to))* £?\\s?(\\d{3,4})\\b", (m) => m[1]),
  rule("want_pets", "\\bno pets?\\b", "no"),
  rule("want_pets", `(?<!\\bno )${PET} (?:are )?(?:allowed|ok|welcome|fine)`, "yes"),
  rule("want_outdoor", `${WITHOUT_IT} (?:an? |any )?(?:balcony|garden|outside space)`, "no"),
  rule("want_outdoor", "somewhere to sit outside|outside space|(?:with|for|want|need|like|love) an? (?:garden|balcony)", "yes"),
];

/** "Anywhere but the Hill" names the one area that is out. "I don't want to live anywhere but the Hill" names the only one. */
const EXCEPT = {
  field: "want_areas",
  get pattern() { return new RegExp(`(?<!${NOT}\\b[^.,;!?]{0,40})\\b(?:any(?:where| area)|everywhere)(?: else| at all)?,? (?:but|bar|except(?: for)?|apart from|other than|(?:just |but )?not)(?: in| on)? (?:the )?${anArea()}(?:(?:, | or | and )(?:the )?${anArea()})*\\b`, "i"); },
  value: ([words]) => {
    const out = namedIn(words);
    return areaNames.filter((name) => !out.some((one) => name.includes(one) || one.includes(name))).join(", ");
  },
};

/** "Don't forget the Hill" and "why not the Hill?" ask for it. */
const NOT_DENIED = `(?<!${NOT} (?:(?:want|like|have|need) to |ever |just |even )?)`;
/** "I can't move to the Hill before March" only puts it off. */
const LATER = `(?! (?:before|until|till|yet|this|next|right now|by|for (?:now|a while|the moment)|in ${MONTH})\\b)`;
/** "Not Harbour", "we don't want the Hill any more", "Millrace is too far": areas that somebody turns down. */
const OUT = {
  get pattern() {
    const some = `(?:(?:in|on|to|near) )?(?:the )?${anArea()}(?:(?:, (?:the )?${anArea()})*,? (?:or|and|nor) (?:(?:in|on|to|near) )?(?:the )?${anArea()}(?! (?:is|are|would|could|might|sounds?|looks?|works?)\\b))?`;
    const wish = "(?: (?:to|live|move|go|be|back|anything|anywhere|a|home|flat|any))*";
    return new RegExp([
      `(?:(?<!\\b(?:why|if|whether) )\\b(?:not|never)|\\b(?:no longer|except|without|(?<!\\b(?:nothing|nowhere)\\b[^.,;!?]{0,20})than|instead of|no)|${NOT_DENIED}\\b(?:skip|drop|remove|forget|avoid|hate|dislike|(?:leave|rule|cross|take) out))(?: (?:really|want|like|need|to|live|move|go|be|back|any|anywhere))* ${some}\\b(?: (?:any ?more|either))?${LATER}`,
      `(?:${NOT}|\\bdo not) (?:(?:really|even) )?(?:want|like|fancy|need|take|put|include|afford|consider|stand|bear|(?:move|go) to|care for)${wish} ${some}\\b(?: (?:any ?more|either))?${LATER}(?! (?:off|out)\\b)`,
      `${NOT_DENIED}\\b(?:take|leave|cross|rule|strike) ${some} (?:off|out)\\b`,
      `(?:the )?(?:${anArea()}(?: is|['’]s)|${anArea()} (?:and|or) (?:the )?${anArea()} are) (?:out|off|no good|not (?:an option|for (?:me|us))|too (?:far|expensive|dear|pricey|costly|noisy|loud|busy|crowded|rough|dangerous|hilly|steep|high|windy|damp|cold|dark|dirty|boring|posh|remote|isolated|much for (?:me|us|my|our)))\\b`,
    ].map((one) => `(?:${one})`).join("|"), "gi");
  },
};
/** Areas in a row right in front of "not Harbour". */
const IN_FRONT = { get pattern() { return new RegExp(`${anArea()}(?:(?:,| or| and) (?:the )?${anArea()})*,?(?: but| and| just)? ?$`, "i"); } };

/** The words of a sentence before a match in it. */
const before = ({ index, input }) => input.slice(0, index).split(/[.!?;\n]/).at(-1);
/** True when such words are about the home that somebody has now. */
const tellsOfHome = (words) => BACK.test(words) && stretches(words).at(-1).half === "home";
/** "We live in Harbour, not on the Hill" and "we do not live in Harbour" turn nothing down. */
const onlyTells = (one) => (/^(?:not|never|no)\b(?!.*\b(?:want|like|need|move|go)\b)/i.test(one[0]) && tellsOfHome(before(one)))
  || (/^(?:not|never|no longer) live\b/i.test(one[0]) && /\b(?:i|we|do)\s*$/i.test(before(one)));

/** The areas that a text turns down and those that it names as a wish besides, with the words that turn down, or null. */
function areasOut(text) {
  const found = [...text.matchAll(OUT.pattern)].filter((one) => !onlyTells(one));
  if (!found.length) return null;
  const out = found.flatMap(([words]) => namedIn(words));
  const left = areaNames.filter((name) => !out.some((one) => name.includes(one) || one.includes(name)));
  // Whoever turns an area down speaks of the next home from there on, and "Canalside, not Harbour" names the wish in front.
  const rest = text.replace(OUT.pattern, (words) => (found.some((one) => one[0] === words) ? " we want " : words));
  const wishes = stretches(rest, !TURN.test(text.replace(OUT.pattern, " "))).filter(({ half }) => half === "want").map(({ words }) => words);
  for (const one of found) if (!tellsOfHome(before(one))) wishes.push(IN_FRONT.pattern.exec(before(one))?.[0] ?? "");
  const anywhereElse = /\b(?:any ?where|any area|everywhere)\b|\b(?:mind|care) (?:where|which area)\b|\bmatter (?:where|which area)\b/i.test(rest);
  const others = anywhereElse ? left : namedIn(wishes.join(" | ")).filter((name) => left.includes(name));
  return { quote: found[0][0], out, others, value: (others.length ? others : left).join(", ") };
}

/** "The same as now", "same area", "stay here": the next home is to be like this one. */
const SAME = /^\W*(?:(?:i|we)(?:['’]d| would)? (?:like|want|need|prefer)(?: to (?:stay|be|live))? )?(?:(?:in|on|at|about) )?(?:the )?same(?: (?:area|place|neighbourhood|one|number|rent|size|amount|again|as|like|now|today|here|before|mine|this one|i (?:have|pay)))*\W*$|^\W*(?:as|like) now\W*$|^\W*(?:no change|(?:stay )?(?:here|in the area|where (?:i|we) (?:live|am|are)(?: now)?))\W*$/i;
/** True when somebody wants the next home to be like the one they have, in what the page has just asked. */
export const sameAsNow = (text) => SAME.test(text);

/** "Sorry, 3", "make that 650", "I meant the Hill": somebody puts right what they have just said. */
const PUTS_RIGHT = /\b(?:sorry|oops|whoops|correction|typo|(?:i|we) mean(?:t)?|make (?:it|that)|change (?:it|that)(?: to)?|scratch that|should (?:be|have been))\b|^\W*no,? (?=\S{1,12}\W*$)/gi;
/** Without a question on the table these words do it too. */
const PERHAPS = /^\W*(?:actually|rather|better|(?:it|that)(?:['’]s| is))\b/i;
/** More facts than this at once, and nobody can tell which of them is put right. */
const A_FEW = 3;

/** The fields that a message puts right: those that were noted last, or none. */
export function putsRight(text, last, isAsked) {
  if (!last.length || last.length > A_FEW || text.length > 60) return [];
  return text.search(PUTS_RIGHT) >= 0 || (!isAsked && PERHAPS.test(text)) ? last : [];
}

/** An amount and nothing that says whether it is the rent now or the most that somebody could pay. */
const ONLY_AN_AMOUNT = new RegExp(`^\\W*(?:(?:actually|ok|okay|maybe|about|around|yes|and|say|like|make it)\\W+)*£?\\s?\\d{2,4}(?:\\.\\d\\d?)?\\s*(?:quid|pounds|pcm|a month|per month|${A_WEEK})?\\W*$`, "i");
export const onlyAnAmount = (text) => ONLY_AN_AMOUNT.test(joinThousands(text));

/** Any area will do. "I don't mind where, but not the Hill" says something else. */
const ANYWHERE = "\\b(?:(?:don't|dont|do not) (?:really )?(?:mind|care) (?:where|which area)|(?:doesn't|doesnt|does not) (?:really )?matter (?:where|which area))\\b(?! (?:you|he|she|it|they)\\b)(?!,? (?:but|except|as long|so long|if|unless)\\b)";

/** "No lift, 428." No other number in such a story has three digits, except a door's. */
const BARE_AMOUNT = "(?<!\\b(?:flat|number|no\\.?|room) ?)(?<![\\d.,#-])\\b([2-9]\\d{2})(?=[,.;)]|\\s*$)";

/**
 * What else people write when they tell the whole story. In a short message or a question
 * the same words can mean anything, so these rules wait until three facts are certain.
 */
const STORY = {
  always: [
    rule("people", "\\bmy (?:partner|wife|husband|girlfriend|boyfriend|son|daughter|mum|mother|sister|brother) and (?:i|me)\\b", 2),
    rule("people", `single (?:mum|mother|dad|father|parent) (?:with|of) (?:a |my )?(?:${N} )?(?:sons?|daughters?|child|children|kids?|baby)`, (m) => 1 + number(m[1] || "1")),
    rule("people", `we(?:'re| are| will be|'ll be) ${N}(?! bed| flight)\\b`, (m) => number(m[1])),
    rule("want_pets", "(?:cat|dog) (?:must|has to|needs to|will|would) come(?: too)?|(?:got|take|allow|bring|with|and) (?:a|my|our|the) (?:cat|dog)", "yes"),
  ],
  home: [
    rule("home_stairs", `${N} (?:flights?|floors? up)`, (m) => number(m[1])),
    rule("home_lift", `\\b${LIFT}`, "yes"),
    rule("home_stairs", `(?<!no |without )\\b${LIFT}`, 0),
    areaRule("home_area", `(?<!${ELSEWHERE})\\b`),
    rule("home_rent", `(?:pay|rent(?: is)?|costs?) (\\d{3,4})\\b|(?<!${EARNS})\\b(\\d{3,4}) ?(?:a month|per month|/ ?month|pounds|quid|pcm)`, (m) => m[1] || m[2]),
    rule("home_rent", BARE_AMOUNT, (m) => m[1]),
    rule("home_pets", "\\bno pets\\b", "no"),
  ],
  want: [
    ...["want_beds_max", "want_beds_min"].flatMap((field) => [rule(field, `(?:need|want) ${N}(?=[.,;!]|\\s*$)`, (m) => number(m[1])), rule(field, "\\ba second bedroom\\b", 2)]),
    rule("want_stairs_max", `(?:no more than|not more than|max(?:imum)?) ${N} flights?|${N} flights?`, (m) => number(m[1] || m[2])),
    rule("want_stairs_max", `(?:no higher than|up to|not above) (?:the )?${FLOOR}|${FLOOR} (?:max|at (?:most|the (?:most|highest)))`, (m) => FLOORS[(m[1] || m[2]).toLowerCase()]),
    rule("want_stairs_max", "without (?:any )?stairs|(?:can't|cannot|can not) (?:do|manage|climb) (?:the )?(?:stairs|steps)", 0),
    rule("want_stairs_max", "stairs are (?:fine|ok|no problem|not a problem)|any number of stairs|(?:don't|do not) mind (?:the )?stairs", 9),
    rule("want_stairs_max", `(?:need|want|with|and) (?:an? )?${LIFT}|\\bor ground\\b`, 0),
    rule("want_lift_ok", `(?:need|want|with|and|or|there's|there is) (?:an? )?${LIFT}|\\b${LIFT} or\\b`, "yes"),
    rule("want_rent_max", "£\\s?(\\d{3,4})", (m) => m[1]),
    rule("want_rent_max", "(?:max(?:imum)?|up to|budget(?: of| is)?|pay|afford|most|(?:no|not) more than) (\\d{3,4})\\b|\\b(\\d{3,4}) ?(?:pounds|quid|a month|per month|/ ?month|max|tops|at most)", (m) => m[1] || m[2]),
    rule("want_rent_max", BARE_AMOUNT, (m) => m[1]),
    rule("want_pets", "\\b(?:cat|dog)\\b", "yes"),
    rule("want_outdoor", "garden|balcony", "yes"),
    rule("want_areas", `\\bany(?:where| area)\\b|not (?:too |really |that )?(?:fussy|picky|fussed|bothered) (?:(?:about|on|which|what) (?:the )?area|where)|${ANYWHERE}`, "any"),
  ],
};

/** A "no" that counts something, and not "no thanks" or "no idea". */
const NO_OF_IT = "\\bno\\b(?! (?:thanks?|thank you|idea|clue|way|problem|limit|preference|maximum|matter|more|less|worries|need|one|question|sorry|i|we|that|this|it)\\b)";
/** Somebody who counts the steps to their door. A flight has about this many. */
const STEPS_IN_A_FLIGHT = 16;

/** Answers to the page's own questions can be short: "3", "Harbour", "£500". */
const SHORT = [
  rule("home_beds", `^\\D{0,20}?${FEW}\\b`, (m) => number(m[1])),
  rule("home_beds", "\\b(?:none|zero|0|no (?:separate )?bedrooms?)\\b", 0),
  rule("want_beds_max", `${upTo(FEW)}\\b`, (m) => number(m[3])),
  rule("want_beds_min", `${FEW}\\b`, (m) => number(m[1])),
  ...["want_beds_max", "want_beds_min"].map((field, first) => rule(field, "\\b(?:any(?: number)?|no preference|(?:don['’]?t|do not) (?:mind|care)|(?:doesn['’]?t|does not) matter)\\b", first ? 1 : FIELDS.want_beds_max.max)),
  rule("home_stairs", "\\b(\\d{1,2}) (?:steps|stairs)\\b", (m) => Math.ceil(Number(m[1]) / STEPS_IN_A_FLIGHT)),
  rule("home_stairs", `\\b(?:none|ground|lift)\\b|${NO_OF_IT}`, 0),
  rule("home_stairs", `${FEW}\\b`, (m) => number(m[1])),
  rule("want_stairs_max", "\\b(?:any(?: number)?|all of them|no (?:limit|preference|maximum|problem)|(?:don['’]?t|do not) (?:mind|care)|(?:doesn['’]?t|does not) matter|as many as)\\b", 9),
  rule("want_stairs_max", `\\b(?:none|ground)\\b|${NO_OF_IT}`, 0),
  rule("want_stairs_max", `${FEW}\\b`, (m) => number(m[1])),
  areaRule("home_area", "\\b"),
  rule("home_rent", "(\\d{2,4})", (m) => m[1]),
  rule("want_rent_max", "(\\d{2,4})", (m) => m[1]),
  rule("want_areas", "\\b(?:any|anywhere)\\b", "any"),
  rule("want_pets", `\\bno ${PET}\\b`, "no"),
  rule("want_pets", `\\b${PET}\\b`, "yes"),
  rule("move_from", `\\b${MONTH}`, (m) => dayOf("", m[1], false)),
];
/** What people say of their next home whatever the page has just asked. */
const UNASKED = [
  rule("want_areas", "^\\W*(?:(?:really|well|i don't mind,?|we don't mind,?) )?any ?(?:where|area)\\b|" + ANYWHERE, "any"),
  rule("want_rent_max", "\\b(?:max(?:imum)?|up to|at most|no more than|budget|limit)\\D{0,12}(\\d{3,4})\\b|\\b(\\d{3,4}) ?(?:pounds |quid )?(?:max(?:imum)?|tops|at most)\\b", (m) => m[1] || m[2]),
  rule("want_stairs_max", `\\b(?:max(?:imum)?|up to|at most|no more than) ${N} (?:flights?|floors?)\\b|\\b${N} (?:flights?|floors?) (?:max(?:imum)?|tops|at most)\\b`, (m) => number(m[1] || m[2])),
  // Without a word about the home, somebody says it of themselves.
  rule("want_pets", "^\\W*(?:(?:actually|and|sorry|we have|i have),? )*no (?:pets?|cats?|dogs?)\\b", "no"),
];

const TURN = new RegExp(`->|→|\\byours:|\\b(?:needs?|wants?|wanted|looking (?:for|to)|desperate for|hoping to|in need of|my dream|dreaming of|ideally|(?:(?:${N}|an? studio) (?:or|to) (?:an? )?|between ${N} and )?${N}[ -]${BED}(?: in (?:the )?\\w+)? would|an? (?:studio|bedsit) (?:flat )?would|(?:find|show|get) (?:me|us)|search for|would like|would love|hoping for|prefer|interested in|moving to|in exchange for|in return for|(?:i|we)(?:'d| would| could| can)|and (?:could|can|would) (?:pay|live in|take)|happy with|settle for|for something|anything (?:with|in|on)|some(?:thing|where) (?:else )?(?:on|with|in|near|close|smaller|bigger|larger|lower|quieter)|(?:(?<!\\b(?:pay|paying|rent|costs?)\\b(?:(?!\\b(?:and|but)\\b)[^.,;!?]){0,40})for|after) (?:an? )?(?=(?:${SMALL} ?(?:-|to|or) ?)?${SMALL}[ -]?${BED}))\\b`, "i");
const LIMIT = /\b(?:up to|at most|(?:no|not) more than|no higher than|max(?:imum)?|tops|budget|under £|(?:is|would be) (?:ok|enough|the most|all i need|(?:the|my|our) limit)|what (?:i|we)(?:'re| are)? (?:after|want|need))\b/i;
/** "£428 now", "one bedroom now, not two". "Make it two now" is still about the wish. */
const TODAY = new RegExp(`^(?!.*\\bmake (?:it|that)\\b).*(?:\\d|\\b${SMALL}\\b|${STUDIO}).*\\b(?:now(?! that\\b)|currently|at the moment|at present)\\b`, "i");

/** Words that lead back to the home somebody has now, also after a wish. A cat or a child is no home. */
const BACK = /\b(?:mine|have|now):|\bmine (?:is|has|costs)\b|\b(?:my|our) (?:\S+ ){0,3}(?:rent|flat|home|house|place)\b|\b(?:i|we) (?:pay|live|rent)\b|\b(?:(?:i|we|they)(?:'ve| have)|(?:she|he)(?:'s| has))(?: got| currently)?(?: an?| only)? (?=(?:\S+ ){0,2}\S*(?:bed|flat|house|home))|\b(?:currently|moving out of|i'm in|i am in|we're in|we are in|(?:i'm|i am|we're|we are) on (?=(?:the )?(?:ground|top|first|second|third|fourth|fifth|\d(?:st|nd|rd|th))\b))\b/i;

/** True when an English text speaks of the next home. */
export const speaksOfNext = (text) => TURN.test(text) || LIMIT.test(text);

const ALSO = [
  "too(?!\\s+\\p{L})|also|as well|auch|ebenfalls|también|tambien|aussi|également|też|także|również|anche|pure|também|også|också|ook|de asemenea|dahi|ayrıca|myös|také|taky|tiež|također|takođe|szintén|taip pat",
  "тоже|также|також|теж|също|επίσης|גם|أيضا|أيضًا|كذلك|هم|نیز|همچنین|بھی|भी|ਵੀ|cũng",
].join("|");
/** True when a text adds to what was said before: "We'd take Millrace too", "Millrace도 좋아요". */
export const saysAlso = (text) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${ALSO})(?![\\p{L}\\p{M}])|(?<=\\p{Script=Latin})(?:도|も|ও)|也|ด้วย|ก็ได้`, "iu").test(text);

/** The areas that a text names, and the stretch of words they stand in, or null. */
function areasIn(text) {
  const found = [...text.matchAll(new RegExp(`\\b${anArea()}\\b`, "gi"))];
  return found.length ? [found.map((one) => one[1].toLowerCase()).join(", "), text.slice(found[0].index, found.at(-1).index + found.at(-1)[0].length)] : null;
}

/**
 * Cut a text into stretches about the home now and the home next, in the order they stand.
 * A stretch goes on, also over a full stop, until some words turn to the other home.
 */
function stretches(text, wanting) {
  const found = [];
  let half = wanting ? "want" : "home";
  const add = (words, about) => {
    half = about;
    if (found.at(-1)?.half === half) found.at(-1).words += words;
    else if (words) found.push({ half, words });
  };
  for (const piece of text.split(/(?<=[.!?;\n]|,(?=\s))/)) {
    const cues = [["want", TURN], ["home", BACK]].map(([about, words]) => [about, words.exec(piece)?.index ?? -1]).filter(([, at]) => at >= 0).sort(([, a], [, b]) => a - b);
    // "Up to £590" is a wish, also when nothing there says "want".
    if (!cues.length) { add(piece, LIMIT.test(piece) || /\b(?:please|wanted|needed)\W*$/i.test(piece) ? "want" : TODAY.test(piece) ? "home" : half); continue; }
    add(piece.slice(0, cues[0][1]), half);
    cues.forEach(([about, at], i) => add(piece.slice(at, cues[i + 1]?.[1]), about));
  }
  return found;
}

/** "One bedroom, not two" */
const NOT_THAT_MANY = new RegExp(`\\bnot ${N}\\b(?!-)`, "gi");

/** "Not two bedrooms, three", "we don't live in Harbour", "we can't afford £600", "£600 is too much" and "I don't want the flat in Canalside": the text without what is not so. */
const TOO_MUCH = /£?\d{2,4}(?: a (?:month|week)| ?pcm)? (?:is|was|would be|['’]s) (?:(?:far|way|just|a bit|really|still) )*too (?:much|high|dear|expensive|steep)\b/gi;
const withoutDenied = (text) => text.replace(TOO_MUCH, "").replace(new RegExp(`${NOT}(?: (?:really|want|like|fancy|love|take|need))* (?:the|this|that) (?:home|flat|house|one|place|ring|offer|swap) (?:in|on|at|by|near) (?:the )?${anArea()}`, "gi"), "").replace(new RegExp(`(?<!\\bwhy )${NOT}(?: (?:really|live|living|need|want|have|pay|afford|in|on|at|the|a|another))* (?:${N}[ -]?${BED}|studio|£?\\d{3,4}|${anArea()})(?=(?: now| any ?more| a month)?(?:[,;.!]|\\s*$| but\\b))`, "gi"), "");

/** Two rents in a story: when one of them is known, the other one is the other. */
function otherAmount(text, facts, file) {
  const amounts = new Map([...text.matchAll(new RegExp(`(?<!${EARNS})(?:£\\s?(\\d{3,4})\\b(?: a month| ?pcm| per month| ?/ ?month)?|\\b(\\d{3,4}) ?(?:a month|per month|/ ?month|pcm|pounds)\\b)`, "gi"))].map((m) => [m[1] || m[2], m[0]]));
  const [rent, most] = ["home_rent", "want_rent_max"].map((field) => facts.get(field)?.value);
  if (amounts.size !== 2 || Boolean(rent) === Boolean(most) || !amounts.has(rent || most)) return;
  const [other] = [...amounts].filter(([amount]) => amount !== (rent || most));
  // £200 for the van is no rent.
  const share = Number(other[0]) / Number(rent || most);
  if (share > 0.6 && share < 1.8) file(rent ? "want_rent_max" : "home_rent", ...other);
}

/**
 * Read what a text states. Returns facts with the exact words each one comes from.
 *
 * @param {string} written the visitor's message, or a note
 * @param {string} question what the page had just asked, if anything
 * @param {string[]} last the fields that the visitor's last message filled in, which this one may put right
 */
export function readPlainly(written, question = "", last = []) {
  const text = joinThousands(written);
  const facts = new Map();
  const file = (field, value, quote) => { if (!facts.has(field)) facts.set(field, { field, value: String(value), quote: quote.replace(/^[\s,.:;!-]+|\s+$/g, "") }); };
  const apply = (rules, part) => { for (const { field, pattern, value } of rules) { const match = pattern.exec(part); const found = match && value(match); if (match && found !== undefined) file(field, found, match[0]); } };
  const asked = Object.keys(FIELDS).find((field) => FIELDS[field].ask && question.includes(FIELDS[field].ask)) || "";
  // What the page has just said that nobody told it: these are all about the next home.
  const open = openIn(question);
  const own = clauses(text).filter((part) => !ASKS_FOR.test(part)).map(homeNumberIn).find(Boolean) ?? livesIn(text);
  if (own) file("home_number", asNumber(own), own);
  const right = putsRight(text, last, Boolean(asked));
  const wanting = right.length ? right[0].startsWith("want_") : asked.startsWith("want_") || open.length > 0 || /\bmake (?:it|that)\b|\binstead\b/i.test(text);
  const parts = stretches(withoutDenied(text), wanting);
  apply([EXCEPT, ...ALWAYS], text);
  const out = areasOut(text);
  if (out) file("want_areas", out.value, out.quote);
  for (const { half, words } of parts) {
    apply(half === "want" ? WANT : HOME, words);
    const areas = half === "want" && areasIn(words);
    if (areas) file("want_areas", ...areas);
  }
  if (facts.size > 2) {
    apply(STORY.always, text);
    for (const { half, words } of parts) apply(STORY[half], words);
    otherAmount(text, facts, file);
  }
  const short = text.length < 40 && !/\?|[A-Z]-\d/.test(text);
  if (short && question && !asked && facts.size === 1 && !right.length && !BACK.test(text) && !TODAY.test(text)) {
    // With the card filled in, "two bedrooms" is a wish. An amount alone can be either rent.
    if (facts.has("home_beds")) { facts.clear(); apply(WANT.filter(({ field }) => field.startsWith("want_beds")), text); }
    if (onlyAnAmount(text)) facts.clear();
  }
  if (short && asked.startsWith("want_") && sameAsNow(text)) file(asked, "same", text);
  // Nobody lives in two areas: "Harbour or the Hill" is a wish, whatever the page has asked.
  if (short && !facts.size && /, /.test(areasIn(text)?.[0])) file("want_areas", ...areasIn(text));
  if (short && !facts.size && !right.length && !asked.startsWith("want_")) apply(UNASKED, text);
  // The words of one fact do not answer the question as well.
  const rest = [...facts.values()].reduce((left, { quote }) => left.replace(quote, " "), right.length ? text.replace(PUTS_RIGHT, " ") : text).replace(NOT_THAT_MANY, " ");
  if (short) for (const field of right.length ? right : asked ? [asked] : open) if (!facts.has(field)) apply(SHORT.filter((one) => one.field.startsWith(field.replace(/_m(?:in|ax)$/, ""))), rest);
  // While the page fills in the card, a few words may also tell something else than it asked for.
  if (short && asked && !facts.size) { apply(STORY.always, text); apply(STORY[wanting ? "want" : "home"], text); }
  // An area in a short text that comes unasked is a wish, in any language, unless there is a "not" in it.
  const areas = !asked && !facts.size && text.length < 60 && !new RegExp(NOT, "i").test(text) && !WITHOUT.test(text) && nowOrNext(text) !== "home" && areasIn(text);
  if (areas) file("want_areas", ...areas);
  return [...facts.values()];
}

/** The same facts the way website_save_card takes them. */
export const asArguments = (facts) => Object.fromEntries(facts.map(({ field, value, quote }) => [field, field === "home_number" ? value : { words: quote, value: String(value) }]));

/** The same facts the way website_file_note takes them: every field, empty when not stated. */
export const asWholeNote = (facts) => ({ ...Object.fromEntries(Object.keys(FIELDS).map((name) => [name, { words: "", value: "" }])), ...asArguments(facts) });

/**
 * The first to the fifth floor in languages that count from the one above the ground, as people
 * do in Britain. In Ukrainian, Finnish or Korean the first floor is the ground, so they are not here.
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
/** Words that count the stairs themselves, whatever floor it is. */
const FLIGHTS = /\bflights?\b|trepp|tramos?\b|lances?\b/i;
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
  if (/_beds/.test(field)) {
    const counts = bedroomsIn(words);
    // Nought is for a studio, and for "none". Small models also write it when they cannot read a number.
    if (value === 0 && !counts.length && !/^\W*(?:0|no(?:ne)?|zero)\b/i.test(words)) return null;
    return field === "want_beds_min" || counts.length < 2 ? counts[0] : field === "want_beds_max" ? counts.at(-1) : undefined;
  }
  if (field === "people") {
    if (ALONE.test(words.trim())) return 1;
    // "Couple + 1 toddler" names three people. The model may know of more, but not of fewer.
    const together = new RegExp(HOUSEHOLD, "i").exec(words)?.[0];
    const named = together && headcount(together);
    return named > (Number(value) || 0) ? named : undefined;
  }
  if (field === "move_to") {
    const before = new RegExp(BEFORE, "i").exec(words);
    return before ? endBefore(before) : undefined;
  }
  if (!/_stairs/.test(field)) return undefined;
  const only = (names) => { const found = names.flatMap((name, at) => (name.test(words) ? [at + 1] : [])); return found.length === 1 ? found[0] : undefined; };
  const named = only(FLOOR_NAMES);
  if (field === "want_stairs_max") {
    if (NO_STAIRS.test(words)) return 0;
    if (ANY_FLOOR.test(words) && !ANY_LIFT.test(words)) return 9;
    const most = ANY_LIFT.test(words) ? undefined : only(FLOOR_COUNTS);
    if (most) return most;
  } else if (ONLY_A_LIFT.test(words)) return 0;
  // No stairs at all: then it is the ground floor, or there is a lift.
  return value === 0 || FLIGHTS.test(words) ? undefined : named;
}

/**
 * "Secondo piano con ascensore" tells of a lift too, also when a small model files the floor
 * only. Returns the words that say so, or "". A new sentence or a comma ends the search.
 */
export function liftBeside(words, text) {
  if (ONLY_A_LIFT.test(words)) return words;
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
  return (people && householdOf(people, text)) || (readPlainly(text).find((one) => one.field === field && one.value === String(value).trim().toLowerCase())?.quote ?? "");
}

/** The areas that a text in any language names, in its own words: the "Harbour" of "Harbourissa". */
export const areasNamed = (text) => [...new Set(areaNames.map((name) => new RegExp(`(?<!\\p{Script=Latin})${areaPattern(name)}`, "iu").exec(text)?.[0]).filter(Boolean))];

/**
 * The areas in a short message that is not about the home now. Whether they are wanted for the
 * next one, code can tell in English only: "Harbour ist uns zu laut", "Emme halua asua Harbourissa".
 */
export const placesIn = (text) => (text.length > 100 || /[?？؟]\s*$/.test(text) || nowOrNext(text) === "home" ? [] : areasNamed(text));

/** Words about what a landlord allows, in the larger languages. "No pets" without one of them is about the household. */
const PERMITS = /(?<!\p{L})(?:allow|permit|welcome|ok|problem|erlaub|gestatt|dürf|darf|verbot|permis|admit|acept|accept|prohib|autoris|interdi|ammess|consent|vietat|proib|aceit|dozwol|wolno|zakaz|toegest|mogen|verbod|izin|yasak|sallit|kiellet|tillåt|tillat|förbj|forbud|дозвол|заборон|разреш|запрещ|مسموح|ممنوع|مجاز|اجازه|अनुमति)|허용|금지|允许|禁止/iu;
export const aboutPermission = (text) => PERMITS.test(text);

/**
 * "Don't mind where", "anywhere but the Hill" and "not Harbour", which small models leave out or
 * turn round: the areas, and the words. For the last one also which areas are `out`, and which
 * `others` the text names, because what is left depends on the card.
 */
export function anywhere(text) {
  const but = EXCEPT.pattern.exec(text);
  if (but) return { quote: but[0], value: EXCEPT.value(but) };
  const quote = new RegExp(ANYWHERE, "i").exec(text)?.[0];
  return quote ? { quote, value: "any" } : areasOut(text);
}

const OUTDOORS = {
  garden: /garden|garten|gärten|jard[ií]n|jardim|giardin|\btuin|ogr[óo]d|gr[ăa]din|bahçe|(?<!\p{L})сад|حديقة|باغ|باغیچہ|बगीच|বাগান|정원|花园|花園|vườn/iu,
  balcony: /balcon|balcón|balkon|varanda|veranda|terra[sz]|балкон|شرفة|بلكونة|بالکن|बालकनी|বারান্দা|발코니|阳台|陽台|ban công/iu,
};
/** "Kein Balkon", "балкона немає". */
const WITHOUT = /(?<!\p{L})(?:no|not|none|without|nicht|keine?n?|ohne|sin|sans|pas|senza|sem|bez|nie|geen|zonder|fără|yok|немає|нет|без|بدون|لا|नहीं|নেই|없)(?!\p{L})/iu;

/** The value of one field in a few words about it, or undefined. Most of it is for English. */
export function readValue(field, words) {
  if (field === "home_outdoor") {
    // "Balcony or garden" repeats the question.
    const named = Object.keys(OUTDOORS).filter((one) => OUTDOORS[one].test(words));
    return named.length === 1 && !WITHOUT.test(words) ? named[0] : undefined;
  }
  const rules = [...ALWAYS, ...(field.startsWith("want_") ? WANT : HOME), ...SHORT].filter((one) => one.field === field);
  for (const { pattern, value } of rules) {
    const match = pattern.exec(words);
    if (match) return String(value(match));
  }
  if (field === "want_areas") return areasIn(words)?.[0];
  if (/_(?:lift|pets|lift_ok)$/.test(field) && /\b(?:pets?|cats?|dogs?|lift)\b/i.test(words)) return /\b(?:no|not|without|never)\b|n't\b/i.test(words) ? "no" : "yes";
  return field.startsWith("move_") ? monthDay(words, field === "move_to") : undefined;
}
