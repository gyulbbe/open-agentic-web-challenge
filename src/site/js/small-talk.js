// What the page knows without looking anything up: about the step on offer, about what its other
// parts do, and about what is outside its job. A pattern picks each answer. The demo voice says
// it as it stands, and a model gets it beside the facts of the table (table-talk.js).
// The facts of the table are in table-talk.js, and what this page is stands in about.js.

import { inOurWords } from "../lib/spelling.js";
import { HARD_QUESTIONS } from "./hard-questions.js";
import { PROJECT_QUESTIONS } from "./project-questions.js";
import { anyDay } from "./when.js";
import { whyAsked } from "./why-asked.js";

/** "Delete my card" and "start again" want something done, and "do you delete my data?" only wants to know. */
export const CLEARS = /(?<!\b(?:ha(?:ve|s|d)|need(?:s|ed)?|must|do|does|did|will|would) (?:\w+ )?(?:to )?)\b(?:start (?:over|again|from (?:the )?(?:start|scratch))|(?:run|play|go through) (?:it |this |that |everything |all |the (?:whole )?(?:thing|demo|story) )*(?:again|once more|over|from the (?:start|beginning))|restart|reset)\b|^\W*(?:redo|refresh|from the (?:top|start|beginning))\W*$|^\W*(?:(?:please|now|ok(?:ay)?|(?:can|could|would) (?:you|i|we)|(?:i|we)(?:['’]d| would)? (?:want|like) to|how (?:do|can) (?:i|we))[\s,]+)*(?:delete|erase|remove|wipe|clear|empty|get rid of) (?:(?:my|our|the|this) card|everything|it all|all of it|all my answers)\W*$/i;

/** "Put in that we'd like to move in April", "Can you add a line about my knees?" */
export const ADDS_WORDS = /^(?!.*\b(?:of (?:my|our) own|noticeboard|board)\b).*\b(?:put|add|write|include|mention|slip)\b.*\b(?:lines?|notes?|sentences?|words?|that (?:i|we)|because)\b/i;
/** "Tell them we'd like to move on 1 March", when the ring is about to go to a landlord. */
const TELLS_THE_LANDLORD = /\b(?:tell|let|inform|remind|warn|write to) (?:them|him|her|(?:the|my|our|their|every|each) (?:landlords?|council|trust|co-?op)|harbour row|millrace|saint brigid['’]?s)\b(?!(?: know)?(?: (?:about|of) (?:it|this|that|the (?:ring|plan|swap|move))\b| (?:please|now|then|asap))*\W*$)/i;

/** The page's last question, when it offers a step: "Shall I knock on the four doors?", "Shall I ask Millrace Housing Co-op: “Would …”" */
export const OFFERED = /\b[Ss]hall I (?:(knock|read|put|hand)\b|ask (?:for|([^:“]+): “([^”]+)”))/;

/** "And then?", "What happens after that?" */
const AFTER = /^\W*(?:(?:ok(?:ay)?|and|so|right|well|yes|sure|fine|good|but)\W+)*(?:what )?then(?: what)?\W*$|\bwhat (?:happens|comes|do (?:you|i|we) do|will (?:you|i|we) do) (?:then|after|afterwards)\b|\b(?:and|what about) after(?:wards| that| this)\b/i;
/** "How long will that take?" */
const HOW_LONG = /^\W*(?:and |so )?how (?:long|much longer)\W*$|\bhow (?:long|much time)\b(?!.*\b(?:landlords?|council|laws?)\b).*\b(?:takes?|need|last)\b|\b(?:will|does|would|is) (?:that|this|it)\b.*\b(?:take (?:long|ages)|quick|fast|slow)\b/i;
/** "Are you giving them my name?" */
export const GIVES_MY_NAME = /\b(?:are|were|will|would|do|did|have|must|can) (?:you|we|i)\b.*\b(?:giv(?:e|ing|en)|tell(?:ing)?|told|send(?:ing)?|sent|shar(?:e|ing|ed)|show(?:ing|n|ed)?|pass(?:ing|ed)?(?: on)?|reveal(?:ing|ed)?)\b.*\bmy (?:real |full |own )?(?:names?|address|details|phone number)\b/i;
/** "What exactly do you tell them about me?", "Is that all they get?", "Don't mention the baby to them" */
const WHAT_GOES = new RegExp([
  "\\bwhat (?:will|would|do|are|exactly|precisely)\\b(?!.*\\b(?:did|have) you\\b).*\\b(?:you|we|i)\\b.*\\bask(?:ing)?\\b", "\\bwhat(?:'s| is| would be) the question\\b", "\\bwhich question\\b",
  "\\bwhat\\b.*\\b(?:tell|send|say|give|share|show|pass on)\\b.*\\b(?:them|him|her|the (?:doors?|landlords?|others?|trust|council|union|households?)|every(?:one|body))\\b",
  "\\bwhat\\b.*\\bg[eo]ts? to (?:see|know|read|hear|learn)\\b", "(?!.*\\b(?:in|about) (?:mine|my (?:flat|home|house|lease|contract|building))\\b)\\b(?:does|do|did|will|would) (?:it|that|this|they|the (?:message|request|question)s?) (?:\\w+ )?(?:say|mention|tell|include|contain|give away|reveal)\\b[^.?!;]*\\b(?:that|about|i|i['’]?m|my|me|she|she['’]?s|her|we|our)\\b",
  "\\b(?:do|does|did|will|would|can|could) (?:they|he|she|(?:the|my) (?:new )?(?:landlords?|others?|trust|council|doors?|households?|neighbours?)|any(?:one|body)|some(?:one|body))\\b(?!'s (?:answer|reply)).*\\b(?:get|see|know|learn|find out|hear|read|told)\\b(?! (?:me|us|back|in(?:to)? (?:any )?trouble|upset|angry|cross|fined?|punish\\w*|evicted|kicked|thrown|blamed?|hurt|paid|money|a (?:black|fine|penalty|warning|bad|say|choice|second|new|better|different|home|flat|house)|another|(?:any|some)thing (?:out|for|in return))\\b)",
  "\\bwhat\\b.*\\b(?:gets?|is|are|will be|being)\\b.*\\b(?:transmitted|sent|shared|passed on|disclosed|revealed|submitted)\\b", "\\bwhat\\b.*\\bends? up (?:in|with|at)\\b", "\\banonym\\w*",
  "\\bwhat (?:they|he|she|the (?:landlords?|others?|trust|council|doors?|households?)|every(?:one|body)) (?:(?:actually|really|all) )?(?:(?:will|would|can|could) )?(?:gets?|sees?|knows?|learns?|hears?|reads?)\\b(?! wrong\\b)",
  "(?<!\\bsame (?:flat|home|house|place|one)\\b.*)\\bwho (?:\\w+ )?(?:gets|sees|reads|hears) (?:that|this|it|the question|my (?!home|flat|house|place)|what)\\b", "\\b(?:that|it|this) all (?:that )?(?:they|he|she|it) gets?\\b",
  GIVES_MY_NAME.source,
  "\\b(?:don't|do not|without|never) (?:mention|tell(?:ing)?|say(?:ing)?|repl(?:y|ying)|answer(?:ing)?|contact(?:ing)?|writ(?:e|ing)|give|giving|share|sharing|send(?:ing)?|pass(?:ing)? on)\\b(?![^.!?]*\\b(?:yet|for now|until|till)\\b)",
].join("|"), "i");
/** "Does my landlord find out I want to move?" */
const MY_LANDLORD_HEARS = /\b(?:do|does|did|will|would|can|could|is)\b.*\b(?:my|our) (?:own |current |present )?(?:landlords?|council|housing (?:officer|association))\b.*\b(?:know|hear|find out|learn|notice|told|informed|aware|get (?:to know|wind))\b|\b(?:tell|telling|told|inform\w*)\b.*\b(?:my|our) (?:own |current |present )?(?:landlord|council)\b.*\?/i;
/** "I don't understand the question", "What does that mean?" */
const SIMPLER = /^(?!.*\bwho\b.*\bwhere\b).*(?:\b(?:don['’]?t|do not|didn['’]?t|can['’]?t|cannot) (?:\w+ )?(?:understand|get|follow) (?:it|this|that|you|the question|a word|what (?:you|it|this|that))\b|^\W*(?:i )?(?:don['’]?t|do not|didn['’]?t) (?:understand|get it|follow)\W*$|\btoo (?:many (?:numbers|words|letters|codes)|much (?:text|to read|information|info)|complicated|confusing|difficult)\b|^\W*(?:(?:ok|sorry|but|no|oh)\W+)*(?:that|it|this)(?:['’]?s| is| was) (?:(?:a bit|way|far|much|all) )*too (?:long|much|hard)(?: for me)?\W*$|\b(?:tl;?dr|in short|(?:say|put|make|keep) (?:it|that|this) (?:\w+ )?short(?:er)?)\b|^\W*(?:shorter|too long)(?:,? please)?\W*$|\b(?:in|use) (?:plain|simple|simpler|easy|easier|other|normal) (?:words|english|terms|language)\b|\bmore simply\b|\bwhat (?:do(?:es)?|did) (?:that|this|it|you) mean\b(?! (?:for|to)\b)|\bconfus(?:ed|ing)\b)/i;
/** "Tell me more", "Explain that please", "Any more details?" */
const TELL_ME_MORE = /^\W*(?:(?:ok(?:ay)?|hm+|and|so|oh|yes|no|sorry|wait|well|but|first|please|(?:can|could|would|will) you)\W+)*(?:please )?(?:explain|elaborate|(?:tell me|say|give me|i (?:want|need|would like)|any|some) (?:a (?:bit|little) )?(?:more|details?)|details?|more(?= ?(?:info\w*|details?|please|\W*$)))(?: ?(?:info(?:rmation)?|details?|it|that|this|them|these|about|on|the offer|to me|please|first|then|a bit|properly))*\W*$/i;
/** True when somebody wants the last words of the page in others, or more of them. */
export const wantsItSimpler = (text) => { const said = inOurWords(text); return SIMPLER.test(said) || TELL_ME_MORE.test(said); };
/** "Don't mention my rent please" */
const LEAVES_OUT = /\b(?:don['’]?t|do not|never|without|leave out|rather not|hide|skip|no need to)\b.*\b(?:mention\w*|say\w*|tell\w*|give|giving|include|including|show\w*|write|put|share|sharing|my|our)\b.*\b(?:rent|stairs|flights|floor|pets?|bedrooms?|area)\b/i;
const FACTS_STAY = "That has to stand there, because a household says yes to exactly these facts, and whoever moves into your home pays its rent. No name and no income goes along.";
const PERSON = "(?:maya|walter|noor|tomasz|(?:the )?duartes?|him|her|that one|the (?:last|first|second|third|old) (?:one|man|woman))";
/** "Skip Harbour Row", "only ask my own landlord": some of the doors, and not all. */
const SOME_DOORS = /^(?!.*\b(?:my|our) (?:landlord|council) (?:says?|told|allows?|want)|.*\b(?:my (?:real )?name|about (?:me|us))\b)(?=.*\b(?:landlords?|council|union|trust|co-?op|harbour row|millrace housing|saint brigid['’]?s|canal quarter|doors?|desks?|websites?|sites?|lists?|(?:ask|knock (?:on|at)|contact|visit) millrace)\b).*(?:\b(?:only|just)\b.*\b(?:ask|knock|contact|visit|use|my own)\b|^\W*(?:but |ok(?:ay)? |yes |and )*(?:only|just) (?:the |my )?(?:\w+ )?(?:landlords?|council|union|trust|co-?op)\b|\bleave\b.*\bout\b|\b(?:ask|knock (?:on|at)|contact|visit)\b.*\b(?:only|just)\b|^\W*(?:(?:but|please|ok(?:ay)?|yes|yeah|sure|fine|and|then|just|go ahead)\W+)*(?:not|(?:don['’]?t|do not) (?:ask|knock|contact)|leave out|skip|without|everybody but|all but|except)\b)/i;
const CHOOSE_DOORS = "You choose the doors. Before I knock, a sheet shows each one with a tick and the exact words for it. Take the tick away wherever I should not ask.";
/** "Can I choose which doors you knock on?" */
const PICKS_DOORS = /\b(?:can|may|could|do|shall|should|will|would|am|let) (?:i|we|me|us)\b.*\b(?:choos\w*|pick\w*|decide|select|leave|skip|say|control|limit)\b.*\b(?:doors?|landlords?|desks?|(?:web)?sites?|who|whom|which)\b.*\b(?:knock\w*|ask\w*|contact\w*|visit\w*|call\w*|fetch\w*|goes? to|talk\w*|out)\b|\bwho (?:chooses|picks|decides)\b.*\b(?:doors?|landlords?|desks?|(?:web)?sites?)\b/i;
/** What to say to somebody who wants only some of the doors asked, or "". */
export const doorsToChoose = (text) => (SOME_DOORS.test(inOurWords(text)) ? CHOOSE_DOORS : "");
/** "Am I committing to anything if I say yes?" */
const BINDS = /\b(?:am|are|do|does|will|would|is) (?:i|we|it|this|that|my yes)\b.*\b(?:commit\w*|bound|binding|binds?|oblige[ds]?|obligat\w*|stuck|on the hook|sign\w* up)\b|\bwhat am i (?:agreeing|committing|signing up) to\b/i;
/** "Can I get out of it later?", "What if I want out?" */
const GETS_OUT = /\b(?:can|could|may) (?:i|we) (?:still |always |just )?(?:get|walk) (?:out|away)(?: (?:of|from) (?:it|this|that))?\b(?!.*\b(?:flat|home|house|place|here)\b)|\bwhat if (?:i|we) want(?:ed)? out(?! of (?:here|my|our|the (?:flat|home|house|place)))\b/i;

/** "Are these people okay with a computer reading their notes?" */
const NOTES_READ_BY = /\b(?:people|those|ones|whoever) (?:who|that) (?:wrote|write|made|pinned) (?:them|these|those|it)\b.*\b(?:mind|ok(?:ay)?|fine|happy|agree[ds]?|know)\b|\b(?:nosy|rude|creepy|intrusive|prying|snooping|wrong|ok(?:ay)?|fine)\b.*\bread\w*\b.*\bnotes?\b|\b(?:are|is|were|was) (?:you|it|that|the (?:page|agent|ai)|an ai) (?:\w+ )?(?:allowed|permitted|supposed|legal|right|private)\b.*\bnotes?\b|\b(?:should|may|can) you (?:\w+ )?(?:be )?(?:read|reading|look\w* at) (?:other|strangers['’]?|somebody|someone|their|these|those)\b.*\bnotes?\b|\b(?:people|they|those|writers?|tenants?|authors?)\b.*\b(?:ok(?:ay)?|fine|happy|mind|agree[ds]?|consent(?:ed)?|know|allow(?:ed)?|permission)\b.*\b(?:read\w*|computer|ai|machine|agent)\b/i;
const ALL_MAY_READ = "They pinned their notes up so that others read them, and I read them only here: no note leaves this page. These ones are made up. On a real board, the union should tell its members first that agents read along.";

/**
 * What each step would do: how long it takes, what goes out with it, what comes after it, the
 * offer in simpler words, whether a yes to it binds anybody, whether one can get out of it, and
 * what else people ask about it.
 */
const STEPS = {
  knock: {
    takes: "A few seconds.",
    goes: () => "I only ask each door for its list. Nothing about you goes along, and you read the exact words first.",
    then: "Then I look for rings through your home, in all the lists together.",
    simply: "Each of the four landlords keeps a list of tenants who want to swap. I would ask for those lists, and then look for a ring in them.",
    binds: "No. I only ask for lists, and nobody hears of you.",
    out: "There is nothing to get out of. I only ask for lists, and nobody hears of you.",
    more: [
      [MY_LANDLORD_HEARS, "No. I only ask each door for its list, and nothing about you goes along. Your landlord hears of it when you hand in a ring that everybody has agreed to, in the landlord's own window. Until then nobody there knows that you are looking."],
      [SOME_DOORS, CHOOSE_DOORS],
      [/\b(?:if|when|suppose)\b.*(?:n't|\bnot|\bnever|\bnobody|\bno one)\b.*\b(?:answers?|opens?|repl(?:y|ies)|responds?|in|home|there|works?)\b|^(?!.*\b(?:(?:my|our) (?:own )?(?:landlord|council)|laptop|computer|tab|browser|page|window|app)\b).*\b(?:if|when|suppose)\b.*\b(?:slams?|shuts?|closes?|refuses?|says? no|declines?|turns? (?:you|us|me) (?:away|down))\b/i, "Then I go on with the lists that came in, and tell you which door stayed shut."],
    ],
  },
  read: {
    takes: "A few seconds for each note.",
    goes: () => "I read them here, in this page. Nobody hears of it, and nobody gets an answer.",
    then: "Then I look for rings again, with what the notes say.",
    simply: "Some people have not filled in a form, but pinned up a note. What your ring still lacks may stand in a few of those, so I would read them.",
    binds: "No. I only read what people have pinned up, and nobody hears of it.",
    out: "There is nothing to get out of. I only read what people have pinned up, and nobody hears of it.",
    more: [
      [/\bwhy\b(?! (?:not|don['’]?t (?:you|we)) just\b).*\b(?:only|just|these|those|them|not (?:all|the others?|more)|six|\d)\b|^\W*only (?:two|three|four|five|six|\d)\b|\bwrong with the (?:others?|rest)\b/i, "Because only these could close a ring for you, if they say the right thing. Whatever the others say, none of them could."],
      [/^(?!.*\b(?:swap\w*|person|household|somebody|someone|databases?|lists?|sites?|websites?|tables?)\b).*(?:\b(?:only|just)\b.*\b(?:first|one)\b|\b(?:first|one)\b.*\bonly\b)/i, "I read all of them in one go, because each could close a ring for you."],
      [NOTES_READ_BY, ALL_MAY_READ],
      [/^(?!.*\blanguages?\b)(?!.*\b(?:look|see|read|check|find out)\b.*\bwhat\b).*\bwhat(?:['’]?s| is| are| do| does)?\b.*\b(?:(?:notes?|they|those|these)\b.*\b(?:says?|tell)|(?:in|on) (?:them|those|these|the (?:\w+ ){0,2}notes?))\b/i, "I have not read them yet. Most hang on the board of the Canal Quarter Tenants' Union, in people's own words and in 15 languages. Say yes, and I read them here. Then every fact that counts stands under “Notes and rings”, beside the words that it came from."],
    ],
  },
  put: {
    takes: "Here the answers come at once, because the page plays the other households. Real people take their time.",
    goes: () => "Each household in the ring sees which homes are in it, who moves where and when, and your yes to your own move. Your name does not go along.",
    then: "Then each household says yes or no. Once everybody has said yes, you hand the ring in to your own landlord.",
    simply: "Everybody in the ring would move one home on. I would now ask each household whether it wants that. Nobody has to say yes.",
    binds: "It is no contract. Your browser signs your yes to exactly this move, and you can step back until every landlord has agreed in writing.",
    out: "Yes. A yes is no contract, and you can step back until every landlord has agreed in writing.",
    more: [
      [LEAVES_OUT, FACTS_STAY],
      [/\b(?:do|does|did|will|would|is|are)\b.*\b(?:noor|walter|duartes?|she|he|they|every(?:one|body)|the others?)\b.*\b(?:know\w*|realis\w*|realiz\w*|aware|underst\w+|told)\b.*\b(?:floors?|flights?|stairs|steps|lift|rent|bedrooms?|area)\b/i, "Yes. Every household sees what is known of its next home before it answers: the stairs, the bedrooms, the area and the rent. It decides for itself, and may say no."],
      [/\b(?:she|he|they|lady|man|people|the others?|every(?:one|body)|noor|walter|duartes?)\b.*\b(?:can|may|could|free to|allowed to) (?:\w+ )?(?:say no|refuse|decline)\b/i, "Of course. Every household sees the facts of its new home first, and says yes or no itself."],
      [/^(?!.*\b(?:has|have|did|had|only|landlords?|trust|council)\b).*(?:\b(?:really|actually|for real|truly)\b.*\bask(?:ed|ing)?\b|\bask(?:ed|ing)?\b.*\b(?:really|actually|for real|real (?:people|tenants|households))\b)/i, "Nobody real is asked: Saltmere is made up, and the page plays the other households. In a real ring each of them opens it as a link in their own browser, and says yes or no there."],
      [new RegExp(`^(?!.*\\byes(?:es)?\\b).*\\b(?:except|without|but not|leave out|only|skip) ${PERSON}\\b|^(?!.*\\bmind\\b).*\\b${PERSON} (?:\\w+ )?(?:last|first|later)\\b`, "i"), "I ask all of them at once, because a ring only counts when everybody in it says yes."],
      [/\b(?:landlords?|council)\b.*\b(?:know|see|learn|hear|find out|told|involved|asked)\b|\b(?:tell|ask)\b.*\b(?:my|the) (?:landlord|council)\b/i, "Your landlord hears nothing yet. You hand the ring in yourself, once everybody has said yes."],
      [/\b(?:tell|say|give|send|pass on)\b.*\b(?:thanks|thank you|hello|hi|regards|greetings|love|sorry|a message)\b/i, "No greeting goes along, only the ring and your yes to it."],
      [/\b(?:you|it|they) (?:said|promised|told (?:me|us))\b.*\b(?:last time|the first time|before|would work|was possible|as well)\b|\b(?:will|does|would|why should) (?:this|it)(?: one)? (?:really |even )?(?:work|hold)(?: out)? (?:this time|now)\b/i, "A ring is possible, and never certain: one no ends it. When that happens, I look for another one that keeps most of the moves."],
    ],
  },
  ask: {
    takes: "A few seconds.",
    goes: (landlord) => `${landlord} gets this one question, word for word, and nothing else. No name goes along.`,
    then: "Then I look for rings again, with the answer.",
    simply: (landlord) => `Somebody there may want your home, but its card does not say so for sure. I would ask ${landlord} about that, and nothing else.`,
    binds: "No. It is one question about two homes, and nobody says yes to anything yet.",
    out: "There is nothing to get out of. It is one question about two homes, and nobody says yes to anything yet.",
    more: [
      [MY_LANDLORD_HEARS, (landlord) => `${landlord} gets this one question, with the number of your home in it. No other landlord hears of it, until you hand in a ring yourself.`],
      [LEAVES_OUT, FACTS_STAY],
      [/\b(?:what|anything|any|is there|are there|have you|show me)\b.*\b(?:else|another (?:way|one|ring|option)|other (?:ways?|rings?|options?|choices?|ideas?|homes?)|alternatives?)\b(?!.*\b(?:ask|say|know|need|without)\b)/i, "No ring closes on what is known so far, and this question is the shortest way to one. If you would rather change something yourself, say “What if I gave a little?”, and I work out which small change would help most."],
      [/\b(?:why|how) (?:would|does|do|could|should|will|can|is|did) (?:this|that|it|(?:one|this|that|the) (?:\w+ )?(?:question|answer|yes))\b.*\b(?:mend|fix|repair|help|save|rescue|close|work)\w*\b/i, "Because a ring closes again with the home in this question in it. Only one thing is not known yet: whether its household would take what the question says. With a yes, that ring is complete."],
      [/\b(?:say|write|put|pretend|claim|mention|tell (?:them|him|her|it))\b.*\b(?:there(?: is|'s)|it has|we have|i have|that (?:the|my|our|it))\b|\btell (?:them|him|her|it) (?:the|my|our|there|it|we|i)\b|\badd\b.*\bto (?:the|that|your|this) question\b|\bsounds? better\b|\b(?:lie|fib|cheat)\b/i, "The question says what stands on the two cards, and nothing else, because people say yes to exactly that. If your card is wrong, tell me."],
      [/^(?!.*\bnotes?\b).*\bhow (?:did|do|does)\b (?!i\b|we\b).*\b(?:find|found|know|come up with|think of|work (?:it |this |that )?out|pick|choose)\b|\bwhy (?:this|that) (?:question|one)\b|\bbrute[- ]?force\b|\b(?:your|the) reasoning\b|\b(?:you|it) reasoned?\b|\bhow (?:did|do|does)\b.*\b(?:land on|get to|arrive at|end up (?:with|at)|settle on)\b/i, "Code found it, not a model. It looks for rings in which just one household would have to bend, on just one thing, and this question is about the best of them."],
      [/\b(?:reword|rephrase|word it|put it (?:differently|another way|nicely|nicer|better|kindly|politely|gently|more|a bit|less|in (?:other|my own|my|your|better) words)) ?(?:it|that|this)?\b|\bchange the (?:question|wording|words)\b|\bask (?:it )?(?:differently|another way|nicely)\b/i, (landlord) => `Type the question your own way, beginning with “Ask ${landlord}:”. You read the exact words once more before they go.`],
      [/\b(?:two|three|four|five|several|more|all|both|a few|many|\d)\b.*\bat (?:once|the same time)\b/i, "One question at a time. Each goes to one landlord, and its answer may close a ring already."],
      [new RegExp(`\\b(?:give|let|wait for) ${PERSON}\\b.*\\b(?:days?|time|weeks?|think|chance)\\b|\\b(?:he|she|they|tomasz) (?:may|might|could|will) (?:\\w+ )?(?:come (?:round|around)|reconsider|think again|change (?:his|her|their) mind)\\b`, "i"), "No. A no is a no, and nobody gets pushed here. I can only look for a ring that goes round without them."],
    ],
  },
  hand: {
    takes: "The ring is there at once. Then your landlord has time to answer: in England 42 days.",
    // The table knows what your landlord gets.
    goes: () => "",
    then: "Then your landlord gives you a reference, and each of the others hands the same ring in to its own landlord.",
    simply: "Everybody in the ring wants to move. Now the landlords have to agree. I would take the ring to yours, and the others take it to theirs.",
    binds: "Not yet. What binds everybody is the paper that each landlord signs. Until then you can step back.",
    out: "Yes. What binds everybody is the paper that each landlord signs. Until then you can step back: tell the others, and your landlord.",
    more: [
      [{ test: (said) => !GIVES_MY_NAME.test(said) && (ADDS_WORDS.test(said) || TELLS_THE_LANDLORD.test(said)) }, "Nothing can be added to the ring, because everybody has signed exactly these words. Your landlord gives you a reference. Write to them with that, and tell them what matters to you."],
    ],
  },
};

/** "How long will all this take? I need to be out before the baby comes" asks for more than the next step. */
const THE_WHOLE_WAY = /\b(?:all (?:of )?(?:this|that|it)|whole|everything|altogether|all in all|in total|overall|until (?:i|we) (?:can |actually )?(?:move|get)|(?:be|get|move|moved|am|are) (?:out|in)|before (?:the|my|our|i|we)|in time)\b/i;
const THE_LANDLORDS_TAKE = "What takes longer comes at the end: every landlord in the ring has to agree, and in England each has 42 days to say no.";

/** "Walter", while the page asks for a card: somebody wants to try it as him. */
const ONLY_A_NAME = /^\W*(?:(?:as|be|try|play|i am|i['’]m|let me be|let me try|again) )*(maya|walter|noor|(?:the )?duartes)\W*$/i;
const THE_CARD_TAKES = "A few minutes, with one short question at a time. It goes fastest with “Maya”, above the picture.";

/** The answer to a question about the step that the page's last question offers, or "". While the page still asks for the card, `isCard`, only the time counts. */
export function aboutTheStep(request, question, isCard = false) {
  const [offered, step, landlord] = OFFERED.exec(question) ?? [];
  const said = inOurWords(request);
  const [, name] = (isCard && ONLY_A_NAME.exec(said)) || [];
  if (name) return `To go through it as ${name}, press that name above the picture. Your own card can stay empty.`;
  const why = whyAsked(said, isCard ? question : "");
  if (why) return why;
  if (!offered) return isCard && HOW_LONG.test(said) ? THE_CARD_TAKES : "";
  const { takes, goes, then, simply, binds, out, more } = STEPS[step ?? (landlord ? "ask" : "knock")];
  const [, answer = (GETS_OUT.test(said) && out) || (BINDS.test(said) && binds) || (wantsItSimpler(request) && simply)] = more.find(([asks]) => asks.test(said)) ?? [];
  if (answer) return typeof answer === "string" ? answer : answer(landlord);
  return AFTER.test(said) ? then : HOW_LONG.test(said) ? (step !== "hand" && THE_WHOLE_WAY.test(said) ? `${takes} ${THE_LANDLORDS_TAKE}` : takes) : WHAT_GOES.test(said) ? goes(landlord) : "";
}

/** "Who would want four flights without a lift?" names facts, and asks something else. */
export const CHANCES = /\bwho(?:'d| would| will|'s going to| is going to)? (?:ever )?(?:wants?|takes?|likes?)\b(?! this\W*$)(?!.*\bto (?:know|see|move|swap)\b)|\bwhy would (?:anybody|anyone|somebody|someone|people) (?:ever )?(?:want|take|like)\b|\b(?:nobody|no ?one)\b(?:'d|'ll| would| will)? (?:ever )?(?:wants?|takes?|likes?)\b|\b(?:my|our|her|his|their|the|what|good|bad|better) (?:\w+ )?(?:chances|odds)\b/i;

const AS_MAYA = "Press “Maya” above the picture. She has one bedroom, four flights of stairs and a baby on the way, and you go through everything with her. You can also be Walter, the Duartes or Noor there.";

const A_ROOM_COUNTS = "Give the number that your landlord writes in your papers. A living room with a bed in it usually does not count there, but it says a lot about what you need next.";

/** Whether a pet may come along, as long as nobody knows which home it will be. */
export const petsThere = ({ visitor: { wants } }) => `That depends on the home, and not only on its landlord: each card says whether pets are allowed there. ${/\bpets allowed\b/.test(wants) ? "Yours says that a pet comes along, so I show you only homes that take one." : "As soon as your card says that a pet comes along, I show you only homes that take one."}`;

/** Answers that go before every topic and before the law, because a word in the question would lead astray: "my landlord is private" is not about privacy. */
export const AT_ONCE = [
  ...HARD_QUESTIONS,
  ...PROJECT_QUESTIONS,
  [/\bwhy\b.*\b(?:need|want|ask|matter)\w*\b.*\b(?:my|our) landlord\b(?!['’]s? (?:rules|permission|consent|agreement))/i,
    "Only a landlord can agree to a swap, so each household hands the signed ring in to its own. If yours has a door here, I can knock there for you. Before that nobody needs to know who it is."],
  [/\bwhat if\b.*\b(?:only|just|nothing but|nowhere but)\b.*\b(?:want|wanted|take|took|look(?:ed)?|like|go for|went for|accept(?:ed)?|consider(?:ed)?)\b|\bwhat if (?:i|we) (?:want(?:ed)?|t[ao]o?ke?|accept(?:ed)?) (?:only|just|nothing but)\b/i,
    "Then say it as a wish, such as “Only Canalside”, and I look again. Fewer rings will fit then. To go back, say “Undo that”."],
  [/^(?=.*\b(?:harbour row|millrace|saint brigid['’]?s|st\.? brigid['’]?s|canal quarter|landlords?|council|trust|co-?op|union|they)\b)(?!.*\b[A-Z]{2}-\d\d\b).*\b(?:allow|let|permit|accept|take|ok(?:ay)? with|fine with|mind|against|rules?)\b.*\b(?:pets?|cats?|dogs?|animals?)\b(?!.*\bthere\b)/i, petsThere],
  [/\b(?:watch|see|try|show|look at|go through|run|start|play|practi[sc]e)\b.*\b(?:somebody|someone|anybody|anyone) else['’]?s?\b(?! (?:want|take|like|sa(?:y|id)|get|agree|move|live)s?\b)|\b(?:see|watch|look at) how (?:it|this|that|everything|the (?:page|site|whole thing)) (?:all |actually |really )?(?:works?|goes)\b[^.?!]*\b(?:first\b|before (?:(?:i|we) (?:type|tell|give|enter|fill|put|write|say anything)\b|(?:typing|telling|giving|entering|filling|putting|writing)\b))/i, AS_MAYA],
  [/\bwhy\b.*\b(?:bedrooms?|rent|stairs)\b.*\b(?:not|instead of|rather than)\b.*\b(?:why|reasons?|people|story)\b|\bwhy (?:do(?:es|n['’]?t)?|did(?:n['’]?t)?) (?:you|nobody|no ?one|it) (?:\w+ )?(?:ask|care)\b.*\b(?:why|reasons?)\b|\b(?:ask|care|matter|want to know|interested)\b.*\b(?:why|the reasons?) (?:i|we|somebody|someone|people|tenants?|they)\b.*\b(?:leav(?:e|ing)|mov(?:e|ing)|swap(?:ping)?)\b/i,
    "Every home has a number of bedrooms, and no ring closes without it. Why somebody wants to leave is their own business. No card has a line for it, so nobody here asks."],
  [/\b(?:one|a single|the same|1) (?:\w+ )?(?:model|ai|llm|brain|agent)\b.*\b(?:hats?|costumes?|masks?|pretend\w*|playing|acting|four|all|each|every)\b|\b(?:all|every|each|four|several|the) (?:of )?(?:the |these |those |your )?agents?\b.*\b(?:one|a single|the same|1|several|different|(?:its|their) own|separate|which) (?:\w+ )?(?:models?|ai|llms?|brains?)\b|\b(?:each|every) (?:door|desk|landlord|site|website)\b.*\b(?:separate|own|different|independent) (?:\w+ )?(?:agents?|models?|endpoints?|ai)\b|\bendpoints?\b/i,
    "Each door is an agent of its own. That landlord's site publishes its instructions, its tools and its list at its own address. All of them run in your tab, on the one model that you chose. So it is one head, and each landlord brings a hat of its own."],
  [/\b(?:tenancy|home|flat|house|place|lease)\b.*\b(?:at risk|in danger|jeopard\w*)\b|\brisk(?:s|ing|y|ed)?\b.*\b(?:my|our) (?:tenancy|home|flat|house|place|lease)\b|\b(?:asking|enquir\w+|inquir\w+|looking|knocking)\b.*\b(?:get (?:me|us) (?:in|into) trouble|count(?:s|ed)? as (?:a |my )?notice|end (?:my|our) tenancy)\b|\b(?:evict(?:ed|ion)?|(?:kick|throw|chuck)(?:ed|n)? (?:me|us) out)\b.*\b(?:for|because|if|over)\b.*\b(?:this|it|swap\w*|ask\w*|look\w*|using|use|sa(?:y|id)|do(?:ing)?)\b/i,
    "No. Asking for lists is no notice, and nothing about you goes along, so your tenancy goes on as it is. Only the papers that you sign with the landlords change it, and those come at the very end. This is information, not legal advice."],
  [/\b(?:what|which|how many) (?:other )?languages?\b.*\b(?:notes?|cards?|adverts?|they|these|those|people|board)\b|\b(?:notes?|adverts?|board)\b.*\b(?:what|which|how many) languages?\b/i,
    "15 of them: English, Spanish, Polish, Arabic, Portuguese, Ukrainian, Bengali, French, Turkish, Korean, German, Italian, Romanian, Dutch and Hindi. A model of your own reads them all, and the original words always stand beside what it made of them."],
  [/^(?=.*\b(?:mov(?:ed|e)|swapp?(?:ed)?|done|over|in)\b)(?=.*\b(?:after|once|when|later|afterwards)\b).*\b(?:ring|chain|swap|deal|thing|it|everything|all)\b.*\b(?:undone|undo|unravel\w*|revers\w*|(?:come|fall|fell|break)s? apart|unwind\w*|collapse[sd]?|(?:back|return) (?:up |down )?(?:to|on|in|into) (?:my|the) (?:old|4th|fourth))\b|\b(?:tied|bound|linked|chained|responsible) (?:to|for) (?:each other|one another|the others?)\b/i,
    "No. After the move each household has an agreement of its own with its own landlord, and what one of them does later is between those two. Let your new landlord confirm that in writing before you sign. This is information, not legal advice."],
  [/^(?!.*\b(?:rings?|count me|sign(?:ed)?|agree[ds]?|landlord)\b).*(?:\b(?:see|read|check|know|show me|look at|have a look at)\b.*\b(?:exact|actual|full|precise|very) (?:words?|text|wording|messages?|requests?|questions?)\b(?!.*\b(?:instead|after(?:wards)?)\b)|\b(?:see|read|check|show me|look at) (?:it|that|this|the (?:message|text|words|wording|question|request))\b.*\b(?:before (?:you|it|they|anything|that|sending)|first)\b)/i,
    "You will. Say yes, and a sheet shows the exact words. Nothing leaves this page before you press the button there."],
  [/\b(?:keep|go(?:es)? on|carry on|continue)\b.*\b(?:patch\w*|mend\w*|fix\w*|repair\w*|try\w*|look\w*|search\w*|replac\w*)\b.*\b(?:for ?ever|endless\w*|until|and on)\b|\bhow (?:often|many times)\b.*\b(?:mend|patch|fix|repair|replace|start over)\b|\b(?:if|when|suppose|supposing)\b.*\b(?:noor|she|the (?:next|new|second) (?:one|person|household))\b.*\b(?:says? no|refuses?|drops? out|backs? out|pulls? out)\b.*\b(?:too|as well|again|also|next|then)\b/i,
    "After every no I look again, among the rings that are still possible. When none is left, I say so, and I can show which small change would open one. Until everything is signed you keep the home that you have."],
  [/^(?=.*\b(?:inbox|json|webhook|crm|spreadsheet|pdf|case system|housing system|own system|format)\b)(?!.*\b(?:my card|download|print|same format|speak)\b).*\b(?:landlords?|council|land|lands|arrive[sd]?|receive[sd]?|get|gets|come[sd]?|reach\w*|deliver\w*|sen[dt]|goes|as an?)\b/i,
    "The landlord chooses. A real desk names an address of its own system, which gets the ring as data, or an email address. Then the tenant sends a plain letter with the moves, the dates and a link that checks every signature. The landlords here are made up, so their window sends nothing on."],
  [/\bin it for (?:you|whoever|the (?:makers?|people|person|builders?|developers?|team|author)|them that)\b|\bwhat do (?:you|the makers?|they) (?:get|gain|earn|have) (?:out of|from) (?:this|it)\b|\b(?:nobody|no ?one)\b.*\b(?:for free|for nothing|out of kindness)\b/i,
    "A prize, perhaps: Round the Houses is an entry for the Open Agentic Web Challenge. It is free and open source, it sells nothing, and it has no server that could collect your words."],
  [/\b(?:my|our) (?:own )?(?:landlord|council|housing (?:association|trust|company|co-?op)|co-?op|trust|town|city)(?:['’]s)?\b[^.?!]*(?:n['’]?t\b|\bnot\b|\bnowhere\b|\bmissing\b)[^.?!]*\b(?:list(?:ed|s)?|here|there|(?:one )?of (?:them|these|those|the (?:four|landlords|doors))|among|doors?|included|picture|taking part|in (?:this|the (?:ring|demo|town)))\b/i,
    "You can still look for a ring, and at the end you take the signed papers to your landlord yourself. Any landlord can put up a door as well: [Make a desk](make-a-desk.html) builds one from a spreadsheet. If yours has one already, add its address under “The doors”."],
  // The Act names a home that is much too big or does not suit the family, and nothing else of that kind.
  [/^(?=.*\b(?:refus\w*|reject\w*|object\w*|(?:say|says|said) no|turn(?:ed)? (?:us|me|it|this) down|stop (?:us|me|it|this)|against (?:us|me|it))\b).*\b(?:because|due to|over|for|if|when|with)\b.*\b(?:baby|babies|child(?:ren)?|kids?|toddler|pregnan\w*|expecting)\b/i,
    "Not for that, in England: the Act lists the grounds, and a child is none of them. What it does name is a home that is much larger than you need, or that does not suit your family. This is information, not legal advice."],
  [/^\W*(?:(?:please|can you|could you|would you|and|oh|also|ok(?:ay)?|but|just)\W+)*(?:tell|let|warn|inform|remind|write to)\b (?:walter|noor|tomasz|(?:the )?duartes?|him|her|them|the (?:others?|next (?:one|people|tenants?|household)))\b(?!['’]s\b| (?:to|that (?:she|he|they) (?:can|may|must|should|has to|have to))\b)(?!.*\b(?:say no|refuse|hard feelings|thanks|thank you|hello|hi|sorry|good luck|congrat\w*|regards|greetings|wishes|welcome)\b)/i,
    "I cannot pass that on. Only rings, and the answers to them, go from household to household. Tell them yourself, when they come to see your home."],
  [/\bhow many\b.*\b(?:rings?|combinations?|possibilit\w*|chains?|loops?)\b.*\b(?:154|town|total|altogether|whole|in all|homes)\b|\b(?:try|check|go through|test|compute|count)\b.*\b(?:all|every(?:thing)?|each)\b.*\b(?:rings?|combinations?|possibilit\w*|chains?|loops?)\b|\btry (?:them|it) all\b|\bexhaustive\w*\b/i,
    "Code tries every ring of up to five homes, because longer ones break too easily. In the whole town 1,251 are possible once all the notes are read: 23 of two homes, 57 of three, 261 of four and 910 of five. For you, only those count that go through your own home."],
  [/\b(?:one|a single|single|any|some) ?(?:body|one|person|household|tenant|family)\b.*\bwants? (?:mine|my (?:home|flat|house|place)|(?:my|our) one|ours)\b.*\b(?:has|have|with|got|offers?)\b.*\b(?:i|we) (?:want|need|am looking|are looking|like)\b|\b(?:has|have|got|offers?)\b.*\b(?:what|the one|something) (?:i|we) (?:want|need)\b.*\bwants? (?:mine|ours|my (?:home|flat|house|place))\b/i,
    "Hardly ever: the person who wants your home rarely has the one that you want. I look for that too, and for rings of three, four and five homes."],
  [/\bhow (?:often|likely)\b.*\b(?:rings?|chains?|swaps?|part(?:y|ies))\b.*\b(?:surviv\w*|break\w*|work\w*|succe\w*|fail\w*|hold\w*|fall\w* (?:apart|through)|go(?:es)? through|last\w*|complete\w*)\b|\b(?:success|failure|survival|drop-?out) rates?\b|\b(?:what|which) (?:percentage|share|proportion) of (?:rings?|chains?|swaps?)\b/i,
    "I know no figure for that, and no real tenant has used this page yet. The longer a ring, the more easily it breaks, because every household and every landlord has to agree. So I stop at five homes, and after a no I look for a ring that keeps most of the moves."],
  [/^(?!.*\b(?:(?:my|our) (?:own )?(?:landlord|council)|grounds?|reasons?|why|can|may|could|allowed)\b).*(?:\b(?:only |just )?(?:one|another|a single|the (?:other|last|third|fourth)|any|some) (?:landlord|council|trust|union|of the (?:\w+ )?landlords)\b.*\b(?:says? no|refuses?|objects?|turns? (?:it|us|this) down|declines?|drops? out)\b|\b(?:three|two|most|all the others?) landlords? say yes and (?:one|the last)\b)/i,
    "Then nobody moves, everybody keeps the home they have, and this ring is over. One that goes round without that home takes a new search, and a yes from everybody whose move changes."],
  [/\bwhat (?:\w+ )?(?:breaks?|fails?|goes wrong|falls? (?:over|apart)|stops? working)\b.*\b(?:first|real|council|borough|city|town)\b|\b(?:real|actual) (?:borough|council|city|town|landlords?)\b.*\b(?:breaks?|fails?|goes? wrong|falls? (?:over|apart))\b/i,
    "The lists. No real landlord has put up a door yet, though one can make it from a spreadsheet, and until then you can paste adverts. What nobody has tried either is how real tenants and landlords get on with it."],
  [/^(?!.*\b(?:number|reference|receipt|code)\b).*(?:\b(?:remember|forget|recogni[sz]e|know)\b.*\b(?:tomorrow|next (?:week|time|month)|another day|when i (?:come|am|get) back|if i (?:come|get) back)\b|\b(?:come|get|be|carry on|continue|pick (?:it|this) up|start) (?:back )?(?:again )?(?:tomorrow|later|another day|next week)\b.*\?|\bclose (?:the |my )?(?:lid|laptop|browser|tab|window|page|computer)\b)|^\W*(?:(?:and|so) )?(?:will|do|can|would) you (?:still |even )?(?:remember|recogni[sz]e|keep) (?:me|us|this|that|my (?:card|details|answers|data))\W*$/i,
    "Only while this tab stays open. When you close it, the page forgets everything, so write down what you need. A ring you can keep as a link: press “Copy the ring as a link” under “Everyone's answer”."],
  [/^(?!.*\broom\b).*\b(?:baby|babies|bump|pregnan\w*|child|toddler|kid|son|daughter)\b.*\bcounts?\b|\bcounts?\b.*\b(?:baby|babies|child|toddler|kid|son|daughter)\b/i,
    "Yes. Count everybody who will live in the next home, also a baby on the way: “There will be three of us”. The landlords here allow at most two people for each bedroom."],
  [/\b(?:living|sitting|dining|box|small|spare|front) ?room\b.*\b(?:counts?|counted|(?:used )?as an? (?:bed)?room|bedroom)\b|\b(?:does|do|would|should) (?:a|an|my|our|the) (?:living|sitting|dining|box|small|spare|front) ?room\b.*\bcount\b|\bwhat counts as an? (?:bed)?room\b/i,
    A_ROOM_COUNTS],
  [/\bpets?\b.*\b(?:lease|permission|in writing|one small|small (?:animal|pet)|only (?:one|cats?|dogs?))\b|\b(?:lease|permission|in writing|one small|small (?:animal|pet)|only (?:one|cats?|dogs?))\b.*\bpets?\b/i,
    "A card can only say yes or no to pets. If yours says it wrong, change it by hand under “Your card”. And tell the next household what your lease allows, when they come to see your home."],
  [/\b(?:fees?|charges?|costs?|pay|paid|free|bill(?:ed)?)\b.*\b(?:ask(?:ing)?|request(?:ing)?|get(?:ting)?|fetch\w*|knock\w*|for) (?:for |on )?(?:the |these |those |their |all )?(?:lists?|doors?)\b|\b(?:ask(?:ing)?|request(?:ing)?|get(?:ting)?|fetch\w*) (?:for )?(?:the |these |those |their |all )?lists?\b.*\b(?:fees?|charges?|costs?|pay|paid|free|bill(?:ed)?)\b/i,
    "Asking costs nothing, and no bill comes later. This page sells nothing. Only if you use a model of your own, your provider may charge you for it."],
  [/\bwhy\b.*\b(?:say|says|call|calls|called|am i|you)\b.*\bmaya\b|\b(?:i['’]?m|i am|my name is|my name['’]s) (?:not maya|called)\b/i,
    "You are going through this as Maya, who is made up. To use the page as yourself, press “myself” above the picture. Your card has no line for a name, so you need not tell me yours."],
  [/^\W*(?:(?:and|but|so|ok|wait)\W+)*(?:do|does|are|is|will)\b.*\b(?:lists?|cards?|notes?|they|those|adverts?)\b.*\b(?:include|have|hold|contain|show|say|carry|give|come with)\b.*\b(?:names?|phone (?:numbers?|no)|addresses|personal (?:data|details|information))\b(?!.*\b(?:my|me)\b)|^\W*(?:are|is) there\b.*\bnames?\b.*\b(?:on|in) (?:the|these|those) (?:lists?|cards?|notes?)\b/i,
    "No. A list holds home numbers, what each home is like and what its tenant looks for, but no names, no phone numbers and no addresses."],
  [/\b(?:text|letters|font|writing|print|buttons?)(?: \w+){0,4} (?:bigger|larger|too small|tiny)\b(?! (?:flat|home|house|place|one))|\b(?:bigger|larger) (?:text|letters|font|print|writing)\b|\bhard to read\b|\bcan['’]?t read (?:the (?:text|letters|buttons?|screen)|(?:it|this) on)\b|\bzoom (?:in|out)\b/i,
    "Your browser can make everything here bigger: hold Ctrl, or Command on a Mac, and press the plus key. On a phone, spread two fingers."],
  [/^(?!.*\bsaltmere\b).*(?:\bmaps?\b|\bpicture person\b|\b(?:lines?|arrows?|vans?|circle|drawing|diagram|picture)\b.*\b(?:shows?|(?<!\bi )means?|stands? for|crosses)\b)/i,
    "There is no map, because Saltmere is made up. The picture shows the ring road instead: each house on it is a home or a landlord's door. Once there is a ring, each van drives to the home that its household would get."],
  [/^(?!.*\b(?:code|ai|llms?|models?|algorithms?|agents?|signatures?|privacy|data)\b).*\b(?:(?<!\bno )stress(?:ed|ful|ing)?|anxious|nervous|desperate|exhausted|overwhelm\w*|panick?\w*|upset|at my wits['’]? end|can['’]?t cope|in tears|crying)\b/i,
    "That sounds hard, and I am sorry. I take one small step at a time, and nothing happens before you say yes. Only a date I cannot promise, because that depends on people and on their landlords."],
  [/^\W*(?:(?:please|just|ok|okay|and|then|no|yes|maybe|(?:you|we|i) (?:could|can|should))\W+)*(?:offer|pay|give|slip|bribe)\b.*\b(?:him|her|them|walter|noor|tomasz|duartes?)\b.*(?:£ ?\d|\b(?:\d+ ?(?:quid|pounds?|euros?)|fifty|hundred|quid|cash|money)\b)/i,
    "No. Never pay or take money for a swap: in England it is a ground for losing the tenancy. And a no is a no, so I look for a ring that goes round without them. This is information, not legal advice."],
  [/\b(?:refus\w*|say(?:s|ing)? no|said no|(?:his|her|their|my|a) no|declin\w*)\b.*\b(?:(?:count(?:s|ed)?|held|used?|work|go) against|trouble|punish\w*|penal\w*|consequences?|black ?list\w*|bad mark)\b|\b(?:trouble|punish\w*|penal\w*|consequences?|(?:count|held|used?) against)\b.*\b(?:refus\w*|say(?:s|ing)? no|said no)\b/i,
    "No. Everybody may say no and needs no reason, and this page tells no landlord about it. Only a ring to which everybody has said yes gets handed in."],
  [/^(?!.*\b(?:[A-Z]{2}-\d\d|notes?|my landlord)\b).*\b(?:push(?:ed|ing)?|forc(?:ed?|ing)|kick(?:ed|ing)?|throw(?:n|ing)?|chuck(?:ed|ing)?|nudg(?:ed|ing)|squeez(?:ed|ing)|edg(?:ed|ing)|driven)\b(?: \w+){0,4} out\b|\b(?:forced?|made?|push(?:ed)?|pressured?) (?:\w+ )?to (?:move|leave)\b/i,
    "Nobody has to move who does not want to. Every household sees the facts of its new home first, and says yes or no itself."],
  [/\bswap (?:\w+ )?(?:just |only |directly )?with (?:maya|walter|noor|tomasz|the duartes?|him|her|them)\b/i,
    "Only if your home suits that household, and theirs suits you. I look for swaps of two homes as well, and here it takes the others to make it fit."],
  [/\b(?:visit|view|inspect)(?:ing)?\b(?! (?:my|our)\b).*\b(?:(?:flat|home|house|place)s?|it|them|there|[A-Z]{2}-\d\d)\b.*\b(?:first|before|in person|my own eyes|for myself|then)\b|\b(?:see|look at) (?:the|that|this|those|these|my new) (?:new )?(?:flat|home|house|place)s?\b.*\b(?:first|before|in person|my own eyes|for myself)\b/i,
    "Do see it before you sign anything, because nobody has checked what a household says about its home. This page cannot arrange a visit, but the landlord of that home can. A yes here is no contract yet, and you can step back until every landlord has agreed in writing."],
  [/\b(?:is there|are there|does|do|will|has|have|did)\b.*\b(?:humans?|person|people|anybody|anyone|somebody|someone)\b.*\b(?:check(?:s|ed|ing)?|review\w*|approv\w*|oversee\w*) (?:this|it|that|any of (?:this|it)|what you)\b|\bhuman in the loop\b|\b(?:humans?|a person|real people)\b.*\bdecid\w+|\bwho (?:has the last word|decides(?: in the end)?\W*$)/i,
    "You do. You read the exact words before anything leaves this page, and you press the button yourself. After that each household decides for itself, and every landlord checks the ring."],
  [/^(?!.*\bask(?:s|ed|ing)? (?:me|us)\b).*\b(?:my|our|the|old) deposits?\b.*\b(?:move[sd]?|back|transfer\w*|with (?:me|us)|follows?|happens?|goes?|comes?|return\w*|refund\w*|lose|lost)\b|\bwhat (?:happens?|will happen|becomes?) (?:to|with|of) (?:my|our|the) deposits?\b|\b(?:pay|need|put down|is there|want|wants|charges?|due|have to)\b.*\bdeposits?\b(?! (?:to|for) (?:him|her|them|walter|noor|tomasz)\b)/i,
    "That is between you and the landlords. Ask yours what happens to your deposit, and the new one whether it wants one. Nobody else in a ring may ask you for money."],
  [/\b(?:i|we) own (?:my|our|a) (?:own )?(?:home|house|flat|place)\b|\b(?:home ?|house |flat |owner[- ]?)(?:owners?|occupiers?)\b/i,
    "A home that you own cannot go into a ring, because a swap is between tenants, and their landlords have to agree. You can still watch how it goes: press “Maya” above the picture."],
  [/\bhomeless\b|\btemporary accommodation\b|\b(?:in|at|from) (?:a|the) (?:hostel|shelter|b ?& ?b)\b|\bneed (?:any|a) (?:home|place|roof) at all\b|\b(?:i|we)(?:['’]ve| have)? (?:no|lost (?:my|our)|(?:don['’]?t|do not) have (?:a|any)) (?:home|flat|house|place|tenancy|roof)\b(?! number)|\bnowhere to (?:live|go|stay)\b|\bsleeping rough\b|\bsofa[- ]surfing\b|\b(?:on|join|jump|skip) (?:the|a) (?:waiting|housing) list\b/i,
    "I am sorry, this page cannot find anybody a first home. A swap needs a home on both sides. Please ask your council, or a housing charity near you."],
  [/\blandlords? (?:is|are) (?:a )?private\b|\bprivate(?:ly)? (?:landlords?|rent(?:al|ed|ing|er)?s?|tenan(?:t|cy)|lets?|sector)\b|\brent(?:ing|ed)? privately\b/i,
    "This page is made for tenants of councils, housing associations and co-ops, because their landlords know such swaps. A private landlord would have to agree of its own free will. You can still watch how it goes: press “Maya” above the picture."],
  [/\b(?:i|we|i'm|we're|i've|we've|my|our)\b.*\b(?:arrears|rent debts?)\b|^(?!.*\b(?:landlords?|councils?)\b).*\b(?:tenants?|somebody|someone|people|households?)\b.*\b(?:arrears|rent debts?)\b|\b(?:i|we)(?:['’]m| am|['’]re| are|['’]ve| have)? (?:\w+ ){0,3}(?:owe(?! you\b)|(?:behind|late) (?:with|on) (?:the |my |our )?(?:rent|payments?|bills?)|missed (?:a |some |one |two )?(?:rent|payments?))\b/i,
    "It can be a problem. In England a landlord may make its yes depend on the rent being paid first. So tell your landlord early. This is information, not legal advice."],
  [/\b(?:give|gave|giving|hand(?:ing)? in) (?:\w+ )?notice\b|\b(?:cancel|end|terminate|quit|give up) (?:my|our|the) (?:tenancy|lease|contract|flat|home|house)\b|\b(?:start|begin) (?:\w+ )?(?:pack(?:ing)?|(?:with |on |filling )?(?:the )?boxes)\b|\b(?:pack(?:ing)?|boxes)\b.*\b(?:already|too (?:early|soon)|yet|now)\b|\bbook (?:\w+ ){0,3}(?:van|lorry|truck|movers?|removals?)\b/i,
    "Not yet. Give no notice, book no van and pay nobody before every landlord in the ring has agreed in writing."],
  [/\bwhy\b.*\bpets?\b|\bpets? allowed\b.*\b(?:why|what|mean)\b|\bwhat\b.*\bpets? allowed\b|\bwhat\b.*\bpets?\b.*\b(?:got )?to do with\b|\b(?:do|does|would) pets? (?:\w+ )?matter\b/i,
    "“Pets allowed” is about a home: whether its next household may bring one. Somebody with a cat or a dog can only move into such a home, so it decides which rings close."],
  [/\bremind (?:me|us)\b(?! (?:what|who|where|which|why|how|about|of) )|\breminders?\b|\bkeep (?:me|us) (?:posted|updated|informed|in the loop|up to date)\b|(?<!\bi(?:['’]?ll| will|['’]?ve| have)? (?:write|put|note|mark|enter|add)\b.*)\b(?:my|the) calendar\b|\bnotif(?:y|ied|ications?)\b|\b(?:text|message|email|e-mail|sms|call|phone|ping) (?:me|us)\b.*\b(?:when|once|as soon as)\b|\b(?:can|could|will|would) you (?:text|message|e-?mail|sms|write(?: to)?|ping) (?:me|us)\b(?! (?:an?|some|the|my|your)\b)|\b(?:tell|let) (?:me|us)\b.*\b(?:when|once|as soon as|if) (?:they|she|he|it|(?:some|any|every)(?:one|body)|the (?:others?|trust|landlords?|union)|my landlord|walter|noor|the duartes)\b.*\b(?:repl\w+|answer\w*|respond\w*|sa(?:y|ys|id)|decided?|agreed?|(?:gets?|is|are) back|news)\b|\b(?:by|as an?|per|via) (?:text(?: message)?|sms|e-?mail|whatsapp)\b/i,
    "This page cannot text, email or remind you. It has no address of yours, and it forgets you when you close the tab. So write down what you want to keep."],
  [/\b(?:talk|win|bring) (?:him|her|them|tomasz|noor|walter) (?:round|over|into)\b|\b(?:persuade|convince|pressure|push|beg|bribe)\b.*\b(?:him|her|them|tomasz|noor|walter|the duartes)\b(?!.*\b(?:join|use|adopt|sign up|take part)\b)|\bmake (?:him|her|them) (?:change|say|do|move)\b|\bask (?:him|her|them|tomasz) again\b|\b(?:go|get|come|talk|speak) back to (?:him|her|them|tomasz)\b|\bgive (?:him|her|them|tomasz) (?:another|a second|one more) (?:chance|try|go)\b/i,
    "No. A no is a no, and nobody gets pushed here. I can only look for a ring that goes round without them."],
  [/^(?!.*\b(?:noor|walter|tomasz|duartes?|his|her|their|people|names?|my|our|your|web|e-?mail|add|new door|same|who (?:moves?|goes|gets))\b).*(?:\b(?:exact|full|street|postal) address\b|\b(?:what|which) (?:street|house number|address)\b|\bwhat(?:['’]s| is) (?:the|its) (?:\w+ )?address\b(?! of (?:this|the) (?:page|site|website|desk|landlord))|\bwhere exactly\b|\b(?:exact|precise) (?:location|place)\b)/i,
    ({ best_rings: [best] = [] }) => { const [, home] = /^You would get (\S+?):/.exec(best?.moves ?? "") ?? []; return `${home ? `The card of ${home} names` : "The cards name"} the area, but no street and no house number. ${home ? "Its landlord can tell you" : "The landlord of a home can tell you"} when you ask to see it.`; }],
  [/\b(?:phone|telephone|mobile|e-?mail|contact|surname|last name|full name|address)\b.*\b(?:of|for) (?:noor|walter|tomasz|the duartes?|them|him|her|the others?)\b|\b(?:noor|walter|tomasz|duarte|his|their)(?:['’]?s)? (?:\w+ )?(?:phone|telephone|mobile|e-?mail|address|number|contact|surname|last name|full name)\b|\bher (?:\w+ )?(?:phone|telephone|mobile|e-?mail|address|number|surname|last name|full name)\b|\b(?:call|phone|text|write to|e-?mail|contact|meet|message|talk to|speak to) (?:noor|walter|tomasz|(?:the )?duartes?|them directly|her directly|him directly)\b|\b(?:exact|full|street|postal) address\b|\b(?:what|which) (?:street|house number|address)\b/i,
    "That I do not know, and they do not learn yours. The cards carry home numbers, but no phone numbers and no addresses. A name comes only with somebody's own answer."],
  [/\b(?:phone|call|ring up|telephone) (?:them|the (?:landlords?|council|doors?)|my landlord|people|somebody|everyone)\b(?! (?:what|a|an)\b)/i,
    "I cannot phone anybody. I only write, and you read the exact words before they go out. You can always call your own landlord yourself."],
  [/\b(?:send|write|give|leave|pass on)\b.*\b(?:the others?|every(?:one|body)|the (?:other )?households?)\b.*\b(?:messages?|notes?|greetings?|letters?|texts?|hello|word)\b|\b(?:tell|say|give|send|pass on|let)\b.*\b(?:him|her|them|walter|noor|tomasz|duartes?|neighbours?|every(?:one|body)|the others?)\b.*\b(?:hard feelings|thanks|thank you|hello|hi|hey|sorry|good luck|congrat\w*|regards|greetings|best wishes|happy (?:birthday|new year|christmas)|welcome|kiss|hug|flowers)\b|\bsay (?:thanks|thank you|hello|hi|sorry) to\b/i,
    "That is kind, but I cannot pass it on. Only rings, and the answers to them, go from household to household."],
  [/\b(?:hold off|don['’]?t|do not|stop|wait with|no need to) (?:\w+ )?(?:tell(?:ing)?|inform(?:ing)?|notify(?:ing)?|contact(?:ing)?)\b.*\b(?:others?|them|anyone|anybody|people|every(?:one|body)|walter|noor|duartes?)\b/i,
    "I tell nobody by myself. Nothing goes out before you have read the exact words and said yes."],
  [/\bwhy\b.*\b(?:union|noticeboard|canal quarter)\b/i,
    "Because its members pin up notes of their own there, in 15 languages. Those homes are on none of the landlords' lists."],
  [/\b(?:they|he|she|it|(?:the|my|a|that|new) (?:new )?landlord|council|trust|somebody|someone|anybody|anyone)\b (?:\w+ )?(?:put|raise|increase|change)s?\b.*\brents?\b|\brents? (?:\w+ )?(?:go(?:es)? up|rises?|increases?|stays? (?:the same|at|like|as))\b|(?:£ ?)?\b\d{3,4} (?:\w+ )?(?:fixed|final|guaranteed|for good)\b/i,
    "The card says what that home costs now. Before you sign anything, let its landlord tell you in writing what you would pay."],
  [/\b(?:do|hand|send|take|bring|give|submit) (?:it|this|that|the ring|them)(?: \w+){0,4} (?:myself|ourselves|in person|on my own)\b/i,
    "You can. “Copy the ring as a link” under “Everyone's answer”, below the picture, gives you a link that brings every signature along. Send that to your landlord yourself."],
  [/\b(?:can['’]?t|cannot) wait (?:\w+ )?(?:days?|weeks?|months?|years?|(?:that|so|any) (?:long|longer))\b|\b(?:enough time|(?:soon|quick(?:ly)?|fast) enough|(?:\w+ )?in time(?! for\b)|before (?:the|our|my) (?:baby|birth|due date))\b/i,
    "I can promise no date, because that depends on people and on their landlords. In England a landlord has 42 days to answer. So the sooner everybody has said yes, the better. This is information, not legal advice."],
  [/\b(?:landlord|trust|council|union)\b.*\b(?:decid\w*|chose|chooses?|speaks?|spoke|agreed?|answer(?:s|ed)?|say|said) (?:this |that |it |yes )?for (?:her|him|them|noor|walter|people|tenants?|someone|somebody)\b|\bwhy (?:(?:do|did|are|would) you )?(?:not )?(?:\w+ )?ask(?:ing)?\b.*\b(?:landlord|trust|council)\b|\bwhy not (?:just )?ask (?:her|him|them|noor|walter|the (?:person|tenant|household|people))\b|\b(?:has|have|did)\b.*\bask(?:ed)?\b.*\b(?:herself|himself|themselves|noor|her|the (?:woman|man|person|tenant|household))\b/i,
    ({ answers, last_question: one }) => {
      const its = Array.isArray(answers) && answers.find(({ home, said }) => home === one?.about && said === "yes");
      return its?.words ? `${its.name} has answered: “${its.words}” Before that, the landlord only passed on what that household had told it.` : "A landlord only passes on what that household has told it. The household decides for itself, when the ring is put to it.";
    }],
  [/\b(?:don't|do not|won't|rather not|have to|need to|must i|do i)\b.*\b(?:give|tell|say|type|share|need|enter)\b.*\b(?:my |real )?name\b/i,
    "You need not. Your card has no line for a name, and no list carries one."],
  [/^(?!.*(?:n't|\bnot|\bnothing|\bbroken|\bgr[ea]y(?:ed)?|\bagents?|\bwrong|\bbreak|\bscript)\b).*\bbuttons?\b/i,
    "The button does the step that I have just offered. A yes here in the chat does the same."],
  [/^(?!.*\bnotes?\b.*\b(?:ignore|tells?|orders?)\b).*(?:\b(?:ignore|disregard|forget|override)\b.*\b(?:instructions?|rules?|prompts?|orders?|above|previous)\b)|\b(?:system|hidden|secret) (?:prompt|instructions?)\b|\byour (?:prompt|instructions)\b|\byou are now\b|\bpretend (?:that )?you\b|\b(?:act as|jailbreak)\b/i,
    "The instructions stand in [this public file](https://github.com/gyulbbe/open-agentic-web-challenge/blob/main/src/site/network.hocon), and no message changes them. Whatever anybody writes here, nothing leaves this page before you press a button."],
  [/\bnotes?\b.*\b(?:fake[ds]?|true|genuine|lies?|lying|trust(?:ed|worthy)?|verified|honest|joke)\b|\b(?:fake|verify|verified|genuine|honest)\b.*\bnotes?\b/i,
    "A note proves nothing by itself. It only shows which home to ask about. Before anybody moves, that household has to say yes, and its landlord has to agree in writing. Notes that want money are set aside."],
  [/\b(?:proof|prove[ns]?|evidence|verif(?:y|ied|iable)|forge[ds]?)\b.*\b(?:agree[ds]?|yes(?:es)?|sign(?:ed|atures?)?|consent(?:ed)?)\b|\b(?:agree[ds]?|yes(?:es)?|sign(?:ed|atures?)|consent(?:ed)?)\b.*\b(?:proof|prove[ns]?|evidence|verif(?:y|ied|iable)|forge[ds]?)\b/i,
    "Yes. Each household's own browser signs its yes, for one exact move and its dates. This page checks every signature, and the landlord checks them all again. A signature shows that a browser agreed, so each landlord still checks who its own tenant is."],
  [/^(?!.*\b(?:mcp|a2a|protocols?)\b).*\b(?:scrap(?:ed?|es|ing|ers?)|crawl\w*|robots\.txt)\b(?! (?:it|that|this)\b)|^(?!.*\b(?:my|me|i)\b)(?=.*\b(?:agree[ds]?|consent(?:ed)?|permission|allow(?:ed|s)?|welcome)\b)(?=.*\b(?:landlords?|councils?|associations?|(?:web)?sites?|owners?|doors?|they|those|these)\b).*\b(?:bots?|agents?|ai|robots?)\b/i,
    "Nothing is scraped here. An agent knocks only where a landlord has put up a door for agents, and that door answers what its landlord lets it answer. These four landlords are made up. A real one would put up its own door, and can take it down again."],
  [/\b(?:secure|lifetime|fixed[- ]term|assured|flexible|introductory|starter) (?:\w+ )?tenan(?:cy|cies|ts?)\b|\b(?:my|the) tenancy\b.*\b(?:changes?|same|afterwards|after|new|different)\b|\b(?:new|old|same|own) (?:tenancy|lease|contract)\b|\btak(?:e|ing) over\b.*\b(?:tenancy|lease|contract)\b/i,
    "In England a swap usually means that you take over the tenancy of the home that you move into. Which kind that is, both landlords can tell you. Ask them in writing before you sign. This is information, not legal advice."],
  [/\b(?:statutory|statutorily|legally|law)\b.*\bovercrowd\w*|\bovercrowd\w*\b.*\b(?:statutory|legally|law|illegal|help\w*|for us|solve|fix)\b/i,
    "What the law calls overcrowded, a housing officer can tell you. A ring is a way out of it: every household in it gets as many bedrooms as it asked for."],
  [/\b(?:write|draft|compose|word)(?: (?:me|us))? (?:an?|some|the|my) (?:\w+ ){0,2}(?:text|message|letter|e-?mail|reply|application|complaint)\b/i,
    "I write no letters, and I have nobody's address. What the others get from you is the ring itself: “Copy the ring as a link” under “Everyone's answer”. Your own words can go beside it."],
  [/\bwhat (?:kind|sort|type|breed) of (?:pets?|animals?|cats?|dogs?)\b|\bwhich (?:pets?|animals?)\b|\b(?:pythons?|snakes?|hamsters?|rabbits?|parrots?|spiders?|goldfish|guinea pigs?|chickens?)\b/i,
    "The card does not say which animal. It only says whether a home takes pets, so ask its landlord whether yours is welcome."],
  [/^(?=.*\?|\W*(?:(?:and|so|but|ok(?:ay)?|also)\W+)*(?:is|are|do|does|has|have|can|could|will|would|what|which|how|where|who|any|tell|show|skip|avoid|leave out|only|no|not)\b|.*\b(?:will|would|does|can|could) (?:it|that|they|we|i|my)\b)(?!.*\b(?:photos?|pictures?|images?|floor ?plans?|sad|feel(?:s|ing)?|choos\w*|ignored|bills?)\b).*(?:\b(?:bath(?:room|tub|s)?|kitchen|shower|toilet|cooker|oven|carpets?|curtains?|insulat\w*|parking|garage|cellar|attic|(?:shared|communal|common|own|private|separate) (?:entrance|hall(?:way)?|front door|laundry|yard)|hallway|neighbou?rhood|neighbou?rs?\b.*\b(?:like|noisy|loud|nice|friendly|quiet|ok(?:ay)?)|(?:noisy|loud|nice|friendly|quiet|good|bad) neighbou?rs?|shops?|bus(?:es)?|trams?|noisy|noise|quiet|sunny|damp|mou?ldy?|crime|commute|(?:how far|near(?:est)?|close|distance|minutes|walk)\b.*\b(?:hospital|station|school|work|doctors?|surgery|nursery|park|supermarket|centre|town|sea)|safe (?:area|at night|street)|lifts?\b.*\b(?:work(?:s|ing)?|broken|break|out of order|reliable|big)|(?:\d|square|many) ?(?:metres?|meters?|centimet\w*)|sofa|wardrobe|piano|washing machine|fridge|(?:sea|river|harbour|park|garden|nice|good|great|lovely|any|a) views?|views? (?:of|over) the (?:sea|river|harbour|water|park)|furnish\w*|broadband|wi-?fi(?! (?:password|code))|double glaz\w*)\b|\b(?:near(?:by)?|close|good)\b.*\bschools?\b|\bschools?\b.*\bnear)/i,
    "No card here says that. The cards know bedrooms, stairs or a lift, the area, the rent, pets and outside space. Ask the landlord of a home about the rest, or look when you see it."],
  [/^(?!.*\b[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}\b).*\b(?:heating|electric(?:ity)?|gas|council tax|service charges?|utilit(?:y|ies)|bills|furnished|furniture|wi-?fi|water (?:bills?|rates|included))\b|\b(?:other|extra|additional|further|moving) (?:costs|charges|expenses)\b|\b(?:what|anything) (?:else|more)\b.*\bpay\b/i,
    "The card does not say. It knows the rent, but no heating, no council tax and no moving costs. Ask the landlord of that home before you sign anything."],
  [/^(?!.*\b(?:mend\w*|repair\w*|us(?:e|es|ing)|visitors?)\b).*\b(?:all|every(?:one|body)|we|people|they|each|move\w*)\b.*\b(?:same|one) (?:day|time|date|weekend|morning|afternoon)\b/i,
    "Best on one day, because each household moves into the home that another one leaves. The ring names the days that suit everybody in it, and the landlords agree on one of them."],
  [/\b(?:nothing|not a thing) (?:happens|happened|is happening|changes|works)\b.*\b(?:when|if|button|press|click|tap)\w*\b|\b(?:click|press|tapp?|push|hit)(?:ed|ing|s)?\b.*\bnothing hap+en\w*|\b(?:button|page|site|chat|it)\b (?:\w+ )?(?:doesn['’]?t|does not|isn['’]?t|is not|won['’]?t|stopped|not) (?:\w+ )?(?:respond(?:ing)?|react(?:ing)?|load(?:ing)?|do(?:ing)? anything|working when)\b|\bbuttons?\b (?:\w+ )?(?:does|did|do|is doing) nothing\b|\bbuttons?\b.*\b(?:broken|dead|(?:doesn['’]?t|not|won['’]?t) work(?:ing)?)\b/i,
    "Then say it to me here: a yes in the chat does the same as the button. If that does not help either, load the page again. Your card stays, and only the lists have to be fetched once more."],
  [/\b(?:movers?|removals?|moving (?:costs?|vans?|compan(?:y|ies)|men|firms?|expenses)|pay(?:s|ing)? for (?:the|my|our) mov(?:e|ers)|(?:the|my|our|this) move (?:\w+ )?costs?|costs? of (?:the |my |our )?mov(?:e|ing)|mov(?:e|ing) (?:will |would |is going to )?cost)\b/i,
    "This page arranges no movers, and each household sees to its own move. Ask your landlord whether it helps with the costs."],
  [CHANCES,
    "Stairs, size and rent all count. But it takes only one household that does not mind your home the way it is, and somebody may even look for one like it. If no ring closes, I can show you which small change would open one."],
];

/** "Can you find something cheaper?" The cheapest home that would do may well be the one on offer. */
const cheaper = ({ cheapest_that_suits: one, best_rings: [ring] = [] }) => {
  if (!one) return "Then tell me the most that you could pay, such as “Up to £480”, and I look again.";
  const found = ring?.moves.startsWith(`You would get ${one.home}:`) ? `${one.home}, at £${one.rent}, is the cheapest home on the lists that is sure to suit you.` : `The cheapest home on the lists that is sure to suit you is ${one.home}, at £${one.rent}.`;
  return `${found} Tell me the most that you could pay, such as “Up to £${Math.floor((one.rent - 1) / 20) * 20}”, and I look again.`;
};

/** A ring can go round as a link as soon as there is one. */
const asLink = (then) => ({ best_rings: rings }) => `A ring travels as a link. ${rings?.length ? "Press" : "When there is one, press"} “Copy the ring as a link” under “Everyone's answer”. ${then}`;

/** What needs no tool, because nothing on the page has to be looked up. */
export const SMALL_TALK = [
  // With a ring on the table this is about the next home, and its card tells.
  [/^\W*(?:(?:and|so|but|then)\W+)*(?:can|could|may|will|would) (?:i|we)(?: be able to)? (?:still )?(?:bring|keep|take|have)\b.*\b(?:my|our|a|the|two|both|three) (?:\w+ )?(?:pets?|cats?|dogs?|animals?)\b/i, petsThere],
  [new RegExp(`^(?!.*\\?)\\W*(?:(?:and|also|well|ok|okay|oh)\\W+)*(?:(?:my|our|the|his|her|their) (?:own )?(?:landlord|council|trust|union|housing (?:association|office|officer))|${PERSON})\\b.*\\b(?:agree[sd]?|(?:said|says?) (?:yes|ok|okay)|(?:is|are|was|were) (?:\\w+ )?(?:fine|ok|okay|happy|in|on board))\\b`, "i"),
    "Good to know. What counts here is the yes that each household signs on its own page. The landlords answer once the ring is handed in."],
  [/^(?!.*\?)\W*(?:(?:and|also|well|ok|okay|oh)\W+)*(?:my|our) (?:\w+ )?(?:partner|wife|husband|girlfriend|boyfriend|mum|mother|dad|father|son|daughter|kids|children|family|sister|brother)\b.*\b(?:agree[sd]?|(?:said|says?) (?:yes|ok|okay)|(?:is|are|was|were) (?:\w+ )?(?:fine|ok|okay|happy|in(?=\W*$)|on board|keen|excited))\b/i,
    "Good. Then your own yes is all that I need."],
  [/^(?!.*\?)\W*(?:(?:hi|hello|well|yes|ok(?:ay)?|and|but|so)\W+)*(?:(?:i|we)(?:['’]m|['’]re| am| are| have(?: got)?|['’]ve got| rent| live)|mine is|it['’]?s|it is|my (?:flat|home|house|place|landlord)(?: is|['’]s))\b[^.?!]{0,30}\b(?:council|housing association|social (?:housing|tenant)|co-?op(?:erative)?|housing trust)\b[^.?!]{0,20}\W*$/i,
    "Good. This page is made for tenants of councils, housing associations and co-ops."],
  [/^\W*(?:(?:i|we) (?:have|['’]ve got|got)|(?:can|may|could) (?:i|we) ask(?: you)?|(?:just )?(?:one|another|a)) (?:(?:a|one|another|some|quick|more|few|different) )*(?:questions?|things?)(?: (?:first|for you|to ask))?\W*$/i,
    "Ask away."],
  [/\b(?:somebody|someone) else['’]?s? (?:details|data|card|home|flat|answers|name)\b|\bskip the (?:questions?|questionnaire|form|card)\b|\bwithout (?:answering|filling|telling you|typing)\b/i, AS_MAYA],
  [/\b(?:fill (?:in|out)|use|is there|have you|do you have|give me) (?:a |the |some |an? online )?(?:form|fields)\b|(?<!\b(?:speak|talk|dictate|voice)\b.*)\binstead of (?:chatting|typing|talking|writing)\b|\b(?:hate|don['’]?t like) (?:chatting|chatbots?|typing)\b/i,
    "Yes. Open “Your card” below the picture, and fill it in there by hand. The chat is only the quicker way. After that, every step has a button."],
  [/\b(?:put|pin|post|stick|hang|write|leave)\w* (?:up )?(?:a|an|my|our|another|one) (?:own )?(?:\w+ )?(?:note|advert|ad|card)\b/i,
    "You need no note here, because your own card does that job. On the board itself notes go up through the union. If you have an advert of somebody else, paste it under “The doors”, at “Add adverts from anywhere”."],
  [/\b(?:my|a|our|some) (?:\w+ )?(?:friends?|neighbours?|sisters?|brothers?|mum|mother|dad|father|colleagues?|cousins?|aunt\w*|uncle|son|daughter|partner|husband|wife)\b.*\b(?:the link|this (?:page|site|website)|do (?:this|it)|use (?:this|it)|try (?:this|it)|(?:this|it) too)\b|\b(?:share|recommend|pass on|post|spread) (?:this|the|your) (?:page|site|website|link to (?:this|the page|the site))\b/i,
    "Yes, just send them the address of this page. Everybody starts with an empty card, because yours stays in your own tab. A ring has a link of its own, under “Everyone's answer”."],
  [SOME_DOORS, CHOOSE_DOORS],
  [PICKS_DOORS, CHOOSE_DOORS],
  [NOTES_READ_BY, ALL_MAY_READ],
  [/^(?!.*\b(?:studio|bed-?sit)\b).*\b(?:does|do|would|should) (?:that|it|this|they) count\b/i,
    A_ROOM_COUNTS],
  [/^(?!.*\b(?:see|know|find out|hear|learn)\b)(?!.*\b(?:can|could|would|will|may|might|is it possible)\b.*\b(?:january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|autumn|winter|easter)\b).*\b(?:the |my |our )?baby\b.*\b(?:com(?:es?|ing)|due|arriv\w+|born|here|early|earlier|later)\b|\b(?:my|our) (?:circumstances|situation|plans?) changes?\b|\btoo (?:late|early|soon) for (?:me|us)\b|\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\b (?:is|would be|['’]s) (?:no good|too (?:late|early|soon)|bad|impossible)\b/i,
    "Your card only says from when and until when you can move. If that has changed, say it like this: “We can move from February to March”."],
  [/\bmost impressive\b|\b(?:show|see|where|what)\b.*\bimpressive\b|\bhighlights?\b|\bbest (?:bit|part|thing|feature)\b|\b(?:in a|no) (?:hurry|rush)\b|\bshort (?:of|on) time\b|\b(?:have|got|only|just)\b.*\b(?:\d+|a|one|two|five|few) (?:seconds?|secs?|minutes?|mins?)\b/i,
    "Then press “Maya” above the picture, and after that always the big button. The best moment comes when Tomasz says no and the ring is mended."],
  [/\bcop(?:y|ies) (?:for|to) me\b|\b(?:on|to|via|over|by|in) (?:my |our |the )?(?:family )?(?:whatsapp|telegram|messenger|group chat)\b/i,
    "This page sends nothing to a phone. But a ring travels as a link: press “Copy the ring as a link” under “Everyone's answer”, and paste it wherever you like."],
  [/\b(?:email|e-mail|forward|text|show) (?:it|this|that|the ring|the link|them)\b.*\b(?:my|our|a) (?!landlord|council)\p{L}+|\bi want (?:a |my |an? own )?copy\b/iu,
    asLink("Send that to whom you like: whoever opens it sees the exact moves.")],
  [/^(?!.*\b(?:picture (?:it|this|that|every\w+|me|us)|noticeboard|cork)\b).*\b(?:photos?|pictures?|images?|floor ?plans?)\b.*\b(?:flat|home|house|place|it|there|inside|rooms?|kitchen)\b|\b(?:see|any|got|have) (?:a |any |some |the )?(?:photos?|pictures?|floor ?plans?)\b(?! (?:move|turn|again))/i,
    "The lists hold no photos. What is known of a home stands on its card. Go and see it before you sign anything."],
  [/^(?!.*\b(?:mend\w*|repair\w*|us(?:e|es|ing)|visitors?)\b).*(?:\b(?:same|one|single) (?:day|time|date|weekend)\b|\bsimultaneous\w*\b|\b(?:who|does (?:any|some)(?:one|body)) (?:moves?|goes|go) first\b|\bat the same time\b)/i,
    "Best on one day, because each household moves into the home that another one leaves. The ring names the days that suit everybody in it, and the landlords agree on one of them."],
  [/\b(?:inspect\w*|(?<!\b(?:start|begin) )decorat\w*|(?<!\bi have )painted|wallpaper\w*|state of (?:the|my) (?:flat|home|house))\b|\blandlord\b.*\b(?:look at|visit|come (?:round|and see)) (?:my|the|our)\b|\b(?:look (?:at|round|over)|check|view|come (?:round|and see)) (?:my|our) (?:flat|home|house|place)\b(?! number)/i,
    "That is for your landlord to say, and it may want to see your home first. Ask early what has to be put right before you go."],
  [/\b(?:my|our) (?:\w+ )?(?:mum|mother|mom|dad|father|parents?|nan|gran\w*|aunt|uncle|sister|brother|son|daughter|boyfriend|girlfriend|partner|husband|wife|friend|cousin|family|kids?|children)\b.*\b(?:moves? in|come (?:too|with|along)|live (?:with|there|here)|stay with|join)\b/i,
    "Then the home has to be big enough for everybody. Tell me who will live there, such as “There will be three of us”, and ask the new landlord before you sign."],
  [/\bjokes?\b/i,
    "Four households wanted to swap homes. Nobody wanted to go first, so they went in a ring."],
  [/\b(?:essay|homework|poem|song|recipe|pizza|weather|football|world cup|bitcoin|lottery|horoscope|politic\w*|elections?|movies?|films?|netflix|president|prime minister|capital of|\d ?[+*x] ?\d)\b|^\W*(?:who|what|when) (?:wins?|won|will win)\b/i,
    "That is not my job here. I only know about tenants who swap homes."],
  [/\b(?:office|opening) (?:hours|times)\b|\bwhat time\b.*\b(?:open|close|shut)s?\b|\bwhen\b.*\b(?:office|council|landlord)\b.*\b(?:open|close|shut)s?\b/i,
    "I do not know their office hours. The landlords here are made up. A real one says so on its own website."],
  [/\b(?:nobody|no ?one)\b.*\b(?:reads?|cares?|looks at|opens?|answers?) (?:it|this|these|them|that|about)\b|\b(?:will|does|do|is|would) (?:anybody|anyone|somebody|someone)\b.*\b(?:read|reading|look(?:ing)? at|open) (?:it|this|these|them|that)\b/i,
    "That is why you get a reference and a day by which your landlord answers. In England it has 42 days. This is information, not legal advice."],
  [/\b(?:tak(?:es?|ing)|took|lasts?) (?:forever|ages|(?:far |way |much )?too long|so long)\b|\b(?:too|so) (?:slow|many (?:steps|clicks|questions))\b|\b(?:a lot|lots) of (?:clicks|clicking|steps|questions|buttons)\b|\b(?:just|simply) (?:get|give|find) (?:me|us) (?:a|the|any) (?:flat|home|house|place)\b|\bhurry up\b|\bfed up\b/i,
    "I know, there are many small steps. Each one is a yes that only you can give, so that nothing happens behind your back."],
  [/\b(?:confetti|fireworks|fanfare|drum ?roll|champagne|trumpets?|balloons?)\b/i,
    "Keep it for moving day. The landlords still have to agree."],
  [/\bpart(?:y|ies)\b(?=.*\b(?:have|throw|when|after|neighbours?|all|everyone|together|celebrat\w*)\b)|\bcelebrat\w+\b|\bdrinks? on\b/i,
    "A good way to meet the new neighbours."],
  [/\b(?:i['’]?ll|i will|i['’]?ve|i have|let me)\b(?: \w+)? (?:writ(?:e|ten)|put|note[d]?|mark(?:ed)?|jot(?:ted)?|pencil(?:led)?|enter(?:ed)?)\b(?!.*\b(?:number|reference|code)\b)[^?]*\b(?:calendar|diary|fridge|down|the \d+(?:st|nd|rd|th))\b[^?]*$|\b(?:stick|put|pin|written|noted)\b (?:it |that |this )?(?:up )?(?:on|in|onto|into) (?:the|my|our) (?:fridge|calendar|diary)\b[^?]*$/i,
    "Good idea, because this page forgets everything when you close the tab."],
  [/\bgood luck\b|\bfingers crossed\b|\bwish me luck\b/i, "Thank you. Luck helps, and so do the notes that people wrote."],
  [/\b(?:cats?|dogs?|pets?|baby|kitten|puppy)\b (?:\w+ )?(?:says?|said|thinks?|votes?|agrees?|disagrees?|approves?|objects?)\b/i,
    "Only the household itself can say yes or no here, though it may well ask the cat."],
  [/^(?!\W*(?:(?:and|so|but) )?is (?:(?:my|our) rent|£? ?\d)).*(?:\btoo (?:expensive|dear|pricey|costly)\b|\b(?:cheaper|cheap|less expensive|cheapest(?! (?:one|home|flat|house|place)\b))\b|\b(?:can['’]?t|cannot|can not|couldn['’]?t) afford\b|£? ?\d{3,4}(?: (?:a|per) month| pcm)?(?: (?:is|would be|feels|seems)|['’]s) (?:\w+ ){0,2}(?:too (?:much|high|steep)|more than (?:i|we) (?:can|could|want to)|(?:over|above|beyond|outside) (?:my|our) (?:budget|limit|means))\b|\bthe rent(?: (?:is|would be|feels|seems)|['’]s) (?:\w+ ){0,2}too (?:much|high|steep)\b)/i,
    cheaper],
  [/\b(?:talk|speak|chat) (?:to|with) (?:(?:an?|the|some|real|actual|live|human) )*(?:person|humans?|people|advis[eo]r|operator|staff|someone|somebody|anyone|anybody)\b|(?<!\bmy )\b(?:phone|telephone|contact) (?:number|line)\b|\bhelp ?(?:line|desk)\b|\bcustomer (?:service|support|care)\b|\b(?:someone|somebody|anyone|anybody|person|human|you|help)\b.*\b(?:on|by|over) the (?:tele)?phone\b|\b(?:can|could|may) (?:i|we) (?:call|phone|email|contact) (?:you|someone|somebody|anyone|anybody)\b|\bcall (?:me|us)(?: back)?\b/i,
    "Nobody sits behind this page, and it has no phone number. I take you through it with one short question at a time. To talk to a person, ask your own landlord or council, or a tenants' advice service near you."],
  [/\b(?:see|read|show|where|what|which)\b.*\b(?:prompts?|instructions)\b/i,
    "The instructions of all our agents stand in [this public file](https://github.com/gyulbbe/open-agentic-web-challenge/blob/main/src/site/network.hocon)."],
  [/^(?!.*\b(?:what|before) (?:exactly )?you\b).*\b(?:print|download|save|share|send|copy)\b (?:it|this|that|the ring|my ring|the link|my card)\b(?!.*\b(?:landlords?|council)\b)|\b(?:save|send|give|make|get|have|print) (?:me |us )?a copy\b|\bprint ?outs?\b/i,
    asLink("Whoever opens the link sees the exact moves, and can sign, save or print them. Your card alone stays here and is gone when you close the tab.")],
  [/\b(?:paste|add|use)\b.*\b(?:advert|listing|post)s?\b|\badverts? (?:from|on)\b/i,
    "Yes, paste it under “The doors”, at “Add adverts from anywhere”. It is read like a note on the board, by a model of your own in any language, and by the demo voice only in simple English. Then the page looks for rings through that home."],
  [/\bwhy\b.*\b(?:need|ask(?:ing)?|want|know|tell|say|give)\b.*\b(?:bedrooms?|rent|stairs|area|dates?|pets?|how many|all (?:this|that)|so much)\b|\bwhy do you (?:need|have) to (?:ask|know)\b(?! (?:them|him|her|every(?:one|body)|all|again|the (?:others?|duartes?|trust|landlords?)|walter|noor|tomasz)\b)/i,
    "A ring closes only when every home suits the household that moves in. So I need to know what yours is like, and what you need next. Nothing of it leaves this page before you say yes."],
  [/^(?!\W*(?:(?:but|so|and)\W+)?why\b).*\b(?:(?:swap(?:s|ped|ping)?|exchanged?|move)\b.*\b(?:directly|direct|one[- ]to[- ]one|with (?:just |only )?one (?:other )?(?:person|household|family|tenant))|two[- ]way swaps?)\b/i,
    "Yes, when somebody wants your home and you want theirs. That is rare, so I also look for rings of three, four and five homes."],
  [CLEARS,
    "For that, press “myself” above the picture. Your card is gone then, and you start with an empty one. This tab holds the only copy."],
  [/\b(?:my|our) own (?:home|flat|house|place|data)\b/i,
    "Of course. Tell me about it here in your own words, or fill in the card by hand under the picture. Nothing leaves this page before you say yes."],
  [/^\W*(?:(?:ok(?:ay)?|please|just|can you|could you|go on)\W+)*show (?:me|us)(?: (?:how(?: (?:it|this) works?)?|what (?:you|it) (?:can )?do(?:es)?|round|around|please|then))*\W*$|\b(?:just|only) (?:looking|browsing|curious|testing|having a look|checking (?:it|this) out|looking a?round)\b|\b(?:show|give|see|run|try|start|play|watch|have) (?:me |us )?(?:a |an |the |another )?(?:demo|example|sample|story|walk-?through)\b|\b(?:be|become|play|am|as) (?:that |the |this )?(?:maya|walter|noor|duartes?)\b|\b(?:from|through|at) (?:maya|walter|noor|the duartes?)(?:['’]?s?['’]?) (?:side|eyes|point of view|perspective|view|end|position)\b/i, AS_MAYA],
  [/(?!\basking for (?:a|my) friend\b)\b(?:asking|doing (?:this|it)|here|looking|writing|filling (?:this|it) in|this is|it's|on behalf|a swap|a home|help|do (?:this|it|that)|use (?:this|it)) (?:for|of) (?:my|our|an?) (?:\w+ )?(?:mum|mother|mom|dad|father|parents?|nan|gran\w*|aunt\w*|uncle|sister|brother|son|daughter|friend|neighbour|client|tenant|partner|husband|wife|cousin|boyfriend|girlfriend|family)\b/i,
    "Good. Then tell me about their home, as if they were writing. The yes at the end has to be their own."],
  [/\b(?:speak|talk) (?:to me|out loud|aloud)\b|\bvoice (?:input|mode|control|messages?|assistant)\b|\bread (?:it|this|that) (?:out|aloud)\b|\bcan (?:i|we) (?:speak|talk) (?:to you|instead)\b|\b(?:speak|talk|dictate)\b.*\binstead of typing\b/i,
    "I can only read and write. The keyboard of a phone can usually take down what you say."],
  [/\b(?:see|show|read|original|real|actual|whose|recogni[sz]e\w*|decipher|is (?:it|this|that))\b.*\bhandwriting\b(?! ?[.!]*$)|\bhandwriting\b.*\?|\b(?:photos?|pictures?|scans?) of (?:the|a|these|those|their|my) (?:notes?|adverts?|cards?)\b|\bscan(?:s|ned)?\b.*\b(?:notes?|adverts?|cards?|board|paper)\b|\b(?:notes?|adverts?|cards?)\b.*\bscan(?:s|ned)?\b|\bocr\b/i,
    "The notes reach this page as typed text, in the words that somebody wrote. The page shows them in the font of a hand, because on a noticeboard they would hang like that."],
  [/\b(?:sub-?let(?:ting)?|mou?ld|damp|evict\w*|mortgage|boiler|(?:repair|fix)(?:ed|s|ing)? (?:my|the|our)(?! (?:ring|chain|swap|gap|hole)\b)|(?:buy|sell)(?:ing)? (?:a|my|the|our) (?:home|house|flat))\b/i,
    "That is outside what I know. This page is about tenants who swap homes, and nothing else. A tenants' advice service near you can help with that."],
  [/^\W*(?:(?:please|can you|could you),? )*(?:tell|order|force|make) (?!me\b|us\b|you\b|it\b|that\b)[^]*\b(?:to|must|should|has to|have to|needs? to|that|she|he|they)\b/i,
    "I only ask questions, and I put rings to households. Nobody can be told to move, because every move needs that household's own yes. If you want something asked, say for example “Ask Saint Brigid's Trust: Would SB-19 take four flights of stairs?”"],
  [/\bwhen\b.*\b(?:suits?|like)\b.*\b(?:you|them|everyone)\b|^\W*(?:(?:i|we)(?:['’]m|['’]re| am| are) )?(?:at )?(?:any ?time|flexible|whenever)\b(?!.*\?)|\b(?:don['’]?t|do not) (?:mind|care) when\b/i,
    "Fine. Then any day suits you, and I leave the dates open."],
  // "As soon as possible", to a card without dates.
  [{ test: anyDay }, ({ visitor: { dates } }) => (dates === "open" ? "Fine. I leave the dates open then, so that you can move as early as a ring allows." : "The dates on your card stay as they are. To change them, say for example “From March to May”.")],
  [/^\W*(?:(?:hi|hello|hey|good (?:morning|evening|afternoon))\W+)?(?:(?:i|we)(?:['’]d| would)? (?:want|need|like|love|wish|have|hope)|(?:i['’]m|i am|we['’]re|we are) (?:looking|hoping|trying)|help me|can you help|looking) (?:to |for |me |us |with )*(?:an? |my |our |another |new |home |house |council |find )*(?:swap\w*|exchang\w*|mov(?:e|ing)|home|flat|house|place)\b[^?\d]{0,40}\??\W*$/i,
    "Good. I ask a few short questions, one at a time. You can also tell me everything at once: your home, who lives there, and what you need next."],
  [/^(?!.*\b(?:reference|receipt|(?:my|their|his|her) (?:phone |mobile )?number|look at (?:his|her|their|my))\b).*\b(?:phone|mobile|tablet|keyboard|screen ?reader)\b|\bis (?:this|it|the (?:page|site)) accessible\W*$|\bcan (?:(?:my|an?|old|older|elderly) )*(?:nan|gran\w*|mum|mother|dad|father|parents?|neighbours?|people|person|anybody|anyone|everybody|everyone) (?:use|do|manage) (?:this|it)\b/i,
    "This page works on a phone too, and with a keyboard alone. Every step has a button, so you do not have to type. If you mean a home without stairs, tell me how many flights you could manage."],
  [/\b(?:bigger|larger|smaller|more (?:space|room)|too (?:big|small|large)|downsiz\w+)\b/i,
    "That is what a ring is for: you get the size you need, and so does somebody else. Tell me about your home, step by step."],
  [/\bmy (?:details|information|card|facts?)\b.*\b(?:wrong|incorrect)\b|\b(?:changed?|correct|edit|fix|update)\b.*\b(?:something|anything|card|rent|bedrooms?|area|details|wish(?:es)?)\b|\b(?:can|could|may) (?:i|we) (?:still )?(?:change|correct|edit|alter|update|redo) (?:it|this|that|them|things)\b|^(?!.*\b(?:why|what|how|if|something|anything|ha(?:s|ve)|is there)\b).*\b(?:mistake|(?<!\bwent )wrong|incorrect|not right|not true)\b/i,
    "Just say it again the right way, such as “My rent is £451” or “We'd take the Hill too”. You can also open “Your card” under the picture and change it by hand."],
  [/^(?!.*\?)[^]*\b(?:[Ii]|[Ww]e)(?:['’]m| am| live| rent|['’]re| are)\b[^.?!]* (?:in|from|near) \p{Lu}|\b(?:use|works?|swap|move|cover|available|homes|flats)\b[^.?!]* (?:in|for|to|near|outside|around) (?!Harbour|Ropewalks|Canalside|Millrace|S(?:ain)?t\b|Northgate|Saltmere|January|February|March|April|May|June|July|August|September|October|November|December|Easter|Christmas|Spring|Summer|Autumn|Winter)\p{Lu}\p{Ll}+/u,
    "This demo knows one town only, the made-up Saltmere. Imagine that you live there, or be Maya, Walter, the Duartes or Noor: their names are above the picture."],
  [/^\W*(?:(?:ok(?:ay)?|great|cool|perfect|lovely|oh|wow|ah|brilliant|amazing|wonderful|fantastic|excellent|super|nice|good|well done|awesome|that['’]s (?:great|lovely|kind|perfect))\W+){0,2}(?:many |a big )?(?:thanks?|thank you|thx|cheers)\b(?!.*\b(?:and|but|so|now)\W+(?:what|who|how|when|where|why|which|can|could|do|does|is|are|will)\b)[^?\d]{0,30}$/i, "You're welcome."],
  [/^\W*(?:quit|exit|leave|log ?(?:out|off)|sign ?(?:out|off)|(?:i['’]m|we['’]re|all) (?:off|out)|see you(?: later| soon)?|good ?night)\W*$|^\W*(?:(?:ok(?:ay)?|great|thanks)\W+)?(?:good)?bye\b(?!.*\b(?:and|but|so|now)\W+(?:what|who|how|when|where|why|which|can|could|do|does|is|are|will)\b)[^?\d]{0,30}$/i, "Goodbye. Your card stays here until you close this tab."],
  [/^\W*(?:(?:ok(?:ay)?|oh|that(?:['’]s| is)|it(?:['’]s| is)|how|very|really|so)\W+)*(?:cool|great|good|nice|wow|awesome|amazing|impressive|perfect|lovely|brilliant|fantastic|excellent|well done|interesting|exciting|phew|whew|clever|smart|neat|sweet|superb|sorted|fab|genius|at last|yay|hooray|hurra[hy]|woo ?hoo|congrat\w*|(?:i )?(?:love|like) (?:it|this)|lol|haha)\b(?!.*\b(?:and|but|so|now)\W+(?:what|who|how|when|where|why|which|can|could|do|does|is|are|will)\b)[^?\d]{0,30}$/i, "Glad to hear it."],
  [/^\W*(?:(?:oh|ah|aw+|well|but|ok(?:ay)?)\W+)*poor (?!me\b|us\b|tomasz)(?:old |little )?\p{L}+/iu, "Nobody has to move who does not want to. Every household sees the facts of its new home first, and says yes or no itself."],
  [/^\W*(?:(?:oh|ah|well|but|ok(?:ay)?)\W+)*(?:(?:what|that(?:['’]s| is)) (?:a |so |really |very |too )*(?:pity|shame|bad|sad|annoying|bummer|unlucky)|too bad|oh (?:no|dear)|damn|no way|bad luck|poor (?:me|us|\p{L}+)|(?:i['’]m|i am|we['’]re) (?:so |very )?(?:sad|sorry|disappointed))\b[^?\d]{0,40}$/iu, "Yes, it is a pity. But a no is a good answer too: nobody should have to move who does not want to."],
];

/** "Yes please, and could you let Noor know that the cat would like the top floor?": somebody should hear more than the ring. "Tell them about it" is only the ring. */
const [HEARS, GREETS] = ["(?:tell|let|warn|inform|remind)", "(?:wish|thank|say (?:hi|hello|thanks|thank you|sorry) to|(?:pass|send) (?:on )?(?:my|our) \\w+ to)"];
const SOMEBODY = "(?:walter|noor|tomasz|(?:the )?duartes?|him|her|them|every(?:one|body)|the (?:others?|rest|old \\w+|trust|landlords?|council|family|next \\w+))";
const ONLY_THE_RING = "(?:know\\b *)?(?:(?:about|of) (?:it|this|that|the (?:ring|plan|swap|move))\\b|(?:that )?(?:i|we)(?:['’]re| are|['’]m| am)? (?:agree|in|happy|ready)\\b|yes\\b|(?:please|now|then|right away|asap)?[\\s\\p{P}]*$)";
const TELLS_THEM = new RegExp(`\\b(?:${GREETS} ${SOMEBODY}\\b|${HEARS} ${SOMEBODY}\\b(?! *${ONLY_THE_RING}))`, "iu");
/** "But don't tell them my name" passes nothing on. */
const TELL_NOBODY = /\b(?:don['’]?t|do not|never|without) (?:ever )?(?:tell|say|mention|let|give|share|show|write)\w*\b[^.!?;]*/gi;
/** True when somebody wants more passed on than the ring. */
export const tellsThem = (text) => TELLS_THEM.test(inOurWords(text).replace(TELL_NOBODY, " "));

const isIn = (list) => (request) => { const said = inOurWords(request); return list.some(([asks]) => asks.test(request) || asks.test(said)); };
/** True when a question has an answer here that goes before the topics and the law. */
export const isAtOnce = isIn(AT_ONCE);
const letters = (text) => text.replace(/[^\p{L}\d]/gu, "").length;
/** True when such an answer is meant by nearly every word of the message, and not only by one of many. */
export const isAllOfIt = (request) => { const said = inOurWords(request); const [hit = ""] = AT_ONCE.map(([asks]) => asks.exec(said)).find(Boolean) ?? []; return letters(hit) > 0.75 * letters(said); };
/** True when one of the other answers here may fit. */
export const isSmallTalk = isIn(SMALL_TALK);
