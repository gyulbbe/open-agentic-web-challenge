// What a "not" in a short text does to the place that the text names, in the languages that
// this site knows. A small model hears the name in "Emme halua asua Harbourissa" and misses the
// "not", or it takes "Harbour ne serait pas mal" for a refusal. So code points at it.

import { evenly } from "./spelling.js";

/** A pattern for some lists of words. A "~" stands for any ending. */
const words = (lists) => `(?<![\\p{L}\\p{M}])(?:${lists.trim().split(/\s*[,\n]\s*/).join("|").replaceAll("~", "[\\p{L}\\p{M}]*")})(?![\\p{L}\\p{M}])`;

/** In Romanian "ne" is "us": "să ne mutăm", "ne trebuie". */
const NE = "(?<!(?<!\\p{L})să )ne(?![- ](?:am|ar|mut~|trebui~|dorim|place|ajunge|convine)(?!\\p{L}))";

/** In Welsh "ni" is "we" behind a verb or a "with": "mae gennym ni gi". */
const NI = "(?<!(?<!\\p{L})(?:gen(?:nym)?|gynn[oy][nm]|ganddo[nm]|gan|gyda|r?ydy[mn]|dyn|r?oedden|byddwn|hoff[ae][mn]|allwn|gallwn) )ni";

/** "Not" and "never", a line for a few languages each, and the scripts that write it inside a word. */
const NOT = new RegExp(`${words(`
  no, not, never, none, neither, nor, nicht, kein, keine, keinen, keinem, keiner, nie, niemals, nein, weder
  non, ${NE}, n'\\p{L}+, pas, jamais, aucun, aucune, nunca, ningún, ninguno, ninguna, tampoco, não, nao, nenhum, nenhuma, nessun, nessuno, nessuna, ${NI}, né(?=.+(?<!\\p{L})né(?!\\p{L}))
  niet, geen, nooit, zaden, zadna, zadne, zadnych, zadny, neni, nemuzu, nemuzeme, degil, hayir, ningun, nera, asnje, necu, necemo, nocem, nocemo, żaden, żadna, żadne, żadnych, ani, nu, niciun~, nicio, nici, değil, yok, hayır, istemem, istemeyiz
  ei, emme, eivät, en halua, en haluaisi, en voi, en tarvitse, en pysty, inte, ej, ingen, inget, inga, ikke, intet, nem, nincs, nincsenek
  nemám, nemáme, nechci, nechceme, nemůžu, nemůžeme, není, žádný, žádné, nemam, nemamo, neću, nećemo, nema, nimam, nimamo, nočem, nočemo, neturiu, neturime, nenoriu, nenorime, nėra
  nuk, s'ka, s'kam, s'kemi, asnjë, dim, ddim, tune, nîne, ma haysto, ma haysanno, ma haysno, ma leh, ma laha, malaha, nahi, nahin, nako, nathi, nei, illa, illai, ledu, mish, mesh, mafi, mafish, nadaram, nadarim, nist, nyet, nav, nevar~
  hatuna, hakuna, hapana, hatutaki, sitaki, wala (?:kaming?|akong?|kong|po|na|pang|namang), hindi (?:kami|ako|namin|pwede|po)
  не, нет, немає, нема, ні, ни, нету, нямам, нямаме, όχι, δεν, δε, μη, ούτε, κανένα~, καμία, לא, אין, [وف]?(?:لا|ليس|ليست|لن|لم), م[اف]?في?ش, ما ?في, نه, نیست, ندار~, نمی~, نمی‌~, نہیں, نہ
  नहीं, नही, না(?! হয়), নেই, নয়, ਨਹੀਂ, નથી, નહીં, இல்லை, வேண்டாம், முடியாது, లేదు, వద్దు, አይ, የለ~, نییە, نیە, không, chưa`)}|\\p{L}m[ıiuü]yor|아니|없|않|(?<!\\p{L})(?:안|못) |싫|嫌|いや|ない|なく|なし|ません|[不没沒无無]|ไม่`, "iu");

