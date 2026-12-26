// A plain yes, a plain no and a plain "what now?", in the languages that this site knows (see
// language.js). The page offers one step at a time, so code can tell what each of them means.
// A model does not have to guess it.

import { evenly } from "./spelling.js";

/** How people begin when they agree, a line for each language. */
const YES = `
  no problem, no worries, no objections?, not a problem, (?:i|we) (?:don't|do not|wouldn't) mind(?= *(?:at all|either|it|that|this)?[\\s\\p{P}]*$), (?:i )?can't wait, (?:i )?don't see why not, i wouldn't say no
  yes, yeah, yep, yup, sure, ok, okay, alright, all right, go on, go ahead, do it, do that, please do, let's do it, let's do that, let's go, of course, sounds good, sounds great, looks good, looks great, that works, works for me, fine by me, fine with me, why not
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
  no(?! (?:problem|worries|objections?)), nope, nah, skip, no need, another time, maybe tomorrow, let me think, not yet, not now, not today, later, maybe later, wait, stop, hold on, don't, rather not, never mind, nevermind, forget it, leave it, cancel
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

/** The "i" is a Polish "and", and it also catches the English "I": "No, I need two bedrooms" is more than a no. */
const AND = /^[^\p{L}]*(?:and|also|und|et|y|e|en|i|oraz|și|ve|och|og|és|та|і|и|그리고|それと|还有|और|এবং|আর)(?!\p{L})/iu;

/** A refusal in a whole sentence, which adds nothing to the no in front of it. */
const RATHER_NOT = /^[^\p{L}]*(?:(?:no|nope|nah|sorry|thanks|thank you)[^\p{L}]+)*(?:i|we)(?:'d| would)? (?:rather not|(?:do not|don't|did not|didn't) (?:think so|want (?:to|that|this|it)|feel like it))[\s\p{P}]*$/iu;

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
  `(?:not|don't (?:really )?(?:like|want|fancy|love)|do not (?:like|want)|dislike|hate|reject|decline) (?:(?:this|that)(?: ${ONE}|(?=[\\s\\p{P}]*$|,))|the (?:one|ring|option|offer|choice|swap|home|flat|house)(?! (?:who|that|to|(?:i|we) (?!want|like|need))))`, "(?:don't|do not) (?:really )?like it",
  "(?:ein|eine|einen|einem|einer|was|etwas) andere[nrsm]?", "nicht (?:diese[nrsm]?|die|den|das)", "gefällt mir nicht",
  "(?:un|une|d') ?autre", "autre chose", "pas (?:celui|celle)-(?:ci|là)", "ne me plaît pas",
  "otr[oa]", "no me gusta", "est[ea] no", "es[ea] no", "un altro", "un'altra", "qualcos'altro", "non mi piace", "non quest[oa]", "outr[oa]", "não gosto", "ess[ea] não",
  "een ander(?:e)?", "iets anders", "niet (?:deze|die)", "inn(?:y|ą|ego|e)", "nie (?:ten|ta|to|tę)", "nie podoba", "en annan", "ett annat", "inte den", "en annen", "et annet", "ikke den", "en anden",
  "друг(?:ое|ой|ую|ая)", "не нравится", "інш(?:ий|у|а|е)", "не подобається", "başka", "دیگری", "آخر", "أخرى", "दूसर[ाी]", "पसंद नहीं",
].join("|")})(?!\\p{L})|다른|마음에 안 들|마음에 들지 않|別の|他の|ほかの|気に入ら|别的|別的|另一|换一|換一|不喜欢|不喜歡`, "iu");
const ALONE = /^[^\p{L}]*(?:(?:no|ok|okay|yes|hmm|maybe|please|thanks|and|show me|try|ask|(?:can|could|shall) (?:i|we)|let's)[^\p{L}]+)*(?:(?:an)?other|some(?:one|body) else)(?: please)?[\s\p{P}]*$/iu;
const ONLY_ASKS = /^[^\p{L}]*(?:(?:and|so|ok|okay)[^\p{L}]+)*(?:is there|are there|does|do (?:you|they|the|any\p{L}*|these|those)|have you|what|which|how|why|who)(?!\p{L})/iu;

/** True when somebody turns down what is on offer and asks for something else: "I don't like this one, show me another." */
export function wantsAnother(text) {
  const said = evenly(text).trim();
  return said.length < 100 && !ONLY_ASKS.test(said) && (ANOTHER.test(said) || ALONE.test(said));
}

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

/** How many words stand beside the yes or the no that a text begins with, or -1 when it begins with neither. */
function beside(text) {
  const said = evenly(text).trim();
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

/**
 * "yes", "no" or "next" when a short text is nothing more than that, otherwise "". Numbers,
 * other questions and a "but" say more, so they are left to the model.
 */
export function plainAnswer(text) {
  const said = evenly(text).trim();
  if (ASKS_WHY_NOT.test(said) || PLEASE_DO.test(said) || NOT_MIND.test(said)) return "yes";
  if (ASKS_NEXT.test(said)) return "next";
  if (RATHER_NOT.test(said)) return "no";
  const [answer, words] = REFUSES.test(said) ? ["no", REFUSES] : ["yes", AGREES];
  const rest = said.replace(words, "");
  return rest === said || said.length > 60 || /[\d?？؟]/.test(said) || BUT.test(said) || AND.test(rest) ? "" : answer;
}
