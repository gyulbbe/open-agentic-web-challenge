// A plain yes and a plain no, in the languages that this site knows (see language.js). The
// page offers one step at a time, so code can tell what a yes means. A model does not have
// to guess it.

/** How people begin when they agree, a line for each language. */
const YES = `
  yes, yeah, yep, yup, sure, ok, okay, alright, all right, go on, go ahead, do it, do that, please do, let's do it, let's do that, let's go, of course, sounds good, fine by me, fine with me, why not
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
  no(?! (?:problem|worries)), nope, nah, not yet, not now, not today, later, maybe later, wait, stop, hold on, don't, rather not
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

/** Words that turn a yes into something else, and words right after it that add something. */
const BUT = /(?<!\p{L})(?:but|except|unless|if|first|instead|aber|außer|wenn|zuerst|lieber|mais|sauf|d'abord|pero|salvo|primero|mas|primeiro|ma|però|prima di|maar(?= )|als|eerst|ale|jeśli|najpierw|dar|însă|dacă|ama|fakat|önce|men|först|først|mutta|ensin|ali|ako|prvo|pokud|але|якщо|спочатку|но|если|сначала|αλλά|όμως|אבל|لكن|لیکن|اما|ولی|लेकिन|কিন্তু|nhưng|먼저)(?!\p{L})|지만|그런데|けど|でも|但|不过|先/iu;

const AND = /^[^\p{L}]*(?:and|also|und|et|y|e|en|i|oraz|și|ve|och|og|és|та|і|и|그리고|それと|还有|और|এবং|আর)(?!\p{L})/iu;

const starts = (phrases, unspaced) => new RegExp(`^[^\\p{L}]*(?:(?:${phrases.trim().split(/\s*[,\n]\s*/).join("|")})(?![\\p{L}\\p{M}])|${unspaced})`, "iu");
const AGREES = starts(YES, "はい|ええ|うん|お願い|いいです|いいよ|どうぞ|もちろん|好|是的|可以|行|对|没问题|当然|ใช่|ได้|ตกลง|โอเค");
const REFUSES = starts(NO, "いいえ|いや|まだ|後で|あとで|待って|結構です|不|还没|還沒|稍后|稍等|等|ไม่|ยัง");

/**
 * "yes" or "no" when a short text is nothing more than that, otherwise "". Numbers, questions
 * and a "but" say more, so they are left to the model.
 */
export function plainAnswer(text) {
  const said = String(text).normalize("NFC").replaceAll("’", "'").trim();
  const [answer, words] = REFUSES.test(said) ? ["no", REFUSES] : ["yes", AGREES];
  const rest = said.replace(words, "");
  return rest === said || said.length > 60 || /[\d?？؟]/.test(said) || BUT.test(said) || AND.test(rest) ? "" : answer;
}