/** "Without" is a not about something else: "Harbour ohne Aufzug". */
const WITHOUT = "ohne, without, sans, sin, senza, sem, bez, zonder, fără, fara, ilman, utan, uten, uden, nélkül, be, без, χωρίς, χωρις, בלי, بدون, بلا, pa (?:asnjë|shkall~|ashensor~|kafsh~|ballkon~|kopsht~|lift~), la'aan, بغیر, bê, بێ, बिना, बग़ैर, बगैर, ছাড়া, ਬਿਨਾਂ?, વગર~, વિના, இல்லாத, இல்லாமல், లేని, లేకుండా";

/** What turns a "not" round: not away from here, not bad, nothing against it, not only, why not. */
const ROUND = new RegExp(`${words(`
  weg, wegziehen, verlassen, raus, fort, schlecht, übel, gegen, dagegen, nur, warum, wieso, leave, bad, against, only, why
  quitter, partir, mal, contre, seulement, pourquoi, irnos, irme, ir de, dejar, marcharnos, contra, solo, sólo, por qué, sair, deixar, mau, só, apenas, porque
  lasciare, andare via, andarcene, male, contro, soltanto, perché, verlaten, vertrekken, slecht, tegen, alleen, waarom
  opuszczać, opuścić, wyprowadzać, przeciwko, przeciw, tylko, dlaczego, czemu, pleca, părăsi, rău, împotriva, doar, numai, de ce
  pois, lähteä, hullumpi, huono, vastaan, vain, miksi, lämna, dåligt, dumt, emot, bara, varför, forlate, forlade, dårlig, verst, imot, imod, bare, kun, hvorfor
  elhagyni, elköltözni, rossz, ellen, csak, miért, opustit, odejít, špatné, proti, jen, proč, napustiti, otići, loše, protiv, samo, zašto, palikti, blogai, prieš, tik, kodėl
  ayrılmak, fena, kötü, karşı, sadece, neden, niye`)}|покид|уезж|уїж|залиш|съезж|плох|поган|против|проти|только|тільки|лише|почему|чому|защо|само|φύγ|αφήσ|κακ|μόνο|γιατί|לעזוב|נגד|רק|למה|مغادر|ترك|ترک|ضد|سيئ|بد نیست|فقط|لماذا|چرا|چھوڑ|صرف|छोड़|बुरा|सिर्फ|केवल|क्यों|떠나|나쁘|만 |왜|離れ|出て|悪く|だけ|なぜ|离开|離開|搬走|错|錯|坏|壞|只|仅|为什么|rời|tệ|chỉ|tại sao`, "iu");

/** "Too" in front of whatever is wrong with a place, where the word does not also mean "very". */
const TOO = /(?<!\p{L})(?:trop|troppo|demasiado|demasiada|liian|liikaa|zbyt|za (?:drog|głośn|dalek|strom)\p{L}*|prea|túl|příliš|previše|занадто|надто|слишком|твърде|zu (?:laut|teuer|weit|steil|hoch|voll|eng|klein|dunkel|gefährlich|hügelig|abgelegen))(?!\p{L})/iu;

const [HAS_NOT, HAS_WITHOUT] = [NOT, new RegExp(words(WITHOUT), "iu")];

/** True when a text says no to something, or that something is not so or not there: "Wir haben keine Haustiere". */
export const saysNot = (text) => HAS_NOT.test(evenly(text)) || HAS_WITHOUT.test(evenly(text));

/** True for a "not" and nothing else: "keine" by itself does not tell what somebody has none of. */
export const isOnlyNot = (text) => HAS_NOT.test(evenly(text)) && !/\p{L}/u.test(evenly(text).replace(HAS_NOT, ""));

/**
 * True when a short text can only turn down the place that it names: "Emme halua asua
 * Harbourissa", "Harbour, trop cher pour nous". A "not too dear" says that something is all right.
 */
export const turnsDown = (text) => HAS_NOT.test(evenly(text)) !== TOO.test(evenly(text)) && !ROUND.test(evenly(text)) && !HAS_WITHOUT.test(evenly(text));

/** True when something in a text could turn down the place that it names, be it a "not", a "too" or a "leave". */
export const mayTurnDown = (text) => HAS_NOT.test(evenly(text)) || TOO.test(evenly(text)) || ROUND.test(evenly(text));

/** True when a text with a "not" speaks for the place that it names: "No queremos irnos de Harbour". */
export const isForIt = (text) => HAS_NOT.test(evenly(text)) && ROUND.test(evenly(text));
