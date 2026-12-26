// A plain yes, a plain no and a plain "what now?", in the languages that this site knows (see
// language.js). The page offers one step at a time, so code can tell what each of them means.
// A model does not have to guess it.

import { evenly } from "./spelling.js";

/** How people begin when they agree, a line for each language. */
const YES = `
  no problem, no worries, no objections?, not a problem, (?:i|we) (?:don't|do not|wouldn't) mind(?= *(?:at all|either|it|that|this)?[\\s\\p{P}]*$), (?:i )?can't wait(?! (?:\\p{L}+ )?(?:days?|weeks?|months?|years?|long(?:er)?|until|till|that|any)(?!\\p{L})), (?:i )?don't see why not, i wouldn't say no
  yes, yeah, yep, yup, sure, ok, okay, alright, all right, go on, go ahead, do it, do that, please do(?! not(?!\\p{L})), let's do it, let's do that, let's go, of course, sounds good, sounds great, looks good, looks great, that works, works for me, fine by me, fine with me, why not
  (?:i|we)(?:'d| would| should) (?:really |very much )?(?:like|love) (?:that|it|this|to)(?: (?:very much|a lot|so much|indeed))?(?=[\s\p{P}]*$|[.;!])
  yess, yeh, yea, yh, aye, (?:ya|ye|kk?|deal|agreed?|perfect|i'm in|finally|fine|confirm(?:ed)?|accept(?:ed)?|approved?|proceed|continue|surely|indeed|you bet|affirmative)(?=[\\s\\p{P}]*$), kk?(?= (?:then|thx|thanks|cool|go|do|please)(?!\\p{L})), okey, righto, (?:absolutely|definitely|certainly)(?! not), by all means, be my guest, go for it, get on with it, off you go, crack on, fire away, count me in
  ja, jawohl, jo, gern, gerne, klar, einverstanden, mach das, mach es, nur zu, los geht's
  oui, ouais, d'accord, vas-y, allez-y, volontiers, bien sûr
  sí, si(?! ?\\p{L}), vale, claro, adelante, de acuerdo, por supuesto, hazlo, dale
  sim, pode ser, força, está bem, com certeza
  sì, certo, va bene, d'accordo, volentieri, procedi, fai pure
  graag, prima, doe maar, ga maar, is goed, goed
  tak, dobrze, jasne, zgoda, pewnie, proszę bardzo
  da, sigur, desigur, de acord, bine
  evet, tamam, olur, tabii, peki
  gärna, visst, absolut, okej, gjerne, kyllä, joo, juu, selvä
  može, naravno, u redu, ano, dobře, jasně, igen, rendben, persze, oké, taip, gerai, haa, hagaag
  так, добре, гаразд, звісно, звичайно, давай, давайте, да, хорошо, ладно, конечно, разбира се
  ναι, εντάξει, βεβαίως, φυσικά, כן, בסדר, בטח
  نعم, أجل, أيوه, ايوه, حسنا, حسنًا, تمام, طيب, موافق, بله, آره, باشه, ہاں, جی, ٹھیک
  हाँ, हां, जी, ठीक, হ্যাঁ, হ্যা, জি, ঠিক আছে, ਹਾਂ, ਜੀ, ਠੀਕ, હા, ઠીક, ஆம், ஆமாம், சரி, አዎ, እሺ
  네(?! ?[명개층식]), 넵, 네네, 예, 응, 그래, 그래요, 좋아, 좋아요, 좋습니다, 해 주세요, 해주세요, 부탁해요, 부탁합니다, 부탁드려요, 부탁드립니다, 물론, 물론이죠
  vâng, dạ, được, đồng ý`;

