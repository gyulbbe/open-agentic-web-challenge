// "Dopiero od marca" and "bis Ende Mai": the day that a text with a month in it means, and whether
// it is the first day or the last one, in the languages that this site knows.

import { monthsIn } from "./month-names.js";
import { saysNot } from "./not.js";
import { evenly } from "./spelling.js";
import { oneOf } from "./word-list.js";

const LETTER = "[\\p{L}\\p{M}]";
/** Kannada and Persian now and then have an invisible sign inside a word. */
const IN_WORD = "[\\p{L}\\p{M}\\u200c\\u200d]";
const DAY = "\\d{1,2}(?:\\.?(?:er|º|ª|st|nd|rd|th|-?го|-?ro))?";

/** "The end of", in front of a month or behind it. "Before the end of May" is until its last day, and "before May" is not. A "~" stands for any ending. */
const END = `
  end, ende, fin, fim, fins, finales, finals, finais, final, finalul, fine, eind, einde, koniec, koń~, konc~, kraj~, slutt~, slut, slutet, slutn~, udgangen, utgangen, enden, lopp~, lopu~, lõp~, beig~, pabaig~, sfâr~, sfar~, fund~, d?diwedd, deireadh, lok, loka, vég~, son~
  коне~, конц~, кіне~, кінц~, край~, края, краја, крајот, τέλ~, τελ~, סוף, نهاية, [أا]?واخر, [آا]خر~, پایان, انتهای, پای~, کۆتایی~, अंत~, अन्त~, आख़?िर~, अखेर~, शेवट~, শেষ~, ਅੰਤ~, ਅਖੀਰ~, અંત~, આખર~, இறுதி~, கடைசி~, முடிவ~, చివర~, ఆఖర~, నెలాఖర~
  ಕೊನೆ~, ಅಂತ್ಯ~, അവസാന~, අවසාන~, අග~, መጨረሻ~, ბოლო~, վերջ~, amaiera~, bukaera~, cuối, hết, katapusan, dulo, hulihan, akhir~, penghujung, mwisho, mwishoni, dhammaad~, daw[iî]~`;
/** What may stand between a month and such words as "from" and "until": "do samego początku maja", "till den 31 maj". */
const AROUND = `${END}
  the, beginning, start, middle, first, of, month, dem, den, der, des, zum, zur, in, în, einschließlich, anfang, mitte, erste[nrs]?, la, le, l, el, els, il, los, o, os, a, ao, al, au, à, de, del, dels, della, di, do, dos, d, du, début, mi, milieu, mois, mes, mês, mese, inicios?, início, inizio, principios?, mediados, meados, metà, premier, primer[oa]?, primeiro, primo
  het, van, begin, half, medio, maand, eerste, początk~, połow~, samego, miesiąca, pierwszego, začát~, začiat~, začet~, polovic~, poloviny, měsíce, mesiaca, mj?eseca, početk~, sredin~, prvog, prvního, prvého, början, starten, begyndelsen, begynnelsen, mitten, midten, månaden, måneden, av, af, og, och, med, første, första, byrjun, miðjan, mánaðar, lunii?, luna, lui, începutul, mijlocul, pe
  mēneša, vidum~, sākum~, mėnesio, vidur~, pradži~, fillim~, muajit, muajin, të, te, në, ne, e, fis, mis, ddechrau, ganol, mhí, mí, an, na, thús, lár, y, yr, kuu, kuun, alg~, alu~, kesk~, puoli~, hónap~, elej~, közep~, ay~, baş~, orta~, ilk, meha, meh, serê, destpêk~, nîvê, مانگی, سەرەتای, ناوەڕاستی, د, میاشت~
  месяца, місяця, месеца, самого, начал~, початк~, почетк~, почеток~, середин~, средин~, средат~, первого, першого, на, първи, το, τον, του, την, τις, τα, μήνα, αρχές, μέσα, אמצע, תחילת, חודש, ה, شهر, بداية, منتصف, [أا]وائل, [أا]ول, ماه, اوایل, اواسط, از, ابتدای, کے, کی, مہینے, شروع
  के, की, को, से, سے, ਤੋਂ, महीने, शुरू, शुरुआत, बीच, महिन्याच~, महिना~, सुरुवात~, सुरु, মাসের, শুরু~, মাঝামাঝি, ਦੇ, ਮਹੀਨੇ, ਸ਼ੁਰੂ, ના, મહિના~, શરૂઆત~, மாத~, தொடக்க~, నెల~, ప్రారంభ~, ತಿಂಗಳ~, ಆರಂಭ~, മാസ~, ആദ്യ~, මාස~, මුල~, වලට, ወር, დასაწყის~, თვ~, ամս~, սկզբ~, hasiera~, erdi~, hilabete~, hil~
  đầu, giữa, tháng, ngày, tanggal, awal, pertengahan, bulan, tengah, mwanzo, mwanzoni, katikati, mwezi, wa, ya, tarehe, bilowga, bartamaha, bisha, ang, ng, mag, sa, simula, kalagitnaan, buwan`;

