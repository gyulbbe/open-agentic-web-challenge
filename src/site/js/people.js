// How many people will move, from a text in plain English (see plain-english.js).

/** "It was four people, now it's me and the dog" */
const WAS = /\b(?:was|were|used to be|had been)(?: (?:once|originally|just|only|about|like))? $/i;

/** People whom somebody lives with. */
const KIN = "(?:newborns?|infants?|partner|wife|husband|girlfriend|boyfriend|fianc[ée]e?|spouse|sons?|daughters?|kids?|child(?:ren)?|bab(?:y|ies)|toddlers?|teen(?:ager)?s?|twins|mum|mom|mother|dad|father|parents?|sisters?|brothers?|grand(?:son|daughter|mother|father|child|children|parents|ma|pa|dad|mum)s?|nan|gran|nieces?|nephews?|aunt|uncle|cousins?|friends?|flatmates?|lodger|carer|boys?|girls?|adults?)\\b(?!\\W+(?:is |are )?(?:on the way|due))(?!'s)";
const MEMBER = `(?:(?:me|myself|i|him|her(?! (?:\\w+ )?${KIN})|he|she)(?!')|(?:the |all )?\\d of us(?= (?:and|plus|with)\\b)|(?:an? )?couple(?! of)|(?:an? )?single (?:mum|mom|mother|dad|father|parent)|(?:(?:my|our|his|her|an?|the|other|grown-up|adult|teenage|little|lil|wee|young|older|elderly|live-in|twin|\\d+) ){0,4}${KIN})\\b`;
/** "Me my partner and the twins" is a list too. "She left me her cat" is none. */
const TOGETHER = `(?:,? (?:and|with|plus|have|have got|(?:live|living)(?: here| alone| together)? with) |, ?| (?=(?:(?:my|our|his|her|an?|the|other|\\d+) ){1,3}(?:\\w+ )?${KIN}))`;
const HOUSEHOLD = new RegExp(`\\b${MEMBER}(?:${TOGETHER}${MEMBER})+`, "gi");
/** These words alone leave open how many there are. */
const SEVERAL = /\b(?:sons|daughters|kids|children|babies|toddlers|teens|teenagers|sisters|brothers|grand\w+s|grandchildren|nieces|nephews|cousins|friends|flatmates|boys|girls|adults)\b/i;

const WRITER = /^(?:me|myself|i)$/i;
/** Several words for one person. */
const SAME_PERSON = [WRITER, /^(?:he|him)$/i, /^(?:she|her)$/i];
/** "My mum, she can't manage stairs" speaks of one person. */
const AGAIN = /^(?:he|she)$/i;
/** The members that such a list names. "Just me, and I" is one person, and so is "of him, and he". */
const membersOf = (list) => SAME_PERSON.reduce((all, who) => { const first = all.findIndex((one) => who.test(one)); return all.filter((one, i) => i === first || !who.test(one)); }, (list.match(new RegExp(MEMBER, "gi")) ?? []).filter((one, i, all) => !(i && AGAIN.test(one) && new RegExp(KIN, "i").test(all[i - 1]))));
/** How many they are together, or NaN. */
const sum = (members) => members.reduce((all, one) => { const [n] = /\b\d+\b/.exec(one) ?? []; return all + (n ? Number(n) : /couple|twins|twin \w+s$|parents$/i.test(one) ? 2 : SEVERAL.test(one) ? NaN : 1); }, 0);

/** How many people such a list names, or undefined. "My kids and me" can be any number, and "I have two kids" leaves a partner open. */
export function headcount(list) {
  const members = membersOf(list);
  // Two brothers are not the writer's household unless the writer is in it, and "enough for me, and I look" is nobody's.
  if (/^i have\b/i.test(list) || (members.length === 1 && SAME_PERSON.some((who) => who.test(members[0]))) || !members.some((one) => /^(?:me|myself|i|him|her|he|she)$|couple|single|\badults?$|\bparents$|\bof us$|^(?:husband|wife)$/i.test(one))) return undefined;
  return sum(members) || undefined;
}

