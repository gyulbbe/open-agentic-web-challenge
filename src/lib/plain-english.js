// "theres 4 of us, 2bed on the second flr, payin five hundred and forty a mnth": rules that had
// to know every way to type that would never end. So this file first writes a text in one
// spelling: one word for each thing, digits for every number and £ before every amount. Each
// letter remembers where it came from, so a fact can still show the writer's own words.

const ONES = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" ");
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const DIGIT = ONES.slice(0, 9).join("|");
const TEN = TENS.join("|");
const BELOW_100 = `(?:(?:${TEN})(?:[- ](?:${DIGIT}))?|${ONES.join("|")})`;
/** "Two", "forty-five", "four hundred and sixty five" and, as people say a rent, "six fifty". */
const HUNDREDS = `(?:an?|${DIGIT}) hundred(?:(?: and)? ${BELOW_100})?`;
const NUMBER = `(?:(?:an?|one) thousand(?:(?: and)? (?:${HUNDREDS}|${BELOW_100}))?|${HUNDREDS}|(?:${ONES.slice(2, 9).join("|")}) (?:${TEN})(?:[- ](?:${DIGIT}))?|${BELOW_100})`;
const ORDINALS = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth twenty-first twenty-second twenty-third twenty-fourth twenty-fifth twenty-sixth twenty-seventh twenty-eighth twenty-ninth thirtieth thirty-first".split(" ");
/** How somebody puts right what they have just said: "seven hundred, no, hang on, six fifty". */
const NO_WAIT = "(?:,| -|\\.)? (?:(?:oh |well |ah )?(?:no|sorry|wait|i mean|or rather|scratch that|correction|make that|i tell a lie)\\b[,.]?)(?: (?:(?:no|wait|sorry|hang on|hold on|i mean|actually|it's|it is|make (?:it|that)|that was (?:last (?:year|month|week)|before)|we said|say|the)\\b[,.]?)){0,4} ";
const MONTHS = "january february march april may june july august september october november december".split(" ");
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\b";

/** What "six hundred and twenty" comes to. */
function countOf(words) {
  const [thousand, rest] = words.toLowerCase().split(/ thousand(?: and)?/);
  if (rest !== undefined) return 1000 + (rest && countOf(rest.trim()));
  let sum = 0;
  for (const word of words.toLowerCase().split(/[- ]+/)) {
    const [one, ten] = [ONES.indexOf(word) + 1 || (/^an?$/.test(word) ? 1 : 0), 10 * (TENS.indexOf(word) + 2)];
    if (word === "hundred") sum *= 100;
    else if (one) sum += one;
    else if (ten > 10) sum = (sum && sum < 10 ? 100 * sum : sum) + ten;
  }
  return sum;
}

/** The amounts from twenty up that a text has in English words, such as "six hundred and eleven", and where they stand. */
export const amountsInWords = (text) => (/ty\b|hundred|thousand/i.test(text) ? [...text.matchAll(new RegExp(`\\b${NUMBER}(?![\\p{L}\\d_])`, "giu"))] : [])
  .filter(({ index, 0: words }) => /ty\b|hundred|thousand/i.test(words) && !/^(?: and)? (?:something|odd)\b/i.test(text.slice(index + words.length))).map(({ index, 0: words }) => ({ amount: countOf(words), start: index, end: index + words.length }));

/** A day as YYYY-MM-DD, or a whole month as YYYY-MM. The town lives in 2027. */
function dateOf(day, name, year = "2027") {
  const month = MONTHS.findIndex((one) => one.startsWith(name.toLowerCase().slice(0, 3))) + 1;
  return `${year}-${String(month).padStart(2, "0")}${day ? `-${day.padStart(2, "0")}` : ""}`;
}

