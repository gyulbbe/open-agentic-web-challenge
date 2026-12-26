// "Harbour too", "Harbour도 좋아요", "add Harbour": does somebody add to what they have said, or
// do they say it anew? A wish that is added to must not lose what it held before.

import { languageOf } from "./language.js";
import { remember } from "./remember.js";
import { evenly } from "./spelling.js";
import { oneOf } from "./word-list.js";

/** "Too" and "add", a line for a few languages each. A "~" stands for any ending. */
const ALSO = `
  too(?! +(?!(?:please|thanks|thank|if|now|for (?:me|us)|though|maybe)(?!\\p{L}))\\p{L}), also, as well, add, adding, include(?! (?:bills|heating|water|gas|electric~))
  auch, ebenfalls, ebenso, zusätzlich, hinzu~, dazu, ergänz~, aussi, également, ajout~, en plus, también, tambien, además, añad~, anad~, agreg~, incluy~, também, adicion~, acrescent~, anche, pure, inoltre, aggiung~
  ook, eveneens, toevoegen, voeg~, też, także, również, doda[jćm]~, dopis~, de asemenea, ad[ăa]ug~, ayrıca, dahi, ekle~, d[ea](?= (?:olur|olabilir|uyar|uygun)), (?<=\\p{L} )d[ea](?= *$)
  också, även, lägg(?= .*(?<!\\p{L})till(?!\\p{L})), også, tilføj~, legg(?= .*(?<!\\p{L})til(?!\\p{L})), líka, einnig, bætt?u, bæta, myös, lisää, lisätk~, lisäksi, samuti, lisa(?= (?:palun|juurde|ka|veel)(?!\\p{L})| \\p{L}+[\\s.!]*$| \\p{L}+\\x2C? palun), lisage, lisada, (?<=\\p{L} )ka(?= *[.!]? *$| (?:sobi~|käib|kõlba~|hea|ok))
  arī, pievieno~, pielie[kc]~, taip pat, irgi, pridė~, také, taky, taktéž, přidej~, přidat, doplň~, tiež, taktiež, aj, pridaj~, pridať, također, takođe, isto tako, dodaj~, dodat[ií], tudi, szintén, hozzá~, is(?= (?:jó|megfelel|szóba|rendben|oké|belefér)), (?<=\\p{L} )is(?= *[.!]? *$)
  тоже, также, ещё(?= \\p{L}+[\\s.!]*$), добав~, також, теж, дода~, таксама, дада~, също, такође, исто така, додај~, επίσης, επισης, προσθ[έε]~, edhe, gjithashtu, shto~, hefyd, ychwaneg~, també, afeg~, tamén, engad~, freisin, cuir(?= .*(?<!\\p{L})leis(?!\\p{L})), ere, gehitu~
  גם, בנוסף, [\\u05D0-\\u05EA]*וסיפ[\\u05D0-\\u05EA]*, [\\u05D0-\\u05EA]*וסיף, הוסף, [وف]?(?:أيضا|أيضًا|ايضا|كذلك|[أا]ضف|[أا]ضيف~|إضافة), هم, نیز, همچنین, اضافه, بھی, شامل, اضافہ, همدارنګه, ورزیات, زیات کړ~, یش, هەروەها, زیاد بک~
  भी, जोड़~, जोड~, शामिल, सुद्धा, देखील, पण(?= *$| (?:चाल~|ठीक|हव~)), पनि, थप्~, ও(?= *$| (?:চল~|হবে|ভালো|ঠিক)), যোগ, ਵੀ, ਜੋੜ~, ਸ਼ਾਮਲ, પણ(?= *$| (?:ચાલ~|ઠીક|સારું|ફાવ~)), ઉમેર~
  கூட, சேர்~, కూడా, చేర్చ~, జోడిం~, ಕೂಡ~, ಸಹ, ಸೇರಿಸ~, കൂടി, ചേർ~, ත්, ද(?= *$| (?:හොඳ~|සුදුසු~|කමක්)), එකතු, cũng, nữa, thêm, [dr]in(?= *[.!]? *$| (?:po|sana|ang|ako|kami)(?!\\p{L})), pati(?= (?:ang|na|sa) | \\p{L}+[\\s.!]*$), (?:pakid|id|mag|i)?dagdag~, (?:pak)?idagdag, juga, pun(?= *$| (?:boleh|bisa|ok|tidak|tak|jadi)), tambah~, (?<=\\p{L} )pia(?= *[.!]? *$), pia(?= \\p{L}+[\\s.!]*$), ongeza~, vilevile, sidoo kale, ku ?dar~
  ደግሞ, ጨምር~, ጨምሩ~, j[îi](?= *$| (?:dibe|baş|bas|ji)), zêde bik~, ასევე, აგრეთვე, დაამატ~, დამატ~, նույնպես, նաև, ավելացր~, ավելացն~, həmçinin, d[aə](?= (?:olar|əlavə|uyğun)), əlavə`;
