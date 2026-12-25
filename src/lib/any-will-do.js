// "Me da igual", "wszystko jedno", "상관없어요": somebody does not mind, in the languages that this
// site knows. A small model often takes that for no answer, so the page says what it means.

import { evenly } from "./spelling.js";

const PHRASES = `
  any, any of them, all of them, anywhere, wherever, whatever, (?:i |we )?(?:do not|don't) mind, no preference, not fussed, not bothered, doesn't matter, i'm easy
  (?:ist |das ist |is )?(?:mir |uns )?(?:ganz |völlig |total )?egal, (?:ist )?(?:mir|uns) gleich, egal wo, überall, irgendwo, spielt keine rolle, macht nichts aus
  (?:ça |cela )?(?:m'est|nous est) égal, peu importe, n'importe où, n'importe lequel, n'importe, partout, indifférent, ça ne change rien
  (?:me |nos )?da igual, (?:me |nos )?da lo mismo, cualquiera, donde sea, en cualquier (?:sitio|lugar|parte), no (?:me|nos) importa, (?:me|nos) es indiferente
  tanto faz, qualquer uma?, (?:em )?qualquer (?:lugar|lado|sítio), não (?:me|nos) importa, (?:é|me é) indiferente, onde for
  (?:per me )?(?:è|e) uguale, (?:mi|ci) è indifferente, fa lo stesso, non (?:mi )?importa, ovunque, dovunque, qualsiasi, qualunque
  (?:het |dat )?maakt (?:me |mij |ons )?niet uit, overal, eender waar, waar dan ook, (?:is )?(?:me|mij|ons) om het even
  (?:jest (?:mi|nam) )?wszystko jedno, oboj[eę]tn[ie]e?, gdziekolwiek, dowolna, bez r[oó][zż]nicy
  oriunde, (?:mi-e|ne e|îmi e|ne este) (?:indiferent|totuna), nu conteaz[aă], orice
  fark etmez, farketmez, her yer(?:de)?, neresi olursa olsun, önemli değil
  (?:det )?spelar ingen roll, var som helst, (?:det )?(?:spiller|har) ingen (?:rolle|betydning), hvor som helst, (?:det er )?ligegyldigt, (?:det er )?(?:det )?samme for (?:meg|oss|mig|os)
  (?:ihan |aivan )?sama, (?:ihan )?missä (?:vain|tahansa), (?:ei )?(?:ole )?väliä
  (?:je )?(?:mi|nám|nam) (?:to )?(?:je )?jedno, to je jedno, kdekoliv?, kdekoľvek, svejedno(?: (?:mi|nam) je)?, bilo gdje, bilo gde, vseeno
  mindegy, bárhol, akárhol, bet kur, nesvarbu, man vis tiek vienodai
  (?:мені |нам )?(?:все|усе) одно, байдуже, будь-де, (?:це )?не має значення, (?:мне |нам )?вс[её] равно, без разницы, где угодно, не ?важно, (?:все|всё) едно, без значение, където и да е
  (?:το ίδιο )?μου κάνει, όπου να 'ναι, αδιάφορο, δεν (?:με|μας) νοιάζει, οπουδήποτε, לא משנה, לא אכפת לי, לא אכפת לנו, בכל מקום
  لا يهم, أي مكان, في أي مكان, لا فرق, فرقی نمی[\\s\\u200c]?کند, فرقی ندارد, هر ?جا(?:یی)?, مهم نیست, کوئی فرق نہیں(?: پڑتا)?, کہیں بھی
  कोई (?:फ़र्क|फर्क) नहीं(?: पड़ता)?, कहीं भी, যেকোনো জায়গায়?, যেখানেই হোক, ਕਿਤੇ ਵੀ
  상관 ?없(?:어요|습니다|음|어)?, 어디든(?:지)?(?: (?:괜찮아요|좋아요|상관 ?없어요))?, 아무 ?데나(?: (?:괜찮아요|좋아요))?
  どこでも(?:いい|大丈夫|構いません)?(?:です)?, どれでも(?:いい)?(?:です)?, 都可以, 都行, 无所谓, 無所謂, 哪里都(?:行|可以), 哪裡都(?:行|可以), 随便, 隨便
  (?:ở )?đâu cũng được, sao cũng được, ที่ไหนก็ได้`;

/** What people put around it: "Oh, me da igual, gracias". */
const AROUND = "(?:oh|ach|ah|eh|well|really|honestly|eigentlich|en fait|la verdad|gracias|danke|merci|thanks|thank you|please|bitte|grazie|obrigad[oa]|dzięki|to|this|wo|where|which one)";
const DOES_NOT_MIND = new RegExp(`^[^\\p{L}]*(?:${AROUND}[^\\p{L}]+)*(?:${PHRASES.trim().split(/\s*[,\n]\s*/).join("|")})(?:[^\\p{L}]+${AROUND})*[^\\p{L}]*$`, "iu");

/** True when a short text says that any of the choices will do, and nothing else. */
export const anyWillDo = (text) => DOES_NOT_MIND.test(evenly(text).trim());