/** Long words that people mistype, and what they mean. One letter may be wrong, missing or too many, or two may have changed places. */
const LONG = "bedroom bedrooms balcony apartment elevator stretch flight flights anywhere allowed january february september october november december landlord boyfriend girlfriend daughter daughters husband".split(" ");
export function mistyped(word, meant) {
  if (word[0] !== meant[0] || Math.abs(word.length - meant.length) > 1) return false;
  let at = 0;
  while (at < word.length && word[at] === meant[at]) at += 1;
  const [rest, right] = [word.slice(at), meant.slice(at)];
  return rest.slice(1) === right.slice(1) || rest.slice(1) === right || rest === right.slice(1) || (rest[0] === right[1] && rest[1] === right[0] && rest.slice(2) === right.slice(2));
}

/** What may stand between a number and the thing that it counts, and the things that people count here. */
const KIND_OF = "(?:real|proper|separate|good|double|single|small|spare|decent|big|nice|extra|more|little|young|other|grown-up|adult|teenage|elderly|whole|full|tiny|cosy|lovely|actual|normal)";
const COUNTED = "(?:bed|flights?|floors?|people|persons?|adults?|child(?:ren)?|kids?|sons?|daughters?|boys?|girls?|bab(?:y|ies)|toddlers?|teenagers?|cats?|dogs?|pets?|parents?|widower|widow|human|ppl)";

/** What stands in front of a list: "FROM → 1-bed in Millrace", "[WANT] all areas". */
const LABELS = "from|to|now|today|tomorrow|have|current(?:ly)?|next|want(?:ed)?|need(?:ed)?|looking for|who|when|where|offer(?:ing)?|moving|move";