/** How they begin when they do not, or not yet. */
const NO = `
  no(?! (?:problem|worries|objections?)), nope, nah, skip, no need, another time, maybe tomorrow, let me think, not yet, not now, not today, later, maybe later, wait, stop, hold on, (?:please )?don'?t(?! mind), (?:please )?do not(?! mind), rather not, never mind, nevermind, forget it, leave it, cancel
  not really, not for me, not keen, not interested, no way
  (?:absolutely|definitely|certainly) not, hang on, hold up, not so fast, slow down, scrap (?:it|that|this), call it off
  nein, nee, noch nicht, jetzt nicht, lieber nicht, später, warte, stopp, halt
  non, pas encore, pas maintenant, plus tard, attends, attendez
  todavía no, aún no, ahora no, más tarde, luego, espera, espere, não, ainda não, agora não, mais tarde, depois
  non ancora, non ora, più tardi, dopo, aspetta, nog niet, niet nu, wacht
  nie, jeszcze nie, później, poczekaj, nu, încă nu, mai târziu, hayır, henüz değil, şimdi değil, sonra, bekle
  nej, nei, inte än, ikke ennå, ikke endnu, senare, senere, vänta, vent, ei, myöhemmin, odota
  ne, još ne, kasnije, čekaj, ještě ne, později, počkej, nem, még nem, később, várj, dar ne, vėliau, palauk, maya
  ні, ще ні, пізніше, зачекай, нет, ещё нет, еще нет, не сейчас, позже, подожди, не, още не, по-късно
  όχι, αργότερα, περίμενε, לא, עדיין לא, אחר כך, רגע
  لا, ليس الآن, لاحقا, انتظر, نه, هنوز نه, نہیں, جی نہیں, ابھی نہیں
  नहीं, जी नहीं, अभी नहीं, बाद में, না, জি না, এখন না, পরে, ਨਹੀਂ, ਜੀ ਨਹੀਂ, ના, નહીં, இல்லை, வேண்டாம், አይ, አይደለም
  아니, 아니요, 아니오, 아뇨, 아직, 아직요, 아직은, 나중에, 잠깐, 잠깐만, 잠깐만요, 잠시만, 잠시만요
  không, chưa, dạ không, dạ chưa, khoan, để sau`;