/** A pattern for some words in front of a month, with nothing but such words between the two. Elsewhere "do" and "till" are a "to", and "da" is a "when". What is `joined` stands right before the month, without a space. */
const inFront = (list, joined) => new RegExp(`(?<!${LETTER})(?:${oneOf(list)})[\\s'-]+(?:(?:${oneOf(AROUND)}|${DAY})[\\s.,'-]+){0,5}[בל]?$|(?:${joined})$`, "iu");
/** And one for some words behind it. Many languages write them, or an ending, at the end of the month itself or of its "end". */
const behind = (list, endings) => new RegExp(`^${IN_WORD}*(?:'${IN_WORD}+)?(?:[\\s'-]+(?:${oneOf(AROUND)}|${DAY}${LETTER}*)){0,4}(?:(?:[\\s'-]+|(?<=${IN_WORD}))(?:${oneOf(list)})|(?<=${IN_WORD})'?(?:${endings}))(?!${LETTER})`, "iu");
/** Chinese, Japanese and Korean put the day, or the part of the month, between the month and the words that count. */
const signs = (list) => new RegExp(`^ ?の?(?:初め|始め|はじめ|頭|头|初|上旬|中旬|下旬|半ば|末|底|초|중순|말|\\d{1,2} ?[日号號일])?(?:頃|ごろ|左右|쯤|경)? ?の?(?:${list})`, "u");
/** Thai puts no spaces there. */
const THAI = "(?:ต้น|กลาง|ปลาย|สิ้น|เดือน|วันที่|\\s|\\d)*";
const NOTHING = "(?!)";

const FROM = [inFront(`
  from, after, since, starting, ab, nach, seit, vom, von, à partir, à compter, dès, après, depuis, desde, a partir, después, tras, depois, da, dal, dall, dai, dopo, vanaf, sinds, od, po, począwszy od, din, de la, după, începând cu, från, efter, sedan, fra, etter, siden, alates, pärast, pēc, sākot ar, nuo, nga, pas, prej, ar ôl, wedi
  nakon, poslije, posle, des de, des d, després, dende, despois, ó, tar éis, frá, eftir, с, со, з, із, зі, від, після, от, после, след, од, από, απ, μετά, החל מ, אחרי, מאז, من, بعد, منذ, از, ji, piştî, لە, دوای, له, từ, sau, mula, simula, pagkatapos, mulai, dari, sejak, setelah, selepas, bermula, kuanzia, tangu, baada, laga bilaabo, laga soo bilaabo, ka dib, kadib`,
`(?<!\\p{L}|mhí )(?:no|na|n[ao] \\d{1,2}\\.?|o(?: fis| ddechrau| ganol| ddiwedd| \\d{1,2})+) |[从從自由]\\s*|(?<!\\p{L})[מከ]|(?<!\\p{L})מ(?:תחילת|אמצע|סוף|חודש|ה-?\\d{1,2}) ב?|(?:ตั้งแต่|หลัง(?:จาก)?|เริ่ม(?:จาก)?)${THAI}`),
behind(`
  onwards?, itibaren, beri, sonra, etibarən, başlayaraq, alkaen, lähtien, jälkeen, alates, peale, kezdve, után, aurrera, ondoren, geroztik, ymlaen, से, बाद, पासून, नंतर, देखि, पछि, থেকে, থেকেই, পর, পরে, ਤੋਂ, ਬਾਅਦ, થી, પછી, முதல், பிறகு, నుండి, నుంచి, తర్వాత, ನಂತರ, ಬಳಿಕ, മുതൽ, ശേഷം, සිට, පසු, පසුව, ඉඳන්
  سے, بعد, څخه, وروسته, راهیسې, შემდეგ, հետո, սկսած, ጀምሮ, በኋላ`,
"[dt][ae]n|dən|sta|stä|lta|ltä|ist|t[óőö]l|tik|லிருந்து|ಿಂದ|დან|ից|ەوە"), signs("から|以降|以後|以后|之后|之後|后|後|起|开始|開始|부터|이후")];

