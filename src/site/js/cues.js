// "Two bedrooms" can be what somebody has or what they want. The words around it tell: "I live
// in", "we need", "my sister has". This file holds those words, and how far each one reaches.

/** "My flat", "our present landlord", and not "my next flat". */
const MY = "(?:my|our)(?: (?!next|new|future|dream|budget|limit|max|top|ideal|needs?\\b|wants?\\b|requires?\\b|would\\b|will\\b|could\\b|should\\b|deserves?\\b|for\\b)[\\w'@-]+){0,3}";
const HOUSE = "(?:flat|rent|landlord|building|block|tenancy|landing|room|lease|front door|\\d bed)";
export const BUSY = "(?: (?:now|currently|presently|already|still|only|all|both|just|actually|also|really|honestly|up))*";
const FAMILY = "(?:sister|brother|mum|mother|father|dad|daughter|son|cousin|aunt|uncle|friend|neighbour|boss|parent|family|grandparent|nan|gran|ex|girlfriend|boyfriend|husband|wife|partner|kid|children|child|woman|man|lady|couple|people|worker)(?:'?s)?";
/** Where people work or learn. "Near the depot" says something of a home, and "the depot in Northgate" does not. */
const WORK = "(?<!\\b(?:near|by|to|from|for|opposite|beside|behind|because of) (?:(?:the|my|our|her|his|their|a) )?(?:\\w+ )?)(?:job|schools?|nursery|hospital|infirmary|surgery|office|college|university|depot|site|studies|restaurant|factory|warehouse|hotel|shop)";

/**
 * The words that turn a text to the home somebody has, to the next one, or to somebody else's
 * life. The ones under `on` tell of what follows, and those under `both` also of what stands
 * before them. Each has a weight, 0 for the clearest. One above 0 ends with its sentence, and so
 * does one that is marked HERE.
 */