/** Words that turn a yes into something else, such as "OK, show me another", and words right after it that add something. */
const BUT = /(?<!\p{L})(?:but|except|unless|if|first|instead|(?:an)?other|different|else|(?:show|tell|give) (?:me|us)|more|why|what|how|who|which|where|when|explain|aber|außer|wenn|zuerst|lieber|mais|sauf|d'abord|pero|salvo|primero|mas|primeiro|ma|però|prima di|maar(?= )|als|eerst|ale|jeśli|najpierw|dar|însă|dacă|ama|fakat|önce|men|först|først|mutta|ensin|ali|ako|prvo|pokud|але|якщо|спочатку|но|если|сначала|αλλά|όμως|אבל|لكن|لیکن|اما|ولی|लेकिन|কিন্তু|nhưng|먼저)(?!\p{L})|지만|그런데|けど|でも|但|不过|先/iu;

/** What puts a yes off or takes it back in the same breath: "let's do it tomorrow". */
const NOT_NOW = /(?<!\p{L})(?:not(?! a (?:problem|bother))|never|after(?! all)|until|till|tomorrow|later|next (?:week|month|year)|another (?:day|time))(?!\p{L})/iu;

/** The "i" is a Polish "and", and it also catches the English "I": "No, I need two bedrooms" is more than a no. */
const AND = /^[^\p{L}]*(?:and|also|und|et|y|e|en|i|oraz|și|ve|och|og|és|та|і|и|그리고|それと|还有|और|এবং|আর)(?!\p{L})/iu;

/** "Stop, I want to think", "let me sleep on it", "not before I've asked my sister" and "give me a sec" put the step off, whatever the reason. */
const PUTS_OFF = new RegExp(`^[^\\p{L}]*(?:(?:no|yes|yeah|sure|ok|okay|oh|u+m+|h+m+|well|sorry|please|actually|just)[^\\p{L}]+)*(?:${[
  "wait|stop|later|maybe later|hold (?:on|off|up|your horses)|hang on|slow down", "(?:don't|do not|dont) (?:\\p{L}+ )?(?:(?:ask|send|knock|read|put|hand|submit|start|do|go)(?!\\p{L})[^.!?;:]*?|tell(?: \\p{L}+){0,3}? )(?<!\\p{L})(?:yet|until|till|before|now|today|for (?:now|the moment)|first)",
  "not (?:yet|now|today|tonight|tomorrow|so fast|just yet|right now|for now|(?:on (?:an? )?|before )?(?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:at|over|before) (?:the )?(?:weekend|holidays?|christmas|new year)|(?:until|till|before)(?! (?:(?:the|early|mid|late|end|start|beginning|middle|of) )*(?:january|february|march|april|may|june|july|august|september|october|november|december|spring|summer|autumn|winter|\\d))|this (?:week|month|year|time))",
  "(?:let me|(?:i|we)(?:'ll| will| need to| have to| must| should|'d like to| want to| would like to)) (?:(?:first|just) )?(?:think|sleep on (?:it|this|that)|have a think|(?:talk|speak) (?:to|with) (?:my|our) \\p{L}+|(?:ask|check with|consult) (?:my|our) (?!landlords?(?!\\p{L})|council(?!\\p{L}))\\p{L}+)",
  "(?:i|we)(?:'m|'re| am| are) (?:having second thoughts|not ready)|(?:i|we)(?:'ve| have)?(?: got)? second thoughts",
  "(?:maybe |perhaps )?(?:tomorrow|next (?:week|month|year)|(?:some other|another) (?:time|day)|after (?:christmas|new year|easter|the (?:holidays?|weekend)))(?= please|[\\s\\p{P}]*$)",
  "(?:i|we) need (?:(?:some|a|one|more|bit|little|of) )*(?:moment|minute|sec(?:ond)?|time|day|break)(?= (?:please|first|to (?:think|decide|talk))|[\\s\\p{P}]*$|[,.;!])",
  "(?:just )?give me (?:a|one|some) (?:day|moment|minute|sec(?:ond)?|bit|time)|(?:just )?(?:a|one) (?:moment|minute|sec(?:ond)?)(?= please|[\\s\\p{P}]*$)",
].join("|")})(?!\\p{L})`, "iu");
/** "Wait, does Harbour Row let me bring the cat?" puts nothing off. */
const ASKS_ON = /^[^\p{L}]*(?:(?:and|but|so) )?(?:does|did|is|are|can|could|will|would|has|have|should|was|were) (?!not(?!\p{L}))\p{L}/iu;
/** "Don't tell them my name" and "please don't write to anybody" turn nothing down. They say how it may be done. */
const KEEPS_QUIET = /^[^\p{L}]*(?:(?:no|yes|yeah|ok|okay|and|but|please|just|well|fine|sure)[^\p{L}]+)*(?:don'?t|do not|never|without) (?:ever )?(?:tell(?:ing)?|giv(?:e|ing)|mention(?:ing)?|shar(?:e|ing)|say(?:ing)?|reveal(?:ing)?|show(?:ing)?|writ(?:e|ing)|repl(?:y|ying)|pass(?:ing)? on) (?!me(?!\p{L})|us(?!\p{L}))\p{L}/iu;
/** True when somebody only says what is to stay between the two of them: "don't tell them my name". */
export const keepsQuiet = (text) => KEEPS_QUIET.test(evenly(text).trim());
/** "I don't trust them, leave it" says so at the end. */
const LEAVES_IT = /(?:^|[.,;!:]\s*|(?<!\p{L})(?:and|so|but|then) )(?:please )?(?:leave|skip|forget|drop|scrap) (?:it|them|that|this|those|these)(?: (?:out|alone|be|please|then|for now))*[\s\p{P}]*$/iu;
/** "Omg yes" and "well, no" begin a little earlier. "Oh no" is no answer. */
const LEAD = /^[^\p{L}]*(?:(?:omg|oo+h|wow|ah+|aw+|ha(?:ha)+|lol|well|actually|honestly|u+m+|e+r+m*|h+m+|right|great|cool|nice|lovely|brilliant|fantastic|wonderful|amazing|gosh|goodness|oh(?! no(?!\p{L})))[^\p{L}]+)+(?=(?:yes|yeah|yep|yup|sure|ok|okay|please|no|nope|nah|not)(?!\p{L}))/iu;
/** What says more than that: a question, a number, or something to do instead. */
const SAYS_MORE = /[\d?？؟]|(?:^|[.,;:!])[^\p{L}]*(?:(?:and|but|so) )?(?:(?:do|does|did|is|are|can|could|will|would|should) (?:i|we|you|he|she|they|(?<!do )(?:it|this|that)|these|those|there|the|my|our|your|his|her|their|any\p{L}*|every\p{L}*)|(?:what|how|who|why|which|where|when)s?)(?!\p{L})|(?<!\p{L})(?:(?:show|tell|give|explain) (?:me|us)(?! (?:a|one|some) (?:moment|minute|sec|bit|time))|instead|another|other)(?!\p{L})/iu;

/** What takes something back that was done or said before. */
const BACK = `(?:${[
  "(?:cancel|undo|withdraw|revoke|retract)(?: (?:it|that|this|everything|all of it|(?:the|my|our) (?:\\p{L}+ )?(?:ring|swap|thing|application|yes|signature)))?", "call (?:it|this|that|the (?:\\p{L}+ )?(?:ring|swap|thing)) off",
  "(?:take|give me) (?:my|our|that|the) yes back|take (?:it|that|back my yes) ?(?:back)?", "(?:i|we)(?:'ve| have)? changed (?:my|our) minds?", "(?:i|we)(?:'ve| have) gone off (?:it|this|that|(?:the|this) (?:\\p{L}+ )?(?:idea|thing|plan|ring|swap|move))",
  "(?:i|we) (?:want|need) (?:out|to (?:get|pull|back|step) (?:out|back)(?: of (?:it|this))?)|get me out(?: of (?:it|this|here))?", "(?:i|we) (?:don'?t|do not|no longer) want (?:it|this|that|to (?:swap|move|go))(?: any ?more| after all| now)",
  "(?:i|we) (?:didn'?t|did not) (?:mean|want) to (?:send|hand|do|press|click|submit|say)(?: (?:it|this|that|yes|in))*", "(?:that|this|it) was (?:a |an |by )?(?:mistake|accident)",
].join("|")})(?:,? (?:now|please|then|again|after all|for me))*`;
/** "Undo that", "take my yes back" and "I changed my mind": somebody wants to step back. */
const STEPS_BACK = new RegExp(`^[^\\p{L}]*(?:(?:no|ok|okay|oh|sorry|please|actually|wait|well|but|h+m+|u+m+|(?:can|could) you|(?:i|we)(?:'d like to| want to| need to| have to|'ll| will)?|let's)[^\\p{L}]+)*${BACK}(?:[\\s\\p{P}]+(?:(?:and|so|then|please)[^\\p{L}]+)*${BACK})?(?:[\\s\\p{P}]+(?:so |and )?(?:what|how) (?:now|next|do (?:i|we) do|happens?)(?!\\p{L})[^?]{0,20})?[\\s\\p{P}]*$`, "iu");
/** True when an English text takes something back that was done or said before. */
export const stepsBack = (text) => STEPS_BACK.test(evenly(text).trim());

/** A refusal in a whole sentence, which adds nothing to the no in front of it: "I'd rather not", "I'm staying put", "let's not bother them". */
const RATHER_NOT = new RegExp(`^[^\\p{L}]*(?:(?:no|nope|nah|sorry|thanks|thank you|actually|honestly|well|on second thoughts?)[^\\p{L}]+)*(?:${[
  "(?:i|we)(?:'d| would)? (?:rather not|(?:do not|don't|did not|didn't) (?:think so|want (?:to|that|this|it)|feel like it))",
  "(?:(?:i|we)(?:'m|'re| am| are) staying|(?:i|we)(?:'ll| will) stay|(?:i|we)(?:'d| would)? (?:(?:rather|sooner) (?:just )?stay|prefer to stay)) (?:put|here|at home|(?:right )?where (?:i am|we are))", "(?:i|we)(?:'d| would|'ll| will)? (?:(?:rather|sooner|just) )?keep (?:my|our) (?:home|flat|house|place)",
  "let's not(?: (?!(?:and|but|until|till|before|yet)(?!\\p{L}))[\\p{L}']+){0,6}",
].join("|")})(?:,? (?:after all|for now|then|thanks|thank you|instead))*[\\s\\p{P}]*$`, "iu");

/**
 * What somebody says who turns down the one thing on offer and wants to see something else, in
 * the larger languages. A question whether there is another one is only a question.
 */
const ONE = "(?:ones?|rings?|options?|homes?|flats?|houses?|place|offer|choice|swap|solution|idea)";
/** "Tell me something else about CQ-05" and "do the other homes have a lift?" ask about what is there. */
const ENDS = "(?= (?:(?:please|instead|now|then|for (?:me|us)|in mind)(?!\\p{L})|(?:in|on|near|by|with) (?!my |our ))|[\\s\\p{P}]*$|[,.;!])";
const ABOUT_THEM = "(?<!(?<!\\p{L})(?:about|do|does|is|are|has|can|will|any|all|these|those|his|her|my|their) (?:the )?)";
const ANOTHER = new RegExp(`(?<!\\p{L})(?:${[
  `${ABOUT_THEM}(?:an)?other ${ONE}(?! (?:has|have|costs?) )`, "(?:show me|give me|try) another(?=[\\s\\p{P}]*$)", "another,? please", `(?:a )?different ${ONE}`, "next (?:one|ring|option)", `(?:something|somewhere) (?:else|different)${ENDS}`,
  `(?:(?<!(?<!\\p{L})for (?:the )?(?:\\p{L}+ )?(?:ring|one),? )not|don't (?:really )?(?:like|want|fancy|love)|do not (?:like|want)|dislike|hate|reject|decline) (?:(?:this|that)(?: ${ONE}|(?<!hate (?:this|that))(?=[\\s\\p{P}]*$|,))|the (?:one|ring|option|offer|choice|swap|home|flat|house)(?! (?:who|that|to|(?:i|we) (?!want|like|need))))`, "(?:don't|do not) (?:really )?like it",
  "(?:ein|eine|einen|einem|einer|was|etwas) andere[nrsm]?", "nicht (?:diese[nrsm]?|die|den|das)", "gefällt mir nicht",
  "(?:un|une|d') ?autre", "autre chose", "pas (?:celui|celle)-(?:ci|là)", "ne me plaît pas",
  "otr[oa]", "no me gusta", "est[ea] no", "es[ea] no", "un altro", "un'altra", "qualcos'altro", "non mi piace", "non quest[oa]", "outr[oa]", "não gosto", "ess[ea] não",
  "een ander(?:e)?", "iets anders", "niet (?:deze|die)", "inn(?:y|ą|ego|e)", "nie (?:ten|ta|to|tę)", "nie podoba", "en annan", "ett annat", "inte den", "en annen", "et annet", "ikke den", "en anden",
  "друг(?:ое|ой|ую|ая)", "не нравится", "інш(?:ий|у|а|е)", "не подобається", "başka", "دیگری", "آخر", "أخرى", "दूसर[ाी]", "पसंद नहीं",
].join("|")})(?!\\p{L})|다른|마음에 안 들|마음에 들지 않|別の|他の|ほかの|気に入ら|别的|別的|另一|换一|換一|不喜欢|不喜歡`, "iu");
const ALONE = /^[^\p{L}]*(?:(?:no|ok|okay|yes|hmm|maybe|please|thanks|and|show me|try|ask|(?:can|could|shall) (?:i|we)|let's)[^\p{L}]+)*(?:(?:an)?other|some(?:one|body) else)(?: please)?[\s\p{P}]*$/iu;
const ONLY_ASKS = /^[^\p{L}]*(?:(?:and|so|ok|okay)[^\p{L}]+)*(?:is there|are there|does|do (?:you|they|the|any\p{L}*|these|those)|have you|what|which|how|why|who|(?:is|are|was|were|will|has) (?!(?:it|you|we|i|this|that|there|one|another|something|some|any)(?!\p{L}))\p{L}+)(?!\p{L})/iu;

/** True when somebody turns down what is on offer and asks for something else: "I don't like this one, show me another." */
export function wantsAnother(text) {
  const said = evenly(text).trim();
  return said.length < 100 && !ONLY_ASKS.test(said) && (ANOTHER.test(said) || ALONE.test(said));
}

/** Small words in front of a wish to go back. */
const GO_BACK = "^\\W*(?:(?:no|nah|nope|oh|ok|okay|yes|actually|sorry|wait|well|hm+|um+|hang on|please|and|so|but|let's|(?:can|could) (?:you|i|we)|(?:i|we)(?:'d| would)? (?:want|like) to|(?:i|we)(?:'d| would) rather)\\W+)*";
const EARLIER = "(?:first|last|previous|old|other|earlier|original|former)";
const BACK_TO_IT = new RegExp([
  `${GO_BACK}(?:(?:go|come|switch|return|take me) )?back to (?:the |that )?${EARLIER}(?: ${ONE})?\\b`, `\\b(?:want|like|take|have|give me|get me|get|bring|need)\\b(?: \\w+){0,3} back\\b(?=[^.?!]*\\b(?:ring|one)\\b)`, `\\b(?:bring|get|give me|take|want|have) back (?:the |that )?(?:${EARLIER} )?${ONE}\\b`,
  `\\b(?:want|like|take|have|give me|get|bring|need) (?:the |that )(?:${EARLIER} )?${ONE} (?:back|again|after all)\\b`, `\\b(?:the )?${EARLIER} ${ONE} (?:was|is|were|sounded|looked|suits|suited)(?: \\w+){0,2} (?:better|nicer|best|fine|good|right)\\b`, `\\b(?:prefer(?:red)?|rather (?:have|take|do|go (?:for|with)))(?: \\w+)? (?:the |that )?${EARLIER} ${ONE}\\b`,
  `${GO_BACK}(?:(?:take|try|show me|i'll take|we'll take|give me) )?the ${EARLIER} ${ONE}(?: (?:again|then|after all|please|instead))*\\W*$`, `${GO_BACK}the one before\\b`,
].join("|"), "i");
/** True when an English text goes back to a ring that its writer had turned down: "Go back to the first one", "I want that one back". */
export const wantsBack = (text) => { const said = evenly(text).trim(); return said.length < 160 && !ONLY_ASKS.test(said) && BACK_TO_IT.test(said); };

const IT = "(?:that|it|this|the change|(?:my|the) last (?:change|message|answer|one|thing|bit)|what i (?:just )?(?:said|wrote|told you))";
const UNDOES = new RegExp(`${GO_BACK}(?:(?:undo|revert|reverse|unsay)(?: ${IT})?|(?:i )?take ${IT} back|take back ${IT}|(?:put|change|set) (?:it|that|this) back(?: (?:to )?(?:how|what|as|the way) it was)?|(?:go )?back to (?:how|what|the way) it was|(?:leave|keep) it (?:as|how|the way) it was)(?: (?:before|please|again|then|now))*\\W*$`, "i");
/** True when an English text takes back what it has just told: "undo that", "put it back to how it was". */
export const undoes = (text) => UNDOES.test(evenly(text).trim());

/** The one question that agrees. */
const WHY_NOT = `
  why not, warum nicht, wieso nicht, pourquoi pas, por qué no, porque não, por que não, perché no, waarom niet, czemu nie, dlaczego nie
  de ce nu, varför inte, hvorfor ikke, miksi ei, чому б ні, чому ні, почему бы и нет, почему нет, γιατί όχι`;

/** The question for the step on offer. */
const NEXT = `
  what's next, whats next, what is next, what next, what comes next, what happens next, what now, what happens now, now what, and now
  was jetzt, und jetzt, was nun, und nun, wie geht es weiter, wie geht's weiter, was kommt als nächstes
  et maintenant, et après, quelle est la suite, y ahora, y ahora qué, ahora qué, qué sigue, e agora, e depois, o que vem agora
  e adesso, e ora, e poi, cosa succede ora, en nu, wat nu, hoe nu verder, co dalej, co teraz, i co teraz, ce urmează, și acum
  şimdi ne olacak, şimdi ne, sırada ne var, vad händer nu, och nu, hva nå, hva skjer nå, hvad nu, hvad sker der nu, entä nyt, mitä seuraavaksi
  що далі, що тепер, что дальше, что теперь, а теперь, какво следва, а сега, και τώρα, τι γίνεται τώρα, מה עכשיו, מה הלאה
  ماذا بعد, والآن, ماذا الآن, حالا چی, اب کیا, अब क्या, आगे क्या, এখন কী, এরপর কী, 이제요, 이제 뭐 해요, 이제 뭐 하면 돼요, 이제 어떻게 해요, 다음은요, 다음은 뭐예요, 그다음은요
  次は, 次は何ですか, 接下来呢, 然后呢, 下一步呢, bây giờ sao, tiếp theo là gì`;

const only = (phrases) => new RegExp(`^[^\\p{L}]*(?:(?:and|so|ok|okay),? )?(?:${phrases.trim().split(/\s*[,\n]\s*/).join("|")})[\\s\\p{P}]*$`, "iu");
const [ASKS_WHY_NOT, ASKS_NEXT] = [only(WHY_NOT), only(NEXT)];
/** "Could you do that for me, please?" asks nothing. It says yes, and so does "I don't mind if you ask them". */
const NOT_MIND = /^\W*(?:(?:no|yes|well|ok|okay|sure)\W+)*(?:i|we) (?:don't|do not|wouldn't) mind (?:if you|you) (?:do|did|doing|go|going|ask|asking|knock|knocking|look|looking|try|trying)\b[^.,;?!]{0,30}\W*$/i;
const PLEASE_DO = /^\W*(?:(?:yes|ok|okay|sure|great|then|and|so)\W+)*(?:please )?(?:(?:can|could|would|will) you(?: (?:please|just|kindly))?(?: (?:do (?:it|that|this|so)|go ahead|start|begin|go on|get on with (?:it|that)))?|would you mind (?:doing (?:it|that|this|so)|going ahead))(?:,? (?:for (?:me|us)|now|then|please))*\W*$/i;

const starts = (phrases, unspaced) => new RegExp(`^[^\\p{L}]*(?:(?:${phrases.trim().split(/\s*[,\n]\s*/).join("|")})(?![\\p{L}\\p{M}])|${unspaced})`, "iu");
const AGREES = starts(YES, "はい|ええ|うん|お願い|いいです|いいよ|どうぞ|もちろん|好|是的|可以|行|对|没问题|当然|ใช่|ได้|ตกลง|โอเค");
const REFUSES = starts(NO, "いいえ|いや|まだ|後で|あとで|待って|結構です|不|还没|還沒|稍后|稍等|等|ไม่|ยัง");

/** Han, Thai and the like stand without spaces, so two of their letters count for a word. */
const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u;

const OK_AT_THE_END = /(?:[^\p{L}]+(?:ok|okay|alright|all right|yeah|please|right|for me))+[\s\p{P}]*$/iu;

/** "Yesss" and "nooo" are a yes and a no. */
const calmly = (text) => evenly(text).trim().replace(/(\p{L})\1{2,}/giu, "$1");

/** What people say about bad news before they answer: "Oh no.", "What a pity!", "Poor Tomasz." */
const SIGH = /^[^\p{L}]*(?:(?:oh|ah|aw+|well|ok|okay|hm+|and|but|so),? )*(?:oh (?:no|dear|well|man|god|gosh)|aw+|damn(?:\s?it)?|dammit|darn|argh+|ugh+|oof|ouch|bummer|rats|pity|shame|too bad|(?:what|that['’]?s|that is|such) (?:a |an |too |so |really |very )*(?:pity|shame|bummer|bad|sad|unlucky|unfortunate|disappointing|annoying)|how (?:sad|annoying|unlucky|disappointing)|(?:the )?poor (?:\p{L}+ )?(?:\p{L}+)|sorry to hear (?:that|it)|(?:i|we)(?:['’]m| am|['’]re| are) (?:so |very |really )?sorry(?: (?:for (?:him|her|them)|to hear (?:that|it)|about that))?)[\s\p{P}]*?[.!,;…–—-]+\s*(?=\S)/iu;
/** A text without such a sigh in front of it, as long as it goes on. */
export const afterSigh = (text) => text.replace(SIGH, "");

/** The first words of a text, up to a comma, a full stop or a word such as "but". */
const OPENING = /^([^.!?;:,\n]{1,70}?)(?:\s*[.!;:,\n]+|\s+[-–—]+|(?=\s+(?:but|and|because|cos|as|since|so)\s))\s*(?=\S)(.+)$/isu;
/** The first part of a text and all that follows, as [first, rest]. "Yes." is a first part alone. */
export const opening = (text) => OPENING.exec(evenly(text).trim())?.slice(1) ?? [text, ""];

/** How many words stand beside the yes or the no that a text begins with, or -1 when it begins with neither. */
function beside(text) {
  const said = calmly(text);
  const words = [REFUSES, AGREES].find((one) => one.test(said));
  if (!words) return -1;
  return (said.replace(words, "").match(/[\p{L}\p{M}'-]+/gu) ?? []).reduce((sum, word) => sum + (UNSPACED.test(word) ? [...word].length / 2 : 1), 0);
}

/**
 * True when more than one word stands beside a yes or a no. "Ja, gerne" is a plain yes, but in
 * "Ja, wir haben einen Hund" and "No tenemos mascotas" may be a fact. Somebody has to read them.
 */
export const saysMore = (text) => beside(text) > 1;

/** True for a yes or a no and nothing else. It answers a question, and it tells nothing by itself. */
export const bareAnswer = (text) => beside(text) === 0;

/** "👍", which many send from a phone, and its opposite. */
const SIGNS = [[/^[\s\p{P}]*(?:(?:👍|👌|✅|🆗|☑|✔)[\p{Emoji_Modifier}\u{FE0F}]*\s*)+[\s\p{P}]*$/u, "yes"], [/^[\s\p{P}]*(?:(?:👎|❌|🚫|✖|🙅)[\p{Emoji_Modifier}\u{FE0F}]*\s*)+[\s\p{P}]*$/u, "no"]];

/**
 * "yes", "no" or "next" when a short text is nothing more than that, otherwise "". Numbers,
 * other questions and a "but" say more, so they are left to the model.
 */
export function plainAnswer(text) {
  const [, sign] = SIGNS.find(([shows]) => shows.test(text)) ?? [];
  if (sign) return sign;
  const said = calmly(text).replace(LEAD, "");
  if (ASKS_WHY_NOT.test(said) || PLEASE_DO.test(said) || NOT_MIND.test(said)) return "yes";
  if (ASKS_NEXT.test(said)) return "next";
  // "Hold off for now, ok?" asks nothing.
  const order = said.replace(OK_AT_THE_END, "");
  if (RATHER_NOT.test(said) || STEPS_BACK.test(said) || (order.length < 100 && [PUTS_OFF, LEAVES_IT].some((one) => one.test(order) && ![SAYS_MORE, ASKS_ON].some((more) => more.test(order.replace(one, "")))))) return "no";
  if (KEEPS_QUIET.test(said)) return "";
  const [answer, words] = REFUSES.test(said) ? ["no", REFUSES] : ["yes", AGREES];
  const rest = said.replace(words, "");
  return rest === said || (answer === "no" && ASKS_ON.test(rest)) || said.length > 60 || /\d/.test(said) || BUT.test(said) || AND.test(rest) || SAYS_MORE.test(rest) || (answer === "yes" && NOT_NOW.test(rest)) ? "" : answer;
}
