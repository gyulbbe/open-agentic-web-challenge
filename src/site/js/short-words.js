// What people type in a word or two: "Really?", "Why?", "I'm stuck", "Can I think about it?".
// By itself that says little. The step on offer tells what it means, so there is an answer for
// each step. Only a whole message counts: "Why do you need my rent?" asks for something else.

import { inOurWords } from "../lib/spelling.js";
import { OFFERED } from "./small-talk.js";

const LEAD = "^\\W*(?:(?:ok(?:ay)?|oh|ah|well|h+m+|u+m+|er+|and|but|so|wait|sorry|please|hey|hi|hello|yes|yeah|no|right|honestly|actually|then|now)\\W+)*";
const END = "(?:\\W+(?:please|then|now|though|exactly|again|first|really|here|tho|lol))*\\W*$";
const whole = (...ways) => new RegExp(`${LEAD}(?:${ways.join("|")})${END}`, "i");

const VERY = "(?:(?:so|very|really|a bit|a little|quite|all|too|rather|totally|completely|just|pretty) )*";
const PEOPLE = "(?:them|him|her|(?:the|these|those) (?:other )?(?:people|tenants|households|families|others|neighbou?rs)|the others?|walter|noor|tomasz|(?:the )?duartes?)";
const ALL_OF_IT = "(?:everything|(?:it|this|that) all|all(?: of (?:it|this|that))?|the rest(?: of (?:it|this|that))?|the (?:whole|entire|full|complete) (?:thing|demo|story|process|flow)|every step|all (?:the )?steps)";

