// How many bedrooms a home has when people count its rooms. In much of Europe the living
// room counts too: a "2-Zimmer-Wohnung" in Berlin, a "deux-pièces" in Paris and a "kaksio" in
// Helsinki have one bedroom each. A language model, and not only a small one, often writes 2.

import { plainDigits } from "./numbers.js";

/** One room for everything. */
const STUDIO = [
  "studio(?! space)|(?:ateljee|eenkamer)woonstel|bed-?sit(?:ter)?|estudio|est[úu]dio|estudi(?!\\p{L})|monoambiente|kitnete?|quitinete|gar[sz][oó]n\\p{L}*|st[üuûú]dyo|studi[yj]\\p{L}*|st[úu]di[óo]|stúdíó|stiúideo|stiwdio|istuudiyo|stuudio\\p{L}*|ühetoali\\p{L}*|vienistab\\p{L}*|vieno kambario|kawaler\\p{L}+|hybel|(?<=(?:min|vår|liten) )etta|enrummar\\p{L}*",
  "студ[иі][яюиейїі]\\p{L}*|гостинк\\p{L}+|гарсо[нњ]\\p{L}+|боксониер\\p{L}+|στούντιο|γκαρσονιέρα|სტუდიო|ստուդիո|סטודיו|דירת חדר(?! שינה)|ا?ستوديو|استودیو|سوئیت|ا?سٹوڈیو|سټوډیو|ستۆدیۆ",
  "स्ट[ुू]डि[यओ]ो?|वन आर ?के|স্টুডিও|ਸਟੂਡੀਓ|સ્ટુડિયો|ஸ்டுடியோ|స్టూడియో|ಸ್ಟುಡಿಯೋ|സ്റ്റുഡിയോ|ස්ටූඩියෝ|ስቱዲዮ|원룸|스튜디오|ワンルーム|单间|單間|开间|開間|開放式(?!廚|厨)|劏房|(?:ห้อง)?สตูดิโอ",
].join("|");

/** "Um T2" has two bedrooms in Lisbon. "Un T2" has one in Lyon, and a language model knows which is which. */
const PORTUGAL = /(?<!\p{L})[tf][0-6](?![\p{L}\d])/iu;

/** Words that name bedrooms themselves. Then the number beside them is right as it stands. */
const BEDROOM = /bed(?!-?sit)|schlaf|slaapk|chambre|dormi[tț]|habitaci|recámara|quarto|camer[ae]? da letto|sypial|ložni|spál|спал|makuu|sovrum|soverom|soveværelse|háló|yatak|υπνοδωμ|침실|寝室|卧室|臥室|غرف\p{L}* نوم|חדרי? שינה|خواب|बेडरूम|বেডরুম|phòng ngủ/iu;

/** One to four bedrooms in one word. Arabic has a form for two of a thing, and it needs no number. Persian writes "two" and "bedroom" together. */
const IN_ONE_WORD = [/(?<!\p{L})یک\u200c?خوابه/u, /غرفت(?:ا|ي|ان|ين) نوم|(?<!\p{L})دو\u200c?خوابه/u, /(?<!\p{L})سه\u200c?خوابه/u, /(?<!\p{L})چهار\u200c?خوابه/u];

/** One to five as the first part of a word for a kind of home: "Zweizimmerwohnung", "dwupokojowe", "двухкомнатная". */
const FIRST_PART = ["ein|een|jedno|одно|ett?|egy|едно", "zwei|twee|dwu|dvou|dvoj|двух|дво|to|två|két|дву|deux", "drei|drie|trzy|tř[ií]|troj|тр[её]х|три|tre|három|trois", "vier|cztero|čtyř|štvor|четыр[её]х|чотири|fire|fyra|négy|четири|quatre", "fünf|vijf|pięcio|pěti|päť|пяти|п['’]яти|fem|öt|пет|cinq"];
/** Its second part. "Zwei Zimmer" in two words can be anything, so there the word for a home has to follow. */
const JOINED = "-?(?:zimmer|raum|kamer)";
const SECOND_PART = "(?:zimmer|raum|zi\\.?)[- ]?(?:wohnung|whg|ap+art)|kamer[- ]?(?:woning|ap+art|flat)|pokoj(?:ow|ov)|izb|комнатн|кімнатн|værelses|roms|rums|rummar|szobás|стае?н|pi[eè]ces?";
/** Names of their own, from one room on. */
const NAMES = ["monolocale|yksiö|en etta|однушк|(?<=דירת )חדר(?! שינה)", "bilocale|kaksio|en tvåa|двушк|δυάρι|dou[ăa] camere|שני חדרים", "trilocale|kolmio|en trea|тр[её]шк|τριάρι|trei camere|שלושה חדרים", "quadrilocale|en fyra|τεσσάρι|patru camere|ארבעה חדרים", "חמישה חדרים"];

const start = "(?<![\\p{L}\\d])";
const KINDS = FIRST_PART.map((first, i) => new RegExp(`${start}(?:(?:${first})(?:${JOINED}|[- ]?(?:${SECOND_PART}))${NAMES[i] ? `|${NAMES[i]}` : ""})`, "iu"));
/** "2-Zimmer-Wohnung", "2 bis 3 Zimmer Wohnung", "3,5-Zimmer-Whg", "2-комнатная", "2h+k", "2+kk", "un T2", "2 rum och kök". */
const FIGURES = new RegExp(`${start}([1-6])(?:[.,]5)?-?(?: ?(?:-|–|bis|oder|à|ou|tot|of|до|или|або|eller|sau) ?([1-6])(?:[.,]5)?)?(?:-(?:zimmer|raum|kamer)|(?<=(?<!\\p{L})(?:cu|de) [1-6](?: ?(?:-|–|sau) ?[1-6])?) camere(?! da letto)|[- ]?(?:х[- ]?)?(?:${SECOND_PART}|חדרים|rum och kök|rok(?!\\p{L})|h ?\\+ ?k|\\+ ?kk))|(?<=(?<!\\p{L})(?:un|en|du|le|appartement|logement) )[tf]([1-6])(?!\\d)`, "giu");
const ONE_ROOM = new RegExp(`${start}(?:${STUDIO})`, "iu");

/** Whether some words speak of bedrooms at all, or of a home with one room for everything. */
export const namesBedrooms = (words) => { const text = plainDigits(words.normalize("NFC")); return BEDROOM.test(text) || ONE_ROOM.test(text) || PORTUGAL.test(text); };

/** "A studio or a one bed", "un studio": words that name a home with one room for everything. */
export const namesStudio = (words) => ONE_ROOM.test(words.normalize("NFC"));

/**
 * The numbers of bedrooms that such words stand for, smallest first: [1] for "Zweizimmerwohnung",
 * [1, 2] for "2-3 pièces", [0] for a studio. Empty when the words count bedrooms or say nothing.
 */
export function bedroomsIn(words) {
  const text = plainDigits(words.normalize("NFC"));
  if (BEDROOM.test(text)) return IN_ONE_WORD.flatMap((word, i) => (word.test(text) ? [i + 1] : []));
  const rooms = [...KINDS.flatMap((kind, i) => (kind.test(text) ? [i + 1] : [])), ...[...text.matchAll(FIGURES)].flatMap(([, one, two, french]) => [one, two, french].filter(Boolean).map(Number))];
  if (!rooms.length) return ONE_ROOM.test(text) ? [0] : [];
  return [...new Set(rooms)].sort((a, b) => a - b).map((n) => n - 1);
}