const HERE = true;
const CUES = {
  home: {
    on: [
      [0, `(?<!\\b(?:can|could|may|might|shall|should|would) )\\b(?:i|we)${BUSY} (?:live|rent|pay|occupy|share|stay|came to|moved (?:in)?to|took|hand over)\\b`],
      [0, `\\b(?:and|but|yet)${BUSY} (?:live|rent|pay)\\b`],
      [0, "\\b(?:me|myself|i),? (?:and )?my\\b[^.;]{0,60} (?:live|share|rent)\\b|\\bmy (?:[\\w']+ ){1,4}and (?:me|i|myself) (?:live|share|rent|are (?=(?:in|on|at)\\b))|\\b(?:presently|currently|now) (?:occupy|live|rent|share|pay)\\b"],
      [0, `(?<!\\bwhere )\\b(?:i'm|we're|i am|we are)${BUSY} (?:in|on|at|up|down|(?:over|out|across|round|back) (?:in|on|at|by)|living|renting|paying|staying|stuck|sharing|moving out|leaving|giving up|being charged|squeezed|crammed|squashed|based|\\d+ flight)\\b`],
      // "Today: Millrace, two bedrooms". What such a word is about goes on for a while.
      [0, "(?<=^|\\n|[.;{,] ?)(?:from|today|now|have|(?:my |our )?current(?:ly)?(?: \\w+)?|here|(?:my |our |the )?starting (?:point|position)|as things stand|(?:his|her|their|my|our) (?:flat|place)(?: now)?) ?:"],
      [0, "\\b(?:it's|it is|that's|which is) (?:in|on|at) (?=@)"],
      [0, "\\b(?:(?<!\\b(?:means?|mean|like|love|imagine|of|about) )living(?! (?:alone|on my own|by myself)\\b)|renting|(?<!\\bwhere (?:i'm|we're|i am|we are) )staying|sharing|stuck|squeezed|crammed|squashed|giving up|give up|leaving|moving out of|(?<!\\b(?:is|are) )out of(?! the question| hours)|occupying|ended up in|hand(?:ing)? over|paying|being charged|they charge)\\b"],
      [0, "(?<!\\b(?:once|until|till|unless|can|could|may|might|shall|should|would) )\\b(?:i|we)(?:'ve| have)(?: (?:got|only|just|now|currently|already|also))*\\b(?! (?:to|been|no idea|set)\\b)"],
      // "The hospital won't send me back to a second floor flat."
      [0, "\\b(?:send|sends|sent|sending|discharged?) (?:me|us|him|her|them) (?:(?:back|home) )+(?:in)?to\\b", HERE],
      [0.5, "\\bin (?:an? |the )?(?=\\d bed)"],
      [0, "\\b(?:have ?:|got\\b(?! (?:to|paid|rid|married|a pay)\\b)|\\d+ of us(?: \\w+){0,2} in(?= (?:an? |the |@|\\d)))"],
      [0, "(?<!(?:^|[.;!?,\\n]) ?(?:(?:so|please|just) )?)\\b(?:put|placed|housed|moved|settled) (?:me|us) (?:in|into|up)\\b|\\bgave (?:me|us)\\b"],
      // "Looking for 2 bed, Harbour. Have 1 bed, Millrace."
      [0, "(?<=^|[\\n.;,!] ?)(?:have|got|offering|giving)\\b(?= (?:an? )?(?:\\w+ ){0,2}\\d bed)"],
      [0, "\\b(?:(?<!\\bif )it has|(?<!\\bif )it costs|(?:the|this) (?:flat|building|block|rent|landlord|lift) (?:is|has|goes|comes|takes|doesn't|does|was|stops)|the (?:garden|balcony)(?:'s| is| has| gets| looks| faces)(?! (?:an? |the |my |our |not |really |absolutely |also )*(?:must|essential|important|needed|necessary|required|vital|optional|priority|dream|point|reason|only|one|thing|what|for|why|where|fine|ok|enough)\\b))\\b"],
      // Somebody shows round what they have: "Anyone want a three bed in Northgate?"
      [0, "\\bany(?:one|body)(?: out there)? (?:want|fancy|need|like|after|looking for|interested in)\\b"],
      [0, "\\b(?:walk|go|come|get|drive|cycle|travel) flat to\\b"],
      // "Ground floor flat wanted by a nurse in a one bed in Harbour."
      [0, "(?<=\\bwanted )by\\b"],
      // "In return you'd get two bedrooms", "some young family should have it: three bedrooms".
      [0, "(?<!\\b(?:can|could|do|did|will|would|if|whatever|anything) )\\byou(?:'d|'ll| would| will| can| could)? (?:be getting|get|have)\\b(?! (?:me|us|to|any|an idea|it)\\b)|\\b(?:should|could|can|may|might) have it\\b|\\bwhoever (?:takes|gets|wants|moves in)\\b"],
      // "Now Harbour, 2nd floor now, max 3rd floor, 499 now, max 640."
      [0, "(?<=[,;(\\n] ?)now (?=@|£?\\d)", HERE],
    ],
    both: [
      [0, `\\b${MY} ${HOUSE}\\b`],
      [0, `\\b(?:this|present|current|existing|(?<!\\b(?:take|want|need|like|love|for|have|get|find|to) )the same)(?: [\\w-]+){0,2} ${HOUSE}\\b`],
      [0, "\\b(?:my|our) (?:present|current|existing|old) one\\b"],
      [0, "\\bwhere (?:i am|i'm|we are|we're|(?:i|we) live)(?= ?(?:[,.;!?)\\n]|$)| (?:now|at|today|and|but)\\b)"],
      [0, "(?<=[,;(\\n][^,;.(\\n]{0,30}(?:\\b(?:floor|\\d bed|£?\\d{3})|@\\w+)) now\\b(?= ?(?:[,;)\\n]|$))"],
      [0, "\\b(?:(?<!\\b(?:anyone|anybody|someone|somebody|you|they|council|landlord)(?: can| could| to| might)? )offer(?:ed|ing|s|(?! (?:me|us)\\b))|mine|current(?:ly)?|(?:at the|this) (?:moment|minute)|at present|right now)\\b"],
      [1, "\\b(?:it's|it is|there's|there is|there isn't|now|here|these days|nowadays|today)\\b"],
    ],
  },
  want: {
    on: [
      [0, "(?<=^|\\n|[.;{,] ?)(?:to|tomorrow|next(?: \\w+)?|want(?:ed)?|goal|(?:his|her|their|my|our) (?:wish(?:es)?|goal)|requirements?|criteria|constraints?|conditions?) ?:"],
      [0, "(?<=\\b(?:any|some)(?:one|body) (?:who|that)\\b[^.;?!]{0,60}) (?:has|have|with|offers?|rents|lives)\\b"],
      [0, "\\b(?:any|some)(?:one|body)(?: \\w+){0,3} (?:swap|exchange|trade|give|offer)\\b(?! (?:with|places|flat|for|w)\\b| ?(?:[?!.,;:]|$))"],
      [0, "\\b(?:(?<!\\bno longer |n't |\\bnot |\\bno )needs?(?! (?:to|out|an? (?:swap|exchange))\\b)|(?<=\\bno longer |n't |\\bnot )needs?(?! (?:to|it|them|that|any ?more)\\b| ?(?:[:.,;]|$))|ask(?:ing)? for(?! (?:an? )?(?:swap|exchange|help)\\b)|wants?(?! (?:to (?:get an? pet|swap|exchange|trade|leave|get out|move out|ask|know)|an? (?:swap|exchange))\\b)|wanting|needing(?! (?:to|some|an? (?:bit|lick|coat|new)|repairs?|work|paint|attention|doing up)\\b)|requires?|requiring|seeking|seeks?|search(?:ing)?(?! ?:)|in search of|iso|look(?:ing)? for(?! (?:an? )?(?:swap|exchange|ring)\\b)|on the lookout for|wish(?:es|ing)?|hop(?:e|ing) (?:for|to)|dream(?:ing)?|prefer\\w*|fancy|(?:'m|'re) after|target)\\b"],
      [0, "(?:^|[.;!?:,\\n] ?)after\\b(?= ?:| (?:an? |the )?(?:\\d(?:-\\d)? bed|@))"],
      [0, "\\b(?:any(?:one|body)|some(?:one|body))(?: \\w+){0,2} (?:in|on|at|from|near)\\b"],
      [0, "\\b(?:give|find|get|offer|put(?! \\w+ (?:in|into|up)\\b)|show|swap) (?:me|us)\\b|\\b(?:any|a) chance of\\b|\\b(?:suggest|kindly)\\b"],
      // "Can we have a garden?"
      [0, "\\b(?:can|could|may|might|shall|should|would) (?:i|we)(?: (?:also|still|just|even|maybe|possibly|perhaps|please))* (?:have|get|keep|live|stay|move|rent)\\b|\\b(?:possible|able) to (?:have|get|find)\\b"],
      // "Once I have three bedrooms, I can take siblings."
      [0, "\\b(?:once|until|till|unless) (?:i|we)(?:'ve| have)(?: got)?\\b(?! (?:to|been)\\b)", HERE],
      // "For myself, living alone, one bedroom."
      [0, "(?<=^|[.;!?\\n] ?)for (?:myself|ourselves|me|us)(?=,)", HERE],
      // "It'll be me and my daughter": that is not now.
      [0, "\\b(?:it'll|it will|there'll|there will|that'll|that will) be (?=(?:just |only )?(?:me|myself|us|the \\d|\\d (?:of us|people|adults))\\b)"],
      [0, "->|→|>>>|=>|\\byours\\b|\\b(?:downsiz|upsiz|trad)(?:e|ing) (?:(?:up|down) )?to\\b"],
      [0, "(?<=\\b(?:swap|exchange|trade|giving up|give up)\\b[^.;\\n]{0,70}?) for\\b(?! your\\b)|\\bin (?:exchange|return)(?= for\\b)"],
      [0, "\\bfor (?=your\\b)|\\bmeans? (?=living\\b)", HERE],
      [0, "(?<!(?:\\b(?:pay|paying|rent|tenancy|lease|contract|costs?|charged?|that's|this is|it's|it is)\\b|£\\d+)[^,.;)]{0,50})\\bfor (?:an? |another |your )?(?=\\d bed)", HERE],
      [0, "\\b(?:need to (?:be|have|live|find|get)\\b|happy (?:to|with)|settle for|open to|not fussed|don't (?:really )?(?:mind|care)|budget)\\b"],
      // "The Hill is out: put us in Millrace", "I want out of Canalside and into Northgate".
      [0, "(?<=(?:^|[.;!?,\\n]) ?(?:(?:so|please|just) )?)(?:put|house|place|settle) (?:me|us) (?:in|into|on|near)\\b|(?<=\\bout of [^.;!?\\n]{1,40})\\band (?:in)?to (?=@)", HERE],
      [0, "\\b(?:mov(?:e|ing)|go|going|(?<!\\byou(?:'d|'ll| would| will| can| could)? )get|relocate|(?<!-)shift(?:ing)?(?= (?:to|with|by|before|in)\\b))\\b", HERE],
      [0, "\\b(?:add|include|consider|count in|(?:what|how) about(?! (?:me|us)\\b))\\b|\\b(?:as long as|so long as|provided(?: that)?|only if|if) (?:there(?:'s| is| are)|(?:it|they|one|that|this|the (?:flat|building|landlord)) (?:has|had|have|is|are|was|were|comes?|gets?|got|allows?))\\b"],
    ],
    both: [
      [0, "\\bso,? (?=(?:an? |now |it's )?(?:\\d bed|ground floor|no stairs)\\b)", HERE],
      [0, "\\b(?:needed|(?<!\\b(?:swap|exchange) )wanted|required|pref(?:erred|erably)?|ideal(?:ly)?|(?<!^)please(?! help)|enough|plenty|sufficient|(?:any|wh(?:at|ich)ever) (?:floor|area|part)|anywhere|on the table)\\b", HERE],
      [0, "\\b(?:i|we|he|she|they)(?:'d|'ll| would| should| could| can)(?: \\w+){0,2}? (?:like|love|take|go|settle|exchange|swap|live|stay|move|be (?:happy|glad|fine|content)|consider|accept|pay|have|manage|suit|get|afford|stretch)\\b"],
      [0, "\\b(?:would|should|could|can|will|won't)(?: \\w+)? (?:like|love|do|be|suit|take|pay|manage|go|move|stay|remain|afford|get|have|stretch|find|work|downsize|upsize)\\b(?<!(?<!\\b(?:can|could|do|did|will|would) )\\byou (?:would|will|can|could) (?:get|have))(?<!\\bhave(?= it\\b))"],
      [0, "\\b(?:must(?: \\w+)? (?:have|be|take|allow|accept|live|stay)|(?:has|have|had) to(?: \\w+)? (?:be|have|accept|allow|take)|needs to)\\b"],
      [0, "\\b(?:next(?! door| to\\b)|new (?:flat|building|landlord|one))\\b"],
      // "Millrace is where I am, and Millrace is where I'm stopping."
      [-0.5, "\\bwhere (?:i'm|we're|i am|we are) (?:stopping|staying|going|heading|headed|moving)\\b(?! (?:now|at (?:the moment|present)|currently|for now|until|till|from)\\b)", HERE],
      [1, "\\b(?:again|instead|suits?|do nicely|do (?:me|us)|minimum|min|at least|whatever|somewhere|something|anything|as long as|provided|as well|too(?! \\w))\\b"],
    ],
  },
  other: {
    on: [
      [0, "\\b(?:years ago|(?<!\\bif )(?:i|we|it) had\\b(?! to)|used to|in (?:my|his|her) (?:mother|father)'s day|(?<!\\bsince )last (?:year|move)|born|grew up|why(?= @)|you(?:'ve)? (?:put|wrote|said|got)|it says)\\b"],
    ],
    both: [
      [0, `\\b(?:my|his|her|their|our|the|a)(?: \\w+)? ${FAMILY}(?! and (?:me|i|myself)\\b)(?: next door)?(?: [\\w@']+){0,3}? (?:lives?|pays?|has|had|keeps?|owns?|works?|got|rents?|is in|goes?|went|starts?)\\b`],
      [0, `\\bmy ${FAMILY.replace("(?:'?s)?", "'s")} (?:in|on|at)\\b`],
      [0, "\\b(?:she|he|they)(?:(?:'s|'ve) got\\b|(?: (?:now|currently|only))* (?:has|have|lives?|pays?|rents?|occup(?:y|ies)|is (?=(?:in|on|at)\\b))\\b|'s (?=(?:in|on|at)\\b))"],
      [0, `\\b(?:(?<!\\blift (?:that |which )?(?:\\w+ )?|\\b(?:to|near|by) (?:my |our |the )?)works?|working(?! lift)|cook|clean|her at|route|${WORK})\\b`],
    ],
  },
};
const PATTERNS = Object.entries(CUES).flatMap(([about, { on, both }]) => [[on, false], [both, true]].flatMap(([cues, back]) => cues.map(([weight, words, here]) => ({ about, back, weight, here: here || weight > 0 || about === "other", pattern: new RegExp(words, "gi") }))));
/** "1 bed -> 2 bed, Harbour -> Canalside": what stands before an arrow, from the last comma on. */
const PAIRS = /(?<=^|[,;.!?\n] ?)(?=[^ ,;.!?\n][^,;.!?\n]*(?:->|→))/g;
/** "£450 at most", "up to £600": nobody has a limit for the rent of today. */
const A_LIMIT = /\b(?:up to|at most|max(?:imum)?(?: of)?|under|below|less than|no more than|not more than|limit) £\d+|£\d+(?: a (?:month|week))?,? (?:at (?:the )?(?:very )?most|max(?:imum)?\b(?!:? ?£)|tops|or less|limit)\b/i;
/** "To move from a third-floor two-bed to a ground-floor one." Not "from the bus stop to my door", and not "ten minutes from the hospital". */
const FROM_TO = /(?<!\b(?:walk|walking|bus|train|drive|commute|travel|cycle|ride|minutes|miles|way|far|away|apart|range|anything) )\bfrom (?=(?:an? |my |our |the |this )?(?:\d(?!\d{3})|@|ground floor|studio|lift))[^.;!?\n£]{4,90}? (?:in)?to (?=(?:an? |the |another )?(?:\d(?!\d{3})|@|ground floor|bigger|smaller|larger|studio))/gi;
/** "Moving to Harbour from Northgate." */
const TO_FROM = /(?<=\b(?:mov\w+|relocat\w+|go|going|swap\w*) (?:in)?to [^.;!?\n£]{1,40}?)\bfrom (?=(?:an? |my |our |the )?(?:@|\d bed|studio))/gi;
/** "In return" turns to the other home, whichever that is. */
const TURNS_ROUND = /(?<!\b(?:offer\w*|give|giving)(?: \w+){0,2} )\bin (?:return|exchange)\b(?! for)/gi;
/** Somebody may tell all of this for their mother. Then her home is the one. */
const FOR_OTHERS = /\b(?:on behalf of|(?:writing|asking|looking|this is) for) (?:my|our|an?)\b/i;
const OF_THEIRS = /\b(?:i|we)(?:'m|'re|'ve|'d| am| are)?(?: \w+)? (?:live|living|rent|renting|pay|paying|need|want|have|got|own|move|moving|in|on)\b|\b(?:my|our) (?:flat|rent|landlord|home|own)\b|\bmine\b/i;