/** What a whole message can be, the narrow ones first. */
const KINDS = [
  ["sure", whole("really", "seriously", "honestly", "for real", "(?:are )?you (?:really |quite |absolutely |100% )?(?:sure|certain|serious)(?: (?:about (?:this|that|it)|of (?:this|that|it)))?", "is (?:that|this|it) (?:true|so|correct)")],
  ["why", whole("why", "why (?:is (?:that|this|it)(?: so)?|so|that|this)", "how come", "what for", "for what")],
  ["how", whole("how", "how so", "how (?:will|do|would|can) you do (?:that|it|this)", "how does (?:that|this) happen")],
  ["who", whole("who", "who else", "who do you mean")],
  ["they", whole("who (?:is|are) (?:that|they|those|these|it)(?: people)?")],
  ["where", whole("where", "where to", "where is (?:that|it)", "where would that be")],
  ["when", whole("when", "when (?:is|will|would) (?:that|it)(?: be)?")],
  ["should", whole("should (?:i|we)(?: (?:do (?:it|that|this)|say yes|accept(?: it)?|agree|take it))?", "(?:is|would) (?:that|this|it) (?:be )?(?:a )?(?:good|wise|sensible|smart|bad|safe)(?: (?:idea|move|deal|thing|choice))?", "what (?:would|should) you do", "what (?:do|would) you (?:recommend|suggest|advise|think)", "(?:do|would) you recommend (?:it|that|this)", "any advice",
    "(?:is (?:it|this|that) )?(?:(?:even|really|still|actually) )*worth (?:it|going on|doing|trying|continuing|carrying on|(?:my|our|the) (?:time|while|trouble|effort|hassle))", "should (?:i|we) (?:(?:even|really|still) )*(?:bother|go on|carry on|continue|keep going)")],
  ["wait", whole("(?:(?:(?:i['’]m|i am|we['’]re) )?not (?:so |really |quite |yet )?(?:sure|convinced)(?: (?:yet|about (?:it|this|that)))?\\W+)?(?:let (?:me|us)|(?:i|we)(?:['’]ll| will| would| have to| need to| want to| must|['’]d like to)) (?:just )?(?:have a )?think(?: (?:about (?:it|this|that)|(?:it |this )?(?:over|through)|on it))?(?: (?:for )?a (?:bit|while|moment|minute|second|sec|day))?", "maybe", "perhaps", "possibly", "we(?:['’]ll| will) see", "(?:i|we)(?:['’]ll| will) think about (?:it|that)", "(?:can|could|may) (?:i|we) (?:think (?:about it|it over|about that)|sleep on it|wait)(?: a (?:bit|while|moment|day))?", "(?:i|we)(?:['’]d| would) (?:rather|prefer to) (?:wait|think about it)", "(?:(?:i['’]m|i am|we['’]re) )?(?:not (?:so |really |quite |yet |100% )?(?:sure|convinced)|unsure|undecided)(?: (?:yet|about (?:it|this|that)))?",
    "(?:(?:(?:i['’]m|i am|we['’]re) )?not (?:so |really |quite )?sure\\W+)?(?:i|we)(?:['’]ll| will| would)? (?:need|have|want|like)? ?(?:to )?(?:ask|talk to|check with|speak (?:to|with)|discuss (?:it|this) with) (?:my|our) (?!landlord|council)\\w+(?: (?:about (?:it|this|that)|first|before that))*", "(?:(?:this|that|it)(?:['’]s| is) )?(?:going )?(?:way |much |a bit )?too (?:fast|quick|sudden)(?: for (?:me|us))?", "(?:slow down|slower|not so fast)(?: a (?:bit|little))?", "is there (?:a|any) (?:rush|hurry)", "do i have to (?:decide|answer|do (?:it|this|that)) (?:right |straight )?(?:now|away|today)")],
  ["scared", whole(`(?:i['’]m|i am|we['’]re|we are|i feel|i['’]m feeling|feeling) ${VERY}(?:scared|afraid|frightened|worried|nervous|anxious|terrified)(?: (?:about|of) (?:it|this|that|all this|moving|the move|leaving))?`, `(?:this|that|it)(?:['’]s| is) ${VERY}(?:scary|frightening)`)],
  ["help", whole("(?:i |we )?need (?:some |a (?:bit|little) of |your |more )?help(?: with (?:this|that|it))?", "help(?: me| us)?(?: out)?", "(?:can|could|would) you help(?: me| us)?(?: out)?", `(?:(?:i['’]m|i am|we['’]re|we are|i feel|i got|getting) )?${VERY}(?:stuck|lost|confused|puzzled)`, `(?:this|that|it)(?:['’]s| is) ${VERY}(?:confusing|unclear|complicated|difficult|hard)`, "(?:i |we )?(?:don['’]?t|do not) know (?:what to (?:do|say|type|answer|press|click)|how to (?:go on|continue|start|begin|proceed)|where to (?:start|begin|click|press))",
    "what (?:do|should|must|can|shall) i (?:type|write|press|click|say|answer)(?: (?:here|now|next))?", "where (?:do|should|must|can) i (?:click|press|type|tap)", "how (?:do|can) i (?:go on|continue|proceed|get (?:on|further))", "guide me", "walk me through (?:it|this)",
    "(?<!\\bthen\\W+)what(?!\\W+(?:then|now|next))", "huh", "eh", "pardon(?: me)?", "come again", "(?:(?:can|could) you |please )?(?:say|repeat) (?:that|it|this)(?: again| once more)?", "repeat", "what do you mean(?: (?:by|with) (?:that|this|it))?", "what does (?:that|this|it) (?:even )?mean", "eli5", "explain (?:it |this |that )?(?:to me )?like i['’]?m (?:5|five)", "tl;?dr", "in (?:plain|simple) (?:english|words)", "\\?+")],
  ["all", whole(`(?:(?:can|could|would|will) you )?(?:(?:just|please|quickly) )*(?:do|run|play|show(?: me)?|finish|complete|go through) ${ALL_OF_IT}(?: for (?:me|us))?(?: (?:automatically|by yourself|in one go|at once|in a row))*(?: for (?:me|us))?`, "(?:(?:can|could|would|will) you )?(?:just )?do (?:it|this|that) (?:all )?(?:automatically|by yourself|in one go|without me)", "(?:can|could) (?:it|this) (?:run|go|be done) (?:by itself|on its own|automatically)", "auto ?(?:pilot|play|run|mode)", "skip to the end")],
  ["meet", whole(`(?:can|could|may|will|do|would) (?:i|we) (?:get to |be able to |have to |ever )?(?:(?:talk|speak|chat) (?:to|with)|meet|see|get to know|message|write to) ${PEOPLE}(?: (?:first|before(?: (?:that|we swap|the move|i sign))?|in person))?`)],
  ["save", whole("(?:can|could|may|do) (?:i|we) (?:save|keep|download|export|bookmark) (?:this|it|that|my card|everything|the page)", "(?:save|download|export)(?: (?:this|it|that|everything|my card))?", "is (?:this|it|that|my card) (?:being )?saved")],
  ["back", whole("(?:(?:can|could|may) (?:i|we) |(?:i|we) (?:want|need|would like) to |let me |let['’]s )?go (?:back|one step back|a step back|back (?:one|a) step)", "back", "one step back", "previous(?: step)?", "undo", "(?:(?:can|could) (?:i|we) )?(?:cancel|abort|stop)(?: (?:this|that|it|everything|all this))?", "(?:i|we)(?:['’]ve| have)? changed (?:my|our) minds?(?:\\W+(?:i|we) (?:don['’]?t|do not) want to (?:move|swap|do (?:it|this)))?(?: any ?more)?", "(?:i|we) (?:don['’]?t|do not) want to (?:move|swap|do (?:it|this))(?: any ?more| after all)?")],
  ["dislike", whole(`(?:(?:this|that|it|the (?:page|site|whole thing))(?:['’]s| is) )?${VERY}(?:boring|stupid|silly|rubbish|crap|useless|pointless|terrible|awful|dumb|lame|ridiculous|a joke|a waste of time|waste of time|annoying)`, "(?:i|we) (?:hate|don['’]?t like) (?:this|it)(?: (?:page|site|thing))?", "(?:this|it|that) sucks", "meh", "whatever", "(?:i|we) (?:don['’]?t|do not) care", "(?:i['’]m |i am )?(?:not (?:impressed|interested)|bored)")],
  ["steps", whole("how many (?:more |other )?(?:steps|stages|clicks)(?: (?:are there|are left|is it|to go|left|does (?:it|this) (?:take|have)|until (?:we['’]re|it['’]s|i['’]m) done|in (?:total|all)|do i need))*", "what are the steps", "is (?:it|this) (?:a )?(?:lot of|many) (?:steps|clicks|work)")],
  ["then", whole("(?:what )?(?:then|after that|afterwards)(?: what)?", "what (?:happens|comes) (?:then|next|after(?:wards| that)?)")],
  ["else", whole("what else")],
  ["name", whole("(?:and )?what(?:['’]s| is) your name", "(?:do you have|have you got) a name", "what (?:do|should|can|may) i call you")],
  ["cats", whole("(?:do )?you like (?:cats?|dogs?|animals|pets)", "are you (?:a )?(?:cat|dog) person")],
  ["best", whole("is (?:it|this|that) (?:really )?(?:the )?(?:optimal|best|best possible|perfect)(?: (?:one|ring|solution|deal|offer|possible))?")],
  ["broken", whole("(?:it|this|that|the (?:page|site|button|chat)|nothing)(?:['’]s| is)? (?:(?:still|just) )?(?:not working|broken|frozen|stuck|hanging|dead|happening|not (?:doing anything|loading|responding))", "is (?:it|this|that|the (?:page|site)|something) (?:frozen|stuck|broken|down|dead|wrong|(?:still )?(?:working|loading|there))", "(?:it|this|that|the (?:page|site|button))? ?(?:doesn['’]?t|does not|won['’]?t|isn['’]?t|is not) (?:work|working|load|loading|respond|do anything|open)", "nothing (?:happens|happened|works|is happening)", "are you (?:still )?there", "error")],
];