const word = (from, to) => [new RegExp(`\\b(?:${from})\\b`, "gi"), to];
/** In this order. What a later rule needs, an earlier one has written. */
const RULES = [
  [/[\u2018\u2019\u201a\u02bc`´]/g, "'"], [/[\u2010-\u2015]/g, "-"], [/(?<=\d)[,.](?=\d{3}(?!\d))/g, ""], [/([a-z])(?=(?:Rent|Beds?|Stairs|Lift|Area)\b)/g, (one) => `${one} `],
  [/(?<!\b(?:says?|said|pets?|answer(?:ed)?|is|was|,|a) )\bno\.(?= ?\d(?! ?-?(?:bed|b\/?r|double|flight))| is\b)/gi, "number"],
  // How people type.
  word("tow(?= (?:bed|flight|people|of us|kids|children|cats|dogs))", "two"), word("thre|tree(?= (?:bed|flight))", "three"), word("fuor|foru", "four"), word("fvie|fiev", "five"),
  word("im", "I'm"), word("ive", "I've"), [/(?<![\p{L}'])'?til'?(?![\p{L}'])/giu, "till"], word("apirl|arpil|aprill|aprl", "April"), word("agust|augst|augus", "August"), word("juley|jully", "July"), word("(?:id)(?= (?:like|love|need|want|prefer|take|be|pay|go))", "I'd"), word("weve", "we've"), word("theres|thers", "there's"), word("(that|what|he|she|who|where)s", (_, who) => `${who}'s`), word("its(?! own)", "it's"), word("(do|does|did|ca|wo|sha|need|is|are|have|has|could|would|should|ai)nt", (_, verb) => `${verb}n't`), word("shan't|shall not", "won't"), word("needn't(?: (?:have|be))?", "don't need"), word("dnt", "don't"), word("dugs", "dogs"), word("jst|jus", "just"), word("meself", "myself"), word("cannot|can not", "can't"), word("dinnae", "don't"), word("dae", "do"), word("willnae", "won't"), word("nae", "no"), word("(can|did|is|was|have|has|could|would|does|are)n(?:ae|y)", (_, verb) => `${verb.replace(/can/i, "ca")}n't`),
  [/(?<!\b(?:we|you|they|there|who|which|that) )\bwere (?=(?:\w+ing|in an?|on the|after)\b)|(?<=(?:^|[.,;!?\n]) ?(?:(?:and|but|so|as|cos|because|since) )?)\bwere (?=(?:now |all |just )?(?:[2-9]|two|three|four|five|six|seven|eight|nine)\b)/gi, "we're "],
  [/ ?& ?| \+ ?|(?<=\w)\+(?=\w)| 'n'? | n /gi, " and "], [/\bw\/o\b ?/gi, "without "], [/\bw\/ ?/gi, "with "], [/>= ?/g, "at least "], [/<= ?/g, "up to "],
  // How people talk, and how they fill in a form.
  [/\b(?:um+|er+m?|uh+|let me (?:see|think)|let's see)\b,? ?/gi, ""], [/\b(?:(?:the )?top )?floor \((\d+(?:st|nd|rd|th))(?: floor)?\)/gi, (_, which) => `${which} floor`], [/\b(max|min|approx)\.(?= ?[£\d])/gi, (_, short) => short], [/(?<=[a-z]) ?= ?(?=[a-z£])/gi, ": "], [/\n\s*[*•·–-]\s+/g, ", "],
  [new RegExp(`(?<=^|\\n)[^\\p{L}\\n]*(${LABELS})\\]? ?(?:→|->|=>|:|\\])\\s*`, "giu"), (_, label) => `${label}: `],
  word("r", "are"), word("u", "you"), word("wiv|wi", "with"), word("frm", "from"), word("wnt", "want"), word("ha?v", "have"), word("bf", "boyfriend"), [/(?<=^|[,;:/(|\n] ?)(?:gf|ground)(?= ?(?:[,;/)|\n]|$))/gi, "ground floor"], word("gf", "girlfriend"), word("sum(?:1|one)", "someone"), word("wanna", "want to"), word("gotta", "have to"), word("pls|plz", "please"), word("co[sz]|cuz", "because"), word("(look|liv|pay|mov|com|bring|rent|shar|leav|tak|hav|stay|hop|gett)in'?", (_, verb) => `${verb}ing`), word("getin[g']?", "getting"), [/(?<=\b(?:looking|swap|exchange|trade) )4(?= )/gi, "for"],
  [/\p{L}{6,}/gu, (one) => { const said = one.toLowerCase(); return LONG.includes(said) ? undefined : LONG.find((meant) => mistyped(said, meant)); }],
  [/\bg\w{3,6}(?= ?(?:fl(?:oo?)?rs?|level)\b)/gi, (one) => (mistyped(one.toLowerCase(), "ground") ? "ground" : undefined)],
  // Easter Sunday 2027 is 28 March. A move after Easter begins on the Monday.
  [/\bafter (?:the )?easter(?: (?:weekend|break|sunday))?\b(?! (?:holidays?|egg))/gi, "after 2027-03-29"], [/\b(?<=\b(?:before|by|until|till) )(?:the )?easter(?: (?:weekend|break|sunday))?\b(?! egg)/gi, "2027-03-28"],
  // Days. "The end of April" is the 30th, and "31st May 2027" is a day too.
  [new RegExp(`\\b(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?= ?(?:and|to|until|till|-) ?(?:the )?\\d{1,2}(?:st|nd|rd|th)?(?: of)? (${MONTH})(?:,? (20[23]\\d))?)`, "gi"), (_, day, month, year) => dateOf(day, month, year)],
  [new RegExp(`\\b(${MONTH}) (?:the )?(\\d{1,2})(?:st|nd|rd|th)?( ?(?:and|to|until|till|-) ?)(?:the )?(\\d{1,2})(?:st|nd|rd|th)?\\b(?! ?(?:${MONTH}|flight|bed|people|pound|quid))`, "gi"), (_, month, first, between, last) => `${dateOf(first, month)}${between}${dateOf(last, month)}`],
  [new RegExp(`\\b(${ORDINALS.toReversed().join("|").replaceAll("-", "[- ]")})(?=[ -](?:fl(?:oo?)?rs?\\b|storey|of ${MONTH}))`, "gi"), (one) => { const n = ORDINALS.indexOf(one.toLowerCase().replace(" ", "-")) + 1; return `${n}${["st", "nd", "rd"][n - 1] ?? "th"}`; }],
  [new RegExp(`\\b(?:the )?(?:very )?end of (?:the month of )?(${MONTH})(?: (20[23]\\d))?`, "gi"), (_, month, year) => { const date = dateOf("", month, year); return `${date}-${new Date(Date.UTC(+date.slice(0, 4), +date.slice(5), 0)).getUTCDate()}`; }],
  [new RegExp(`\\b(?:the )?(?:mid|middle of|half ?way through)[ -](?:the month of )?(${MONTH})(?: (20[23]\\d))?`, "gi"), (_, month, year) => dateOf("15", month, year)],
  [new RegExp(`\\b(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${MONTH})(?:,? (20[23]\\d))?`, "gi"), (_, day, month, year) => dateOf(day, month, year)],
  [new RegExp(`\\b(${MONTH}) (?:the )?(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,? (20[23]\\d))?(?! (?:flight|bed|people|pound|quid))`, "gi"), (_, month, day, year) => dateOf(day, month, year)],
  // "May" and "march" are also verbs. As months they have a capital, or a word of time before them.
  [new RegExp(`\\b(?:the )?(?:(?:start|beginning) of )?(?:(?!may|mar)${MONTH}|(?:May|March|Mar)\\b|(?<=\\b(?:in|from|until|till|by|before|after|to|since|and|next) )(?:may|march|mar)\\b)(?: (20[23]\\d))?`, "g"), (all, year) => { const [month] = new RegExp(MONTH, "i").exec(all.replace(/^.*\bof /i, "")); return dateOf(/\bof /i.test(all) ? "1" : "", month, year); }],
  [new RegExp(`\\b(?:the )?((?:start|beginning) of )?(?!may|mar)(${MONTH})(?: (20[23]\\d))?`, "gi"), (_, first, month, year) => dateOf(first ? "1" : "", month, year)],
  // "From 4 January, and by the end of that month."
  [/(?<=\b(\d{4}-\d\d)(?:-\d\d)?\b[^;?!]{0,80}?)\b(?:the )?end of (?:that|the same) month\b/gi, (_, month) => `${month}-${new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate()}`],
  // Numbers. "One" is often no number: "rely on one", "one of them", "no one". And "a one- or two-bedroom flat" leaves half a word out.
  [/\b(\w+)- (?=(?:or|to) \w+[- ]?bed)/gi, (_, first) => `${first} `],
  // Not the "ten" in the Spanish "tenéis".
  [new RegExp(`\\b(?!one\\b(?! (?:hundred|thousand)\\b))${NUMBER}(?![\\p{L}\\d_])`, "giu"), (all) => String(countOf(all))],
  [/\b(\d+)[- ]year[- ]olds?\b/gi, "child"], [/\baged? \d+(?:(?:,| and) \d+)*|\b\d+ (?:years?|months?|weeks?)(?: old\b|(?= and\b))/gi, "old"],
  // One word for each thing.
  word("(?:studio|bed-?sit(?:ter)?)(?:[- ](?:flat|apartment|room))?", "0 bed"), [/(?<=\d) ?-? ?(?:b\/?rs?|bdr?ms?|bhks?|bedders?|bed(?:room(?:ed|s)?|s|ded)?|doubles?|double bedrooms?)\b/gi, " bed"], word("bedrooms?|beds|bdrms?|(?:sleeping|sleep) rooms?|rooms? (?:to sleep in|for sleep(?:ing)?)", "bed"),
  [/\b(\d|one) or (?:more|fewer|less) bed\b/gi, (said, n) => `${n.replace(/one/i, "1")} bed or ${said.split(" ")[2]}`],
  [/\bground(?: floor)? ?(?:to|-|or up to) (?:the )?(\d+(?:st|nd|rd|th)) floor\b/gi, (_, which) => `up to ${which} floor`],
  [/\bfloor (\d) (?:or|to|-) (\d)\b/gi, (_, one, other) => `${one} flight or ${other}`], [/\bwith or without(?: an?| the)? lift\b/gi, "lift ok"],
  // "Any floor up to 2nd".
  [/\b((?:up to|max(?:imum)?|above|below|beyond|higher than|at most|only)(?: the)?) (\d(?:st|nd|rd|th))\b(?! (?:floor|bed|of|month|day|week|child|baby|time))/gi, (_, how, which) => `${how} ${which} floor`],
  // "We'd be content with a single bedroom" counts it, and "a double and a single bedroom" tells its size.
  [/\b((?:content|happy|fine|ok|okay|do|manage|cope|get by|only|just|need|want|have|had|got|share|shared|sharing) (?:with )?(?:just |only )?)a single bed\b(?! (?:and|or)\b)/gi, (_, how) => `${how}1 bed`],
  // "One more bedroom" is not one bedroom, and "two more" are not two.
  [/\b(?:one|1|an?) (?:more|extra|additional|further|other|spare) bed\b|\banother bed\b/gi, "more bed"],
  [new RegExp(`\\b(?:one(?=[ -](?:${KIND_OF}[ -])*${COUNTED}\\b| (?:or|to) (?:maybe |even )?2\\b)|(\\d+)(?! (?:more|extra) bed\\b)(?=[ -](?:${KIND_OF}[ -])+${COUNTED}\\b))(?:[ -]${KIND_OF}\\b)*[ -]?`, "gi"), (_, n = "1") => `${n} `],
  word("apartments?|appt?s?|houses?|maisonettes?|places?|homes?|property|properties|flats", "flat"), word("lifts?|elevators?", "lift"), word("walk-?up", "no lift flat"),
  word("fl(?:oo?)?rs?|storeys?|stories|(?<=\\d(?:st|nd|rd|th) |\\bany )fl", "floor"), [/\bfloor ?: ?ground\b(?: floor)?/gi, "ground floor"], word("(?:gr|grn?d|ground|street)[- ]?(?:floor|level)|bottom floor|grnd|groundfloor|gff|(?<=\\blift or )ground(?! floor)|ground(?= or (?:an? )?lift\\b)", "ground floor"), word("(?:flights?|lots?|sets?)(?: of (?:stairs|steps))|flights?", "flight"), word("an?(?: single)? flight", "1 flight"),
  [/\b(\d+) floor (?:up|above)(?: (?:the )?(?:ground floor|ground|street(?: entrance)?|entrance|shop))?\b/gi, (_, n) => `${n} flight up`], [/\b(\d|one) staircases?\b/gi, (_, n) => `${n.replace(/one/i, "1")} flight`], word("staircases?|stair|steps?|stairs", "stairs"), word("(?:not (?:a|one) single|not (?:a|one)|zero|0|without (?:any|a)?|free of) ?stairs|stairs[- ]free", "no stairs"),
  word("(?:kitt(?:en|ie)|cat|dog|pupp(?:y|ie)|pup|rabbit|bunny|bunnie|hamster|guinea pig|parrot|budgie|tortoise|greyhound|spaniel|labrador|terrier|whippet|poodle|collie|retriever|pug|husky|corgi|beagle|dachshund|ferret|gerbil|snake|lizard|gecko|canary|bird|hen|pet|animal)s?", "pet"),
  [/\bpet[- ]friendly\b/gi, "pet allowed"],
  word("zero(?= (?:pet|yard|patio|garden|balcony|lift)\\b)", "no"), word("yard|patio|grdn|gdn|gardens|(?:patch|bit|piece) of (?:earth|ground|land|lawn|grass|green|garden)", "garden"), word("(?<=\\bbed |\\bend |\\bmid[ -])terraced?(?: flat)?|terraced flat", "flat"), word("terrace|balconies|veranda", "balcony"), word("out(?:side|door) (?:space|area)|places? outside|flat outside|somewhere (?:to sit )?outside|out(?:side|doors) of (?:my|our) own", "outside space"), [/\bnothing (?:outside|outdoors)(?= ?(?:$|[.,;:!?)\n]|(?:and|but|at all|either|whatsoever)\b))/gi, "no outside space"],
  word("neighbou?rhoods?|districts?|locations?", "area"),
  word("ppl|persons|occupants?|tenants moving|movers", "people"), word("hubby", "husband"), word("missus|missis", "wife"), word("lad", "son"), word("lass", "daughter"), word("bairns|nippers|little ones|kiddies", "kids"),
  // Money.
  word("m(?:n?th|o)(?:ly)?", "month"), word("wks?", "week"), [/(?<=\d) ?(?:pounds?|quid|bucks|gbp|squid|sterling)\b/gi, "#"], [/£ ?(\d+)(?:\.\d\d?)?#?/g, (_, amount) => `£${amount}`], [/\b(\d+)(?:\.\d\d)?#/g, (_, amount) => `£${amount}`],
  [/(?<=\d) ?(?:p\.c\.m\.|p\.m\.|p\.?\/?c?\.?m\b|(?:in |for )?(?:a|per|each|every|the) (?:calendar )?month\b|\/ ?month\b|monthly\b|(?:for )?month\b)/gi, " a month"], [/(?<=\d) ?(?:p\.w\.|p\.?\/?w\b|(?:in |for )?(?:a|per|each|every|the) week\b|(?:for|in) week\b|\/ ?week\b|weekly\b|week\b)/gi, " a week"],
  [/(?<![\d£-])(\d{2,4})(?= a (?:month|week)\b)/g, (_, amount) => `£${amount}`],
  // "I told you two flights up to my flat but it's three": the second number is the right one.
  [/£\d+([^.;?!\d£]{0,30}?),? but (?:it's|it is) (?:actually |really |now |only )?£?(\d{2,4})\b(?! \w+ floor)/gi, (_, thing, right) => `£${right}${thing}`],
  // And whoever talks to a phone says both.
  [new RegExp(`(?<![\\d-])£?\\d{2,4}(?: a (?:month|week))?${NO_WAIT}(£?\\d{2,4}(?: a (?:month|week))?)(?![\\d-])`, "gi"), (_, right) => right],
  [new RegExp(`(?<![\\d-])\\d{4}-\\d\\d(?:-\\d\\d)?${NO_WAIT}(\\d{4}-\\d\\d(?:-\\d\\d)?)`, "gi"), (_, right) => right],
  [new RegExp(`(?<=\\b(?:we're|we are|i'm|i am|there's|there are) )\\d${NO_WAIT}(\\d)(?![\\d-])`, "gi"), (_, right) => right],
  [/(?<![£\d-])\b\d+( (?:flight|bed|people)\b[^.;?!\d£]{0,30}?),? but (?:it's|it is) (?:actually |really |now |only )?(\d|one)\b(?! (?:flight|bed|floor|people|of)\b)(?![\d-])/gi, (_, thing, right) => `${/one/i.test(right) ? 1 : right}${thing}`],
];

/** A text in one spelling, and the way back to what was written. */
export class PlainEnglish {
  constructor(written) {
    this.written = written;
    this.text = written;
    this.from = Array.from({ length: written.length }, (_, i) => i);
    this.to = this.from.map((i) => i + 1);
    for (const [pattern, by] of RULES) this.rewrite(pattern, by);
  }

  rewrite(pattern, by) {
    const now = { text: "", from: [], to: [] };
    let at = 0;
    const copy = (end) => { now.text += this.text.slice(at, end); now.from.push(...this.from.slice(at, end)); now.to.push(...this.to.slice(at, end)); at = end; };
    for (const hit of this.text.matchAll(pattern)) {
      const words = typeof by === "string" ? by : by(...hit);
      if (words === undefined || !hit[0]) continue;
      copy(hit.index);
      at = hit.index + hit[0].length;
      now.text += words;
      now.from.push(...Array(words.length).fill(this.from[hit.index]));
      now.to.push(...Array(words.length).fill(this.to[at - 1]));
    }
    copy(this.text.length);
    Object.assign(this, now);
  }

  /** What the writer wrote where the plain text has these letters, from the beginning of a word on. */
  quote(start, end) {
    if (end <= start) return "";
    let from = this.from[start];
    while (/^[\p{L}'’]{2}$/u.test(this.written.slice(from - 1, from + 1))) from -= 1;
    return this.written.slice(from, this.to[end - 1]).trim();
  }
}
