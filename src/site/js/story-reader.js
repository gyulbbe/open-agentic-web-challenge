// Reads what somebody writes about their home, in English and without a model. First the text
// is put into one spelling (plain-english.js). Then every number, area, lift or pet in it goes
// to the home they have or to the next one, whichever the words around it speak of (cues.js).
// It rather leaves a fact out than get it wrong: the page asks for whatever is missing.

import { areaPattern } from "../lib/areas.js";
import { mistyped, PlainEnglish } from "../lib/plain-english.js";
import { byMonth } from "../lib/rents.js";
import { areaNames, PEOPLE } from "./area-names.js";
import { ORDERS, tellsFirst } from "./asking.js";
import { BREAK, BUSY, cuesIn, distances, FAR, OVER_A_STOP, STOP } from "./cues.js";
import { sizeAt } from "./next-size.js";
import { householdIn } from "./people.js";

/** The one word that stands for an area while a text is read: "@hill". */
const tokenOf = (name) => `@${name.replace(/[^\p{L}]+/gu, "_")}`;
const A = "@\\p{L}[\\p{L}_]*(?![\\p{L}_])";
const NOT = "(?:\\b(?:not|never|cannot)|\\b\\w+n't)";
const all = (...patterns) => new RegExp(patterns.map((one) => `(?:${one})`).join("|"), "giu");

/** Any area will do. "Anywhere near the port" and "anywhere in Canalside or Harbour" name some. */
const ANYWHERE = all(
  "\\bany ?where\\b(?! (?:else )?(?:(?:i|we|that|near|close|with)\\b|(?:in|on|around) @|(?:but|except)(?: for)?(?: in| on)? (?:not )?@))(?!, \\w+, that)", "\\b(?:any|every) (?:area|part|district)\\b(?! (?:near|close|that(?! (?:takes?|allows?|accepts?)\\b)|where)\\b)|\\ball (?:areas|parts)(?: of)?\\b|\\bwh(?:ich|at)ever (?:area|part|district)\\b|\\bwherever (?:it|that) (?:is|may be|might be)\\b", "\\bany(?:thing| \\d bed| flat)(?: \\w+){0,3} in (?:the |this )?(?:town|city|saltmere)\\b|\\b(?:all over|all of|the whole of|across) (?:the )?(?:town|city|saltmere)\\b",
  "(?:(?:\\bnot|n't) (?:too |really |that )?(?:fussy|picky|fussed|bothered)|(?:don't|doesn't|do not|does not) (?:\\w+ )?(?:mind|care)|(?:doesn't|does not) (?:really )?matter)(?: (?:about|on|which|what|the|floor|stairs|or))* (?:where|area|part)\\b(?! (?:you|he|she|they|it(?! is\\b|'s\\b))\\b)(?!,? (?:as long|so long|if|unless)\\b|,? (?:but|except)\\b[^.;]{0,24}@)",
  "\\ball (?:the same|6)\\b(?=[^.]{0,30}\\b(?:me|us|areas?|ok|fine)\\b)", "\\barea ?[:?]? ?(?:any\\b|all of them\\b|(?:is )?(?:immaterial|irrelevant|unimportant|flexible|whatever)\\b|(?:i'm |we're )?not (?:too |really |that )?(?:fussed|fussy|bothered|picky)\\b|(?:i |we )?don't (?:mind|care)\\b)", "\\b(?:flexible|easy|open|relaxed) (?:on|about|as to|with|regarding) (?:the )?(?:area|location|where)\\b", "\\barea (?:(?:is|are|does|do) (?:not|no)|isn't|aren't|doesn't|don't)(?: \\w+){0,2} (?:important|matter|issue|problem|relevant|concern)\\b",
);
/** "Anywhere but the Hill" names the one area that is out. "I don't want to live anywhere but the Hill" names the only one. */
const EXCEPT = new RegExp(`(?<!${NOT}[^.,;!?]{0,40})\\b(?:any ?(?:where|area)|everywhere|any (?:part|side|corner)|all)(?: (?:of|in) (?:the )?(?:town|city|saltmere))?(?: else| at all)?,? (?:but|bar|except(?: for)?|apart from|other than|(?:just |but )?not)(?: in| on)? ${A}(?:(?:, | or | and )${A})*`, "giu");
/** "I won't look elsewhere", "we wouldn't live anywhere else": the area that they live in is the one. */
const STAYS_PUT = all(`${NOT}(?: \\w+){0,2} (?:look(?:ing)?|liv(?:e|ing)|mov(?:e|ing)|go(?:ing)?|want(?:ing)?|consider(?:ing)?|be|settle|swap(?:ping)?)(?: (?:to|for|at|in|to \\w+))? (?:elsewhere|any ?where else|any other (?:area|part))\\b(?!,? (?:but|than|except|apart|bar|if|unless|until|till|yet|before)\\b)`);
/** "Don't forget the Hill" and "why not the Hill?" ask for it. */
const NOT_DENIED = `(?<!${NOT} (?:(?:want|like|have|need) to |ever |just |even )?)`;
/** "I can't move to the Hill before March" only puts it off. */
const LATER = "(?! (?:before|until|till|yet|this|next|right now|by|for (?:now|a while|the moment)|in \\d{4})\\b)";
const SOME = `(?:(?:in|on|to|near) )?${A}(?:(?:, ${A})*,? (?:or|and|nor) (?:(?:in|on|to|near) )?${A}(?! (?:is|are|would|could|might|sounds?|looks?|works?)\\b))?`;
/** "Harbour is louder than Millrace" is no wish for Harbour. */
const WORSE = "(?:(?:loud|noisi|dear|pric[ei]|busi|small|dark|cold|damp|rough|dirti|ugli|hilli|wind|steep|farth|furth)i?er|worse|less (?:nice|safe|convenient|central|green|quiet|pretty)|more (?:expensive|crowded|dangerous|remote|boring|isolated|run down))";
/** "Not Harbour", "we don't want the Hill any more", "Millrace is too far": areas that somebody turns down. */
const TURNED_DOWN = all(
  `(?:(?<!\\b(?:why|if|whether) )\\b(?:not|never)|\\b(?:no longer|except|without|(?<!\\b(?:nothing|nowhere)\\b[^.,;!?]{0,20}|\\b${WORSE} )than|instead of|no)|${NOT_DENIED}\\b(?:skip|drop|scrap|ditch|lose|delete|remove|forget|avoid|hate|dislike|(?:leave|rule|cross|take) out)(?: (?:anything|everything|all|homes?|flats?|places?|ones?|those|whatever(?: is|'s)?|the))*)(?: (?:really|want|like|need|to|live|move|go|be|back|any|anywhere))* ${SOME}(?: (?:any ?more|either))?${LATER}`,
  `${NOT} (?:(?:really|even) )?(?:want|like|fancy|need|take|put|include|afford|consider|stand|bear|(?:move|go) to|care for)(?: (?:to|live|move|go|be|back|anything|anywhere|a|flat|any))* ${SOME}(?: (?:any ?more|either))?${LATER}(?! (?:off|out)\\b)`,
  `${NOT_DENIED}\\b(?:take|leave|cross|rule|strike) ${SOME} (?:off|out)\\b`,
  `(?:${A}(?: is|'s)|${A} (?:and|or) ${A} are) (?:out|off|no good|not (?:an option|for (?:me|us))|too (?:far|expensive|dear|pricey|costly|noisy|loud|busy|crowded|rough|dangerous|hilly|steep|high|windy|damp|cold|dark|dirty|boring|posh|remote|isolated|much for (?:me|us|my|our)))\\b`,
  `${A} (?:isn't|aren't|is not) (?:an option|for (?:me|us)|my (?:thing|scene|cup of tea|kind of (?:place|area))|(?:\\w+ )?enough(?: out)?)\\b`,
  // "Millrace is no longer interesting for us", "the Hill doesn't suit us any more", "I'm not interested in Harbour", "we've gone off the Ropewalks".
  `(?:${A} (?:and|or) )?${A}(?:(?: is| are|'s)? no longer|(?: is| are|'s) not|(?: is| are| does| do)n't| does not| do not)(?: \\w+)? (?:interest(?:ing|s)?|an option|attractive|relevant|suitable|right|possible|appeal(?:s|ing)?|suits?|tempt(?:s|ing)?|works?|on (?:my|our|the) (?:list|cards|table)|what (?:i|we)(?:'re| are)? (?:want|need|after|looking for)|of (?:any )?interest|for (?:me|us)|good for (?:me|us))\\b(?! (?:by|before|until|till|yet) )`,
  `(?:\\b(?:not|never|no longer)|n't) (?:(?:really|even|that|at all|very|be) )*(?:interested in|keen on|fond of|happy (?:with|about)|sold on|looking (?:at|for|in)|considering|thinking (?:of|about)) ${SOME}(?: (?:any ?more|either))?`,
  `(?<!${NOT} )\\b(?:gone off|(?:lost|losing) interest in|changed (?:my|our) minds? (?:about|on)|(?:fed up|done|finished|had enough) (?:with|of)|sick (?:and tired )?of|tired of|rather not(?: (?:\\w+ ){0,2}(?:in|to|on))?) ${SOME}`,
);
/** A pet that is gone or stays behind, in words where "the cat" is a pet. */
const GONE = [
  "\\b(?:the|my|our|his|her) (?:\\w+ )?pet (?:(?:has|have|had|is|was|are|sadly|just|recently|already) )*(?:died|dead|gone|put down|rehomed|given away|passed|(?:stays?|lives?|staying|living) (?:here|behind|with (?!me\\b|us\\b)(?:(?:my|our|the|an?) )?\\w+(?! (?:\\w+ ){0,5}until\\b)))\\b",
  "\\b(?:the|my|our) pet (?:won't|will not|isn't|is not|aren't|are not|doesn't|does not|can't) (?:be )?(?:com(?:e|ing)|mov(?:e|ing)|with)\\b",
  "(?<!(?:\\bnot|n't) )\\b(?:gave|given|giving|lost|rehomed|rehoming|got rid of|leaving|left) (?:the|my|our) pet\\b(?: (?:away|up|behind))?",
  "(?:\\bnot|n't) (?:be )?(?:bring(?:ing)?|tak(?:e|ing)|hav(?:e|ing)|get(?:ting)?) (?:an? |any |the |our |my )?pet\\b",
].join("|");
/** "I don't want the flat in Canalside" turns one home down, and tells nothing of the area. */
const ONE_HOME = new RegExp(`${NOT}(?: \\w+)? (?:want|like|fancy|need|take) (?:the|this|that)(?: [\\w-]+){1,4} (?:in|on|at|from) ${A}`, "giu");
/** The same text without some words, and with every other letter in its place. */
export const blank = (text, { start, end }) => text.slice(0, start) + " ".repeat(end - start) + text.slice(end);
const IN_A_ROW = new RegExp(`${A}(?:(?:(?:,? (?:or|and|nor|&)|,| ?/| ?\\|) ?)(?:(?:maybe|perhaps|even|also|again|else|otherwise|stay|staying|in|on|at|near|by|the|or) )*${A})*`, "giu");

/** Whoever puts more than this into a question tells a story: "What if we were six in Ropewalks, with three bedrooms, ...?" */
const A_FEW = 3;
/** "2nd floor no lift": nobody asks for that, so it tells of the home now, unless the words before it are a wish. */
const NO_LIFT = /^,? ?(?:with |and |but )?(?:no|without(?: an?)?) lift\b(?! (?:is|are|would|ok|okay|fine|needed|necessary)\b|,? (?:max|maximum|at (?:the )?most|tops|or (?:less|lower|below))\b(?! £?\d))/i;
/** What may stand between a floor and its lift. */
const NEXT_TO_IT = /^,? ?(?:with |and |but )?$/i;
/** "Ground floor only for us", "no lift for him": nobody says that of the home they have. */
const FOR_US = /^ for (?:me|us|him|her|them|my|our)\b/i;

/** From here on, a comma or a full stop stands between some words and the wish before them. */
const ON_ITS_OWN = 0.6;