/** Another question that means the same at that step, and what to say after its answer. */
const like = (same, then = "") => ({ same, then });
const PRESS = "Say yes, or press the button, and I do it. You can also ask me anything about it.";
const ALL_AT_ONCE = "I would, but every step that leaves this page needs your own yes. So always press the big button, and you are through in a few minutes.";
const NOT_IN_THE_CHAT = "Not through this page: only rings, and the answers to them, go from household to household. You would meet when you see each other's homes. Do that before anybody signs a paper.";
const ANSWERS_YOU_TOO = "Of course. Behind each door is a website of its own, with an assistant that answers you too. Open one under “The doors”, below the picture.";
const KEPT = "Your card stays only in this tab, and is gone when you close it. A ring you can keep: when there is one, press “Copy the ring as a link” under “Everyone's answer”. Whoever opens that link can sign, save or print it.";
const FAIR = "Fair enough. If something is unclear, say “explain that”, and I put it in simpler words. You can also close the tab at any time.";
const STEPS = "After your card there are four. I ask the landlords for their lists, read the notes that could help, put the ring to everyone, and hand it in to your landlord. When somebody says no, one more question may mend the ring.";
const WAITING = "I am waiting for you. A yes here in the chat does the same as the button. If the button does nothing, load the page again: your card stays, and only the lists have to be fetched once more.";
const NORMAL = "That is normal before a move. Nothing happens before you say yes, and you can step back until every landlord has agreed in writing.";

