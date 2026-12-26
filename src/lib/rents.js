// Many landlords ask for the rent by the week, and their tenants say it that way: "£98 a week".
// A card holds rents by the month, so that sum is done here. A small model files 98.

import { plainDigits } from "./numbers.js";
import { amountsInWords } from "./plain-english.js";
import { evenly } from "./spelling.js";

/** What a rent a week makes in a month: 52 weeks in 12 months. */
export const byMonth = (amount) => Math.round((amount * 52) / 12);

/** A week, which is no weekend. */
const WEEK = "week(?![ -]?end)|(?<=\\b(?:every|each) )(?:mon|tues|wednes|thurs|fri|satur|sun)day\\b|wk\\b|weekly|p\\.?/?w\\b|woche(?!nend)|wöchentlich|semaine|semana|settimana|tydzień|tygodni|týden|týdně|hafta(?! ?(?:sonu|içi))|тиждень|тижд|недел|еженедель|щотижня|wekelijks|أسبوع|اسبوع|هفته|هفتگی|हफ़्त|हफ्त|सप्ताह(?!ां)|সপ্তাহ(?!ান্ত)|ہفت|주일|주에|/ ?주(?!말)|週(?!末)|周(?!末)|星期|礼拜|禮拜|viikko|viikossa|viikolta|viikoittain|vecka|ugentlig|ukentlig|\\buk(?:en?|a)\\b|\\bugen?\\b|săptămân|hetente|βδομάδ|εβδομαδιαί|tuần|седми[цч]|sedmi[čc]n|týžd|teden(?!\\p{L}*konec)|tedensk|tjed[an]n?|nedj?eljn|na nedj?elju|недељн|на недељу|savait|nedēļ|nädal(?!avahet)|(?<!\\p{L})jav[eë](?:n|s)?(?!\\p{L})|heft(?:ê|ey|ane)|\\bh[ae]fte\\b|wythnos|usbuuc|toddobaad|linggo|minggu|שבוע(?! ?הבא)|ਹਫ਼?ਤ|અઠવાડ|வாரத்|வாரம்|వారా|వారం|ሳምንት|สัปดาห์|อาทิตย์ละ|ต่ออาทิตย์|ทุกอาทิตย์|ты(?:дзень|дні|дня)|штотыд|आठवड|हप्त(?!ान्त)|(?<![\\p{L}\\p{M}])ವಾರ(?!ಾಂತ)|ആഴ്ച(?!ാവസ)|සතිය|සතිපතා|\\bwiki\\b|هەفتە(?!.?ی کۆتایی)|هەفتان|اوو?ن[ۍۀيی]|კვირაში|კვირეულ|ყოველკვირ|շաբաթ(?:ակ|ը|վա|ում)|həftə(?! ?sonu)|(?<!cap de )setman|(?<!deireadh (?:na )?)t?seachtain|\\bvik(?:u|una|ulega)\\b|\\baste(?:an|ro|ko)\\b";
const MONTH = "month|pcm|p\\.?/?m\\b|monat|mois|\\bmes\\b|mês|mensual|mensal|mensuel|mensil|\\bmese\\b|miesi|měsí|\\bay(?:da|lık)?\\b|месяц|місяц|شهر|ماه|महीन|माह|달|월|月|kuukau|månad|måned|lună|hónap|havonta|μήνα|tháng|maand|месец|месеч|mesia[cč]|mesa[cč]n|mjese[cč]|mese[cč]|mėnes|mēnes|\\bkuus?\\b|\\bmuaj|\\bmeh(?:ê|ane)(?!\\p{L})|\\by mis\\b|\\bbish(?:ii|a)?\\b|\\bbil(?:ka|kii)\\b|חודש|ਮਹੀਨ|મહિન|மாத|నెల|ወር|เดือน|महिन|दरमहा|मासिक|মাস|ತಿಂಗಳ|മാസ|මාස|\\bmwezi\\b|\\bbuwan\\b|\\b(?:se)?bulan\\b|مانگ|میاشت|თვე|თვის|ամս|ամիս|\\bay(?:da|lıq)|\\bm[ií](?:osa)?(?!\\p{L})|mánuð|\\bhil(?:ean|ero|abete)";
/** The money, the rent and the small words that may stand between an amount and its "week". "£428 and I am free at the weekend" has others. */
const LINKS = [
  "(?<!\\p{L})(?:gbp|eur|pounds?|quid|sterling|euros?|pfund|livres?|libras?|sterline|funt\\p{L}*|liber|lib[er]\\p{L}*|фунт\\p{L}*|євро|евро|punta\\p{L}*|punnan|kr|kroner|kronor|pond|lei|lire|font\\p{L}*|λίρες|ευρώ|bảng|anh|sterlin|zł|tl|pund\\p{L}*|p[ao]u?nds?\\p{L}*|pauni?|punt|pwys|(?:o )?bunnoedd|mārciņ\\p{L}*|svar[aąoų]\\p{L}*|naela|паунд\\p{L}*|λίρ\\p{L}*|lliur\\p{L}*|libera|bawn|ፓውንድ|پاوەند|پونډ\\p{L}*|ფუნტ\\p{L}*|ֆունտ\\p{L}*|פאונד|ਪੌਂਡ|પાઉન્ડ|பவுண்ட்\\p{L}*|ಪೌಂಡ್|പൗണ്ട്|पाउन्ड|पाऊंड|पौन्ड|جنيه\\p{L}*|إ?ا?سترليني\\p{L}*|يورو|پوند|یورو|پاؤنڈ|पाउंड|पाउण्ड|पौंड|यूरो|পাউন্ড|ইউরো)(?!\\p{L})",
  "(?<!\\p{L})(?:rent|(?:kalt|warm)?miete|loyer|alquiler|renta|renda|aluguel|affitto|czynsz\\p{L}*|nájem\\p{L}*|kira|huur|vuokra\\p{L}*|leje|hyra|chirie|оренд\\p{L}*|аренд\\p{L}*|إيجار\\p{L}*|اجاره|کرایہ|किराया|ভাড়া|ενοίκιο)(?!\\p{L})",
  "(?<!\\p{L})(?:an?|per|each|every|the|in|of|for|der|die|de|pro|je|jede|pr|la|al|alla|le|à|au|par|chaque|cada|por|el|ogni|na|co|za|w|on|om|i|pe|в|на|за|у|каждую|кожен|щотижня|в|كل|في|در|هر|فی|ہر|प्रति|हर|প্রতি|mỗi|một|την|ανά|το|egy)(?!\\p{L})",
  "(?<!\\p{L})(?:or so|approx|roughly|about|around|(?:al)?together|total|all in|paid|payable|due|each and every|single|incl?|including|bills?|service|charges?|warm|kalt)(?!\\p{L})",
  "[£€$]|ال|파운드|유로|에|매|한|磅|镑|鎊|英|欧元|歐元|ポンド|ユーロ|元|每|毎|一|个|個|\\.(?!\\s)|[ \\t/()'’–-]",
].join("|");
/** "£98 a week", "98 Pfund in der Woche": the unit stands right behind the amount. */
const BEHIND = new RegExp(`^(?:${LINKS}){0,12}?(?:(?<week>${WEEK})|(?<month>${MONTH}))\\p{L}*`.normalize("NFC"), "iu");
/** Nobody pays less than this by the month. So any words may stand between a smaller amount and its week, as in "£98 with all the bills a week". What comes after a comma tells something else. */
export const SMALL = 200;
const LOOSELY = new RegExp(`^(?:,(?= ?(?:weekly|(?:every|each|per) week|(?:is )?due|paid))|[^\\d.,;!?、。，；！？\\n]|(?<=approx|ca|in[ck]l?|excl?)\\.|\\.(?!\\s)){0,40}?(?:${WEEK})\\p{L}*`.normalize("NFC"), "iu");
/** "£430 in a week" and "£430 in the week" do not say how often the rent is paid. "£88 in week" does, for whoever learned English late. */
const WHEN = /\b(?:in|on) (?:(?:a |the |one )weeks?|weeks)\b/i;
/** "My weekly rent is £98", "loyer hebdomadaire : 98", "I pay every week £98". */
const BEFORE = new RegExp(`(?:\\b(?:weekly|(?:every|each) (?:mon|tues|wednes|thurs|fri|satur|sun)day|(?:per|each|every|elke|iedere) week|(?:pro|jede|in der) woche|wekelijkse?|(?:par|chaque) semaine|(?:por|cada|a la) semana|(?:a|ogni|alla) settimana|každý týden)\\b|co tydzień|(?:кожен|на) тиждень|(?:каждую|в) неделю|한 주에|\\brent (?:(?:a|per|each|every) week|p\\.?/?w\\.?)|wochenmiete|wöchentlich\\p{L}*|hebdomadaire|semana(?:l|is)|settimanal\\p{L}*|tygodniow\\p{L}*|týdenn\\p{L}*|haftalık|haftada|недельн\\p{L}*|тижнев\\p{L}*|щотиж\\p{L}*|أسبوعي\\p{L}*|هفتگی|هفته(?:\u200c?ای)?|ہفت\\p{L}*(?: وار)?|साप्ताहिक|हफ़्ते|हफ्ते|सप्ताह|সাপ্তাহিক|সপ্তাহে|viikkovuokr\\p{L}*|veckohyr\\p{L}*|săptămânal\\p{L}*|heti|εβδομαδιαί\\p{L}*|주당|매주|일주일에|每周|每週|一周|一週|毎週|週)(?<between>[^\\d.,;!?、。，；！？\\n]{0,24})$`.normalize("NFC"), "iu");