/** "Living here with my two teenagers", "we're in a one bed with our twins": the writer comes on top. */
const WITH = new RegExp(`(?<!\\bpet\\b[^.;!?\\n]{0,24})(?<=(?:^|[.;!?\\n] ?|\\b(?:live|living|sharing?|mov(?:e|ing)|shifting|stuck|squeezed|crammed|raising|currently|in)\\b)[^.;!?\\n]{0,60})\\bwith (${MEMBER}(?:${TOGETHER}${MEMBER})*)(?! in (?:their|her|his)\\b)`, "gi");
const ADULT = /\b(?:partner|wife|husband|girlfriend|boyfriend|fianc[ée]e?|spouse|mum|mom|mother|dad|father|parents?|grand(?:mother|father|parents|ma|pa|dad|mum)s?|nan|gran|friends?|flatmates?|lodger|carer|cousins?|aunt|uncle)\b/i;
const SPOUSE = /\bmy (?:partner|wife|husband|girlfriend|boyfriend|fianc[ée]e?|spouse)\b/i;
function withThem(text, { hit, start }) {
  const before = text.slice(0, start).split(/[.;!?\n]/).at(-1);
  if (/\b(?:friends?|flatmates?|lodger)\b/i.test(hit[1]) || /^(?:me|myself|i|him|her)\b/i.test(hit[1])) return undefined;
  // "We live here with my wife and son": she is one of the "we".
  if (SPOUSE.test(hit[1])) return 1 + sum(membersOf(hit[1])) || undefined;
  // "With two teenagers we need three bedrooms" leaves open whether one parent says so or two.
  if (start && !before.trim()) return undefined;
  const two = /\b(?:we|we're|our|us)\b/i.test(before + hit[1]);
  return two && ADULT.test(hit[1]) ? undefined : (two ? 2 : 1) + sum(membersOf(hit[1])) || undefined;
}

/** "My son is coming back to live with me": whoever moves in counts too. */
const JOINS = new RegExp(`\\b((?:(?:my|our|the|\\d+) ){1,2}(?:\\w+ )?${KIN}(?:${TOGETHER}(?:(?:my|our|the|her|his|their|an?|\\d+) ){0,2}${KIN})*)((?:'s| [\\w']+){0,5} (?:(?:in|back|home|live|lives|living|stay|stays) with|joins?|joining)) (me|us)\\b(?! (?:and|plus|at|on|every|for|during|when|sometimes|until)\\b)`, "gi");
const joining = (text) => at(text, JOINS).filter(({ hit }) => !/\b(?:not|never|no longer|used to|until|if)\b|n't/i.test(hit[2]))
  .map((one) => ({ ...one, more: sum(membersOf(one.hit[1])), us: /us/i.test(one.hit[3]) })).filter(({ more }) => more);

/** "One person says no" and "I'd swap with one person" count nobody who moves with the writer. */
const NOT_THEIRS = "(?! (?:(?:might|may|could|can|will|would|just|suddenly|then) )?(?:says?|said|saying|refuses?|refusing|drops?|dropping|pulls?|pulling|backs?|backing|changes?|cancels?|disagrees?|objects?)\\b)";
/** "Three adults" are all of them, unless some children follow. */
const NOT_ALL = "(?!(?:,| and| plus| with|) (?:(?:an?|my|our|his|her|the|\\d+) )?(?!pet\\b)(?:\\w+ )?(?:baby|babies|toddler|child|kid|son|daughter|boy|girl|teen|mum|mother|dad|father|nan|gran))";
const TOTAL = new RegExp([
  `\\b(\\d+) of us\\b${NOT_ALL}`, "\\b(\\d+) of them\\b(?= (?:mov|need|com|want|will|are(?! (?:empty|free|spare|unused|not|never|hardly|always|just)\\b)|in)|[.,;:!?]|$)", `\\b(\\d+) (?:people|humans?)\\b${NOT_THEIRS}`, "\\bpeople(?: \\w+)? ?: (\\d+)\\b", "(?<=\\b(?:just|only|it's|for|be) )us (\\d)\\b(?! ?(?:bed|flight|or|to|£|-))", "\\b(?:family|household|party) of (\\d+)\\b", "\\b(\\d+) altogether\\b", `\\b(\\d+) (?:adults|men|women|students|pensioners|grown-ups)\\b${NOT_ALL}`, `(?:\\b(?:we're|we are|help|as|from) |^\\W*)(\\d) (?:\\w+ )?(?:sisters|brothers|siblings|friends|cousins|mates)\\b${NOT_ALL}`, "\\b(?:so )?that(?:'s| is| makes)(?: just| only)? (\\d+)(?= ?(?:[.,;!)\\n]|$|in (?:all|total)\\b))", "= ?(\\d+)\\b(?! ?(?:bed|£))",
  "\\b(?:we're|we are|makes(?: it)?|there(?:'ll| will) be|we(?:'ll| will| shall) be) (\\d+)(?! (?:\\w+ )?(?:bed|flight|minutes|miles|adults?|parents?|women|men|sisters?|brothers?)\\b)",
].join("|"), "gi");
const at = (text, pattern) => [...text.matchAll(pattern)].map((hit) => ({ hit, start: hit.index, end: hit.index + hit[0].length }));

/** "Me, Jay and the twins", "Jay, me and the twins": people whom somebody calls by their name. */
const BY_NAME = new RegExp(`\\b(?:(?:[Mm]e|[Mm]yself|I)((?:, \\p{Lu}\\p{Ll}+)+)|(\\p{Lu}\\p{Ll}+)(?:,| and) (?:me|myself|I)),? (?:and|plus|with) (${MEMBER})`, "gu");

/** "I'm a foster carer, and I can take siblings" tells of one person. */
const OF_THE_WRITER = (before, list) => /\b(?:i'm|i am)(?: \w+){0,3} $/i.test(before) && /^(?:an? )?(?:\w+ )?\w+,? (?:and|plus) i$/i.test(list);
/** Two people and nobody else. */
const COUPLE = /^(?:(?:me|myself|i),? (?:and|with|plus) )?(?:with )?my (?:\w+ )?(?:partner|wife|husband|girlfriend|boyfriend|fianc[ée]e?|spouse)(?:,? (?:and|plus) (?:me|myself|i))?$/i;
const OWN_CHILDREN = new RegExp(`\\b(?:i|we)(?:'ve| now| just| have| had)*(?: got)?(?: now| just)? ((?:an?|\\d+|twin) (?:(?:new|little|small|young) )?(?:baby|babies|newborns?|toddlers?|kids?|child(?:ren)?|sons?|daughters?|boys?|girls?|twins))\\b(?! (?:due|on the way|coming))`, "gi");

/** The household that a text tells of, as {people, start, end}, or undefined. */
export function householdIn(text) {
  const alone = at(text, /\b(?:it's|it is|that's|there's) (?:(?:now|just|only) )*(?:me|myself) (?:and|plus|with) (?:(?:my|the|our|an?|\d+) )?(?:\w+ )?pet\b(?!,? (?:and|plus) )|\b(?:just|only) (?:me|myself)\b(?! (?:and|plus|with|n) (?!(?:(?:my|the|our|an?|\d+) )?(?:\w+ )?pet\b|(?:my|too many|an? (?:lot|load|pile|heap|bunch|mountain|wall|room|van|shed) ?(?:full )?of) (?:(?:old|big|many) )?(?:records|books?|plants|tools|paintings|guitars?|piano|bikes?|sewing machine|clothes|boxes|furniture)\b)|, (?:my|our|his|her) (?!pet\b))|\b(?:by|for) (?:my|him|her)self\b|\b(?:me|him|her) alone\b|\b(?:just|only) (?:one)?self\b|\bself only\b|\b(?:on|flat of) (?:my|his|her) own\b(?! (?:\w+ )?(?:laptop|computer|machine|pc|mac|phone|tablet|device|server|website|site|page|key|model|account|card|terms|behalf|time|feet|board|list|initiative)\b)|\bonly (?:i|he|she) (?:will|am|is|would)(?: be)? (?:mov|com|go)\w*|\bone of (?:him|her)\b|\bonly (?:one|person)(?: \w+)? (?:mov|com)\w*|\b(?:nobody|no ?one)(?: else)?(?:'s| is)?(?: moving| coming)? (?:but (?:me|myself)|(?:is |will be )?(?:com(?:es|ing)|mov(?:es|ing)) with me)\b|\b(?:live|living|moving|move|mov\w+|come|coming) alone\b|\b(?:i|me|my)\b[^.;]{0,40}\balone\b|(?<!\b(?:(?:swap|exchang|trad|deal|talk|speak)\w*(?: \w+)? with|because of|due to|thanks to|if|when|once|every|each|any|no|whether)(?: just| only)? )\b1 (?:person|people|widower|widow)\b(?! (?:(?:might|may|could|can|will|would|just|suddenly|then) )?(?:says?|said|saying|refuses?|refusing|drops?|dropping|pulls?|pulling|backs?|backing|changes?|cancels?|disagrees?|objects?)\b)|\bsingle(?:,| and|\.) (?:with )?no (?:kids|children)\b|\bpeople ?: one\b/gi);
  const movesAlone = alone.find(({ hit }) => /mov|just me going/i.test(text.slice(Math.max(0, hit.index - 20), hit.index + hit[0].length + 10)) || (/self\b|own\b/i.test(hit[0]) && /\b(?:looking for|need|want|seeking|searching for)\b[^.;!?]{0,40}$/i.test(text.slice(0, hit.index))));
  // "My boyfriend and I broke up."
  const parted = /\b(?:broke|broken|split|splitting|breaking) up\b|\b(?:separated|separating|divorc\w+)\b|\bmoved out\b/i;
  const lists = at(text, HOUSEHOLD).map((one) => ({ ...one, people: headcount(one.hit[0]) })).filter(({ people, start, end }) => people && !/\b(?:late|ex) $/i.test(text.slice(0, start)) && !OF_THE_WRITER(text.slice(0, start), text.slice(start, end)) && !/\blate (?:husband|wife|partner)\b/i.test(text.slice(start, start + 24)) && !(parted.test(text) && SPOUSE.test(text.slice(start, start + 60))));
  // "Pet rats. Four of them."
  const ofPets = ({ hit, start }) => /of them$/i.test(hit[0]) && /\bpet\b[^;!?\n]{0,24}$/i.test(text.slice(0, start));
  // "4 kids, 2 adults" are six, and so are "2 adults and 4 boys".
  const totals = at(text, TOTAL).map((one) => ({ ...one, people: Number(one.hit.slice(1).find(Boolean)) })).filter((one) => !ofPets(one) && !WAS.test(text.slice(0, one.start)) && !lists.some(({ start, end, people }) => start <= one.start && end >= one.end && people > one.people));
  // "There's 5 of us, mum, dad, me and my 2 brothers" says who the five are.
  const [spelled] = at(text, /\b(\d) of us\b ?[,:(-]? ?(?=([^.;!?\n]{3,120}))/gi).map((one) => ({ ...one, end: one.start + 7, people: Number(one.hit[1]) })).filter(({ hit, people }) => sum(membersOf(hit[2])) === people);
  const count = totals.at(-1) ?? spelled;
  const others = at(text, WITH).map((one) => ({ ...one, people: withThem(text, one) })).filter(({ people }) => people);
  // "We're Pat and Lee", "there's only Gwyn and me to move". "It's just Biscuit and me now" may be about the cat.
  const names = at(text, /\b(?:we're|we are) (?!in\b)\p{Lu}\p{Ll}+ and \p{Lu}\p{Ll}+|(?<=\b(?:only|just) )(\p{Lu}\p{Ll}+) and (?:me|I|myself)\b(?! (?:and|plus)\b)/gu)
    .filter(({ hit }) => !hit[1] || !new RegExp(`\\bpet\\b[^.;!?\\n]{0,30}\\b${hit[1]}\\b|\\b${hit[1]}\\b[^.;!?\\n]{0,30}\\bpet\\b`).test(text.replace(hit[0], ""))).map((one) => ({ ...one, people: 2 }));
  const called = at(text, BY_NAME).map((one) => ({ ...one, people: 1 + (one.hit[1]?.match(/,/g)?.length ?? 1) + sum(membersOf(one.hit[3])) }))
    .filter(({ hit, people }) => people && !(hit[1] ?? hit[2]).match(/\p{Lu}\p{Ll}+/gu).some((name) => new RegExp(`\\bpet\\b[^.;!?\\n]{0,30}\\b${name}\\b|\\b${name}\\b[^.;!?\\n]{0,30}\\bpet\\b`).test(text.replace(hit[0], ""))));
  const parent = at(text, /\b(?:mum|mom|mother|dad|father|parent) (?:of|to) (\d)\b(?! (?:and|bed)\b)/gi).map((one) => ({ ...one, people: 1 + Number(one.hit[1]) }));
  const couple = at(text, /\b(?:retired|young|old(?:er)?|elderly|married|(?:we're|we are|as) an?) couple\b/gi).map((one) => ({ ...one, people: 2 }));
  // "It's only the pair of us." With a dog in the story, that may be the other one.
  const pair = /\bpet\b/i.test(text) && !SPOUSE.test(text) ? [] : at(text, /(?<=\b(?:only|just|it's|it is|there's|for) )(?:the |a )?pair of us\b/gi).map((one) => ({ ...one, people: 2 }));
  const [most] = [...lists, ...others].sort((a, b) => b.people - a.people);
  // "Me and my boyfriend got a one bed, and we have a baby now."
  const [child] = most && !count && COUPLE.test(most.hit[0]) ? at(text, OWN_CHILDREN).filter(({ start, end }) => start >= most.end || end <= most.start) : [];
  if (child) most.people += sum(membersOf(child.hit[1])) || 0;
  const [joins] = count || movesAlone ? [] : joining(text);
  if (joins && !(most && most.start < joins.end && most.end > joins.start)) {
    const known = most && new RegExp(`\\b${joins.hit[1].split(" ").at(-1)}\\b`, "i").test(text.slice(most.start, most.end));
    // How many are "us"? Nobody has said so.
    if (!known) return most || !joins.us ? { ...joins, people: (most?.people ?? 1) + joins.more } : undefined;
  }
  return (movesAlone && { ...movesAlone, people: 1 }) || count || called[0] || most || parent[0] || couple[0] || pair[0] || names[0] || (alone[0] && { ...alone[0], people: 1 });
}