const UNTIL = [inFront(`
  until, till, by, to, bis, jusqu, jusque, d'ici, hasta, até, ata, fins, para, entro, fino, sino, tot, tegen, až, până, pana, till, til, indtil, fram till, fram til, fram, innen, kuni, līdz, iki, deri, brenda, tan, teen, hyd, erbyn, go dtí, faoi, heta, hetanî, до, к, μέχρι, έως, ως, עד, حتى, لغاية, لحد, [إا]لى, تا, هەتا, تر, մինչև, մինչ
  đến, tới, hanggang, sampai, hingga, sehingga, hadi, mpaka, kufikia, ifikapo, ilaa, illaa, እስከ`,
`(?<!\\p{L})do (?:(?:samego|koń\\p{L}+|kon[ck]\\p{L}*|kraj\\p{L}*|počát\\p{L}+|začát\\p{L}+|začiat\\p{L}+|začet\\p{L}+|počet\\p{L}+|polo\\p{L}+|sredin\\p{L}+|m\\p{L}*s\\p{L}+|pierwszego|prv\\p{L}+|\\d{1,2}\\.?) )*|[到至]\\s*|(?:ถึง|ภายใน|ไม่เกิน)${THAI}`),
behind(`
  kadar, qədər, değin, dek, kimi, mennessä, asti, saakka, loppuun, lõpuks, arte, bitartean, तक, भीतर, पर्यंत, पर्यन्त, सम्म, भित्र, পর্যন্ত, মধ্যে, অবধি, ਤੱਕ, ਤਕ, ਤੀਕ, સુધી, સુધીમાં, வரை, வரைக்கும், వరకు, వరకూ, లోపు, లోపల, లోగా, కల్లా, ವರೆಗೆ, ವರೆಗೂ, ಒಳಗೆ, വരെ, ഉള്ളിൽ, දක්වා, වෙනකම්, වෙනතුරු, තෙක්, تک, پورې, تر`,
"ig|ini|uni|iks|க்குள்|ೊಳಗೆ|ുള്ളിൽ|നകം|მდე"), signs("まで|以内|内に|为止|為止|까지")];

/** "Vor Oktober" ends in September. "Nicht vor Oktober" begins in October. */
const EARLIER = [inFront(`
  before, vor, avant, antes, abans, prima, przed, voor, vóór, före, innan, før, inden, ennen, enne, pirms, prieš, před, pred, prije, pre, înainte, înaintea, inainte, cyn, roimh, fyrir, sebelum, kabla, ka hor, kahor, bago, berî, beriya, перед, преди, пред, пре, πριν, לפני, قبل, پیش, پێش, بەر لە, trước`,
`ก่อน${THAI}`),
behind(`
  önce, öncesi, evvel, əvvəl, előtt, पहले, पूर्व, आधी, अगोदर, पूर्वी, अघि, अगाडि, আগে, ਪਹਿਲਾਂ, ਪਹਿਲੇ, પહેલાં, પહેલા, முன், முன்பு, முன்னர், ముందు, ముందే, ಮೊದಲು, ಮುನ್ನ, ಮುಂಚೆ, മുമ്പ്, മുൻപ്, කලින්, පෙර, پہلے, قبل, مخکې, baino lehen, aurretik, առաջ, በፊት`,
NOTHING), signs("前(?!面)|以前|之前|이전|전(?!\\p{L})|전에|전까지")];
const AT_ITS_END = [inFront(END, "(?:สิ้น|ปลาย)(?:เดือน|\\s)*"), behind(END, NOTHING), /^ ?の?(?:末|底|말|下旬)/u];

/** Words that say it wherever they stand. */
const anywhere = (list) => new RegExp(`(?<!${LETTER})(?:${oneOf(list)})(?!${LETTER})`, "iu");
const AT_THE_EARLIEST = anywhere("earliest, frühestens, au plus tôt, op zijn vroegst, najwcześniej, nejdříve, najskôr, en erken, tidigast, tidligst, aikaisintaan, legkorábban, най-рано, найраніше, не раньше, не ранее, не раніше, cel mai devreme");
const AT_THE_LATEST = anywhere("latest, spätestens, au plus tard, a más tardar, al más tardar, al più tardi, o mais tardar, uiterlijk, nejpozději, najneskôr, najkasnije, najpozneje, najpóźniej, en geç, ən gec, viimeistään, hiljemalt, legkésőbb, senast, senest, най-късно, найпізніше, не позднее, не позже, не пізніше, το αργότερο, cel târziu, vėliausiai, vēlākais, muộn nhất, paling lambat");