/** In front of a small amount any word for a week will do: "周租90镑", "herî zêde heftê 155 pound", "I pay weekly, £110". */
const ANY_WEEK_BEFORE = new RegExp(`(?:${WEEK})\\p{L}*,?(?<between>[^\\d.,;!?、。，；！？\\n]{0,24})$`.normalize("NFC"), "iu");

/** "I clean weekly and pay £428" tells two things. */
const AND = /(?<!\p{L})(?:and|but|while|und|aber|et|mais|y|pero|e|ma|i|ale|ve|ama|ja|mutta|og|och|men|en|maar|și|dar|és|и|но|а|і|та|але|و|لكن|ولی|اور|और|लेकिन|এবং|και|và)(?!\p{L})|하고|이고|지만/iu;
/** Money by the week that is no rent: a wage, a pension or the bus fare. */
const NO_RENT = /(?<!\p{L})(?:earn(?:s|ing)?|wages?|salary|income|take home|brings? in|(?:am|are|is|get|gets|(?:i|we|they|he|she)['’](?:m|re|s)) paid|pension|benefits?|allowance|credit|childcare|nursery|food|shopping|travel|fares?|bus|bills?|heating|electric(?:ity)?|council tax|verdien\p{L}*|lohn|gehalt|rente|gagn\p{L}+|salaire|retraite|gan(?:o|amos)|cobr(?:o|amos)|sueldo|salario|pensión|guadagn\p{L}+|stipendio|pensione|zarabia\p{L}+|pensj\p{L}*|emerytur\p{L}*|vydělá\p{L}+|maaş\p{L}*|kazan\p{L}+|заробля\p{L}+|зарплат\p{L}*|пенс\p{L}*|зарабаты\p{L}+|راتب\p{L}*|حقوق|درآمد|वेतन|कमात\p{L}*|loon|palkka\p{L}*|løn|lön|salariu\p{L}*)(?!\p{L})|월급|주급|급여|工资|工資|給料|給与/iu;

const inDigits = (text) => [...plainDigits(text).matchAll(/(?<![\d.,])\d{1,2}[ ,.'’]\d{3}(?!\d)(?:[.,]\d{1,2}(?!\d))?|(?<![\d.,])\d{2,}(?:[.,]\d{1,2}(?!\d))?/g)].map((one) => {
  const plain = one[0].replace(/^(\d{1,2})[ ,.'’](?=\d{3})/, "$1").replace(",", ".");
  return { amount: Number(plain), start: one.index, end: one.index + one[0].length };
});
/** The amounts in a text that could be a rent, such as 428.5 in "£428.50 a month" or 611 in "six hundred and eleven", and where they stand. */
const amountsIn = (text) => [...inDigits(text), ...amountsInWords(text)].sort((a, b) => a.start - b.start);

/** How often an amount is paid, by the words around it: "week", "month" or "". `end` is where those words end. */
function unitOf({ amount, start, end }, text) {
  const behind = BEHIND.exec(text.slice(end));
  if (behind && !WHEN.test(behind[0])) return { unit: behind.groups.week ? "week" : "month", end: end + behind[0].length };
  const [loosely] = (amount < SMALL && LOOSELY.exec(text.slice(end))) || [];
  if (loosely && !WHEN.test(loosely) && !AND.test(loosely.replace(/\beach and every\b|\bi(?= (?:pay|give|owe)\b)/gi, ""))) return { unit: "week", end: end + loosely.length };
  const earlier = text.slice(Math.max(0, start - 48), start);
  const before = BEFORE.exec(earlier) ?? (amount < SMALL ? ANY_WEEK_BEFORE.exec(earlier) : null);
  return { unit: before && !AND.test(before.groups.between) ? "week" : "", end };
}

/** The words around an amount, up to the next "and", comma or full stop. "£98 a week including heating" is still a rent. */
const PART = /[.,;!?、。，；！？\n]|(?<!\p{L})(?:and|und|et|y|e)(?!\p{L})/iu;
const around = ({ start, end }, text) => `${text.slice(0, start).split(PART).at(-1)} ${text.slice(end).split(PART)[0].split(/\b(?:in[ck]l|with|plus)/i)[0]}`;

/** "At most", "up to" and "we can pay" make an amount the limit for the next home. */
const LIMIT = new RegExp(`(?<![\\p{L}\\p{M}])(?:${`
  up to, at most, no more than, max, maximum, maximal, maximaal, höchstens, bis zu, bis(?= ?(?:£|€|\\d|ca|etwa|rund|maximal)), nicht mehr als, nicht über, niet meer dan, inte mer än, ikke mere? end, ikke mer enn, maximum, jusqu'à, au plus, au maximum, pas plus, hasta, como mucho, como máximo, no más, até, no máximo, fino a, al massimo, non più, tot, hoogstens
  do, najwyżej, maksymalnie, nie więcej, cel mult, până la, maxim, en fazla, en çok, azami, högst, upp till, højst, op til, maks, høyst, opptil, enintään, korkeintaan, legfeljebb, maximálně, maximálne, nejvýše, najviac, najviše, največ, maksimalno
  ne daugiau, daugiausia, iki, ne vairāk, līdz, kuni, mitte rohkem, kõige rohkem, maksimum, maksimumi, shumta, щонайбільше, не більше, до, максимум, не больше, най-много, максимално, μέχρι, το πολύ, עד, לכל היותר, على الأكثر, حتى, كحد أقصى, كحد اقصى, بحد أقصى
  mehr als, more than, plus de, más de, mais de, più di, meer dan, mer än, mere end, mer enn, więcej niż, więcej jak, víc než, více než, viac ako, više od, več kot, mai mult de, több mint, többet, fontig, daugiau kaip, daugiau nei, vairāk par, vairāk nekā, больше, більше, повече от, πάνω από, أكثر من, بیشترین, بیشتر از, سے زیادہ, से ज़?्?यादा, এর বেশি, ਤੋਂ ਵੱਧ, થી વધારે, hơn
  ar y mwyaf?, mwy na, hyd at, deri n[ëe], ilaa, ka badan ma, herî zêde, geçmesin, geçmemeli, geçmeyen, sudhi, varaikkum, varai, не надхвърля, не дороже, не дорожче, не выше, не вище, pas dépasser
  تک, तक, ਤੱਕ, સુધી, পর্যন্ত, বেশি পারব না, বেশি না, বেশি নয়, እስከ, በላይ አልችልም, زیاترین, ئەوپەڕی
  حداکثر, تا, زیادہ سے زیادہ, अधिकतम, ज़?्?यादा से ज़?्?यादा, সর্বোচ্চ, ਵੱਧ ਤੋਂ ਵੱਧ, વધુમાં વધુ, அதிகபட்சம், గరిష్టంగా, tối đa, ugu badnaan, hanggang
  olmasın, en geç, asti, ei yli, enimmäismäärä, maksimaalselt, augstākais, nejvýš, највише, најмногу, не повеќе, да(?= ?(?:£|\\d)), не больш, максімум, jo më shumë, לא יותר, पर्यंत, जास्तीत जास्त, (?:पेक्षा )?जास्त (?:नको|नाही|नसावे), सम्म, बढीमा, भन्दा बढी, થી વધારે, વધારે નહીં, மேல் (?:வேண்டாம்|முடியாது|இல்லை)
  వరకు, మించ~, ఎక్కువ వద్దు, ಗರಿಷ್ಠ, ವರೆಗೆ, ವರೆಗೂ, ಹೆಚ್ಚು ಬೇಡ, ಹೆಚ್ಚಿಲ್ಲ, പരമാവധി, വരെ, കൂടുതൽ വേണ്ട, കൂടുതൽ പറ്റില്ല, දක්වා, උපරිම~, වැඩි එපා, වැඩි බැහැ, không quá, là cùng, không hơn, hindi (?:hihigit|lalampas), pinakamataas, pinakamalaki
  sampai, maksimal~, paling (?:banyak|tinggi|mahal), sehingga, tidak lebih, tak lebih, hadi, (?:i|u|li)sizidi, kiwango cha juu, si zaidi, ka badan, ቢበዛ, አይሁን, heta(?= ?(?:£|\\d)), zêdetir na, زۆرترین, زیاتر نا, پورې, زیات نه, მაქსიმუმ, არაუმეტეს, մինչև, առավելագույն~, ոչ ավել[իի]
  qədər, ən çoxu?, maksimum, çox olmasın, fins a, com a màxim, com a molt, no més de, suas (?:le|go dtí), ar a mhéad, níos mó ná, allt að, í mesta lagi, að hámarki, ekki meira, arte, gehienez(?: ere)?, baino gehiago, ata(?= ?(?:£|\\d)), como moito, non máis, nie meer as
`.normalize("NFC").trim().split(/\s*[,\n]\s*/).join("|").replaceAll("~", "[\\p{L}\\p{M}]*")})(?![\\p{L}\\p{M}])|kadar(?!\\p{L})|(?<=[\\p{L}\\p{M}\\d])(?:पर्यंत|मდე|მდე|വരെ|ವರೆಗೆ|വരെയും)(?!\\p{L})|최대|이하|까지|以下|以内|以內|唔好超過|สูงสุด|มากที่สุด|வரை|まで|最大|最多|最高|不超过|不超過|ไม่เกิน`, "iu");
export const isLimit = (text) => LIMIT.test(evenly(text));

/** The rent in a cell of a sheet, by the month and in digits: £425 for "£98 pw" or for "98" in a column of `weekly` rents. "£428 pcm (£98 pw)" has both. A cell without an amount stays as it is. */
export function rentInCell(cell, weekly) {
  const said = cell.normalize("NFC");
  const amounts = amountsIn(said).map((one) => ({ ...one, unit: unitOf(one, said).unit || (weekly ? "week" : "month") }));
  const { amount, unit } = amounts.find((one) => one.unit === "month") ?? amounts[0] ?? {};
  return amount === undefined ? cell : String(unit === "week" ? byMonth(amount) : amount);
}

/** The amounts in a text that could be a rent, by the month, each with the place of its words. */
export function rentsIn(text) {
  const said = text.normalize("NFC");
  return amountsIn(said).map((one) => ({ ...one, ...unitOf(one, said) })).map(({ amount, unit, start, end }) => ({ amount, rent: unit === "week" ? byMonth(amount) : Math.round(amount), start, end }));
}

/** True when a text tells a rent by the week. */
export const isWeekly = (text) => { const said = text.normalize("NFC"); return amountsIn(said).some((one) => unitOf(one, said).unit === "week"); };

/** " (£98 a week)" for the £425 a month that came out of these words, and otherwise nothing. */
export function inWeeks(rent, words) {
  const week = amountsIn(words).find(({ amount }) => byMonth(amount) === rent)?.amount;
  return week ? ` (£${Number.isInteger(week) ? week : week.toFixed(2)} a week)` : "";
}

/**
 * The rent that somebody's words tell, by the month.
 *
 * @param {number|undefined} value what the reader filed
 * @param {string} words the words it filed with it, which stand in the source
 * @param {string} source everything that this person has written, normalized to NFC
 * @returns {{value:number, quote:string}|null|undefined} the rent and the words with their "a
 *   week", null when the value is none of the amounts in the words, or undefined when there is none
 */
export function rentAMonth(value, words, source) {
  const amounts = amountsIn(words);
  if (!amounts.length) return undefined;
  const told = amounts.find(({ amount }) => Math.round(amount) === value || Math.floor(amount) === value) ?? (amounts.length === 1 ? amounts[0] : null);
  if (!told) return null;
  // The unit may stand behind the words that were filed: "£98" out of "£98 a week".
  const all = amountsIn(source).map((one) => ({ ...one, ...unitOf(one, source), after: one.end }));
  const places = [];
  for (let at = source.indexOf(words); at >= 0; at = source.indexOf(words, at + 1)) places.push(...all.filter((one) => one.start === at + told.start));
  const here = places.findLast((one) => one.unit) ?? places.at(-1) ?? { amount: told.amount, unit: "" };
  // Somebody who pays by the week leaves the unit out the second time: "£98 a week, up to £130".
  const weekly = Math.max(0, ...all.filter((one) => one.unit === "week" && !NO_RENT.test(around(one, source))).map((one) => one.amount));
  const isWeek = here.unit === "week" || (!here.unit && here.amount < 2 * weekly);
  const from = here.start === undefined ? -1 : here.start - told.start;
  const quote = here.unit === "week" && from >= 0 ? source.slice(from, Math.max(from + words.length, here.end)) : words;
  return { value: isWeek ? byMonth(here.amount) : Math.round(here.amount), quote };
}