/** "I'd like to downsize." and "I just want to know what I could get." say nothing of the next home, and what comes then is the home that somebody has. */
const WANTS_A_SWAP = /\b(?:(?:swap|exchang|trad|downsiz|upsiz)(?:e|es|ing)?|to (?:know|find out|ask|see|check|test|try|understand)|wonder\w*|curious|what (?:i|we) (?:could|can|would|might) (?:get|have|find))\b/i;
const TELLS_MORE = /[\d@£]|\b(?:lift|garden|balcony|outside|pet|floor|stairs|bed|for|to (?:an?|the)|something|somewhere|bigger|larger|smaller|studio)\b/i;
/** "I need somewhere cheaper. One bed in Ropewalks at £447, second floor." */
const COMPARES = /\b(?:cheaper|bigger|larger|smaller|better|quieter|different|more (?:space|room)|(?:some(?:thing|where)) else|(?:a|another|new) (?:change|flat))\b/i;
const FACT = /[\d@£]|\b(?:lift|garden|balcony|outside|pet|floor|stairs|bed|studio)\b/i;
/** "We could move between 3 and 20 April. Two bed in Harbour. Want three bed on the Hill." The first sentence tells only when. */
const DATES = /\d{4}-\d\d(?:-\d\d)?/g;
const ASKS_FOR_ONE = /\b(?:want|need|looking for|after|would like|'d like|seeking|swap for|wanted)\b/i;
const THE_HOME_NOW = /^(?=.*\d bed\b)(?=.*(?:£\d|\d(?:st|nd|rd|th) floor|\bno lift\b))(?!.*\b(?:or|and) @)/is;

/** The cues of a text in plain English, as {about, back, weight, here, start, end}. */
export function cuesIn(text) {
  const forOthers = FOR_OTHERS.test(text) || (!OF_THEIRS.test(text) && /\b(?:she|he|they|his|her|their)\b/i.test(text));
  const stops = [...text.matchAll(STOP)].map(({ index }) => index);
  const sentences = [0, ...stops.map((at) => at + 1)].map((from, i) => ({ from, says: text.slice(from, stops[i] ?? text.length) }));
  const hollow = sentences.map(({ says }, i) => {
    const { says: next = "" } = sentences[i + 1] ?? {};
    const undated = says.replace(DATES, "");
    if (undated !== says && !FACT.test(undated) && !ASKS_FOR_ONE.test(next) && sentences.slice(i + 2).some((one) => ASKS_FOR_ONE.test(one.says) && FACT.test(one.says))) return true;
    return (WANTS_A_SWAP.test(says) && !TELLS_MORE.test(says)) || (COMPARES.test(says) && !FACT.test(says) && THE_HOME_NOW.test(next) && !A_LIMIT.test(next));
  });
  const empty = (cue) => cue.about === "want" && hollow[sentences.findLastIndex(({ from }) => from <= cue.start)];
  const cues = PATTERNS.flatMap(({ about, back, weight, here, pattern }) => [...text.matchAll(pattern)].map((hit) => ({ about: about === "other" && forOthers ? "home" : about, back, weight, here, start: hit.index, end: hit.index + hit[0].length }))).filter((cue) => !empty(cue));
  // "1 bed -> 2 bed, Harbour -> Canalside": each pair begins with the home that somebody has.
  for (const { index } of text.matchAll(PAIRS)) cues.push({ about: "home", back: false, weight: 0, here: true, start: index, end: index });
  // "To move from a third floor two bed to a ground floor one".
  for (const { index, 0: words } of text.matchAll(FROM_TO)) {
    cues.push({ about: "home", back: false, weight: 0, here: true, start: index, end: index + 5 });
    cues.push({ about: "want", back: false, weight: 0, here: true, start: index + words.length, end: index + words.length });
  }
  for (const { index, 0: words } of text.matchAll(TO_FROM)) cues.push({ about: "home", back: false, weight: 0, here: true, start: index, end: index + words.length });
  // "One bedroom, no garden, Northgate or Millrace, £450 at most." Whoever has told of one home, and then describes another with a limit, means the next one.
  sentences.forEach(({ from, says }, i) => {
    if (A_LIMIT.test(says) && / bed\b/i.test(says) && (says.match(/£\d+/g) ?? []).length === 1 && sentences.slice(0, i).some((one) => /\d bed\b/i.test(one.says)) && !cues.some((one) => one.about === "home" && one.weight < 1 && one.start >= from && one.start < from + says.length)) cues.push({ about: "want", back: false, weight: 0.5, here: true, start: from, end: from });
  });
  for (const { index, 0: words } of text.matchAll(TURNS_ROUND)) {
    const last = cues.filter((one) => one.about !== "other" && one.end <= index).sort((a, b) => a.end - b.end).at(-1)?.about ?? "home";
    cues.push({ about: last === "home" ? "want" : "home", back: false, weight: 0, start: index, end: index + words.length });
  }
  return cues;
}

export const STOP = /(?<!\d)\.|\.(?!\d)|[!?;\n]|->|>>>/g;
export const BREAK = /[,:()|/{}]|\s-\s|\b(?:and|but|so|because|since|as|though|although|while|whereas|yet|which|unless|if|(?<!\b(?:is|are) )where|when|then|plus|therefore)\b/g;
/** "Northgate is where I want to live", "One bedroom is all we need", "Millrace, so that's where I need to be": what stands before such words is what they are about. */
const POINTS_BACK = /^,?(?: \w+){0,2}(?:'s| is| are)(?:(?! (?:me|us|him|her|them)\b) \w+){0,2} (?:what|where|all|that)\b[^,;@]*$/i;

/** How far it is over the end of a sentence, and over a comma or an "and": on to what follows, and back to what stands before. */
export const OVER_A_STOP = 4;
const [ON_OVER_A_BREAK, BACK_OVER_A_BREAK] = [0.6, 2];
/** Within one sentence, what somebody began with goes on for long. */
const ONE_SENTENCE = 1.5;
/** Words behind a number tell less about it than those before it, the more so the further away they are. */
const [BEHIND, WORD] = [0.4, 0.25];
/** Without any cue, a text begins with the home that somebody has, or with what the page has just asked for. */
const [BEGINS, ASKED] = [1.6, 1];
/** So far away, a cue tells nothing any more. */
export const FAR = 99;

const count = (marks, from, to) => marks.filter((at) => at >= from && at < to).length;

/**
 * How far it is from the words at [start, end) to the nearest cue for the home, for the wish
 * and for somebody else. `begins` is what a text without a cue begins with.
 *
 * @param {{text:string, cues:object[], stops:number[], breaks:number[], asked:string}} story
 */
export function distances({ text, cues, stops, breaks, asked }, { start, end }, begins) {
  const far = { home: FAR, want: FAR, other: FAR };
  const onTo = (from) => Math.min(count(breaks, from, start) * ON_OVER_A_BREAK, ONE_SENTENCE) + count(stops, from, start) * OVER_A_STOP;
  for (const cue of cues) {
    let cost = cue.weight;
    if (cue.start <= start) {
      const from = Math.min(cue.end, start);
      if (cue.here && count(stops, from, start)) continue;
      cost += onTo(from) + (start - from) / 1000;
    } else {
      const between = text.slice(end, Math.max(cue.start, end));
      if (count(stops, end, cue.start)) continue;
      if (POINTS_BACK.test(between)) cost -= 0.5;
      else if (cue.back) cost += BEHIND + Math.min(between.split(" ").length - 1, 4) * WORD + count(breaks, end, cue.start) * BACK_OVER_A_BREAK;
      else continue;
    }
    far[cue.about] = Math.min(far[cue.about], cost);
  }
  if (begins) far[begins] = Math.min(far[begins], (asked ? ASKED : BEGINS) + onTo(0));
  return far;
}