const BEST_OF_ALL = "Of all the rings that were possible, it is the one in which the least lucky household still does best. After a no, I also keep as many of the old moves as I can.";

/** The answers that fit any step. */
const ANYWHERE = {
  all: ALL_AT_ONCE, meet: NOT_IN_THE_CHAT, save: KEPT, dislike: FAIR, steps: STEPS, broken: WAITING, scared: NORMAL,
  name: "I have none. I am the agent of this page: I talk with you, keep your card, and send the others off when you say yes.",
  cats: "Very much. If one comes along, say so, and I show you only homes that take pets.",
};

/** The answers for each step. */
const AT = {
  card: {
    sure: "Yes. A rough answer is enough, and you can change it at any time.",
    how: "In your own words, such as “Two bedrooms, second floor, no lift”. Or open “Your card” below the picture, and fill it in there.",
    who: "You, as a tenant who wants to swap. If you would rather watch somebody else, press “Maya” above the picture.",
    where: "In Saltmere, a made-up seaside town. Everything else happens here, in this tab.",
    when: "As soon as your card is ready, I ask for the lists. That takes a few short questions.",
    then: "When your card is ready, I ask the four landlords for their lists and look for a ring. Then I put that ring to everybody in it, and you hand it in to your landlord. I ask you before every step that leaves this page.",
    else: like("How many questions will you ask me?"),
    should: "Just try it. Nothing leaves this page before you say yes, and the town is made up.",
    wait: "Take your time. A rough answer will do, and you can change it at any time.",
    help: "I look for a ring of homes to swap, and for that I ask one thing at a time. Just answer in your own words, such as “Two bedrooms, second floor, no lift”. Or press “Maya” above the picture, and go through it with somebody else's home first.",
    all: "Press “Maya” above the picture, and after that always the big button. Then you are through in a few minutes. I cannot press it for you, because every step that leaves this page needs your own yes.",
    meet: ANSWERS_YOU_TOO,
    broken: "I am here, and I wait for your answer. Type it below and press Enter, or fill in “Your card” below the picture. If nothing happens then, load the page again: your card stays.",
    back: "Nothing has gone out yet, so there is nothing to take back. To change something, just say it again the right way. To start with an empty card, press “myself” above the picture.",
  },
  knock: {
    sure: "Yes. It costs nothing, and nobody hears of you, because I only ask for the lists.",
    why: "Because the homes stand on the landlords' lists, and I have none of them yet.",
    how: "Each landlord's website has an agent of its own. Mine asks that one for its list. You read the exact words first.",
    who: "The landlords whose doors you see in the picture. “The doors”, below it, has a link to each.",
    where: "On the landlords' own websites. “The doors”, below the picture, has a link to each.",
    when: "As soon as you say yes. It takes a few seconds.",
    else: "Nothing that I need. The landlords' lists come next, and you can still change your card at any time.",
    should: "I would. It costs nothing and binds you to nothing, and without the lists I cannot look for a ring.",
    wait: "Take your time. Your card stays here until you close the tab.",
    meet: ANSWERS_YOU_TOO,
    back: "Nothing has gone out yet, so there is nothing to take back. To change your card, just say it again the right way. To start with an empty one, press “myself” above the picture.",
  },
  read: {
    sure: "Yes. I read them only here, and nobody hears of it.",
    why: "Because some tenants pinned up a note instead of filling in a form. What your ring still lacks may stand in one of these.",
    how: "An agent reads each note here in this page, and files only what it says. Every fact then stands beside the words it came from.",
    who: "Tenants who pinned up a note instead of filling in a form. Most of the notes hang on the board of the Canal Quarter Tenants' Union.",
    where: "Most of them hang on the board of the Canal Quarter Tenants' Union. I have its list already, so nothing leaves this page.",
    when: "As soon as you say yes. Each note takes a few seconds.",
    should: "I would. Nothing leaves this page, and one of them may be what a ring for you still lacks.",
    wait: "Take your time. The notes stay where they are.",
    back: "Only the lists came in, and nobody has heard of you. To change your card, just say it again the right way. To start with an empty one, press “myself” above the picture.",
  },
  put: {
    sure: "As sure as the cards are: every home in this ring suits the household that would move in. Whether you like it there, only a visit can tell.",
    why: "Because a ring only counts when everybody in it says yes.",
    how: "Each household sees the ring and its own move, and says yes or no. Here the page plays the others, so their answers come at once.",
    who: like("Who are the others in the ring?"),
    where: like("Which home would I get?"),
    when: like("When would I move?"),
    should: like("Would you do it?"),
    best: like("Is this the best possible ring?"),
    wait: "Take your time. Nobody hears of this ring before you say yes, and until then your card stays here in this tab. In real life you would look at the home first, too.",
    back: "Nobody has heard of this ring yet, and your yes goes out only when you put it to them. Say “another one” to see a different ring, or tell me what to change on your card.",
  },
  ask: {
    sure: "Yes. It is one question, and nobody says yes to anything with it.",
    why: "Because its card does not say so for sure. With a yes to that, the ring closes again.",
    how: (landlord) => `My agent sends this one question to the agent on the website of ${landlord}, word for word. That one answers from what the household has told its landlord.`,
    who: (landlord) => `${landlord}. It lets that home, and it knows what the household there has told it.`,
    where: (landlord) => `On the website of ${landlord}. Its own agent answers there.`,
    when: "As soon as you say yes. The answer takes a few seconds.",
    should: "I would. It binds nobody, and without the answer this ring stays open.",
    wait: "Take your time. This question goes out only when you say yes.",
    back: "The first ring is over, because somebody said no. Your own yes binds you to nothing. You can stop here, or tell me what to change on your card, and I look again.",
  },
  hand: {
    sure: "Yes. Everybody in the ring has said yes, and I have checked every signature. Your landlord checks them once more.",
    why: "Because only the landlords can make the swap count. Each of them has to agree in writing.",
    how: "A window of your landlord's own website opens. It checks the ring and every signature, and gives you a reference. The last button there is yours to press.",
    who: "Your own landlord. Each of the others hands the same ring in to theirs.",
    where: "On your landlord's own website. A window of it opens here.",
    when: "As soon as you say yes. After that your landlord has time to answer: in England 42 days.",
    should: "In real life only after you have seen the home and talked to the household. Here you can: the landlord is made up, and nothing is sent.",
    best: BEST_OF_ALL,
    wait: "Take your time. Nothing goes to your landlord before you press the button. “Copy the ring as a link”, under “Everyone's answer”, keeps the signed ring for later.",
    back: "You can: nothing has gone to any landlord yet, so nobody has to move. In a real ring, tell the others soon, because each of them counts on your home. To look for something else, tell me what to change on your card.",
  },
  done: {
    sure: "Yes. Your landlord's window has checked the ring and every signature, and gave it this reference. It means that the ring has arrived, not that anybody has agreed.",
    why: "Because only the landlords can agree to a swap. Each of them checks the ring and its own rules first.",
    how: "Your landlord looks at the ring and at its own rules, and answers you in writing. The other landlords do the same.",
    who: "Your own landlord. Each of the others hands the same ring in to theirs.",
    where: like("Which home would I get?"),
    when: like("When will I hear from them?"),
    then: "The landlords answer in writing, each for its own home. When all have agreed, you all move on the same few days. If one refuses, this ring is over, and everybody keeps the home they have.",
    should: "Handing it in binds you to nothing: you can step back until every landlord has agreed in writing. In real life, use the time to see the new home and to talk to the household there.",
    best: BEST_OF_ALL,
    help: like("What do I do until then?"),
    scared: "That is normal before a move. Until every landlord has agreed in writing, you can still step back.",
    back: like("Can I still pull out?"),
    all: "That was all of it. Now the landlords answer. To go through it once more, press “myself” or another name above the picture.",
    save: like("Can I get a copy?"),
    steps: "None that is yours today. Now the landlords answer, and until then you keep your home as it is.",
    wait: "There is nothing left to decide today. Now the landlords answer.",
    broken: "Everything is done here. Now the landlords answer, and in this made-up town nobody will. To go through it once more, press “myself” or another name above the picture.",
  },
};