/** What a few facts still need for their words to make sense when they stand alone on a card. */
const GOES_ON = {
  people: /^ of us\b/i,
  want_stairs_max: /^,? (?:at (?:the )?most|max(?:imum)?|tops|or (?:less|fewer|lower|below))\b/i,
  want_lift_ok: /^ (?:is|would be) (?:also |quite |perfectly |absolutely )?(?:fine|ok|okay|alright|all right|good|great|welcome)\b(?: (?:with|by|for) (?:me|us)\b)?/i,
  want_pets: /^ (?:comes?|(?:is|are) coming|has to come|have to come|must come)\b(?: (?:too|along|as well|with (?:me|us)))*/i,
};
const LEADS_IN = { move_from: /\bfrom $/i, move_to: /\bfrom $/i, want_stairs_max: /\b(?:up to|at (?:the )?most|max(?:imum)?(?: of)?|(?:no|not) (?:more|higher) than) (?:the )?$/i };

export class Story {
  /**
   * @param {string} written what somebody wrote
   * @param {{asked?:string, wish?:boolean, full?:boolean}} about the field that the page has just
   *   `asked` for, `wish` when that is about the next home, and `full` when the card is filled in,
   *   so that a bare "two bedrooms" is a new wish
   */
  constructor(written, { asked = "", wish = asked.startsWith("want_"), full = false } = {}) {
    this.plain = new PlainEnglish(written);
    this.names = new Map(areaNames.map((name) => [tokenOf(name), name]));
    this.nameAreas();
    this.text = this.plain.text;
    this.begins = wish ? "want" : "home";
    Object.assign(this, { asked, full });
    this.facts = new Map();
    const at = (pattern) => [...this.text.matchAll(pattern)].map(({ index }) => index);
    [this.breaks, this.stops] = [at(BREAK), at(STOP)];
    this.cues = cuesIn(this.text);
  }

  /** Every area becomes one word: "@hill" for "the Hill", and "@canalside" also for "canal side" and "cannalside". */
  nameAreas() {
    // Harbour Row Homes and Millrace Housing Co-op are landlords, not places to live.
    const landlord = "(?! (?:row|housing|co-?op\\w*|street|road)\\b|['’]s (?:assistant|agent|bot|ai|door|desk|site|website|page|list|answer|reply|rules?|office|people|staff|homes|inbox)\\b)";
    // "My landlord is Millrace."
    const whose = "(?<!\\blandlord(?:'s| is|:)? (?:(?:called|named|the) )?)";
    const exact = areaNames.map((name) => [name, new RegExp(`^${areaPattern(name)}$`, "i")]);
    this.plain.rewrite(new RegExp(`${whose}\\b(?:the )?(${areaNames.map(areaPattern).join("|")})${landlord}\\b`, "gi"), (_, said) => tokenOf(exact.find(([, one]) => one.test(said))[0]));
    const single = areaNames.filter((name) => /^\p{L}{7,}$/u.test(name));
    this.plain.rewrite(new RegExp(`${whose}(?<![@\\p{L}])\\p{L}{3,}(?: (?:gate|side|race|walks?))?(?!\\p{L})${landlord}`, "giu"), (said) => {
      const one = said.toLowerCase().replace(" ", "");
      const name = one.length > 5 && single.find((meant) => one === meant || mistyped(one, meant));
      return name ? tokenOf(name) : undefined;
    });
  }

  distances(words, begins = this.begins) { return distances(this, words, begins); }

  /** All places where a pattern stands, with what is around them. `aside` are places that do not count. */
  find(pattern, aside = []) {
    const text = aside.reduce(blank, this.text);
    return [...text.matchAll(pattern)].map((hit) => {
      const [start, end] = [hit.index, hit.index + hit[0].length];
      return { hit, start, end, words: hit[0], before: this.text.slice(0, start), after: this.text.slice(end) };
    });
  }

  /** Where the sentence of some words begins and ends. */
  sentence({ start, end }) {
    return [Math.max(0, ...this.stops.filter((at) => at < start).map((at) => at + 1)), Math.min(this.text.length, ...this.stops.filter((at) => at >= end))];
  }

  told(one) { return this.text.slice(...this.sentence(one)); }

  /** What stands beside some words up to the next comma, full stop or small word that joins two parts. */
  beside({ start, end }) {
    const cuts = [...this.breaks, ...this.stops];
    return [this.text.slice(Math.max(0, ...cuts.filter((at) => at < start).map((at) => at + 1)), start), this.text.slice(end, Math.min(this.text.length, ...cuts.filter((at) => at >= end)))];
  }

  file(field, value, { start, end, far }) {
    if (value !== undefined && !this.facts.has(field)) this.facts.set(field, { field, value: String(value), start, end, far });
  }

  /**
   * Give each mention to the home now or to the next one, and find the clearest for each.
   * `lean` is what its own words say. A home has one number of bedrooms and one rent, so with
   * `single` another number belongs to the other home, unless its own words say no.
   */
  sort(mentions, { single = false, begins = this.begins } = {}) {
    const placed = mentions.map((one) => {
      const far = this.distances(one, begins);
      const half = one.lean ?? (far.home < far.want || (far.home === far.want && begins === "home") ? "home" : "want");
      return { ...one, far, half, cost: one.lean ? -1 : far[half] };
    }).filter(({ far, lean, cost }) => lean || far.other >= cost).sort((a, b) => a.cost - b.cost || a.start - b.start);
    // "A studio, sorry, a one bed": the last one is meant.
    const clearest = (half) => {
      const [first, ...rest] = placed.filter((one) => one.half === half);
      return rest.find((one) => one.start > first.start && /\b(?:sorry|i mean|correction|scratch that)\b/i.test(this.text.slice(first.end, one.start))) ?? first;
    };
    const best = { home: clearest("home"), want: clearest("want") };
    if (single) for (const [has, lacks] of [["home", "want"], ["want", "home"]]) {
      if (best[has] && !best[lacks]) best[lacks] = placed.find((one) => one.half === has && !one.lean && one.key !== best[has].key && one.far[has] >= 1 && this.told(one) !== this.told(best[has]));
    }
    return { placed, ...best };
  }

  /**
   * "Northgate, garden, £695. We'd like Canalside, £560." With two rents in a text it is plain
   * which one belongs to which home. So whatever else stands beside a rent, in a sentence that
   * has no words like "we'd like" of its own, belongs to the same home.
   */
  settle() {
    this.rents();
    const rents = [["home", this.facts.get("home_rent")], ["want", this.facts.get("want_rent_max")]];
    this.facts.clear();
    if (rents.some(([, fact]) => !fact) || rents[0][1].start === rents[1][1].start) return;
    const apart = this.sentence(rents[0][1])[0] !== this.sentence(rents[1][1])[0];
    for (const [about, fact] of rents) {
      const [from, to] = this.sentence(fact);
      if (!this.cues.some((one) => !(apart && one.about === about) && one.weight < 1 && one.start >= from && one.start < to)) this.cues.push({ about, back: false, weight: 0.5, here: true, start: from, end: from });
    }
  }

  /** The facts that the text tells, each with the words it comes from. */
  read() {
    this.settle();
    for (const about of ["beds", "stairs", "areas", "rents", "outdoor", "pets", "people", "days"]) this[about]();
    this.onlyAsked();
    return this.list();
  }

  /** Each fact with the visitor's own words for it, up to where they stop: "the cat comes too" and not "the cat". */
  list() {
    return [...this.facts.values()].map(({ field, value, start, end }) => {
      const [lead = ""] = LEADS_IN[field]?.exec(this.text.slice(0, start)) ?? [];
      const [rest = ""] = GOES_ON[field]?.exec(this.text.slice(end)) ?? [];
      return { field, value, quote: this.plain.quote(start - lead.length, end + rest.length) };
    });
  }