/** "And Harbour": a message that begins with an "and" goes on from the one before. In Zagreb "i" is one, and in London it is not. */
const AND = {
  en: "and", de: "und", fr: "et", es: "y|e", pt: "e", it: "ed?", nl: "en", af: "en", pl: "i|a", ro: "[șsş]i|iar", tr: "ve", fi: "ja", da: "og", no: "og", sv: "och", cs: "[ai]", sk: "a|aj", hr: "[ai]",
  hu: "[ée]s", lt: "ir", lv: "un", sq: "dhe|edhe", cy: "ac?", so: "iyo", tl: "at", vi: "v[àa]",
};
/** The same in other letters, where these words mean nothing else. */
const AND_ELSEWHERE = "[ийі]|та|και|κι|اور|और|आणि|र|এবং|আর|ਅਤੇ|ਤੇ|અને|மற்றும்|మరియు|ಮತ್ತು|സഹ|සහ|และ|և|ու|და|እና|[וو](?= ?-?\\p{Script=Latin})";
/** "And only Harbour" is no more of the same. */
const ONLY = "only, just, nur, seulement, solo, sólo, só, soltanto, alleen, tylko, doar, sadece, bara, kun, bare, vain, ainult, tikai, tik, jen, len, samo, csak, только, лише, тільки, само, μόνο, רק, فقط, صرف, सिर्फ, सिर्फ़, फक्त, শুধু";
/** Endings and small words that stand right behind a name in Latin letters. */
const BEHIND = "(?<=\\p{Script=Latin})(?:도|も|ও|உம்|ഉം|ും|ም|-?იც|-?ც)|(?<=\\p{Script=Latin}) ?都(?:得|可以|ok)|也|추가|포함|追加|加えて|加上|添加|再加|加埋|還有|还有|ด้วย|ก็ได้|เพิ่ม";

const whole = (list) => `(?<![\\p{L}\\p{M}])(?:${oneOf(list)})(?![\\p{L}\\p{M}])`;
const TOO = new RegExp(`${whole(ALSO)}|${BEHIND}`.normalize("NFC"), "iu");
const saysToo = remember((text) => TOO.test(text));
const beginsWith = (words) => new RegExp(`^[^\\p{L}]*(?:(?:oh|ah|ok|okay)[^\\p{L}]+)?(?:${words})(?![\\p{L}\\p{M}])(?! ${whole(ONLY)})`.normalize("NFC"), "iu");
const GOES_ON = Object.fromEntries(Object.entries(AND).map(([code, words]) => [code, beginsWith(words)]));
const GOES_ON_ELSEWHERE = beginsWith(AND_ELSEWHERE);

/** What stands in front of a place that somebody would take as well as the others: "We wouldn't mind moving to Harbour". */
const NOT_MIND = /(?<!\p{L})(?:do|would)(?:n't|nt| not) (?:really )?mind (?:(?:living|moving|being|going|looking|the|to|in|at|on|by|near|around|if it(?:'s| is| was| were)) )*$/iu;
/** True for "I don't mind Northgate", where `place` is "Northgate". It turns none of the other places down. */
export const mindsNot = (text, place) => { const said = evenly(text); return NOT_MIND.test(said.slice(0, Math.max(0, said.indexOf(evenly(place))))); };

/**
 * True when a text adds to what was said before: "We'd take Millrace too", "Millrace도 좋아요", "Bitte Harbour hinzufügen".
 *
 * @param {string} text what somebody wrote
 * @param {string} before the language that they wrote before, for a text as short as "I Harbour"
 */
export function saysAlso(text, before = "en") {
  const said = evenly(text).trim();
  return saysToo(said) || GOES_ON_ELSEWHERE.test(said) || Boolean(GOES_ON[languageOf(text, before)]?.test(said));
}