/** Whether one of three patterns finds its words beside a month, and whether a "not" stands next to them: {not}, or undefined. */
function beside([front, back, sign], said, { index, 0: name }) {
  const [before, rest, end] = [said.slice(0, index), said.slice(index), index + name.length];
  const ahead = front.exec(before);
  if (ahead) return { not: saysNot(before.slice(0, ahead.index).trim().split(/\s+/).at(-1)) };
  const [after, signed] = [back.exec(rest), sign.exec(said.slice(end))];
  const next = after ? index + after[0].length : signed ? end + signed[0].length : -1;
  return next < 0 ? undefined : { not: saysNot(said.slice(next).trim().split(/\s+/)[0]) };
}

/** Whether a text means the time before a month: "vor Mai", and not "noch vor Ende Mai". */
const isEarlier = (said, hit) => (Boolean(beside(EARLIER, said, hit)) || isAlbanian(said, hit)) && !beside(AT_ITS_END, said, hit);
/** "Para majit" is before May in Tirana, and "para mayo" is until then in Madrid. */
const isAlbanian = (said, { index }) => /(?<!\p{L})para (?:\d{1,2} )?$/iu.test(said.slice(0, index)) && /^\p{L}+[iu]t(?!\p{L})/u.test(said.slice(index));

/** "From 1 to 20 May" and "5月1日から20日まで" have both days beside one month. */
const TWO_DAYS = [/(?<!\d)\d{1,2}(?!\d)\D{1,12}(?<!\d)\d{1,2}\D{0,5}$/u, /^\D{0,3}\d{1,2}(?!\d)\D{1,8}\d{1,2}(?!\d)/u];

/** "from", "until", "both", or "" for what stands beside one month of a text. */
function wayOf(said, hit) {
  if (TWO_DAYS[0].test(said.slice(0, hit.index)) || TWO_DAYS[1].test(said.slice(hit.index + hit[0].length))) return "both";
  const early = beside(EARLIER, said, hit);
  if (AT_THE_EARLIEST.test(said) || early?.not) return "from";
  if (AT_THE_LATEST.test(said) || early) return "until";
  const [from, until] = [FROM, UNTIL].map((patterns) => beside(patterns, said, hit));
  if (Boolean(from) === Boolean(until)) return from ? "both" : "";
  return from || until.not ? "from" : "until";
}

/** "from" or "until" when a text says only one of them about a day, otherwise "". "Not before April" is from April, and any other "not" leaves it open. */
export function fromOrUntil(text) {
  // Albanian "deri në" is "until" and holds no "not".
  const said = evenly(text).replace(/(?<=(?<!\p{L})deri) n[eë](?!\p{L})/giu, "   ");
  const ways = [...new Set(monthsIn(said).map(({ hit }) => wayOf(said, hit)).filter(Boolean))];
  if (ways.length !== 1 || ways[0] === "both") return "";
  return ways[0] === "until" && saysNot(said) ? "" : ways[0];
}

/** True for "until the end of May" and "from 1 to 20 May": all days that such a text names lie in one month. */
export const namesOneMonth = (text) => new Set(monthsIn(evenly(text)).map(({ month }) => month)).size === 1;

/** "Vor Oktober": the last day before the month or the day that a text names, or undefined. */
export function dayBefore(text) {
  const said = evenly(text);
  const [first] = monthsIn(said);
  const day = first && isEarlier(said, first.hit) ? monthDay(text) : undefined;
  return day && new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
}

/**
 * The day that a text with a month in it means, as YYYY-MM-DD, or undefined. Without a day it is
 * the first of the month, or its last one for somebody who can move `until` then. The town lives
 * in 2027.
 */
export function monthDay(text, until = false, year = 2027) {
  const said = evenly(text);
  const found = monthsIn(said);
  if (!found.length || (until && found.some(({ hit }) => isEarlier(said, hit)))) return undefined;
  const { hit, month } = found.at(until ? -1 : 0);
  const [before, after] = [said.slice(0, hit.index), said.slice(hit.index + hit[0].length)];
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const day = Number(/(?<!\d)(\d{1,2})(?:\.º?|º|er|st|nd|rd|th|-?го|-?ro)? ?(?:de |di |of )?$/u.exec(before)?.[1] ?? /^ ?(\d{1,2})(?: ?[日일]|(?!\d)(?=\.?(?:[\s\p{P}]*$|[,;)]| ?d\.|[-–]\p{L})))/u.exec(after)?.[1]);
  return `${year}-${String(month).padStart(2, "0")}-${String(day >= 1 && day <= last ? day : until ? last : 1).padStart(2, "0")}`;
}