  /** "Is there a lift?" tells nothing. In a whole story a question tells as much as the rest: "Could I get two bedrooms on the Hill?" */
  onlyAsked() {
    const facts = [...this.facts.values()];
    const asks = (one) => this.text[this.sentence(one)[1]] === "?" && !ORDERS.test(this.told(one)) && !/\b(?:add|put|include|count) (?:it|that|them)\b/i.test(this.text);
    if (facts.length > A_FEW || facts.filter((one) => !asks(one)).length > 1) return;
    // "My rent is £451, is that a problem?" states it first.
    const states = (one) => /\b(?:i|we)(?:'ve| have| live| rent| pay| need| want|'m|'re)\b/i.test(this.told(one)) || /^\W*(?:(?:and|but|so) )?(?:my|our) (?:\w+ ){1,3}?(?:is|are|has|have|costs?)\b/i.test(this.beside(one)[0]) || tellsFirst(this.told(one), this.text.slice(one.start, one.end));
    for (const one of facts) if (asks(one) && !states(one)) this.facts.delete(one.field);
  }

  beds() {
    const NUMBER = /(?<!\d-)\b(?:(\d+)(?: bed)?,? ?(?:or|to|-|(?<=between \d )and) ?(?:maybe |even |perhaps |an? )?)?(\d) bed\b(?:(?:,? | ?\()(?:or|maybe|perhaps|possibly|even) (?:maybe |even |perhaps |at least )?(\d)\b(?! (?:flight|people|of us|pet)))?|\bbed(?: \w+)? ?(?::|is|are)(?: (?:at least|min(?:imum)?|only|just))* ?(\d|one)\b(?! (?:of|flight|floor|people|pet))/gi;
    // "From a 1 bed to a 2 bed" is a move, and "anything from 1 to 2 bed" is a choice.
    const MOVES = /\b(from )?(?:an? |my |our )?(\d) (?:bed(?: \w+| (?:(?:in|on|at) )?@\S+)? to (?:an? |at least )?(\d)(?: bed)?|to (\d) bed)\b/gi;
    const moves = this.find(MOVES).map((one) => ({ ...one, now: one.hit[2], next: one.hit[3] ?? one.hit[4] })).filter(({ hit, now, next, before }) => now > next || (hit[3] && (now === "0" || /(?:^|[.;:!?\n])\W*$/.test(before))) || (hit[1] || !before) && /\b(?:downsiz\w*|upsiz\w*|go|going|mov\w+|swap\w*|trad\w+|exchang\w+|upgrad\w+|chang\w+)(?: up| down)? $/i.test(before));
    const NOT_SO = /(?:\b(?:not|never|no longer|than)|n't(?: \w+){0,2})(?: just| in| another| have)? (?:an? |another )?$/i;
    // "One bedroom, in Ropewalks, Canalside or Millrace": nobody lives in three areas.
    const rows = this.find(IN_A_ROW).filter(({ words }) => /\bor\b|\//.test(words) && this.namesIn(words).length > 1);
    const inSeveral = ({ end }) => rows.some(({ start }) => start >= end && /^,? ?(?:(?:(?:some|any)where )?(?:in|on|at|near|around|by) )?(?:either )?$/i.test(this.text.slice(end, start)));
    const FEWEST = /\b(?:at least|min(?:imum)?(?: of)?|(?:no|not) (?:less|fewer) than|even(?: with| if it has)?(?: only| just)?) (?:an? )?$/i;
    const OR_MORE = /^(?:(?: \w+)? ?(?:or (?:more|bigger|larger)|min(?:imum)?\b|at least|\+|plus\b)|,? (?:and )?(?:not|no|never) (?:(?:one|a single one|any) )?(?:less|fewer)\b)/i;
    // "Four bedrooms again, please."
    const AGAIN = /^ (?:again|once more)\b/i;
    // "One bedroom's still fine", and "two bedrooms for three people isn't enough, so three it is".
    const ENOUGH = /^(?: it is\b|(?:'s| is| are| would be| will be) (?:still |also |all |quite |really )?(?:fine|enough|plenty|ok|okay|all ?right|sufficient|perfect|great|ideal)\b)/i;
    // "Sorry, it's 3 bedrooms we need", "a 2 bed I'm after".
    const WE_NEED = /^ (?:(?:is|are|'s) )?(?:(?:what|that|which) )?(?:i|we)(?:'re|'m|'d|'ll| are| am| would| will| do| really| now| just| actually)* (?:need|want|after|looking for|hoping for|(?<=(?:'d|would) )like)(?=\s*(?:[.,;:!?)\n]|$|(?:now|next|really|again|please|sorry|not|and|but|at least|in|on|for|this time|ideally|with)\b))/i;
    // "One bedroom I have, two I want."
    const WE_HAVE = /^ (?:(?:is|are|'s) )?(?:(?:what|that|which|all) )?(?:i|we)(?:'ve| have)(?: got)?(?=\s*(?:[.,;:!?)\n]|$|(?:now|and|but|at the moment|at present|currently)\b))/i;
    const TOO_SMALL = /^(?: (?:for|between) [\w ]{1,24}?)? (?:(?:isn't|is not|aren't|are not|won't|doesn't) (?:\w+ )?(?:cutting|enough|working|cut|work|do)|(?:is|are) (?:\w+ )?too (?:small|few|tight|cramped|big|large|many|much))\b/i;
    // "Our three kids share one bedroom, we have the other."
    // "I've two bedrooms to spare", "two bedrooms I don't use".
    const TO_SPARE = /^ (?:(?:that |which )?(?:i|we) (?:don't|do not|never|no longer|hardly)(?: \w+)? use|(?:to|going) spare|spare\b|(?:standing |are |is |sitting )?empty|too many|more than (?:i|we) need)\b/i;
    // "Four kids in one bedroom, us in the other."
    const THE_OTHER = /^[^.;]{0,30}\b(?:in|have|'ve|take|get|got|use) the other\b(?! (?:side|end|day|home|flat|area))/i;
    const ONLY_USE = /\b(?:(?:only|just|really|actually) )+(?:use|using|heat|sleep in|live in) (?:the |just |only )?$/i;
    const KIDS_SHARE = /\b(?:kids|children|sons|daughters|boys|girls|twins|brothers|sisters)(?: \w+)? (?:shar(?:e|ing)|sleep(?:ing)? in) (?:just |only )?$/i;
    // "We don't need three bedrooms any more."
    const NO_LONGER = (one) => /(?:n't|\bnot|\bno longer) (?:\w+ )?need (?:all |our |all our |these |the )?$/i.test(one.before) && (/\bno longer\b[^.;]*$/i.test(one.before) || /^(?: \w+){0,2} (?:any ?more|any longer|now)\b/i.test(one.after));
    // "Will someone help him pack? 3 bedrooms of stuff"
    const FULL_OF = /^ (?:(?:full|worth) )?of (?:\w+ )?(?:stuff|things|furniture|junk|boxes|belongings|books|clothes|clutter|memories|rubbish)\b/i;
    // "One bedroom less would do" counts from the ones that they have.
    const THAN_NOW = /^ (?:less|fewer|more|extra)\b(?! than\b)/i;
    const mentions = this.find(NUMBER, moves).filter((one) => !FULL_OF.test(one.after) && !THAN_NOW.test(one.after)).filter((one) => NO_LONGER(one) || (!NOT_SO.test(one.before) && !ONLY_USE.test(one.before) && !TO_SPARE.test(one.after) && !(!THE_OTHER.test(one.after) && KIDS_SHARE.test(one.before) && !/\b(?:i|me|we|us|all)\b[^.;]*$/i.test(one.before)))).map((one) => {
      // "One bedroom for me and one for my son."
      const besides = /^ for [\w' ]{1,24},? (?:and|plus) (?:one|1|another) for\b/i.test(one.after) ? 1 : 0;
      const counts = one.hit.slice(1).filter(Boolean).map((said) => Number(said.replace(/one/i, "1")) + besides);
      if (THE_OTHER.test(one.after) && counts.length === 1) return { ...one, min: counts[0] + 1, max: counts[0] + 1, key: String(counts[0] + 1), lean: "home" };
      // "Two beds, need three."
      const [, needs] = /^,? (?:(?:but|and|we|i|now|really|only|just) )*(?:need(?:ing)?|want(?:ing)?|looking for|after) (?:at least |only |just |an? )?(\d|one)\b(?! (?:flight|people|of us|pet))/i.exec(one.after) ?? [];
      if (needs && counts.length === 1 && Number(needs.replace(/one/i, "1")) !== counts[0] && !/\b(?:need|want|look|like|prefer|either|or)\b[^.;!?\n]*$/i.test(one.before)) return { ...one, min: counts[0], max: counts[0], key: String(counts[0]), lean: "home" };
      if (NO_LONGER(one)) return { ...one, min: Math.max(...counts), max: Math.max(...counts), key: counts.join(), lean: "home" };
      const open = FEWEST.test(one.before) || /: (?:at least|min)/i.test(one.words) || OR_MORE.test(one.after);
      return { ...one, min: Math.min(...counts), max: Math.max(...counts), open, key: counts.join(), lean: open || counts.length > 1 || ENOUGH.test(one.after) || AGAIN.test(one.after) || WE_NEED.test(one.after) || inSeveral(one) ? "want" : TOO_SMALL.test(one.after) || WE_HAVE.test(one.after) ? "home" : undefined };
    });
    for (const { hit, start, end, now, next } of moves) for (const [n, lean] of [[now, "home"], [next, "want"]]) mentions.push({ hit, start, end, words: hit[0], before: "", after: "", min: Number(n), max: Number(n), open: lean === "want" && /at least/i.test(hit[0]), key: n, lean });
    // "That makes it three bedrooms, up from the two we've got", "four instead of the three I have now".
    if (mentions.length) mentions.push(...this.find(/\b(?:(?:up|down) from (?:the |our |my )?|instead of (?:the |our |my |just the ))(\d|one)\b(?! (?:flight|people|of us|pet))|\binstead of (?:just )?(\d|one)(?=(?: bed)? (?:now\b|(?:(?:that|which|as) )?(?:i|we)(?:'ve| have| live)\b))/gi, moves).map((one) => ({ one, n: Number((one.hit[1] ?? one.hit[2]).replace(/one/i, "1")) })).map(({ one, n }) => ({ ...one, min: n, max: n, key: String(n), lean: "home" })));
    // "We have too many bedrooms (4)."
    mentions.push(...this.find(/\bbed \((\d)\)/gi).map((one) => ({ ...one, min: Number(one.hit[1]), max: Number(one.hit[1]), key: one.hit[1] })));
    const [first] = mentions;
    const wish = (pattern, countIn) => mentions.push(...this.find(pattern).map((one) => ({ ...one, n: countIn(one) })).filter(({ n, start }) => n < 9 && start > (first?.start ?? -1)).map((one) => ({ ...one, min: one.n, max: one.n, open: /\b(?:at least|(?:less|fewer) than|min)/i.test(one.words), key: String(one.n), lean: "want" })));
    // "We have two. We need three", and "one would be enough".
    const HAVE_AND_NEED = /\b(?:i|we)(?:'ve| have)(?: got)?(?: only| just)? (\d|one)(?: now)?,? (?:and |but )?(?:(?:i|we) )?(?:(?:really|only|just|now) )*(?:need|want|require) (?:(?:at least|only|just) )?(\d|one)(?=\s*(?:[.,;!\n]|$|now\b|these days))|\b(\d) (?:now|currently|at present|at the moment)[,;]? (?:and |but )?(\d) (?:would|will|is|next)\b/gi;
    // "We can't manage in one bedroom, we need 2."
    const NEED_THAT_MANY = /\b(?:i|we)(?:'d| would)? (?:(?:really|only|just|now) )*(?:need|want|require) (?:(?:at least|only|just) )?(?:\d|one)(?=\s*(?:[.,;!\n]|$|now\b|these days))/gi;
    const alone = this.asked.includes("_beds") || /\bmore bed\b/i.test(this.text) || (!first && /\bbed\b/i.test(this.text) && this.find(HAVE_AND_NEED).length + this.find(NEED_THAT_MANY).length > 0);
    if (alone || first) mentions.push(...this.find(alone ? /\b(?:i|we)(?:'ve| have)(?: got)?(?: only| just)? (\d)(?=\s*(?:[.,;!\n]|$|now\b))|\b(\d) (?:now|currently|at present|at the moment)(?=[,;] (?:and |but )?\d (?:would|will|is|next)\b)/gi : /\b(?:(?:i|we)(?:'ve| have)(?: got)?|there(?:'s| is| are))(?: only| just)? (\d|one)(?= (?:now|at the moment|at present|currently)\b)/gi).map((one) => ({ one, n: Number((one.hit[1] ?? one.hit[2]).replace(/one/i, "1")) })).map(({ one, n }) => ({ ...one, min: n, max: n, key: String(n), lean: "home" })));
    if (first || alone) wish(/\b(?:need|want|require|(?:i|we)(?:'m|'re| am| are) after|(?:must|should|(?:have|has|had|needs?) to) have|(?:would|'d) (?:like|love)|make it|(?<=\b(?:swap|giving up|trade|exchange)\b[^.]*)for) (?:(?:at least|only|just|(?:not|no) (?:less|fewer) than|(?:a |the )?min(?:imum)?(?: of)?) )?(\d|one)(?=\s*(?:[.,;!\n]|$|please|next|again|as well|now(?:adays)?\b|these days|from now on|since\b|because\b|and (?:an?|the|some|no) ))|\b(\d|one)(?:'s)? (?:(?:would|will) (?:do|be (?:enough|plenty|fine|great|perfect|lovely|right|ideal|better))|next(?: time)?(?=\s*(?:[.,;!\n]|$|as well|too|please))|is the (?:fewest|least|minimum)|(?:is |are |(?<='s ))(?:plenty|enough|all (?:i|we) need|what (?:i|we) (?:need|want))|(?:is |are )?(?:needed|wanted|required))\b|\b(?:happy|fine|ok|okay|content|manage|do|cope) with (?:just |only )?(\d|one)(?=\s*(?:[.,;!\n]|$))|\bwhat (?:i|we)(?:'re|'m)? (?:need|want|after|looking for|hoping for|would like) is (?:at least |just |only )?(\d|one)(?=\s*(?:[.,;!\n]|$))/gi, ({ hit }) => Number(hit.slice(1).find(Boolean).replace(/one/i, "1")));
    // "My sister and I want a bedroom each." With children in it, such a sentence may be about them alone.
    const { people = 0 } = householdIn(this.text) ?? {};
    if (people > 1 && people < 7) mentions.push(...this.find(/\b(?:(?:an?|our own|separate) )?(?:bed|room) (?:each|apiece)\b/gi).filter((one) => !/\d $/.test(one.before) && /\b(?:we|us|and (?:i|me|myself))\b/i.test(this.told(one)) && !/\b(?:kids|child(?:ren)?|boys|girls|sons|daughters|twins|teen\w*)\b/i.test(this.told(one))).map((one) => ({ ...one, min: people, max: people, key: String(people) })));
    // "We'd need 3 or even 4."
    if (first || alone) mentions.push(...this.find(/\b(?:need|want|require|like|love) (?:at least )?(\d) or (?:even |maybe |possibly |perhaps |better )?(\d)(?= ?(?:[.,;!\n]|$))/gi).map((one) => ({ ...one, min: Number(one.hit[1]), max: Number(one.hit[2]), key: `${one.hit[1]},${one.hit[2]}`, lean: "want" })).filter(({ min, max }) => min < max));
    wish(/\ba (?:2nd|second|3rd|third|4th|fourth) bed\b/gi, ({ words }) => 2 + ["2|sec", "3|th", "4|fo"].findIndex((one) => new RegExp(`^a (?:${one})`, "i").test(words)));
    // "2 bed flat, we need something bigger": a number in front of such words is what they have.
    if (mentions.length === 1 && !mentions[0].lean && mentions[0].end <= sizeAt(this.text)) mentions[0].lean = "home";
    const { home, want } = this.sort(mentions, { single: true, begins: this.full && mentions.length < 2 ? "want" : this.begins });
    if (home) this.file("home_beds", home.min, home);
    // "Five would be ideal, four the minimum."
    const [least] = want ? this.find(/\b(\d) (?:is |as |at |would be )?(?:the |an? |our |my )?(?:absolute |very )?min(?:imum)?\b(?! (?:walk|drive|bus|ride))|\b(?:settle for|make do with|get by with|manage with|cope with|(?:would|could|'d) (?:take|accept|live with)) (?:just |only )?(\d|one)(?=\s*(?:[.,;!)\n]|$|if\b|and\b|bed\b))/gi).map((one) => ({ ...one, n: Number((one.hit[1] ?? one.hit[2]).replace(/one/i, "1")) })).filter(({ n }) => n > 0 && n < want.min) : [];
    if (least) this.file("want_beds_min", least.n, least);
    if (want) {
      if (!want.open) this.file("want_beds_max", want.max, want);
      this.file("want_beds_min", want.min, want);
    }
    // "One bedroom like I have now", "one bedroom both" and "the same number of bedrooms" tell of both.
    const [same] = this.find(/\bboth (?:are |with |have |of them )?(\d) bed\b|\b(\d) bed,? (?:just )?(?:(?:like|as|same as) (?:(?:i|we)(?:'ve| have)(?: got)? )?now|both(?! (?:rooms|on|in|are|have|with|of))|(?:for|in) both|either way|each)\b/gi);
    if (same) for (const field of ["home_beds", "want_beds_max", "want_beds_min"]) this.file(field, same.hit[1] ?? same.hit[2], same);
    const [again] = home ? this.find(/\bsame (?:(?:number|amount) of bed|size|thing|flat)\b|\bsame again\b|\bthe same(?= but\b| only\b|, (?:but|just|only)\b)|\bas many bed\b|\blike for like\b/gi) : [];
    if (again) for (const field of ["want_beds_max", "want_beds_min"]) this.file(field, home.min, again);
    // Out of a studio, "a proper bedroom" is one.
    const [proper] = home?.min === 0 ? this.find(/\ban? (?:(?:proper|real|separate|actual|nice|quiet),? ){1,3}bed\b(?<!\ban? (?:(?:nice|quiet),? )+bed)(?! for\b)/gi).filter(({ before }) => !/(?:\b(?:no|not|without)|n't)(?: \w+){0,2} $/i.test(before)) : [];
    if (proper) for (const field of ["want_beds_max", "want_beds_min"]) this.file(field, 1, proper);
    const [more] = home ? this.find(/\b(?:need|want|require|like|love|for|with|looking for|get)(?: [a-z']+){0,2} more bed\b/gi) : [];
    if (more) for (const field of /\bat least\b/i.test(more.words) ? ["want_beds_min"] : ["want_beds_max", "want_beds_min"]) this.file(field, home.min + 1, more);
  }

  stairs() {
    const UP_TO = /\b(?:up to|at most|max(?:imum)?(?: of)?|(?:no|not|\w+n't(?: \w+){0,2}) (?:more|higher|further) than|(?:not|nothing|never|no higher than|n't(?: \w+){0,2}) (?:above|over|beyond|past|higher than)|only|manage|(?:can|could) (?:do|climb)|otherwise|or) (?:the |a )?$/i;
    const AT_MOST = /^,? ?(?:at (?:the )?(?:very )?most|max(?:imum)?\b|tops\b|or (?:fewer|less|lower|below|under)|(?:is|would be) (?:the|my|our) (?:\w+ )?(?:most|limit|max|highest)|(?:is|are|would be|'s) (?:fine|ok|okay|alright|all right|no (?:problem|trouble)|enough|manageable|doable)|(?:i|we) (?:can|could) (?:just )?(?:manage|live with|do|cope)|(?:and |but )?(?:no|not) (?:a step )?(?:more|higher|further)|ok\b|only\b)/i;
    const ROOM = /\b(?:bath(?:room)?|shower|toilet|loo|wc|kitchen|living room|lounge|bed)(?: (?:is|are))?(?: up)? (?:on |up )?(?:the )?$/i;
    const floors = this.find(/\b(\d+)(?:st|nd|rd|th)[ -]floor\b|\b(?:ground floor|bungalow|step-free|no stairs|level access)\b|\b(\d+) flight or (\d+)\b|\b(\d+) flight\b(?: up\b)?|\bfloor ?[:=]? ?(\d+)\b|\b(\d+) floor (?:by|of|with|on)(?: the)? stairs\b|\b(\d+) floor\b(?= (?:up|is|are|at most|max|would|or less|no lift|with(?:out)?|and no lift)\b|, ?(?:no|with(?:out)?) |(?<=[,;(] ?\d floor) ?(?:[.,;)]|$))|(?<=\b(?:at most|max|maximum|more than|up to|climb|walk|walk up) )(\d+) floor\b|(?<=\b(?:on|at) (?:the )?)(\d+) floor\b/gi)
      .filter(({ before, after }) => (!/\b(?:not|n't)(?: \w+)? (?:the |on the )?$/i.test(before) || UP_TO.test(before)) && !(ROOM.test(before) && /\b(?:is|are|bath(?:room)?|shower|toilet|loo|wc|kitchen) (?:up )?(?:on )?(?:the )?$/i.test(before)) && !/^ (?:(?:inside|internal|indoors|within)|(?:\w+ )?(?:above|below|over|under|beneath|underneath) (?:me|us|mine|ours|him|her|them))\b/i.test(after))
      // A house with "2 floors" is not on the second.
      .filter(({ hit, start, end, after }) => !(hit[7] && /floors$/i.test(this.plain.quote(start, end)) && /^ ?(?:[.,;)]|$)/.test(after)))
      .map((one) => {
        const n = Number(one.hit[1] ?? one.hit[3] ?? one.hit[4] ?? one.hit[5] ?? one.hit[6] ?? one.hit[7] ?? one.hit[8] ?? one.hit[9] ?? 0);
        // "I won't do a single flight."
        const none = n === 1 && /(?:\b(?:not|never)|n't)(?: (?:even|do|climb|manage|take|walk|face|accept|have|be up|up))* $/i.test(one.before);
        const [orHigher] = /^ or (?:higher|above|up(?:wards)?|more)\b/i.exec(one.after) ?? [];
        if (orHigher) return { ...one, end: one.end + orHigher.length, n: 9, key: "9", lean: "want" };
        const [tooMany = ""] = /^ (?:is|are|would be) (?:too|more than) \w+/i.exec(one.after) ?? [];
        // "Anything beyond one flight is too much."
        const beyond = tooMany && /\b(?:above|over|beyond|past|(?:more|higher) than) (?:the )?$/i.test(one.before);
        const less = (tooMany && !beyond) || /\b(?:lower than|below|under) (?:the )?$/i.test(one.before);
        const up = /flight up/i.test(one.words) || /\b(?:up|top of) $/i.test(one.before) || (n > 0 && NO_LIFT.test(one.after) && this.isAside(one));
        return { ...one, end: one.end + tooMany.length, n: less || none ? n - 1 : n, key: String(none ? 0 : n), lean: less || beyond || none || one.hit[3] || UP_TO.test(one.before) || AT_MOST.test(one.after) || FOR_US.test(one.after) ? "want" : up ? "home" : undefined };
      });
    // "Ground floor or one flight at most": nobody lives on both.
    floors.forEach((one, i) => { if (/^,? or (?:the |a |on )*$/i.test(this.text.slice(floors[i - 1]?.end ?? one.start, one.start))) one.lean = floors[i - 1].lean = "want"; });
    const never = this.find(all(
      "\\b(?:can't|couldn't|unable to|can no longer|never|not able to|struggle to)(?: \\w+){0,2}? (?:do|climb|manage|use|walk|handle|cope with|face|take|have)(?: \\w+){0,3}? stairs\\b",
      "\\b(?:can't|couldn't|unable to|can no longer|not able to) climb\\b(?! (?:more|over|above|beyond|up to|past|higher|that|many|too|all|\\d|one|a |the |onto|out|in))", "\\bstairs (?:are|is|were) (?:out|impossible|not possible|beyond|a no)\\b", "\\bno more stairs\\b", "\\b(?:not|never) (?:climbing|doing|managing|walking|walking up|going up|taking)(?: any| the| up| more)* stairs\\b", "\\b(?:nothing|nowhere) (?:up|with|that (?:has|needs)) (?:(?:an?|any|the) )?(?:1 flight|stairs)\\b", "\\bstairs (?:won't|can't)\\b", "\\bstairs (?:do not|don't)\\b(?= ?(?:$|[.,;:!]|suit\\b|work\\b))", "\\bwheelchair\\b(?! accessible)",
    )).map((one) => ({ ...one, n: 0, key: "0", lean: "want" }));
    // "Gran can't climb, so no stairs."
    for (const one of floors) if (/^no stairs$/i.test(one.words) && never.some((other) => this.told(other) === this.told(one))) one.lean = "want";
    const any = this.find(all(
      "\\bany (?:floor|number of (?:flight|stairs|floor))\\b(?!,? (?:up to|below|under|to|except|but)(?: the)? (?:\\d|ground))", "(?<=(?:^|[.,;:!(\\n]|\\band) ?)any (?:stairs|flight)\\b(?= ?(?:$|[.,;:!)\\n]|and\\b))", "\\bas many(?: \\w+)? as (?:you|it|they)\\b", "\\bstairs are (?:fine|ok|okay)\\b(?! up to)",
      "\\b(?:stairs|floor|flight)(?: level| number)? (?:don't|doesn't|do not|does not|won't|are no|is no|(?:are|is) not|aren't|isn't)(?: \\w+){0,2} (?:bother|matter|mind|problem|trouble|issue|worry|obstacle|important|relevant)\\b(?! as long)", "\\b(?:no (?:problem|issue|trouble)|fine|ok|okay|happy|all ?right|good) with (?:the |any )?(?:stairs|floor|flight)\\b(?! (?:up to|below|as long|in ))",
      "\\bdon't (?:mind|care)(?: about)? (?:the )?(?:stairs|how high|how many (?:stairs|flight)|(?:which|what) floor)", "\\bwh(?:ich|at)ever floor\\b", "\\bfloor ?[:?] ?(?:also |again )?(?:any|whatever|whichever|don't (?:mind|care)|not (?:fussed|bothered))\\b", "\\bas high (?:up )?as (?:you|it) (?:like|likes|want|please|gets|goes)\\b", "\\b(?:neither|none) of us minds?(?: the)? stairs\\b", "\\bnot (?:too |really |at all )?(?:fussed|bothered|fussy|worried)(?: about| by)? (?:the )?(?:stairs|(?:which |what )?floor)\\b", "\\bhow (?:high up|many (?:stairs|flight))\\b[^.]{0,60}\\b(?:don't|doesn't|not) (?:care|mind|matter|bother)", "\\b(?:don't|doesn't|not) (?:care|mind|matter|bother(?:ed)?)(?: about)? how many (?:stairs|flight|\\d+ floor|floor)\\b", "\\b(?:floor|stairs|height) (?:is|are) (?:quite |entirely |totally |completely )?(?:irrelevant|immaterial|unimportant)\\b", "\\bany height\\b",
    )).filter((one) => !/\b(?:if|with|unless|as long as)\b[^.]{0,20}\blift\b(?!,? or (?:not|without))/i.test(this.told(one))).map((one) => ({ ...one, n: 9, key: "9", lean: "want" }));
    const { home, want, placed } = this.sort([...floors, ...never, ...any], { single: true });
    const lift = this.lift(home?.lean && home);
    if (lift.home) this.file("home_lift", lift.home.value, lift.home);
    // With a lift to the door there are no stairs. One that is often broken leaves them open, and the page asks.
    if (lift.home?.value === "yes") this.file("home_stairs", 0, lift.home);
    else if (home && home.n < 9 && (lift.home || !lift.broken)) this.file("home_stairs", home.n, home);
    // "Ground floor or one flight at most": the highest one counts.
    // "Stairs are no problem, up to four floors" names a limit all the same.
    const wishes = placed.filter((one) => one.half === "want" && one.cost < OVER_A_STOP).sort((a, b) => b.n - a.n);
    const most = wishes.find((one) => one.n < 9 && one.n > 0 && UP_TO.test(one.before)) ?? wishes[0] ?? want;
    if (most) this.file("want_stairs_max", most.n, most);
    if (lift.want) this.file("want_lift_ok", lift.want.value, lift.want);
    // Whoever needs a lift, and says no more about it, climbs no stairs.
    if (!most && lift.want?.value === "yes" && lift.want.far.want < 1 && !/^ (?:would|is|will|could|ok|okay|fine|also|too|alright|acceptable)\b/i.test(lift.want.after)) this.file("want_stairs_max", 0, lift.want);
  }

  /** Whether there is a lift, and whether there has to be one. What stands beside the `floor` of the home now is about that home. */
  lift(floor) {
    const DOOR = "(?:my|our|the) (?:own )?(?:front )?(?:door|floor|landing)";
    const no = this.find(all(
      "\\b(?:no|without|(?:is|has|have|was|are)n't(?: got| been)?|never (?:had|put|been|got|seen)|nobody ever put|not)(?: an?| any)?(?: \\w+)? lift\\b", "\\blift(?: \\w+){0,3} (?:none|not there|there is not|taken out|removed|missing)\\b", "\\blift (?:no|not)\\b(?! (?:good|problem|use|issue|needed|necessary|required|\\w+ed\\b))", "\\blift (?:simply |just |really )?(?:doesn't|does not) exist\\b", "\\b(?:an? )?lift[.,?] (?:we|i) (?:don't|haven't)(?: have| got)?(?: one| any)?(?= ?(?:[.,;:!?]|$|and\\b|but\\b))", "\\b(?:take(?:n|s)?|took|taking|ripped)(?: \\w+)? lift (?:out|away)\\b", "\\b(?:(?:taken|took|taking|ripped) (?:out|away)|removed|removing|scrapped|got rid of)(?: \\w+)? lift\\b", "\\blift ?: ?(?:none|no)\\b(?! (?:thank|ta\\b|never|need|chance|way))", "\\b(?:stairs only|only stairs|just stairs)\\b",
    )).filter((one) => !/\bflight (?:if there (?:is|'s) |when there (?:is|'s) |where there (?:is|'s) )?$/i.test(one.before) || !/\b(?:up to|at most|max(?:imum)?(?: of)?|than|only|manage|above|over) (?:\d|one) flight/i.test(this.told(one))).map((one) => ({ ...one, value: "no", lean: FOR_US.test(one.after) || (/^ either\b/i.test(one.after) && /\bfor (?:me|us|him|her|them),? (?:and )?$/i.test(one.before)) ? "want" : floor?.n > 0 && NEXT_TO_IT.test(this.text.slice(floor.end, one.start)) && NO_LIFT.test(one.words + one.after) ? "home" : undefined }));
    const distrust = this.find(all(
      "\\b(?:don't|won't|can't|not|nor|never|no|nothing|hate|scared|afraid|terrified|panics?|stuck|trapped|shut|refuses?)\\b(?: [\\w']+){0,5}? (?:trust|rely|relies|depends?|use|go in|(?:go|get|come) near|like|stand|face|take|in|of|on)(?: on| in)?(?: an?| the)? lift\\b",
      "\\b(?:not|nor|never|no|nothing|nowhere|n't)\\b(?: [\\w']+){0,8}? (?:trust|rely|relies|depends?)(?: on)?(?: an?| the)? lift\\b", "\\blift (?:is|are|was|would be|will be|'s) (?:of )?(?:no (?:good|use|help)|useless|not (?:an option|an answer|good enough|for (?:me|us|him|her|them)))\\b", "\\blift (?:frighten|scare|terrif|upset|worr|bother)\\w* (?:me|us|him|her|them)\\b",
      "\\b(?:won't|will not) (?:have|get in|set foot in|touch|accept|consider)(?: an?| any| the)? lift\\b", "\\b(?:don't|do not) (?:offer|give|suggest|send|want|like)(?: me| us)?(?: an?| any| the)? lift\\b",
      "\\b(?:never|not|don't|won't|refuses? to)\\b(?: [\\w']+){0,7} (?:rely|depend|count) on (?:one|it)\\b", "\\blift\\b[^.]{0,40}\\bpanic", "\\b(?:no lift for (?:me|us|him|her)|never (?:again )?(?:an?|another|in an?) lift)\\b", "\\blift\\b[^.;!?]{0,60}\\b(?:trapped|stuck|shut) in (?:one|it)\\b[^.;!?]{0,30}\\bnever again\\b", "\\blift ?[:,?] ?no,? (?:thanks|thank you|ta|never|way|chance)\\b",
    )).map((one) => ({ ...one, value: "no", lean: "want" }));
    // "Will my sofa fit in the lift?" is about the sofa.
    const FITS_IN = /\b(?:fits?|fitting|squeezes?|squeezing)\b[^.;!?]{0,16}\b(?:in|into|inside|through) $/i;
    const yes = this.find(all(`(?:\\b(?:an?|the|with|working|or) )*\\blift\\b(?: (?:\\w+ ){0,3}(?:to|outside|at|by|on|beside|reaches|serves) ${DOOR})?`))
      .filter((one) => !FITS_IN.test(one.before) && !no.some(({ start, end }) => one.start < end && one.end > start) && !distrust.some((other) => ((one.start < other.end && one.end > other.start) || this.told(other) === this.told(one)) && !new RegExp(`${DOOR}$`, "i").test(one.words)))
      .map((one) => ({ ...one, value: "yes", lean: /\b(?:unless|if|or)\b[^.,;]{0,24}$|\b(?:ok|okay|fine|happy|good|possible|alright|all right)(?: only)? $|\bhappy (?:riding|using|taking|going|to (?:ride|use|take|go))(?: in| up)*(?: in)? $|\bonly(?: with)? (?:an? )?$/i.test(one.before) || /^with\b/i.test(one.words) && /\b(?:higher|above that|beyond that|more|otherwise|only) (?:only )?$/i.test(one.before) || /^or\b/i.test(one.words) || /^ or (?:an? |the |on (?:the )?)?(?:ground floor|no stairs|step-free|bungalow|level access)\b/i.test(one.after) || /^(?:'s| is| would be| are)? (?:also )?(?:ok|okay|fine|all ?right|good|essential|needed|required|(?:perfectly )?acceptable|a must)\b/i.test(one.after) ? "want" : /(?:door|landing)$/i.test(one.words) ? "home" : undefined }));
    // "There is a lift, but it breaks down" tells of one. "The lift is broken" leaves it open.
    const BROKEN = /^[^.;]{0,16}\b(?:broken|breaks|breaking|broke|out of (?:order|service)|not working|doesn't work)\b/i;
    const working = yes.filter((one) => !BROKEN.test(one.after) || /^(?:with )?an? /i.test(one.words));
    return { ...this.sort([...no, ...distrust, ...working]), broken: working.length < yes.length };
  }

  /** The areas that a text names, one after the other: "Harbour or the Hill" is one mention with two names. */
  areaMentions(aside) {
    // "I live in Millrace and Millrace is where I'm staying": the same name twice is no list.
    const rows = this.find(IN_A_ROW, aside).flatMap((one) => (new Set(this.namesIn(one.words)).size < this.namesIn(one.words).length ? this.find(new RegExp(A, "giu"), aside).filter(({ start, end }) => start >= one.start && end <= one.end) : one));
    return rows.map((one) => {
      const names = this.namesIn(one.words);
      const near = one.before.split(/[.;!?\n]/).at(-1);
      const reason = /^ for (?:(?:the|my|his|her|our|their) )?(?:\w+ )?(?:hospital|clinic|surgery|schools?|college|university|shops?|markets?|sea|beach|park|river|canal|bus(?:es)?|trains?|station|port|docks|work|job|family|grandchildren|grandkids|mosque|church|temple|gurdwara|synagogue|view|quiet|peace)\b/i.test(one.after);
      const only = reason || /^,? (?:only|nowhere else|or (?:nowhere|nothing|bust)|it is|(?:is|would be) (?:my|our|the) (?:only|first|top) (?:choice|option|wish|(?:flat|area|part|one|spot) (?:that )?(?:for (?:me|us)|(?:i|we)(?:'m|'re|'d|'ll| am| are| would| will| can| could| want| need))))\b/i.test(one.after.replace(/^'s\b/, " is")) || /\bonly (?:in |on )?$/i.test(near);
      // "Actually, Millrace is OK too."
      const fine = /^ (?:(?:is|are) (?:(?:also|perfectly|quite) )*(?:fine|ok|okay|good|all ?right|possible|an option) (?:too|as well|also)\b|(?:is|are) also (?:fine|ok|okay|good|all ?right|possible|an option)\b|would (?:also )?(?:do|work|suit)\b|would (?:also )?be (?:also |just |perfectly |quite )?(?:fine|ok|okay|good|great|all ?right|nice|lovely|possible|an option)\b)/i.test(one.after.replace(/^'s\b/, " is"));
      // "From Harbour to the Hill" goes from one home to the other.
      const from = /\b(?:mov\w+|swap\w*|exchang\w*|relocat\w+|away|out|go(?:ing)?|get|transfer\w*)(?: \w+){0,2} from $/i.test(near);
      const to = /\b(?:mov\w+|swap\w*|relocat\w+|go(?:ing)?|get)(?: \w+){0,2} from @\S+ to $/i.test(near);
      const [preposition = ""] = /\b(?:in|on|near|to|around) $/i.exec(one.before) ?? [];
      // "2 bed Harbour to 3 bed anywhere", and "Millrace, 2nd floor no lift".
      const floor = this.facts.get("home_stairs");
      const now = (/\d bed (?:(?:in|on|at) )?$/i.test(one.before) && /^ to (?:an? )?\d bed\b/i.test(one.after))
        || (floor?.value > 0 && names.length === 1 && /^,? $/.test(this.text.slice(one.end, floor.start)) && NO_LIFT.test(this.text.slice(floor.end)) && this.facts.has("home_beds") && !preposition);
      return { ...one, start: one.start - preposition.length, names, key: names.join(), lean: from || now ? "home" : only || to || fine || names.length > 1 ? "want" : undefined };
    });
  }

  namesIn(words) { return [...words.matchAll(/@[\p{L}_]+/gu)].map(([token]) => this.names.get(token)).filter(Boolean); }

  /** True when words are about the home that somebody has, and a cue says so. */
  tellsOfHome(words) {
    const far = this.distances(words, "");
    return far.home < OVER_A_STOP && far.home <= far.want;
  }

  /** True when words stand apart from the wish before them, in a text that has told of a home: "2 bed, need 3, Millrace, 2nd floor no lift". */
  isAside(one) { return this.facts.has("home_beds") && this.distances(one).want >= ON_ITS_OWN; }

  /** True when no word says that a fact is about the home somebody has. Only its place in the text does. */
  isBare(field) { return this.distances(this.facts.get(field), "").home === FAR; }

  /** "We live in Harbour, not on the Hill" and "we do not live in Harbour" turn nothing down. */
  onlyTells(one) {
    return (/^(?:not|never|no)\b(?!.*\b(?:want|like|need|move|go)\b)/i.test(one.words) && this.tellsOfHome(one))
      || (/^(?:not|never|no longer) live\b/i.test(one.words) && /\b(?:i|we|do)\s*$/i.test(one.before));
  }

  /**
   * What somebody says of all areas at once: "any area", "anywhere but the Hill", "not Harbour".
   * Null when they say nothing of the kind. For areas that they turn down also which ones are
   * `out`, and which `others` they name as a wish, because what is left depends on the card.
   */
  everywhere() {
    const without = (out) => areaNames.filter((name) => !out.some((one) => name.includes(one) || one.includes(name)));
    const [but] = this.find(EXCEPT);
    if (but) return { ...but, value: without(this.namesIn(but.words)).join(", ") };
    const [any] = this.find(ANYWHERE, this.find(STAYS_PUT));
    const found = this.find(TURNED_DOWN).filter((one) => !this.onlyTells(one));
    if (!found.length) return any ? { ...any, value: "any" } : null;
    const out = found.flatMap(({ words }) => this.namesIn(words));
    const left = without(out);
    // Whoever turns an area down speaks of the next home from there on, and "Canalside, not Harbour" names the wish in front.
    const cues = [...this.cues, ...found.map(({ start, end }) => ({ about: "want", back: false, weight: 0, start, end }))];
    const begins = this.cues.some(({ about }) => about === "want") ? "home" : "want";
    const wishes = this.areaMentions(found).filter((one) => {
      const far = distances({ ...this, cues }, one, begins);
      const next = found.find(({ start }) => start >= one.end);
      return far.want < far.home || (next && /^,?(?: but| and| just)? ?$/i.test(this.text.slice(one.end, next.start)) && !this.tellsOfHome(one));
    });
    const elsewhere = this.find(/\b(?:any ?where|any area|everywhere)\b|\b(?:mind|care|matter) (?:where|which area)\b/gi).some((one) => !found.some(({ start, end }) => one.start >= start && one.end <= end));
    const others = elsewhere ? left : left.filter((name) => wishes.some(({ names }) => names.includes(name)));
    // "Not the Hill any more, we moved to Ropewalks" says where they live, when that was the question.
    const [from, to] = this.sentence(found[0]);
    const ofHome = this.asked.startsWith("home_") && !this.cues.some(({ about, start }) => about === "want" && start >= from && start < to);
    return { ...found[0], found, out, others, ofHome, value: (others.length ? others : left).join(", ") };
  }

  areas() {
    const all = this.everywhere();
    const taken = [...(all?.found ?? (all && all.value !== "any" ? [all] : [])), ...this.find(ONE_HOME)];
    const mentions = this.areaMentions(taken);
    // "Northgate for the hospital, or the Hill next door."
    mentions.forEach((one, i) => { const last = mentions[i - 1]; if (last?.lean === "want" && !one.lean && this.told(one) === this.told(last) && /^[^.;:]{0,40}\bor (?:else |maybe |perhaps )?$/i.test(this.text.slice(last.end, one.start))) one.lean = "want"; });
    // "Rather Harbour than the Hill" and "Millrace is nicer than here": nobody lives in what they prefer.
    const THAN = new RegExp(`^(?: (?:is|are|would be|sounds|looks|seems)(?: (?!(?:less|more)\\b)\\w+)?(?! ${WORSE})(?: \\w+er| more \\w+| less \\w+))?(?: rather)? than (?:(?:in|on|at) )?(?:${A}|here|this|where)`, "iu");
    for (const one of mentions) if (THAN.test(one.after)) one.lean = "want";
    // "We live Canalside and we are staying Canalside."
    mentions.forEach((one, i) => { if (/\b(?:staying|stopping|remaining)(?: put)?(?: (?:in|on|at|by|with))? $/i.test(one.before) && mentions.slice(0, i).some(({ key }) => key === one.key)) one.lean = "want"; });
    // "Northgate, therefore we would like to live there", and "I live on it".
    // "Two bedrooms here, two bedrooms there" is about the two homes.
    for (const there of this.find(/\b(?:live|be|move|go|get|settle|stay|living|\d bed|flat|something|one) (?:there(?! by\b)|(?:on|in) it)\b/gi).filter(({ before }) => !/\bhere\b[^.;!?\n]*$/i.test(before))) {
      const last = this.areaMentions().findLast(({ end }) => end <= there.start);
      const { home, want } = this.distances(there, "");
      if (last && Math.min(home, want) < FAR) mentions.push({ ...last, lean: want < home ? "want" : "home" });
    }
    // "We want to be near the canal."
    if (areaNames.includes("canalside")) for (const canal of this.find(/\b(?:near|by|beside|close to|next to|along|on|closer to|nearer) the canal\b(?! (?:quarter|tenants|board|union))/gi)) {
      const { home, want } = this.distances(canal, "");
      const [from, to] = this.sentence(canal);
      // "We'd like Ropewalks, near the canal" names another area.
      const another = this.areaMentions().some((one) => { const far = this.distances(one, ""); return one.start >= from && one.end <= to && far.want <= far.home; });
      if (want < Math.min(home, 1) && !another) mentions.push({ ...canal, names: ["canalside"], key: "canalside", lean: "want" });
    }
    // Nobody can stay in an area without living there: "We're not leaving Millrace" tells of both homes.
    const [stays] = this.find(new RegExp(`(?:${NOT}|\\brefuses? to)(?: (?:want(?: to)?|going to|be|really))* (?:hear of |think of |consider |imagine )?(?:leav(?:e|ing)|mov(?:e|ing) (?:away )?(?:from|out of)) (${A})`, "giu"));
    if (stays) mentions.push({ ...stays, names: this.namesIn(stays.words), key: "stays", lean: "want" });
    const answer = this.asked === "home_area" && mentions.find((one) => one.names.length === 1 && this.distances(one, "").want >= 1);
    const { home = stays ? { ...stays, names: this.namesIn(stays.words) } : answer || undefined, placed } = this.sort(mentions, { begins: this.full ? "want" : this.begins });
    if (home?.names.length === 1) this.file("home_area", home.names[0], home);
    const near = placed.filter((one) => one.half === "want" && one.cost < 2 * OVER_A_STOP);
    // Somebody who names no wish, but another area than their own, means that one.
    const other = home && !near.length && placed.filter((one) => one.key !== home.key && one.far.home >= 1).slice(0, 1);
    const wants = (near.length ? near : other || []).sort((a, b) => a.start - b.start);
    const puts = this.find(STAYS_PUT);
    const here = home && (this.find(/\bstay(?:ing)? (?:here|put|where (?:i am|we are))\b|\bsame (?:area|part|neighbou?rhood)\b/gi).find((one) => this.distances(one).want < 1)
      // "Can I swap within the same area?", and "I'm in Northgate and won't leave it".
      ?? this.find(/\b(?:swap|swapping|exchange|mov(?:e|ing)|stay(?:ing)?|remain(?:ing)?|something|somewhere|flat|bed)(?: \w+){0,2} (?:with)?in the same (?:area|part|neighbou?rhood)\b|(?:\b(?:not|never)|n't)(?: (?:want(?: to)?|going to|be|ever|really))* leav(?:e|ing) (?:it|here|this area|the area)\b(?! (?:without|unless|until|till|before|empty|for (?:less|anything))\b)/gi)[0] ?? puts[0]);
    // "We want out of Northgate. Anywhere else will do."
    const [else_] = home?.names.length === 1 && (!all || (all.value === "any" && /^ else\b/i.test(this.text.slice(all.end)))) && !near.length ? this.find(/\b(?:(?:any|every|some)where else|elsewhere)\b(?! (?:in|on|near|around|but|except|that|where|(?:i|we)\b))/gi, puts) : [];
    if (else_) this.file("want_areas", areaNames.filter((name) => tokenOf(name) !== tokenOf(home.names[0])).join(", "), else_);
    if (all && !all.ofHome) this.file("want_areas", all.value, all);
    else if (wants.length || here) this.file("want_areas", [...new Set([...wants.flatMap(({ names }) => names), ...(here ? [home.names[0]] : [])])].join(", "), wants[0] ?? here);
  }

  rents() {
    const MOST = /\b(?:up to|at most|top whack(?: is|:)?|(?:max(?:imum)?|top|highest|most)(?: rent)?(?: (?:that )?(?:i|we)(?: can| could| will| would|'d|'ll) (?:pay|afford|spend|manage|do))?(?: of| is|:| to)?|limit(?: of| is|:| (?:up )?to)?|budget(?: of| is|:| ends at| (?:up )?to)?|ceiling(?: of| is|:| to)?|cap(?: of| is|:)?|(?:stops?|ends?|tops? out|maxes? out|capped) at|afford(?:able)?:?|(?:stretch|arrive|reach|go|come|get)(?: up)? to|(?:no|not) (?:more|higher) than|(?:no|not|never|\w+n't)\b[^.,;]{0,24}\b(?:more|higher|over|above)(?: than)?|(?:not|never|\w+n't)(?: \w+)? (?:top|exceed|go beyond)|(?:not|penny|anything) (?:over|above)|under|below|less than|as much as|(?:can|could|will|'ll) (?:find|pay|do)) (?:about |around |maybe )?$/i;
    const AT_MOST = /^(?:,? ?(?:max(?:imum)?\b(?!(?: is| of|:)? ?£?\d)|tops\b|(?:and |but )?(?:not|no) (?:a penny )?(?:more|higher|over)\b|or (?:less|under|below)|(?:limit|ceiling|cap|budget)\b(?!(?: is| of|:)? ?£?\d)|absolute (?:max|tops)\b(?!(?: is| of|:)? ?£?\d)|top whack\b|(?:(?:is|'s|would be|will be) (?:the|my|our|as much as|all)|as (?:my|our|the))(?: \w+){0,2}? (?:limit|max(?:imum)?|most|top|ceiling|cap|whack|can|could)|so that's my (?:ceiling|limit))|,?(?: [a-z]+){0,5}? at (?:the )?(?:very |absolute )?(?:most|highest|outside)\b|(?: a month| now)? is all (?:i|we)(?:'ve| have)?(?: got| have| can| could)\b(?: (?:pay|afford|manage|find|do)\b)?)/i;
    /** "We could go £100 higher than our £450." */
    const OURS = /\b(?:our|my) (?:current |present )?$/i;
    const PAID = /\b(?:pay|paying|paid:?|rent is|rent's|rent:?|rent now|charged?|costs?(?: me| us)?|costing|hand(?:ing)? over)(?: (?:about|around|only|just|now|me|us))* $/i;
    /** "My rent has gone up to £540" is no limit. */
    const RISEN = /\b(?:gone|went|goes|going|ris(?:en|es|ing)|rose|jump(?:ed|s|ing)|put(?:s|ting)?|rais(?:ed|es|ing)|push(?:ed|es|ing)|increas(?:ed|es|ing)|hik(?:ed|es|ing)|bump(?:ed|s|ing)|jack(?:ed|s|ing))(?: (?:up|it|the rent|my rent|our rent|everybody's rent|rents?))* (?:up )?to $|\b(?:my|our) rent(?:'s| is| has)?(?: now)? up to $/i;
    const ALSO_MOST = /^(?: a month| now)?,? (?:and|which|but) ?((?:that|it|this)?(?:'s| is)? (?:also |already |about |really )*(?:my|our|the|as much as) (?:\w+ )?(?:limit|max(?:imum)?|most|ceiling|top|i can|we can)\b(?: (?:i|we) (?:can|could))?(?: (?:pay|manage|afford|do|find)\b)?)/i;
    const TO_PAY = /\b(?:can|could|to|would|'d|max|maximum|highest|will|'ll|not?|next)\b[^.,;]{0,20}$/i;
    /** "Between 500 and 560" ends with the most. */
    const RANGE = /^ ?(?:to|-|or) £?\d{3}/i;
    /** "£415 max £540" */
    const THEN_A_LIMIT = /^(?: a month| now)?,? ?(?:and |but |with )?(?:max(?:imum)?|up to|at most|limit|budget|(?:can|could|would) (?:go(?: up)? to|pay|stretch to))(?: of| is|:)? £?\d{3}/i;
    const BETWEEN = /\bbetween (?:about |around )?$/i;
    const TOO_MUCH = /(?:\bnot|n't) afford $/i;
    /** "£560 is too much actually": nobody has said whose rent that is. */
    const IS_TOO_MUCH = [/(?:^|[.,;:!?]|\b(?:and|but|so|because|no|actually)) ?$/i, /^,? ?(?:is|are|sounds|seems|feels|'s)(?: (?:actually|really|still|just|far|way|a bit|a little|probably|maybe|also|already|simply|quite))* (?:too (?:much|high|dear|expensive|steep|pricey)|more than (?:i|we) (?:can|could|want)|a stretch|steep|out of (?:my|our) (?:range|reach|budget))\b/i];
    /** "A man rang and wants £200 to speed up my swap", "I am £300 behind" */
    const FOR_A_DEED = /^ (?:quid |pounds )?(?:behind\b|short\b|in (?:arrears|debt)\b|to (?:speed|jump|skip|hurry|push|secure|reserve|hold|guarantee|arrange|process|bribe|sort|move (?:me|us|it) up)|(?:in )?cash\b|up ?front\b|in advance\b)/i;
    /** "I could maybe stretch to £680, more like £650": the second amount is what they mean. */
    const MORE_LIKE = [/^(?: a month| now)?,? ?(?:(?:but|or|well|though|and) )?(?:(?:it's|that's|is|really|maybe|probably) )*more like (?:about |around |maybe )?£?(\d{3,4})\b/i, /\d{3}(?: a month)?,?[^.;\d]{0,24}\bmore like (?:about |around |maybe )?£?$/i];
    const NO_RENT = /\b(?:earn(?:s|ing)?|get paid|make(?! (?:my|our|the|it|that)\b)|wages?|salary|income|pension|benefits?|allowance|spend(?! (?:(?:any|no|a penny|a pound) )?(?:more|over|above|at most|up to|less|max))|slip|deposit|arrears|owe[sd]?|owing|behind(?!,)|debts?|overdue|fees?|(?<=\b(?:a|the|my|parking) )fine|fine[sd]|bills?|used to be|used to pay)\b(?:(?!\b(?:pay|rent|afford|max\w*|up to|at most|limit|budget)\b)[^.;£\d]){0,24}$/i;
    /** "Offer Tomasz £50 to change his mind" */
    const TO_SOMEBODY = new RegExp(`\\b(?:offer|give|slip|bung|hand|lend|owe|tip|bribe)(?:s|ing|ed)? (?:him|her|them|somebody|someone|everyone|everybody|people|(?:the )?${PEOPLE}) (?:(?:about|an extra|another|like|say) )?$`, "i");
    const NUMBER_OF = /\b(?:flat|number|room|route|bus) $/i;
    /** "I could pay £60 more" is no rent, and neither is "another £50". The page asks for the whole amount. */
    const ON_TOP = [/\b(?:another|(?:an )?(?:extra|additional)|(?:go|goes|gone|went|going|risen|raised?|rise|increased?|dropped|cut|down) (?:up |down )?by|(?:up|down) by) (?:about |around |maybe |up to )?$/i, /^(?: a (?:month|week))? (?:more|extra|less|higher|lower|dearer|cheaper|on top|over and above|spare)\b(?! (?:or less|is (?:too much|impossible)))/i];
    /** An amount without a sign stands beside money, or at the end of something. */
    const BESIDE = /\b(?:rent|pay|paying|max|maximum|budget|to|over|most|limit|now|is|for|afford)\b[^.;\n]{0,24}$/i;
    const ENDS = /^\s*(?:$|[.,;)}\n]|->|→|(?:max|absolute|tops|now|at (?:the )?(?:very |absolute )?(?:most|highest)|or less|(?:is|as) (?:my|our|the)|and|but|need|want)\b)/i;
    // "£98 a week now, and I could pay £120": the second one is by the week as well.
    const byWeek = /£\d+ a week\b/i.test(this.text) && !/£\d+ a month\b/i.test(this.text);
    const mentions = this.find(/£(\d+)(?: a (month|week)\b)?|(?<![\d£.,@]|(?<!\d{3})-)\b([2-9]\d\d|1[0-4]\d\d)\b(?!-| ?(?:\w{3,}s\b(?<!pounds|tops)|metres?|miles?))/gi)
      .filter(({ hit, before, after }) => Number(hit[1] ?? hit[3]) > 49 && !RANGE.test(after) && !BETWEEN.test(before) && !MORE_LIKE[1].test(before) && !NO_RENT.test(before) && !(TO_SOMEBODY.test(before) && !hit[2]) && !TOO_MUCH.test(before) && !FOR_A_DEED.test(after) && !(this.asked !== "home_rent" && IS_TOO_MUCH[0].test(before) && IS_TOO_MUCH[1].test(after)) && !/\bnot $/i.test(before) && !ON_TOP[0].test(before) && !ON_TOP[1].test(after) && (hit[1] || (!NUMBER_OF.test(before) && (BESIDE.test(before) || ENDS.test(after) || MOST.test(before)))))
      .map((one) => {
        const amount = Number(one.hit[1] ?? one.hit[3]);
        const weekly = /week/i.test(one.hit[2] ?? "") || (!one.hit[2] && amount < 200 && (byWeek || /\b(?:weekly|(?:every|each) (?:week|\w+day))\b/i.test(this.told(one))));
        const [exact = amount] = weekly ? /\d+\.\d\d?/.exec(this.plain.quote(one.start, one.end)) ?? [] : [];
        const month = weekly ? byMonth(Number(exact)) : amount;
        // The words that make it a limit belong to it: "up to £600", "£600 at the most".
        const [limit = ""] = RISEN.test(one.before) ? [] : MOST.exec(one.before) ?? [];
        const [behind = ""] = AT_MOST.exec(one.after) ?? (/\bmore than $/i.test(limit) || !/\bmore than $/i.test(one.before) ? [] : /^[^.;]{0,40}\b(?:not possible|impossible|too much)\b/i.exec(one.after) ?? []);
        const [nearer = "", better] = (limit && MORE_LIKE[0].exec(one.after)) || [];
        if (better) return { ...one, start: one.start - limit.length, end: one.end + nearer.length, month: Number(better), key: better, lean: "want" };
        return { ...one, start: one.start - limit.length, end: one.end + behind.length, month, key: String(month), lean: limit || behind ? "want" : RISEN.test(one.before) || OURS.test(one.before) || (PAID.test(one.before) && !TO_PAY.test(one.before)) || THEN_A_LIMIT.test(one.after) ? "home" : undefined };
      });
    const { want, placed, ...found } = this.sort(mentions, { single: true });
    // "I need somewhere cheaper. One bed at £447. I can pay £410 at most." Beside a limit, the other amount is the rent now, unless its own sentence asks for something.
    // What is said behind another amount is about that one: "the rent, £690 a month, when £550 is the most we can manage".
    const wished = (one) => { const [from, to] = this.sentence(one); return this.cues.some(({ about, weight, start }) => about === "want" && weight < 1 && start >= from && start < to && !placed.some((other) => other.start >= one.end && other.end <= start)); };
    const home = found.home ?? (want?.lean === "want" ? placed.find((one) => !one.lean && one.month !== want.month && !wished(one)) : undefined);
    // "I want the ground floor only. £455 a month." can be either rent, so the page asks.
    if (placed.length === 1 && placed[0].cost >= OVER_A_STOP && Math.max(placed[0].far.home, placed[0].far.want) < FAR) return;
    if (home) this.file("home_rent", home.month, home);
    if (want) this.file("want_rent_max", want.month, want);
    const [noMore] = home ? this.find(/(?:\bcan't|\bwon't|\b(?:not|n't) (?:(?:want|wish|like|have|be able) to)|\brather not) (?:pay|afford|go|manage|spend)(?: (?!for\b)\w+){0,3} (?:more|higher)\b(?: than (?:that|this|now|(?:what )?(?:i|we) (?:pay|do)))?|\b(?:nothing|not|no|never)(?: \w+){0,2} (?:dearer|pricier|more expensive|higher|more) than (?:(?:what )?(?:i|we) (?:pay|have)(?: now| at the moment| already)?|(?:it is |the rent )?now|my (?:current |present )?rent)\b/gi) : [];
    const [asNow] = home ? this.find(this.asked === "want_rent_max" ? /\bwhat (?:i|we) pay(?: now)?\b|\b(?:same|similar) (?:rent|money|price)\b/gi : /\b(?:same|similar) (?:rent|money|price)\b/gi) : [];
    const also = home && ALSO_MOST.exec(home.after);
    if (also) this.file("want_rent_max", home.month, { ...home, start: home.end + also[0].length - also[1].trimStart().length, end: home.end + also[0].length });
    if (noMore ?? asNow) this.file("want_rent_max", home.month, noMore ?? asNow);
  }

  outdoor() {
    const KIND = "(?:garden|balcony|outside space)";
    const SMALL_WORDS = "(?: (?:an?|any|the|have|got|own|small|need|want|a single|really|much|need for(?: an?)?))*";
    const NO = new RegExp(`(?:\\b(?:no|not|without|neither|nor|never)|n't)${SMALL_WORDS}(?: ${KIND},? (?:or|nor|and)(?: no| an?)?)? $`, "i");
    const CANNOT = /(?:\b(?:never|not)|n't)(?: \w+){0,3} (?:without|give up(?: having)?)(?: an?| the| my| our)? $/i;
    const NEEDLESS = [/(?:\b(?:no longer|do not)|n't)(?: \w+){0,2} (?:need|want|use|require|have to have)(?:,? \w+){0,4} $/i, /\b(?:no (?:more |further |longer any |real )?(?:need|use|wish|desire) (?:for|of)|forget(?: about)?|not (?:too )?(?:fussed|bothered)(?: about)?|do without)(?: \w+){0,3} $/i];
    const NEEDED = /^(?: \w+){0,5},? ?(?:is |are |that's |would be )?(?:an? )?(?:absolute )?(?:must|essential|mandatory|needed|required|necessary|vital)\b/i;
    const mentions = this.find(new RegExp(`\\b${KIND}(?: ?(?:,|or|and|nor|/) (?:an? |any |the |no )?${KIND})*\\b`, "gi")).map((one) => {
      const near = one.before.split(/[.;!?\n]/).at(-1);
      const missed = /^[^.;]{0,30}\b(?:can't|couldn't) (?:do|live|manage|be|go) without\b/i.test(one.after);
      const cannot = CANNOT.test(near) || /\b(?:can't|couldn't) (?:do|live|manage|be|go) without(?: \w+){0,2} $/i.test(near) || missed;
      const no = NO.test(near) && !cannot;
      const needless = !cannot && (NEEDLESS.some((words) => words.test(near)) || /^ ?:? ?(?:(?:is|are)(?:n't| not)|not)(?: at all)? (?:needed|necessary|required|important|essential)|^ (?:i|we) (?:do not|don't) (?:need|want)/i.test(one.after) || (no && /^ (?:is )?(?:needed|necessary|required)\b/i.test(one.after)));
      const kinds = [...new Set(one.words.toLowerCase().match(/garden|balcony/g) ?? [])];
      return { ...one, no, needless, kinds, missed, lean: needless || cannot || NEEDED.test(one.after) ? "want" : undefined };
    });
    // "We have a garden, and I couldn't live without one" tells of both homes.
    for (const one of mentions.filter(({ missed }) => missed)) if (this.tellsOfHome(one)) mentions.push({ ...one, lean: "home" });
    // "Our place has a garden, which we will not need again" tells of both homes.
    for (const one of [...mentions]) if (!one.lean && !one.no && /^,? (?:which|that|but) (?:i|we) (?:do not|don't|will not|won't|no longer|wouldn't|never)(?: \w+)? (?:need|want|use|miss)\b/i.test(one.after)) mentions.push({ ...one, needless: true, lean: "want" });
    const { home, want, placed } = this.sort(mentions);
    // "No garden but a balcony": what there is counts.
    const has = placed.find((one) => one.half === "home" && !one.no && one.kinds.length === 1);
    if (home) this.file("home_outdoor", has ? has.kinds[0] : home.no ? "none" : undefined, has ?? home);
    if (want) this.file("want_outdoor", want.needless || want.no ? "no" : "yes", want);
    // "We've no garden and the children need one", "a small garden, and we'd like to keep having one".
    const [one] = home && !want ? this.find(/\b(?:need|want|like|love|keep|miss)\b(?: \w+){0,2} one\b(?! (?:bed|flight|with))/gi).filter((words) => words.start > home.end && this.told(words) === this.told(home) && !this.find(/\b(?:lift|bed|pet|bath|parking)\b/gi).some(({ start }) => start > home.end && start < words.start)) : [];
    if (one) this.file("want_outdoor", /(?:n't|\b(?:not|never|no longer|hardly))(?: \w+){0,2} $/i.test(one.before) ? "no" : "yes", one);
    // "It has neither balcony nor garden, and I can do without either."
    const [without] = home && !want ? this.find(/\b(?:i|we)(?:'d|'ll| can| could| would| will)(?: \w+)? (?:do|manage|live|cope|get by) without (?:either|one|both|it|them|that|those)\b/gi).filter((words) => words.start > home.end && this.told(words) === this.told(home) && !this.find(/\b(?:lift|bed|pet|bath|parking)\b/gi).some(({ start }) => start > home.end && start < words.start)) : [];
    if (without) this.file("want_outdoor", "no", without);
  }

  pets() {
    const ALLOWED = "(?:allowed|permitted|welcome|accepted)";
    const DENIED = "(?:forbidden|prohibited|banned|not allowed|against the rules)";
    const LANDLORD = "\\b(?:landlord|council|housing association|lease|tenancy|rules?|building)(?:'s|'ve)?(?: [\\w']+){0,4}";
    // What a landlord allows.
    const rules = this.find(all(
      `\\bno[ -]pet\\b(?: (?:are |is )?${ALLOWED}| (?:lease|tenancy|rule|policy|building|clause|is the rule|here))`, `\\bpet (?:(?:are |is )?(?:not|never)|aren't|isn't) ${ALLOWED}\\b`, `\\bpet (?:are |is )(?:\\w+ly )?${DENIED}\\b`,
      "(?:\\b(?:not|never)|n't) (?:allow|permit|accept|let (?:me|us|you|tenants|anyone) (?:keep|have|bring))(?: \\w+){0,2} pet\\b", "\\b(?:prohibits?|forbids?|bans?|against)(?: \\w+){0,2} pet\\b",
      `\\bpet (?:are |is )?(?:${ALLOWED}|fine|ok|okay)\\b`, "\\b(?:allows?|permits?|accepts?|lets? (?:me|us|you|tenants|anyone) (?:keep|have))(?: \\w+){0,2} pet\\b", "\\bhappy for(?: \\w+){0,3} (?:keep|have) pet\\b",
      `${LANDLORD} (?:says?|said|is|are|insists?(?: on)?|(?:told|tells) (?:me|us)) (?:strictly |absolutely )?no pet\\b`, `(?<=\\bpet,? )(?:which|that|and|but) (?:\\w+ ){0,2}${LANDLORD} (?:allows?|permits?|accepts?|(?:is|are) (?:fine|ok|okay|happy|good) with|doesn't mind|don't mind|(?:does not|doesn't|don't|won't|will not) (?:allow|permit|accept|have|like)|forbids?|bans?)\\b`,
      `\\bpet:? no,? (?:the |my |our )?(?:landlord|council|housing association|lease)(?: \\w+)? (?:won't|doesn't|don't|does not|will not|says? no|forbids?|not)\\b`, `${LANDLORD} (?:welcomes?|loves?|likes?|is (?:fine|ok|okay|happy|good) with|doesn't mind|puts up with)(?: \\w+){0,2} pet\\b`, "\\b(?:not |n't )?(?:allowed|permitted)(?: to (?:have|keep|bring))?(?: any| an?| my| our)? pet\\b(?! (?:must|has to|have to))",
      "\\b(?:give|gives|gave|grants?|granted|have|has|got|with) (?:me |us )?permission (?:for|to (?:have|keep))(?: \\w+){0,2} pet\\b", `(?<=\\bpet\\b[^.;!?\\n]{0,40})\\b(?:he|she|it|they)(?:'s| is|'re| are) (?:also |always )?(?:${ALLOWED}|(?:not|never) ${ALLOWED}) (?:here|where (?:i|we)(?:'m|'re| am| are| live| rent))(?: now)?`,
    )).map((one) => {
      const wished = /\b(?:must|has to|have to|needs? to|should|somewhere(?: where)?|(?:flat|one|place) (?:that|which|where)) $/i.test(one.before);
      return { ...one, value: /\bno\b|\bnot\b|n't|never|prohibit|forbid|\bban|against/i.test(one.words) ? "no" : "yes", lean: wished ? "want" : /^pet:? no,? |\b(?:here|where (?:i|we)\b.*)$/i.test(one.words) ? "home" : undefined };
    });
    const { home, want } = this.sort(rules);
    if (home) this.file("home_pets", home.value, home);
    // Whom somebody brings along. "No pets" without a word of the landlord is about them.
    const SOME = "(?: [\\w-]+){0,2}";
    const none = this.find(all(
      `\\b(?:i|we)${BUSY}(?: have| own| keep|'ve(?: got)?) no${SOME} pet\\b`, `\\b(?:no|without(?: an?| any)?|(?:do|did|have|has|does|are)n't (?:(?:have|own|keep|got|bringing|bring) )?(?:an?|any)|not (?:an?|any)|no longer (?:have|own|keep) (?:an?|any))${SOME} pet\\b(?! ${ALLOWED})`, "(?:\\b(?:do|does) not|\\b(?:don't|doesn't)) (?:have|own|keep) pet\\b",
      "\\b(?:own|have|got) none\\b", "\\bpet(?: \\w+){0,3} ?: ?(?:none|no|0)\\b", "\\bpet,? (?:i|we) (?:do not|don't|haven't|have not|have none)\\b", "(?<=\\bpet\\b[^.;]{0,40})\\b(?:i|we) (?:haven't|don't)(?: got| have)? any\\b", "\\b(?:he|she|they|who) (?:owns?|has|have|keeps?) no pet\\b", "\\b(?:owns?|keeps?|has) no pet\\b", GONE, `\\bpet (?:needn't|don't (?:have|need) to|do not (?:have|need) to) be ${ALLOWED}\\b`,
    )).map((one) => ({ ...one, value: "no" }));
    const mine = this.find(all(
      `\\b(?:my|our|the)${SOME} pet\\b(?! (?:died|has died|is dead))`, `\\b(?:i|we)${BUSY}(?:'ve| have| own| keep)(?: got)?(?: (?:just|now|also))? (?:an?|\\d+|the|some)${SOME} pet\\b`, `\\b(?:bring|bringing|with|and|got|adopted|plus|take|taking)(?: along)? (?:an?|another|\\d+|my|our|the)${SOME} pet\\b`, "\\b(?:have|keep) an? pet with (?:me|us)\\b",
      `\\b(?:and|also|who) (?:have|got) (?:an?|\\d+)${SOME} pet\\b`, `\\b(?:get|getting|adopt|adopting|inherit|inheriting|rescued?|rescuing|left (?:me|us)|bringing home|taking in) (?:an?|\\d+|the|my|our|his|her)${SOME} pet\\b`, `\\bowns? (?:an?|\\d+)${SOME} pet\\b`, `\\b(?:my|our) (?:\\w+ )?(?:daughter|son|wife|husband|partner|kids|children|girl|boy) (?:have|has|got|keeps)(?: got)? (?:an?|\\d+)${SOME} pet\\b`,
      "\\bpet (?:(?:is|are|to|will|would|has to|must|needs to|be|also) ){0,3}(?:com(?:es?|ing)|mov(?:es?|ing)|bring|going|goes|lives? with (?:me|us)|in tow|included|too)\\b", "\\b(?:\\d+|one) pet\\b", "(?<=(?:^|[.,;:!?(\\n]) ?)(?:an? )?(?:(?!no\\b)\\w+ )?pet(?:,? (?:and|&|plus) (?:an? )?(?:\\w+ )?pet)*\\b(?= ?(?:$|[.,;:!?)\\n]))", "\\bpets? ?[:=] ?yes\\b",
      "(?<=\\bpet\\b[^.;\\n]{0,40}[?.,;!]? ?)\\bmine(?:'s| is| are) (?:called|named)\\b", `\\bpet (?:have to|must|has to|need to) be (?:${ALLOWED}|ok)\\b`, "\\b(?:accept|allow|allows|take|takes) pet\\b", "\\b(?:room|space) for (?:an?|my|our|the|\\d+)(?: \\w+)? pet\\b", "\\bpet (?:is |are )?a must\\b", "\\bkeep (?:my|our) pet\\b",
      "(?<=\\bpet\\b[^.;!?\\n]{0,60})\\b(?:he|she|it|they)(?:'s| is|'re| are|'ll| will)? (?:be )?(?:com(?:es?|ing)|mov(?:es?|ing)) (?:with (?:me|us)|too|along|as well)\\b",
      `(?<=\\bpet\\b(?:(?!\\b(?:my|our) (?:\\w+ )?(?:son|daughter|husband|wife|partner|mum|dad|mother|father|sister|brother|boyfriend|girlfriend|friend|kids|children|nan|gran)\\b)[^;!?\\n]){0,160})\\b(?:he|she|it|they)(?:'s| is|'re| are|'ll| will| must| has to| have to)(?: be)? com(?:e|ing) with (?:me|us)\\b`,
      "\\b(?:not|won't|can't|'ll not) (?:part with|leave|be parted from) (?:my|our|her|his|the) pet\\b", "\\bno[ -]pet (?:\\w+ )?(?:is|are|would be) (?:useless|no good|no use|out|not an option)\\b",
    )).map((one) => ({ ...one, value: "yes" }));
    const told = (one) => { const far = this.distances(one); return /^(?:i|we|my|our|no[ -]pet)\b/i.test(one.words) || far.other >= Math.min(far.home, far.want); };
    // "They won't let me keep my dog" is a rule, and tells of a dog too.
    const ofRule = (one) => rules.some(({ start, end, value }) => one.start < end && one.end > start && !/\b(?:my|our) (?:\w+ )?pet$/i.test(one.words) && !(value === "no" && /^no[ -]pet .*(?:no|not|less)\b/i.test(one.words)));
    let own = [...none, ...mine].find((one) => !/^-/.test(one.after) && told(one) && !ofRule(one)) ?? (want?.value === "yes" ? want : undefined);
    // "Now: 2 bed, £505, no pets. Next: 3 bed, £640, pets ok." One of the two is a rule.
    const [bare] = own?.value === "no" && want?.value === "yes" && !home && /^no pet$/i.test(own.words) && own.start < want.start ? [own] : [];
    if (bare) { this.file("home_pets", "no", bare); own = want; }
    if (own) this.file("want_pets", own.value, own);
  }

  people() {
    const found = householdIn(this.text);
    if (found) this.file("people", found.people, found);
  }

  days() {
    const DAY = "(\\d{4}-\\d\\d(?:-\\d\\d)?)(?!\\d)";
    const lastOf = (month) => `${month}-${new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate()}`;
    const [first, last] = [(day) => (day.length === 7 ? `${day}-01` : day), (day) => (day.length === 7 ? lastOf(day) : day)];
    const dayBefore = (day) => (day === lastOf(day.slice(0, 7)) ? day : new Date(Date.parse(`${first(day)}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10));
    // "I'm not waiting till February" is in a hurry, and "I'm away 3rd to 12th Feb" cannot come then.
    const NOT_BEFORE = "(?:\\b(?:not|no earlier|never|nothing)|n't)(?! (?:\\w+ ){0,3}?wait(?:ing)?\\b)(?: \\w+){0,4} (?:before|until|till|than)";
    // "I owe them £85 from November" and "I have a job from March" are no days of the move.
    const SINCE = /\b(?:owe[ds]?|owing|arrears|debts?|behind (?:on|with)|been (?:here|living|in|with)|lived|jobs?|work(?:s|ed|ing)?|shifts?|school|course|pension|retire\w*)\b[^.!?;]*$/i;
    const isAway = ({ start }) => /\b(?:away|abroad|on holiday|on leave|in hospital|out of (?:town|the country)|travelling|busy|at work|(?:not|n't) (?:here|around|free|available)|(?<!\b(?:can|could|happy to|willing to|able to|glad to|prepared to|fine to|mind) )wait(?:ing)?)\b[^.,;!?\n]{0,30}$/i.test(this.text.slice(0, start));
    // "In March or April" is any day of the two months, and "from March or April" is not.
    const [both] = this.find(new RegExp(`${DAY},? ?(?:to|until|till|through|thru|-|and) ?(?:the )?${DAY}|(?<=(?:\\b(?:in|during|around)|^|[.!?;,\n]) ?)${DAY} or (?:in )?${DAY}`, "gi")).filter((one) => !isAway(one));
    if (both) { this.file("move_from", first(both.hit[1] ?? both.hit[3]), both); this.file("move_to", last(both.hit[2] ?? both.hit[4]), both); }
    const [from] = this.find(new RegExp(`(?:${NOT_BEFORE}|\\b(?:from|after|starting(?: from)?|as (?:of|from|early as)|once|mov(?:e|ing)[- ]in(?: date)? ?:|(?:earliest|first)(?: \\w+){0,8}? (?:is|:)|earliest:?|first (?:possible |free |available )?(?:day|date):?)) (?:about |around |the )?${DAY}|${DAY} (?:(?:is |at )?(?:the )?(?:very )?earliest|onwards?|or later)`, "gi")).filter(({ start }) => !/\b(?:ask|tell|call|write to) (?:them|him|her|every(?:one|body)|the \w+) $/i.test(this.text.slice(0, start)) && !SINCE.test(this.text.slice(0, start)) && !isAway({ start }));
    if (from) this.file("move_from", first(from.hit[1] ?? from.hit[2]), from);
    const put = this.find(new RegExp(NOT_BEFORE, "gi"));
    const until = this.find(new RegExp(`\\b(until|till|by|before|no later than|latest(?: \\w+){0,6}? is|last(?: \\w+){0,6}? (?:is|to)|last (?:possible )?(?:day|date):?|latest:?|(?:ends?|expires?|runs? out|finishes)(?: on| in| at)?) (?:the )?${DAY}|${DAY} (?:(?:is |at )?(?:the )?(?:very )?latest)`, "gi")).find(({ start, end, hit }) => !isAway({ start }) && !put.some((one) => start >= one.start && start < one.end && end > one.start) && !/\b(?:go(?:es|ing)?|went|carr(?:y|ies|ied)|last(?:s|ed)?|drag(?:s|ged)?)(?: on)? $/i.test(this.text.slice(0, start)) && !(/^(?:end|expire|run|finish)/i.test(hit[1] ?? "") && /\b(?:before|after|until|till|once|when|since)\b[^.,;]*$/i.test(this.text.slice(0, start))));
    if (until) {
      const [, how = "", day = until.hit[3]] = until.hit;
      this.file("move_to", /before/i.test(how) ? dayBefore(day) : /^by$/i.test(how) && day.length === 7 ? undefined : last(day), until);
    }
    const [month] = this.facts.has("move_from") || this.facts.has("move_to") ? [] : this.find(/\b(?:mov(?:e|ing)|swap|go|free|when)\b(?:(?!\b(?:due|baby|born|birth)\b)[^.!?;\n]){0,24}?(?: in|:| is) (?:the )?(\d{4}-\d\d)(?!-?\d)/gi);
    if (month) { this.file("move_from", first(month.hit[1]), month); this.file("move_to", last(month.hit[1]), month); }
  }
}