/** What the step on offer is called above. */
function placeOf(question, isCard) {
  if (isCard) return ["card"];
  const [offered, step, landlord] = OFFERED.exec(question) ?? [];
  if (offered) return [step ?? (landlord ? "ask" : "knock"), landlord];
  return [/ has your ring under /.test(question) ? "done" : ""];
}

/** "So what?" and "What step are we at?" ask for something that another question says better, whatever the step. */
const SAME = [
  [whole("so what", "who cares", "what['’]s the point(?: of (?:this|it|that))?", "what is the point(?: of (?:this|it|that))?", "(?:and )?why should (?:i|anybody|anyone) care", "what['’]s it for"), "What problem does this solve?"],
  [whole("options", "menu", "commands", "features", "faqs?", "topics", "what are my options"), "What can I do here?"],
  [whole("(?:what )?languages?", "deutsch", "auf deutsch", "german", "en français", "français", "french", "español", "en español", "spanish", "italiano", "polski", "türkçe", "arabic", "chinese"), "Which languages do you understand?"],
  [whole("terms(?: (?:and conditions|of (?:use|service)))?", "account", "register", "sign ?(?:up|in|on)", "log ?in", "prices?", "pricing", "costs?", "free", "is it free"), "Does this cost anything?"],
  [whole("(?:(?:is|are) there |do you have |have you got |got )?(?:an? |any )?apis?", "api (?:docs?|documentation|access|endpoints?)"), "Can I call these agents from my own site?"],
  [whole("how do (?:they|the (?:agents|sites|desks)|you) (?:find|discover|know(?: about)?) (?:each other|one another)"), "Are these four landlords built in?"],
  [whole("(?:source(?: code)?|github|repo(?:sitory)?|version)"), "Where can I see the code?"],
  [whole("contact(?: us| you)?", "support", "phone(?: number)?", "(?:a )?(?:real )?(?:human|person)", "email"), "Can I talk to a person?"],
  [whole("demo", "example", "for example", "show me"), "Show me a demo"],
  [whole("(?:what|which) (?:step|stage|point|phase) (?:are we|am i|is this|is it)(?: (?:at|on|in))?", "where are we(?: (?:at|now))?", "where am i(?: (?:at|now))?", "status", "(?:give me )?(?:a )?(?:recap|summary|overview)"), "Where do we stand?"],
];

/**
 * What a message of a few words means at the step on offer: its `kind`, and `say` with the answer or
 * `same` with a question that asks for the same and what to say after its answer (`then`), or null.
 *
 * @param {string} message in English
 * @param {string} question the page's last question
 * @param {boolean} isCard whether that one is about the card
 */
export function inShort(message, question, isCard = false) {
  const said = inOurWords(message);
  if (said.length > 90) return null;
  const same = SAME.find(([means]) => means.test(said))?.[1];
  if (same) return like(same);
  const [place, landlord] = placeOf(question, isCard);
  const [meant] = KINDS.find(([, means]) => means.test(said)) ?? [];
  // "Who are they?" is about the others, and nobody has seen any of them before the first list.
  const kind = meant === "they" && !isCard ? "who" : meant;
  const answer = AT[place]?.[kind] ?? (kind === "help" && place ? like("Tell me more", PRESS) : ANYWHERE[kind]);
  if (!answer) return null;
  return { kind, ...(answer.same ? answer : { say: typeof answer === "string" ? answer : answer(landlord) }) };
}
