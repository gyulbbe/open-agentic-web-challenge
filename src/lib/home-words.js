// The words for what a home has, in the languages that this site knows: its bedrooms, floors,
// stairs and lift, a garden or a balcony. their-words.js looks for them in what people write.
// All of them are parts of patterns without accents, so a text has to go through `bare` first.

import { END, oneOf } from "./word-list.js";

const [NO_ACCENT, WITH_ACCENT] = ["ldoiLDOI", "łđøıŁĐØİ"];
/** Many people leave the accents out: "z jedna sypialnia", "πρωτος οροφος". Every letter keeps its place. */
export const bare = (text) => text.normalize("NFC").replace(/[\p{Script=Latin}\p{Script=Greek}]/gu, (letter) => NO_ACCENT[WITH_ACCENT.indexOf(letter)] ?? letter.normalize("NFD")[0]);

const words = (list) => oneOf(bare(list));
export const OPEN = "(?<![\\p{L}\\p{M}])";
export const CLOSED = "(?![\\p{L}\\p{M}])";

export const BEDROOM = words(`
  bed-? ?rooms?, beds?, schlafzimmer, slaapkamers?, soveværelser?, sovrum${END}, soverom${END}, chambres?, habitaci[oó]n(?:es)?, dormit[oó]a?r${END}, recámaras?, quartos?, camer[ae](?: da letto)?, stanz[ae](?: da letto)?
  sypialni${END}, ložnic${END}, spáln${END}, spavać${END} sob${END}, spalnic${END}, hálószob${END}, hálós?, makuuhuone${END}, magamistoa${END}, miegam${END}, guļamistab${END}, dhoma${END} gjumi, dhom[eë]${END} gjumi
  yatak oda${END}, yatak odalı, od${END} razan${END}, y?stafell${END} wely, qol(?:ka)?(?: jiif)?${END}, phòng ngủ, kwarto, silid-tulugan, kamar tidur
  спал(?:ь|ен|н)${END}, спальн${END}, υπνοδωμ${END}, κρεβατοκ${END}, חדרי? שינה, غرف${END} نوم, [أا]وض${END} نوم, اتاق خواب, خواب${END}, بیڈ ?روم${END}, ژووری نووستن${END}
  ब[ेै]ड ?र[ूु]म${END}, शयनकक्ष${END}, सोने (?:का|के|वाला|वाले) कमर${END}, झोपण्याच${END} खोल${END}, सुत्ने कोठ${END}, বেড ?রুম${END}, শো(?:বার|য়ার|য়ার) ঘর${END}, ਬੈ[ੱੰ]?ਡ ?ਰੂਮ${END}, ਸੌਣ ਵਾਲ${END} ਕਮਰ${END}, બેડ ?રૂમ${END}, શયનખંડ${END}
  படுக்கை(?:ய| அ)ற${END}, పడక ?గద${END}, బెడ్[ \u200c]?రూ${END}, ಮಲಗುವ ಕೋಣೆ${END}, ಬೆಡ್[ \u200c]?ರೂ${END}, കിടപ്പുമുറ${END}, ബെഡ്[ \u200c]?റൂ${END}, නිදන කාමර${END}, መኝታ (?:ክፍ|ቤት)${END}
  magamistu${END}, спаваћ${END} соб${END}, спална соба, спални соби, y?stafell${END} g?wely, llofft${END}, habitacio(?:ns)?, sh?eomra${END} leapa, svefnherberg${END}, logel${END}, bilik tidur, (?:chumba|vyumba)(?: \\p{L}+)? [cv]ha? kulala, vyumba(?: \\p{L}+)? vya kulala, yataq ota${END}
  ژووری (?:نووستن|نوستن|خەوتن|خەو)${END}, د خوب (?:خون|کوټ)${END}, سونے ک[اے] کمر${END}, საძინებ${END}, ննջ(?:ասենյակ|արան)${END}`);
export const BEDROOM_SIGNS = "침실|방|寝室|ベッドルーム|部屋|卧室|臥室|睡房|房(?![租子价])|室|ห้องนอน";

export const PERSON = words(`
  people, persons?, person(?:en|er|as|e|es|ne)?, personnes?, pessoas, persoas, mense, bob[ol]?l, watu, manns, manna, pertsona${END}, (?<=(?:du|sê|çar|pênc|şeş|\\d) )kes, nəfər${END}, persoane, adults?, os[oóe]b${END}, lid[ieé], ľud${END}, ljudi, žmon${END}, cilvēk${END}, inimes${END}, henkeä, henkilö${END}, fő(?:s|re|vel|nek)?, kişi${END}, veta, kes[aë], người, orang, tao, qof${END}
  човек${END}, луѓе, лица, особ${END}, אנשים, کەس${END}, کسان, మనుషు${END}, ಜನ${END}, പേർ${END}, ആളുകൾ, දෙනෙක්${END}, දෙනා${END}, ადამიან${END}, հոգի${END}, մարդ${END}
  человек${END}, люд${END}, осіб, душ${END}, άτομα, נפשות, [أا]شخاص, [أا]فراد, نفر${END}, لوگ${END}, लोग${END}, ज[नण]${END}, জন${END}, ਜੀਅ, ਜਣੇ, ਲੋਕ, લોકો, જણ${END}, பேர்${END}, మంది, ሰዎች`);
/** The children of "아이 두 명", "子ども2人" and "ลูกสองคน" are not all who live there. */
export const PERSON_SIGNS = "(?<!(?:아이|애|자녀|딸|아들|손주) ?(?:한|두|세|네|다섯|[1-5])? ?)명|식구|인(?! ?실)|(?<!(?:子ども|子供|こども|娘|息子|孫)(?:が|は)?[一二三四五1-5]?)人|口|(?<!(?:ลูก|ลูกสาว|ลูกชาย|เด็ก|หลาน) ?(?:เล็กๆ?|อีก)? ?(?:หนึ่ง|สอง|สาม|สี่|ห้า|[1-5])? ?)คน(?!เดียว|ละ|แก่|ชรา|พิการ|งาน|อื่น)";

/** Floors that somebody counts, for the languages where the same word with a number behind it, or "the second", is one floor of the house. */
const SO_MANY_FLOORS = `
  (?<=(?:satu|dua|tiga|empat|\\d) )(?:lantai|tingkat), (?<=(?:một|hai|ba|bốn|\\d) )(?:tầng|lầu), (?<=(?:isang|dalawang|tatlong|apat na|\\d) )palapag, ghorofa(?= (?:moja|mbili|tatu|nne|\\d)), (?<=(?:jedan|dva|tri|četiri|\\d) )sprata?, (?<=(?:eno|dve|dveh|tri|treh|štiri|\\d) )nadstropj~
  (?<=(?:un|dau|tri|\\d) )lawr, (?<=(?:bir|iki|üç|dörd|\\d) )mərtəbə~, (?<=(?:aon|dhá|trí|ceithre|\\d) )n?urlár, (?<=(?:eina|tvær|þrjár|fjórar|\\d) )hæð(?:ir)?, (?<=(?:bi|hiru|lau|\\d) )(?:solairu|pisu), (?<=(?:један|два|три|четири|\\d) )спрата?, (?<=(?:еден|два|три|четири|\\d) )ката?
  (?<=(?:एक|दोन|तीन|चार|\\d) )(?:मजल|माळ)~, (?<=(?:एक|दुई|तीन|चार|\\d) )तल~, (?<=(?:ఒక|రెండు|మూడు|నాలుగు|\\d) )అంతస్త~, (?<=(?:ಒಂದು|ಎರಡು|ಮೂರು|ನಾಲ್ಕು|\\d) )ಮಹಡ~, (?<=(?:ഒരു|രണ്ട്|രണ്ടു|മൂന്ന്|മൂന്നു|നാല്|നാലു|\\d) )നില~, (?:තට්ටු|මහල්)(?= (?:එක|දෙක|තුන|හතර))
  (?<=(?:አንድ|ሁለት|ሦስት|ሶስት|አራት|\\d) )ፎቅ, (?<=(?:یەک|دوو|سێ|چوار|\\d) )نهۆم, (?<=(?:یو|دوه|درې|څلور|\\d) )پوړ(?:ه|ونه)?, (?<=(?:ერთი?|ორი?|სამი?|ოთხი?|\\d) )სართულ~, (?<=(?:մեկ|երկու|երեք|չորս|\\d) )հարկ`;
/** What is climbed: flights of stairs, or the floors above the ground. */
export const FLIGHT = words(`
  flights?, floors?, storeys?, stor(?:y|ies), trepp${END}, stock${END}, etage${END}, étages?, (?<!un )pisos?, un piso(?= de escaler), plantas?, tramos?, lanços?, lances?, andar(?:es)?, pian[io], ramp[ae], pi[eę]tr${END}, etaj${END}, verdieping(?:en|s)?, trap(?:pen?)?, trapp(?:or|er), trapp[ae]?(?= (?:upp|opp?)), etasj${END}
  patr${END}, poschod${END}, kat${END}, emelet${END}, kerros${END}, kerro${END}, korrus${END}, aukšt${END}, stāv${END}, qat, dabaq${END}
  поверх${END}, этаж${END}, етаж${END}, ορόφ${END}, קומות, طابق${END}, طوابق, أدوار, طبقه${END}, منزل${END}, मंज़?िल${END}, তলা${END}, ਮੰਜ਼?ਿਲ${END}, માળ${END}, மாடி${END}, ${SO_MANY_FLOORS}`);
export const FLIGHT_SIGNS = "층|階段|階分?|[层層][楼樓]梯|[楼樓]梯|[几哪][楼樓层]|(?<=(?:หนึ่ง|สอง|สาม|สี่|ห้า|\\d) ?)ชั้น";

/** The first to the fifth, for the languages in which the first floor is the ground. */
const FROM_THE_GROUND = [
  // Ukrainian, Russian, Finnish, Estonian, Latvian, Lithuanian and Norwegian.
  [["перш", "перв", "ensimmäi", "esime", "pirm", "først"], ["друг", "втор", "toi[ns]", "tei[ns]", "otr", "antr", "andre"], ["трет", "kolma", "treš", "treč", "tredje"], ["четв[её]рт", "neljä(?:nn|s)", "nelja", "ceturt", "ketvirt", "fjerde"], ["п['’]?ят", "viide", "viie", "piekt", "penkt", "femte"]]
    .map((starts, i) => `(?:${OPEN}(?:${starts.join("|")})${END}|(?<!\\d)${i + 1}(?:\\.|-?(?:й|му|м|ом|ий|го|ше|ой)(?!\\p{L}))?) (?:поверс|поверх|этаж|kerro|korrus|stāv|aukšt|etasj)${END}|${OPEN}(?:этаж|поверх) (?:${starts.slice(0, 2).join("|")}|${i + 1})${END}`),
  // Korean, Japanese, the Chinese of the mainland, and Vietnamese. In Hong Kong 三樓 is three floors up.
  ["1일", "2이", "3삼", "4사", "5오"].map((signs) => `(?<!\\d)[${signs}]층`),
  ["1１一", "2２二", "3３三", "4４四", "5５五"].map((signs) => `(?<!\\d)[${signs}](?:階(?!段|分)|楼(?!梯))`),
  ["1|một", "2|hai", "3|ba", "4|tư|bốn", "5|năm"].map((signs) => `${OPEN}tầng (?:${signs})(?![\\p{L}\\d])`),
  // Thai, Indonesian, Filipino, Azerbaijani, Georgian and Armenian.
  ["1|หนึ่ง", "2|สอง", "3|สาม", "4|สี่", "5|ห้า"].map((signs) => `ชั้น(?:ที่)? ?(?:${signs})(?!\\d)`),
  ["(?:satu|pertama|1)", "(?:ke)?(?:dua|-?2)", "(?:ke)?(?:tiga|-?3)", "(?:ke)?(?:empat|-?4)", "(?:ke)?(?:lima|-?5)"].map((names) => `${OPEN}lantai ${names}(?![\\p{L}\\d])`),
  ["unang|una|ika-?1|1st", "(?:ika|panga)lawang|ika-?2|2nd", "(?:ika|panga)tlong|ika-?3|3rd", "(?:ika|pang-?)apat na|ika-?4 na|4th", "(?:ika|pan)limang|ika-?5|5th"].map((names) => `${OPEN}(?:${names}) palapag`),
  ["birinci|1-ci", "ikinci|2-ci", "üçüncü|3-cü", "dördüncü|4-cü", "beşinci|5-ci"].map((names) => `(?<![\\p{L}\\p{M}\\d])(?:${names}) mərtəbə${END}`),
  ["პირველ", "მეორე", "მესამე", "მეოთხე", "მეხუთე"].map((name, i) => `${OPEN}(?:${name}${END}|მე-?${i + 1}) სართულ${END}`),
  ["առաջին", "երկրորդ", "երրորդ", "չորրորդ", "հինգերորդ"].map((name, i) => `(?<![\\p{L}\\p{M}\\d])(?:${name}|${i + 1}-րդ) հարկ${END}`),
  // Bengali has one word for "on the second storey".
  ["একতল", "দোতল|দোতাল|দুতল|দ্বিতীয় তল", "তিনতল|তেতল|তৃতীয় তল", "চারতল|চতুর্থ তল", "পাঁচতল|পঞ্চম তল"].map((starts) => `${OPEN}(?:${starts})${END}`),
];
export const FLOORS_FROM_THE_GROUND = [0, 1, 2, 3, 4].map((flights) => new RegExp(bare(FROM_THE_GROUND.map((names) => names[flights]).join("|")), "iu"));

/** The third floor in the languages that count as Britain does, from the one above the ground. */
const ORDINAL = [
  "first, 1st, erste${END}, premier, 1er, primer[oa]?, primeir[oa], prim[oa], eerste, pierwsz${END}, prvn${END}, prv${END}, první${END}, první, első${END}, birinci, primul, întâi, първ${END}, πρώτο${END}, πρωτο${END}, الأول, اول, पहली, پہلی, cyntaf, i parë, e parë, først${END}, прв${END}, ה?ראשונה, पहल[ाे], पहिल${END}, फ़?र्स्ट, ਪਹਿਲ${END}, પહેલ${END}, முதல்${END}, మొదటి, ಮೊದಲ${END}, ഒന്നാം, ഒന്നാമത്തെ, පළමු${END}, kwanza, koowaad, አንደኛ, ch?éad, lehen${END}",
  "second, 2nd, zweite${END}, deuxième, 2e, segund[oa], second[oa], tweede, drug${END}, druh${END}, második${END}, ikinci, doi(?:lea)?, втор${END}, δεύτερο${END}, δευτερο${END}, الثاني, دوم, दूसरी, دوسری, ail, i dytë, e dytë, anden, друг(?:и|ом|ог|оме)(?= спрат), ה?שניי?ה, दूसर[ाे], दुसर${END}, दुसऱ${END}, सेकंड, सेकेंड, ਦੂਜ${END}, બીજ${END}, இரண்டா${END}, రెండ[ోవ]${END}, ಎರಡನ${END}, രണ്ടാം, രണ്ടാമത്തെ, දෙව${END}, pili, labaad, ሁለተኛ, dara, bigarren${END}, segon",
  "third, 3rd, dritte${END}, troisième, 3e, tercer[oa]?, terceir[oa], terz[oa], derde, trzeci${END}, třetí${END}, tret${END}, treć${END}, harmadik${END}, üçüncü, trei(?:lea)?, трет${END}, τρίτο${END}, τριτο${END}, الثالث, سوم, तीसरी, تیسری, trydydd, i tretë, e tretë, tredje, tretj${END}, трећ${END}, ה?שלישית, तीसर[ाे], तिसर${END}, तिसऱ${END}, थर्ड, ਤੀਜ${END}, ત્રીજ${END}, மூன்றா${END}, మూడ[ోవ]${END}, ಮೂರನ${END}, മൂന്നാം, മൂന്നാമത്തെ, තෙව${END}, තුන්ව${END}, tatu, saddexaad, ሦስተኛ, ሶስተኛ, tríú, hirugarren${END}",
  "fourth, 4th, vierte${END}, quatrième, 4e, cuart[oa], quart[oa], vierde, czwart${END}, čtvrt${END}, štvrt${END}, četvrt${END}, negyedik${END}, dördüncü, patru(?:lea)?, четвърт${END}, τέταρτο${END}, τεταρτο${END}, الرابع, چهارم, चौथी, چوتھی, pedwerydd, i katërt, e katërt, fjerde, četrt${END}, четврт${END}, ה?רביעית, चौथ[ाे], चौथ्या, फ़?ोर्थ, ਚੌਥ${END}, ચોથ${END}, நான்கா${END}, నాలుగ[ోవ]${END}, ನಾಲ್ಕನ${END}, നാലാം, നാലാമത്തെ, හතරව${END}, සිව්ව${END}, nne, afraad, አራተኛ, ceathrú, laugarren${END}, quart",
  "fifth, 5th, fünfte${END}, cinquième, 5e, quint[oa], vijfde, piąt${END}, pát(?!r)${END}, piat${END}, pet[ioa]${END}, ötödik${END}, beşinci, cinci(?:lea)?, пет${END}, πέμπτο${END}, πεμπτο${END}, الخامس, پنجم, पाँचवीं, پانچویں, pumed, i pestë, e pestë, femte, vyfde, пет${END}, ה?חמישית, पाँचव${END}, पांचव${END}, पाचव${END}, ਪੰਜਵ${END}, પાંચમ${END}, ஐந்தா${END}, ఐద[ోవ]${END}, ಐದನ${END}, അഞ്ചാം, അഞ്ചാമത്തെ, පස්ව${END}, tano, shanaad, አምስተኛ, cúigiú, bosgarren${END}, cinqu?è",
].map((names) => words(names.replaceAll("${END}", END)));
export const ORDINALS = ORDINAL.map((name, i) => new RegExp(`${OPEN}(?:${name}|(?<!\\d)${i + 1}[.ºª°]?)(?![\\p{L}\\p{M}\\d])`, "giu"));
export const STOREY = words(`
  floor, vloer, stock${END}, obergeschoss, (?<=\\. ?)og(?! ?\\d), etage, étage, (?<!un )piso, planta, andar, piano, verdieping, pi[eę]tr${END}, etaj${END}, patr${END}, poschod${END}, kat${END}, emelet${END}, етаж${END}, όροφο${END}, οροφο${END}, sal, llawr
  الطابق, الدور, طبقه, मंज़?िल${END}, منزل${END}`);
/** Words that name a storey only beside "the second": a Catalan "pis" is a flat too. */
const BESIDE_ORDINALS = words(`
  (?<=(?:ersten|zweiten|dritten|vierten|fünften|[1-5]\\.) ?)og, [בל]?קומה, طبقهٔ, طبقهی, nadstropj${END}, sprat${END}, спрат${END}, кат(?:от|ови)?, फ़?्?लोर, माल[ाे], मजल${END}, ਮੰਜ਼?ਿਲ${END}, માળ${END}, மாடி${END}, தள${END}, అంతస్త${END}, ಮಹಡ${END}, നില${END}, මහල${END}, තට්ටු${END}
  ghorofa, dabaq${END}, ፎቅ, h?urlár, lawr, pis, solairu${END}, pisu${END}, lầu`);
export const STOREYS = new RegExp(`${OPEN}(?:${STOREY}|${BESIDE_ORDINALS})(?![\\p{L}\\p{M}\\d])`, "giu");

export const GROUND = new RegExp(`${OPEN}(?:${words(`
  ground floor, erdgeschoss, eg, parterre, hochparterre, rez[- ]de[- ]chaussée, rdc, planta baja, un bajo, piso bajo, r[eé]s[- ]do[- ]ch[aã]o, t[eé]rreo, pian ?terreno, piano terra, begane grond, grondvloer, parter${END}, zemin kat${END}, giriş kat${END}
  bottenvåning${END}, stueetage${END}, bottenplan, pohjakerro${END}, földszint${END}, přízem${END}, prízem${END}, prizem${END}, партер${END}, ισόγει${END}, ισογει${END}, קומת קרקע, (?:الطابق|الدور) الأرضي, (?:ال)?[أا]رضي, همکف, گراؤنڈ فلور
  ग्राउंड फ़?्?लोर, ग्राउन्ड फ़?्?लोर, भूतल, (?:निचली|नीचे की|नीचे वाली) म[ंँ]?ज़?़?िल, तळमजल${END}, भु[इई][ँं]?तल${END}, নিচ ?তলা${END}, নিচের তলা${END}, গ্রাউন্ড ফ্লোর, ਗਰਾਊ?ਂ?ਡ ਫ਼?ਲੋਰ, ਹੇਠਲੀ ਮੰਜ਼?ਿਲ, ભોંયતળિ${END}, ગ્રાઉન્ડ ફ્લોર, தரை(?:த்| )?தள${END}, గ్రౌండ్ ఫ్లోర్${END}, కింది అంతస్త${END}
  ನೆಲ ?ಮಹಡ${END}, താഴത്തെ നില${END}, ഗ്രൗണ്ട് ഫ്ലോ${END}, බිම් (?:මහල|තට්ටු)${END}, ምድር ቤት${END}, መሬት (?:ላይ|ቤት), პირველ${END} სართულ${END}, առաջին հարկ${END}, գետնահարկ${END}, نچلی منزل, نهۆمی (?:زەمین|زەوی|خوارەوە)${END}, (?:ځمکنی|لاندې|لاندینی) پوړ
  tầng trệt, dabaqa (?:dhulka|hoose), përdhes${END}, kati${END} përdhe, l?lawr gwaelod, qata (?:erd|jêr)${END}, birinci mərtəbə${END}, markplan${END}, gatuplan${END}, grunnplan${END}, bakkeplan${END}, gateplan${END}, stuelejlighed${END}, maantaso${END}, maan tasa${END}, katutaso${END}, pritličj${END}, призем(?:ље|љу|ен|ни|је|ие)${END}
  planta baixa, baixos, bunurlár, urlár na talún, jarðhæð${END}, beheko (?:solairu|pisu)${END}, lantai (?:dasar|bawah|satu|1), tingkat bawah, aras bawah, ghorofa ya chini, sakafu ya chini, unang palapag`)})${CLOSED}|ชั้นล่าง|ชั้นหนึ่ง|ชั้น ?1(?!\\d)|底层|底層|地下[单單]位|住(?:喺|在)?地下(?![室鐵铁])`, "iu");
/** Floors in languages for which code cannot tell how many flights lead up to them. */
export const OTHER_STOREYS = new RegExp(`${OPEN}(?:${words(`
  våning${END}, sprat${END}, спрат${END}, nadstropj${END}, кат(?:от|ови)?(?!\\p{L}), फ़?्?लोर, माल[ाे](?![\\p{L}\\p{M}]), मजल${END}, तल(?:्ल)?[ाे](?:मा|को|बाट|देखि|सम्म|मुनि)?(?![\\p{L}\\p{M}]), தள${END}, అంతస్త${END}, ಮಹಡ${END}, നില(?:യിൽ|യിലാ|യാണ്|കൾ|യും|യിലെ)?(?![\\p{L}\\p{M}]), තට්ටු${END}, මහල${END}, ፎቅ${END}, სართულ${END}, հարկ(?:ում|ի|ը|եր|երում)?(?!\\p{L}), [ובהל]?קומ(?:ה|ת)
  mərtəbə${END}, نهۆم${END}, qat[ae]${END}, پوړ${END}, solairu${END}, pisu${END}, urlár${END}, hurlár, hæð${END}, palapag, lantai, tingkat, ghorofa${END}, lầu(?= ?\\d), (?<=(?:ail|trydydd|pedwerydd|un|dau) )lawr, (?<=(?:segon|tercer|quart|primer) )pis`)})|[二三四五六七八九十\\d] ?[樓楼层層]|ชั้น`, "iu");

const STAIRS = words(`
  stairs, steps, trappe, treppen?, stufen, escaliers?, marches, (?<=(?<!\\p{L})(?:une?|aucune|seule|petite) )marche(?!\\p{L}), escaleras?, escadas?, scale, schod${END}, sch[uů]d${END}, trap(?:pen)?, trapp(?:or|er|a)?, portai${END}, lépcső${END}, stepenic${END}, stopnic${END}, laipt${END}, kāp${END}, trepp${END}, merdiven${END}, scări, scari
  сход${END}, лестниц${END}, ступен${END}, стълб${END}, стъпал${END}, степениц${END}, скали(?:те)?(?!\\p{L}), σκάλ${END}, σκαλ${END}, [ובהל]?מדרגות, (?:ال|ب|و)?درج(?!ة), (?:ال)?سلالم, (?:ال|ب)?سلم(?!\\p{L}), پله${END}, راه‌?پله${END}, سیڑھ${END}, زین[ېوه]${END}, پوړۍ
  सीढ़?ि?${END}, सि[ँं]ढी${END}, भर[्\u200d]*याङ${END}, जिन[ाे]${END}, पाय(?:ऱ्|र्\u200d?)य${END}, সি[ঁ]?ড়ি${END}, সি[ঁ]?ড়ি${END}, ਪੌੜੀ${END}, દાદર${END}, સીડી${END}, પગથિય${END}, படி${END}, మెట్ల${END}, ಮೆಟ್ಟಿಲ${END}, പടി(?!ഞ്ഞാ)${END}, കോണിപ്പട${END}, ഗോവണ${END}, පඩි${END}, තරප්පු${END}, ደረጃ${END}
  cầu thang, bậc thang, thang bộ, jaranjar${END}, shkall${END}, g?risiau, escalon(?:es)?, degraus?, gradin[io], trepte, basamak${END}, portaa${END}, rappus${END}, trepi${END}, stub(?:e|ama|išt${END})(?!\\p{L}), escales, gra[oó]ns, escaleiras?, chanzos?, staighr${END}, tröppu(?:r|m), eskailer${END}
  tangga${END}, hagdan${END}, ngazi, derenc${END}, derince${END}, pêlekan${END}, pillə${END}, پلیکان${END}, پەیژ${END}, قادرم${END}, კიბე${END}, աստիճան${END}`);
export const STAIRS_AT_ALL = new RegExp(`${OPEN}(?:${STAIRS})|계단|階段|楼梯|樓梯|台阶|台階|บันได`, "iu");

export const LIFT = new RegExp(`${OPEN}(?:${words(`
  lif[tf]${END}, elevator${END}, aufzug${END}, aufzüge, fahrstuhl${END}, ascenseur, ascensor${END}, elevador, wind(?:a|y|ę|ą|zie), asansör${END}, asansor${END}, ashensor${END}, hiss${END}, heis${END}, výtah${END}, výťah${END}, dizal${END}, dvigal${END}, felvonó${END}, wiish${END}, thang máy
  лифт${END}, ліфт${END}, асансьор${END}, ασανσ${END}, ανελκυστ${END}, [ובהלכ]?[ובהלכ]?מעלית, [وب]?(?:ال)?مصعد, [وب]?(?:ال)?[اأآ]سانسي?و?ر, لفٹ, لی?فټ, लिफ़?्?ट${END}, লিফ${END}, ਲਿਫ਼?${END}, લિફ${END}, லி(?:ஃப்|ப்)ட${END}, மின்தூக்கி${END}, లిఫ్ట${END}, ಲಿಫ್ಟ${END}, ലിഫ്റ്റ${END}, ලිෆ්ට${END}, විදුලි සෝපාන${END}, ሊፍት${END}, አሳንሰር${END}
  ئاسانس${END}, مەسعەد, ლიფტ${END}, վերելակ${END}, (?:ber-?)?lif, h?ardaitheoir${END}, igogailu${END}, lyftu, hysbak${END}, hyser${END}`)})|엘리베이터|승강기|엘베|エレベータ|电梯|電梯|升降機|升降机|𨋢|ลิฟ[ตท]์`, "iu");

export const GARDEN = new RegExp(`${OPEN}(?:${words(`
  gardens?, garten, gärten, jardins?, jard[ií]n${END}, jardim, quintal, giardin${END}, tuin(?:tjie|tje)?, trädgård${END}, hage, (?:med|egen|en|lille|stor|uden|og|eller) have, puutarha${END}, ogr[oó]d${END}, zahrad${END}, záhrad${END}, vrt${END}, kert${END}, gr[aă]din${END}, bahçe${END}, sod${END}, dārz${END}, aed${END}, beer${END}, kopsht${END}, baxçe, gardd, vườn
  сад(?!и(?!к))${END}, градин${END}, башт${END}, κήπο${END}, κηπο${END}, κηπάκι${END}, גינה, גן(?= קטן), (?:ال|ب)?حديق[ةه], (?:ال|ب)?جنينة, باغ${END}, باخچ${END}, बगीच${END}, बग[ै]?[ँं]च${END}, बाग${END}, गार्डन${END}, लॉन, करेसाबारी, বাগান${END}, ਬਗੀਚ${END}, ਬਾਗ${END}, ਗਾਰਡਨ, બગીચ${END}, બાગ${END}, ગાર્ડન${END}
  தோட்ட${END}, తోట${END}, గార్డెన్, ತೋಟ${END}, ಉದ್ಯಾನ${END}, (?:പൂന്)?തോട്ട${END}, ഗാർഡ${END}, (?:ගෙ)?වත්ත${END}, የ?አትክልት ቦታ${END}, ጓሮ${END}, ბაღ${END}, այգ${END}, պարտեզ${END}
  gartens, gärtchen, tuin(?:tje|en), haven(?!['’]t), hagen, aia(?:ga|s|ta)?, (?:ng)?ardd, gerddi, jard[ií], jardinet, xard[ií]n${END}, gh?air[dD]ín${END}, garð${END}, lorategi${END}, bağça${END}, baxç${END}, bax(?:ek|ekî)?, bustani, hardin, halamanan, kebun${END}
  (?<=(?:ada|punya|dengan|tanpa|sebuah|mau|perlu|butuh|dan|atau|ingin|memiliki|mempunyai) )taman, taman(?= (?:kecil|sendiri|belakang|atau|dan)(?!\\p{L}))`)})${CLOSED}|정원|마당|庭|花园|花園|สวน`, "iu");
export const BALCONY = new RegExp(`${OPEN}(?:${words(`
  balcon${END}, balcón, balc[oõ]n?es, balk[oó]n${END}, balkong${END}, altan${END}, varanda${END}, veranda${END}, terra[sz]${END}, parveke${END}, erkély${END}, ban công
  балкон${END}, терас${END}, террас${END}, лодж[иі]${END}, μπαλκ${END}, βεράντ${END}, ταράτσ${END}, מרפסת, (?:ال|ب)?شرف[ةه], (?:ال|ب)?بلكون(?:[ةه]|ات)?, تراس, بالکن${END}, بالکون${END}, برنډه, ب[ەا]ڵکۆن${END}, बा?ल्?कनी${END}, बाल्कोनी${END}, बार्दली${END}, कौसी${END}, छज्ज${END}, गॅलरी${END}
  বারান্দা${END}, ব্যালকনি${END}, ব্যালকনি${END}, ਬਾਲਕ${END}, બાલ્ક${END}, ગેલેરી${END}, பால்கனி${END}, బాల్కనీ${END}, బాల్కనీ${END}, ಬಾಲ್ಕನಿ${END}, ബാൽക്കണ${END}, බැල්කනි${END}, በረንዳ${END}, ባልኮኒ${END}, აივ[ა]?ნ${END}, պատշգամբ${END}
  loggia, (?:dach|dak)terra[sz]${END}, teras${END}, terraco, taras(?:u|em|ie|y)?, sacadas?, parvek${END}, rõdu(?:ga|l|d)?, ballkon${END}, verand[ae]${END}, tarrac${END}, falconi, balco, bh?alcóin${END}, svalir, svölum, balkoi${END}, balakoon${END}, b[ae]randa, roshani, baraza, eyvan${END}, eywan${END}, sân thượng`)})${CLOSED}|발코니|베란다|테라스|ベランダ|バルコニー|テラス|阳台|陽台|露台|ระเบียง`, "iu");

export const ANYWHERE = new RegExp(`(?:${words(`
  any (?:area|part|where), n['’]importe (?:quel|où), peu importe, indifferent[ei]?, da igual, cualquier${END}, tanto faz, tanto (?:me|nos) faz, qualquer${END}, qualunque, qualsiasi, egal, wszystko jedno, orice, oriunde, fark etmez, farketmez, olursa olsun, koi bhi, bet kur${END}, bárhol, mindegy
  не має значення, значення не має, неважно, не важно, вс[её] равно, все одно, все едно, οπουδήποτε, οπουδηποτε, אין העדפה, לא משנה, لا يهم, أي منطقة, فرقی نمی, کوئی بھی, कोई भी, যেকোনো, যে কোনো, ਕੋਈ ਵੀ, કોઈ પણ, எந்த${END}
  مهما كان${END}, [أا]ي طابق, 상관 ?없, 아무 ?데나, 아무 ?층, 어디든, どこでも, 都可以, 都行, 无所谓, 無所謂, đâu cũng được
  überall, spielt keine Rolle, donde sea, en cualquier, ovunque, maakt niet uit, waar dan ook, enige (?:vloer|verdieping|area|buurt|gebied|plek), maak nie saak nie, gdziekolwiek, wszędzie, bez znaczenia, obojętn${END}, indiferent, nu contează, neresi olursa, her yer, som helst, ingen roll, lige meget, ligegyldigt, samme hvor, missä tahansa, mikä tahansa, aivan sama, ihan sama
  ükskõik, vienalga, nesvarbu, kdekoli${END}, jakákoli${END}, je mi to jedno, je nám to jedno, kdekoľvek, ktorákoľvek, bilo gdje, bilo koji, bilo koj[ae], svejedno, vseeno, kjerkoli, катерикол${END}, било кој${END}, било где, свеједно, bármelyik, akárhol, kudo, çdo zonë, s['’]ka rëndësi, nuk ka rëndësi, unrhyw, dim ots, áit ar bith, is cuma
  fərqi yoxdur, hər hansı, ferq nake, li ku derê, هەر شوێن${END}, هەر ناوچ${END}, گرنگ نییە, בכל מקום, כל אזור, في أي مكان, أي مكان, هر جا, هرجا, کہیں بھی, कहीं भी, कुठेही, कोणत्याही, कोणताही, जहाँ पनि, कुनै पनि, কোথাও, যেখানেই, ਕਿਤੇ ਵੀ, ગમે ત્યાં, எங்க${END}, ఎక్కడైనా, ఏ ప్రాంత${END}, ಎಲ್ಲಿಯಾದರೂ, ಯಾವ ಪ್ರದೇಶ${END}, എവിടെ${END}, ഏത് (?:സ്ഥല|ഏരിയ|ഭാഗ)${END}, ඕනෑම, የትም, ማንኛውም
  ნებისმიერ${END}, სულ ერთია, ցանկացած, կապ չունի, միևնույնն? է, di mana saja, mana saja, popote, yoyote, lolote, kahit saan, kahit alin, meel kasta, xaafad kasta, อะไรก็ได้, ที่ไหนก็ได้`)})`, "iu");
export const AREA = /area|part of|quartier|zon[ae]|zonë|barrio|bairro|viertel|gegend|stadtteil|dzielnic|okolic|cartier|mahalle|semt|rajon|kerület|környék|alue|område|buurt|wijk|čtvrt|štvrt|oblast|naselj|četvrt|soseska|ardal|ceantar|kawasan|daerah|eneo|xaafad|lugar|taxê?|ərazi|район|квартал|област|насељ|област|περιοχ|πόλη|πολη|אזור|منطقة|منطقه|محله|علاق|ناوچ|इलाक|भाग|परिसर|ठाउँ|এলাকা|ਇਲਾਕ|વિસ્તાર|பகுதி|ప్రాంత|ಪ್ರದೇಶ|സ്ഥല|ഏരിയ|ප්‍රදේශ|ሰፈር|አካባቢ|უბან|თაղամաս|지역|동네|地区|地區|区域|區|エリア|khu|ย่าน/iu;

/** Something is above the ground floor: "dos plantas por encima de la planta baja". */
export const ABOVE = new RegExp(words(`
  above, über, au-dessus, par encima, encima, acima, sopra, powyżej, deasupra, nad, boven, över, over, yläpuolel, felett, üstünde, li ser, mbi, uwch
  над, выше, вище, πάνω, מעל, فوق, بالاتر, اوپر, سەرووی, ऊपर, উপরে, ਉੱਪਰ, ਉਪਰ, ઉપર, மேல, పైన`), "iu");
/** "With a lift it is no problem": this "not" is a yes. */
export const NO_MATTER = /problem|проблем|objec|inconv|gêne|dérang|stör|macht nichts|import|matter|mind|заважа|мешает|בעיה|مشكل|مانع|مشکل|مسئل|हर्ज|दिक्कत|সমস্যা|ਦਿੱਕਤ|વાંધો|பிரச்ச|문제|상관|问题|問題|关系|關係|要紧|要緊|介意|构い|構い|لا بأس|കുഴപ്പമില്ല|വിരോധമില്ല|പ്രശ്നമില്ല|කමක් න|かまいません|かまわな|tidak apa|g?gak apa|masalah|tak apa|tak kisah|ችግር የለም|hakuna (?:shida|tatizo)|pirsgir|کێش|ستونز|اشکال|حرج|ਸਮੱਸਿਆ|समस्या|परेशानी|हरकत नाही|फरक पर्दैन|అభ్యంతర|సమస్య|ಪರವಾಗಿಲ್ಲ|ತೊಂದರೆ|fadhb|arazorik|nevadí|(?<!\p{L})pla (?:ons|my)(?!\p{L})/iu;
/** "Not a building where I would depend on a lift": whoever relies on something says so in the same breath, and its "not" may stand far away. */
export const RELIES = /depend|dependr|abhang|angewiesen|verlass|afhank|aangewezen|zalez|polega|zavis|spoleh|spolieh|priklaus|pasikliau|atkar|palau|soltu|luot|lit[ai] pa|stole pa|beroende|avheng|afhængig|fugg|bizn|bazeaz|fid[ae]|bagl|bagiml|guven|завис|залеж|полаг|покла|довер|довір|разчит|εξαρτ|βασιστ|תלוי|לסמוך|اعتم|متک|وابست|بھروس|انحصار|भरोस|निर्भर|ভরস|নির্ভর|ਭਰੋਸ|ਨਿਰਭਰ|ભરોસ|નિર્ભર|நம்ப|ఆధార|phụ thuộc|의존|믿고|頼|依赖|依賴|指望/iu;

/** Rooms of any kind. Many people count these and not the bedrooms: "dwa pokoje", "3 pièces". */
export const ROOM = new RegExp(`${OPEN}(?:${words(`
  rooms?, bed, zimmer${END}, r[aä]um${END}, pièces?, cuartos?, ambientes?, c[oô]modos?, vani, kamers?, pok[oó]j${END}, poko${END}, camer${END}, oda${END}, rum${END}, rom, vaerelse${END}, huone${END}, szob${END}, izb${END}, sob${END}, kambar${END}, istab${END}, tub${END}
  комнат${END}, кімнат${END}, ста[ия]${END}, δωματι${END}, חדר${END}, غرف${END}, اتاق${END}, کمر${END}, कमर${END}, ঘর${END}, ਕਮਰ${END}, ઓરડ${END}, அறை${END}, గది${END}, ክፍ${END}, phòng`)})|部屋|间|間|居室|[一二两兩三四1-5][室房]|LDK|ห้อง`, "iu");
/** Something outside, whatever it is. */
export const OUTSIDE = new RegExp(`${OPEN}(?:${words(`
  outdoors?, outside, patio, yard, courtyard, roof, green, extérieur${END}, dehors, exterior, aire libre, draußen, freisitz, außen${END}, hof, fuori, esterno, cortile, buiten${END}, zewnątrz, podwór${END}, afară, curte${END}, dışarı${END}, avlu, ulkona, piha${END}, venku, dvor${END}, udvar${END}, kiem${END}
  двор${END}, двір${END}, подвір${END}, αυλή${END}, αυλη${END}, αυλούλ${END}, חצר, حوش, فناء, (?:ال)?ساح[ةه], حیاط${END}, صحن, انګړ, حویلۍ, حەوش${END}, आँगन, आंगन, अंगण${END}, উঠান, উঠোন, ਵਿਹੜ${END}, આંગણ${END}, முற்ற${END}, పెరడ${END}, ಅಂಗಳ${END}, മുറ്റ${END}, මිදුල${END}, ግቢ${END}, ეზო${END}, բակ${END}
  (?:innen|hinter)hof, cour(?!\\p{L}), binnenplaats${END}, binneplaas, agterplaas, innergård${END}, bakgård${END}, uteplats${END}, uteplass${END}, gårdhave${END}, gårdsplads${END}, gårdsrom${END}, takapih${END}, hoov${END}, pagalm${END}, dvůr, oborr${END}, iard, buarth, ch?lós(?!\\p{L}), verönd, bakgarð${END}
  halaman(?! web| ini), laman(?! web), bakuran, uwanja, barxad${END}, daarad${END}, hewş${END}, həyət${END}, sân (?:sau|trước|nhỏ|vườn|riêng|chơi)`)})|야외|외부|室外|院子|庭院|天井|ลานบ้าน|สนามหญ้า`, "iu");
/** Words about who lives there. */
export const FAMILY = new RegExp(`${OPEN}(?:${words(`
  us, me, alone, famil${END}, child${END}, kids?, bab(?:y|ies), toddlers?, sons?, daughters?, wife, husband, partner${END}, mum, mom, mother, dad, father, parents?, brothers?, sisters?, flatmates?, couple, gran, nan, single
  kind(?:er|ern)?, frau, mann, sohn, tochter, mutter, vater, eltern, allein${END}, enfants?, fils, fille, mari, femme, mère, père, seule?, hij[oa]s?, niñ[oa]s?, marido, mujer, esposa, madre, padre, sol[oa], filh[oa]s?, esposo, mãe, pai, sozinh[oa], figli[oa]?, moglie, marito
  kinderen, (?<=(?:mijn|m['’]n|haar|een|de|en) )man, vrouw, zoon, dochter, dziec${END}, mąż${END}, męż${END}, żon${END}, syn${END}, córk${END}, copi${END}, soți${END}, băiat${END}, fiic${END}, çocuk${END}, eşim, oğl${END}, kız${END}, barn${END}, fru, make, laps${END}, vaimo${END}, mies${END}
  manžel${END}, dět${END}, deti, dcer${END}, dcér${END}, syn${END}, rodin${END}, muž${END}, žen${END}, supru[gž]${END}, djec${END}, sin(?:a|ov${END})?, kćer${END}, otrok${END}, hčer${END}, férj${END}, feleség${END}, gyerek${END}, gyermek${END}, fia${END}, lány${END}, család${END}
  vyr(?:as|o|u|ui)?, žmon${END}, vaik${END}, sūn${END}, dukr${END}, šeim${END}, vīr${END}, siev${END}, bērn${END}, dēl(?:s|u|a|am|iem)?, meit${END}, ģimen${END}, mees${END}, naise${END}, abikaasa${END}, poja${END}, poeg${END}, tütr${END}, pere${END}
  burr${END}, grua, gruan, gruaja, fëmij${END}, femij${END}, djal${END}, vajz${END}, nën[aë]${END}, gŵr, gwr, gwraig, plant, mab, merch, teulu, xaas${END}, wiil${END}, gabadh${END}, jin${END}, zarok${END}, kur${END}, keç${END}, mêr${END}, asawa, anak${END}, isteri, suami, mke, mume, watoto, mtoto
  biwi, bachch?[ae]${END}, bet[aei]${END}, pati, patni, maa, baap, dighi, chele, meye, bou, shami, mulgi, mulga, mule, bayko, navra, magan, magal, kuzhandhai${END}, manaivi, kanavar
  дет${END}, діт${END}, дит${END}, муж${END}, чолов${END}, жен${END}, дружин${END}, син${END}, сын${END}, доч${END}, доньк${END}, деца, παιδ${END}, γυναίκ${END}, άντρ${END}, ילד${END}, أولاد${END}, أطفال${END}, زوج${END}, ابن${END}, بچ${END}, همسر${END}, بیٹ${END}, बच्च${END}, पत्नी, पति, बेट${END}, ছেলে${END}, মেয়ে${END}, বাচ্চ${END}, carruur${END}`)})${CLOSED}|아이|남편|아내|아들|딸|혼자|子供|子ども|夫|妻|孩子|老公|老婆|先生|太太`, "iu");
/** Words about time that name no month: "after Christmas", "next month", "in zwei Wochen". */
export const TIME = new RegExp(`${OPEN}(?:${words(`
  weeks?, weke, fortnight, months?, spring, summer, somer, autumn, herfs, kersfees, winter, christmas, easter, new year, tomorrow, woche${END}, monat${END}, frühling, frühjahr, sommer${END}, herbst, weihnacht${END}, ostern, neujahr, semaines?, quinzaine, mois, printemps, été, automne, hiver, noël, pâques
  semanas?, quincena, quinzena, mes(?:es)?, primavera, verano, otoño, invierno, navidad${END}, m[eê]s, verão, verán, outono, natal, settiman${END}, setman${END}, mes[ei], estate, estiu, autunno, tardor, inverno, hivern, natale, nadal, pasqua, weken, maand${END}, lente, zomer, herfst, kerst${END}
  tygod${END}, miesi${END}, wiosn${END}, lat(?:o|em|a), jesien${END}, świ[eę]t${END}, zim(?:a|ą|y|ie|ę|ě|u|i|o|ou)(?!\\p{L}), týd(?:en|n${END}), týžd${END}, měsíc${END}, mesiac${END}, (?<=(?:na|do|od) )jar[aeou]?(?!\\p{L}), let(?:o|e|u|em|om)(?!\\p{L}), podzim${END}, jese[nň]${END}, vánoc${END}, vianoc${END}, velikono${END}, veľk\\p{L}+ noc${END}
  tjed(?:an|n${END}), mj?esec${END}, prolj?eć${END}, ljet(?:o|a|u|om)(?!\\p{L}), boži[ćč]${END}, nov(?:a|e|u|i|o) (?:godin|leto)${END}, teden${END}, tedn${END}, s?pomlad${END}, polet(?:i|ja|je|u)(?!\\p{L}), pozimi, nedel${END}, m[ēė]nes${END}, mēneš${END}, nākammēnes, pavasar${END}, vasar${END}, ruden${END}, ziem(?:a|u|as|os|oje|ai)(?!\\p{L}), ziemassvētk${END}, savait${END}, kalėd${END}
  săptăm${END}, lun[aăi]${END}, primăvar${END}, var[aăi], toamn${END}, iarn${END}, crăciun${END}, (?:de|după|la) pa[sș]ti, hafta${END}, həft${END}, ay${END}, yaz${END}, yay(?:da|ın)(?!\\p{L}), kış${END}, qış${END}, bahar${END}, (?:ilk|son)bahar${END}, payız${END}, y[ıi]lbaş${END}, bayram${END}, novruz${END}
  veck${END}, månad${END}, sommar${END}, uke${END}, uge(?:r|n|rs)?(?!\\p{L}), måned${END}, (?:till|om|på|til) våren, (?:i|till|på|under) höst(?:en)?(?!\\p{L}), høst${END}, forår${END}, efterår${END}, vinter${END}, jul(?:en|a)?(?!\\p{L}), viik${END}, kuukau${END}, (?:ensi|tässä) kuu${END}, kevä${END}, kesä${END}, syksy${END}, talv${END}, joul${END}
  (?:järgmis\\p{L}+|kahe|ühe|paari|selle) kuu${END}, nädal${END}, kevad${END}, suv(?:el|eks|i|e)(?!\\p{L}), sügis${END}, jõul${END}, mánuð${END}, mánað${END}, vik(?:u|ur|na|um)(?!\\p{L}), í vor, vorið, sumar(?:ið|s|inu)?(?!\\p{L}), haust(?:ið|i|s|inu)?(?!\\p{L}), vet(?:ur|r)${END}, jól(?:in|a|um)?(?!\\p{L})
  hónap${END}, (?<=(?:jövő|ezen a|két|pár|három) )h[ée]t${END}, h[ée]t(?= múlva), tavas[sz]${END}, nyár${END}, őssz?el, ősz(?:re|ig)(?!\\p{L}), télen, télre, karácsony${END}, húsvét${END}, muaj${END}, jav(?:ë|a|ës|ësh|ën)(?!\\p{L}), pranver${END}, (?<=(?:këtë|në|gjatë|pas) )ver(?:ë|ës|ën)(?!\\p{L}), vjesht${END}, dim(?:ër|ri)${END}, vitit? (?:të|e) ri
  (?:mis|fis) nesaf, [pb]h?ythefnos, wythnos${END}, g?wanwyn, haf(?!\\p{L}), hydref, g?aeaf, nadolig, mhí(?!\\p{L}), s[eh]?eachtain${END}, sheachtain${END}, earrach, sh?amhradh, fh?ómhar, gh?eimhreadh, hilabete${END}, hilean, aste(?:tan|an|buru\\p{L}+)(?!\\p{L}), udaberri${END}, uda(?:n|ren|rako)(?!\\p{L}), udazken${END}, negu(?:an|ko|ra)(?!\\p{L}), gabon${END}
  meh(?:a|ê|an)(?!\\p{L}), hefte(?:y\\p{L}+)?(?!\\p{L}), bihar${END}, havîn(?:a|ê|an)?(?!\\p{L}), payîz${END}, zivistan${END}, newroz${END}, bulan(?= (?:depan|ini|lagi|hadapan|januari|februari)), minggu, musim${END}, lebaran, (?:hari|selepas|lepas) raya, tahun (?:depan|baru), mwezi, miezi, wiki(?! ?pedia), majira, vuli, kiangazi, masika, krismasi, pasaka
  bisha, bilood, toddobaad${END}, isbuuc${END}, gu['’]ga, xagaa${END}, dayr(?:ta)?(?!\\p{L}), jiilaal${END}, ciidd${END}, buwan, linggo, tag-?(?:init|ulan|lamig|araw), tagsibol, taglagas, pasko, bagong taon, tháng (?:sau|tới|này|trước), tuần, mùa (?:xuân|hè|hạ|thu|đông), tết, giáng sinh
  недел${END}, недељ${END}, тиж${END}, месяц${END}, місяц${END}, месец${END}, седмиц${END}, весн${END}, навесні, пролет${END}, пролећ${END}, лет${END}, літ${END}, влітку, лят[оа]${END}, осен${END}, осін${END}, восени, наесен, јесен${END}, зим${END}, взимку, назима, нов\\p{L}\\p{L}?\\p{L}? (?:год|рок|рік|годин)${END}, рождеств${END}, різдв${END}, колед${END}, божић${END}, пасх${END}, великод${END}
  εβδομ${END}, μήν${END}, άνοιξη, καλοκαίρι${END}, φθινόπωρ${END}, χειμών${END}, χριστούγενν${END}, χριστουγέννων, πάσχα, [ובהלמש]?[ובהל]?(?:חודש|שבוע|אביב|קיץ|סתיו|חורף|פסח|חגים|חנוכה)${END}, ראש השנה
  (?:ال|ب|بال|لل)?(?:شهر|[أا]شهر|[أا]سبوع|[أا]سابيع|ربيع|صيف|خريف|شتا)${END}, (?:ال)?ع[يی]د(?!\\p{L}), رمضان, ر[أا]س السنة, ماه${END}, هفته${END}, بهار, بہار, تابست[او]ن, پاییز, زمست[او]ن, نوروز, سال (?:نو|آینده|دیگه), مہین${END}, ہفت${END}, گرمیوں, سردیوں, خزاں, (?:اگلے|نئے) سال
  مانگ${END}, هەفت${END}, بەهار${END}, هاوین${END}, پایز${END}, زستان${END}, نەورۆز${END}, جەژن${END}, میاشت${END}, اونۍ, اونیو, پسرلي, دوبي, اوړي, په مني, ژمي, اختر
  बहार, मह[ीि]न${END}, हफ़?्?त${END}, हप्ता${END}, सप्ताह${END}, आठवड${END}, वस[ंन]्?त${END}, गर्मियों, गर्मीमा, उन्हाळ${END}, पावसाळ${END}, हिवाळ${END}, पतझड़, शरद${END}, सर्दियों, जाडो${END}, द[ीि]वा[लळ]ी${END}, दस[ैे]ं${END}, दशैं${END}, तिहार${END}, होली, ईद, (?:नए|अगले) साल, नवीन वर्ष, नयाँ वर्ष
  গ্রীষ্ম${END}, মাস${END}, সপ্তাহ${END}, বসন্ত${END}, গরমে${END}, শর[ৎত]${END}, শীত(?:ে|কাল)${END}, ঈদ${END}, প[ূু]জ${END}, (?:নতুন|আগামী) বছর, ਮਹੀਨ${END}, ਹਫ਼?ਤ${END}, ਬਸੰਤ, ਗਰਮੀਆਂ, ਸਰਦੀਆਂ, ਪਤਝੜ, ਵਿਸਾਖੀ, ਦ[ੀਿ]ਵਾਲੀ, ਨਵੇਂ ਸਾਲ, મહિન${END}, અઠવાડિ${END}, વસંત${END}, ઉનાળ${END}, શિયાળ${END}, ચોમાસ${END}, પાનખર${END}, દિવાળી${END}, નવરાત્રિ
  மாத(?!ிர)${END}, வார(?:ம்|த்|ங்)${END}, கோடை${END}, குளிர்கால${END}, மழைக்கால${END}, இலையுதிர்${END}, வசந்த${END}, பொங்கல${END}, தீபாவளி${END}, புத்தாண்டு${END}, నెల${END}, వార(?:ం|ా)${END}, వేసవి${END}, చలికాల${END}, వర్షాకాల${END}, వసంత${END}, శరదృతు${END}, సంక్రాంతి${END}, దసరా${END}, దీపావళి${END}, ఉగాది${END}
  ತಿಂಗಳ${END}, ವಾರ${END}, ಬೇಸಿಗೆ${END}, ಚಳಿಗಾಲ${END}, ಮಳೆಗಾಲ${END}, ವಸಂತ${END}, ದೀಪಾವಳಿ${END}, ಯುಗಾದಿ${END}, മാസ(?!്)${END}, [\\p{L}\\p{M}]*ആഴ്ച${END}, [\\p{L}\\p{M}]+ാഴ്ച${END}, വേന[ൽല]${END}, ശൈത്യ${END}, മഴക്കാല${END}, വസന്ത${END}, ഓണ(?:ം|ത്ത)${END}, വിഷു${END}, මාස${END}, සති${END}, වසන්ත${END}, ගිම්හාන${END}, ශීත${END}, අවුරුද්ද${END}, නත්තල${END}
  [በከለየእ]?(?:ወር|ሳምንት|በጋ|ክረምት|መኸር|ፀደይ|ፋሲካ|ገና|መስከረም|ጥቅምት|ኅዳር|ህዳር|ታኅሣሥ|ታህሳስ|የካቲት|መጋቢት|ሚያዝያ|ግንቦት|ሰኔ|ሐምሌ|ነሐሴ)${END}, თვე${END}, კვირ${END}, გაზაფხულ${END}, ზაფხულ${END}, შემოდგომ${END}, ზამთ${END}, ახალი წლ${END}, შობ${END}, ամիս${END}, ամս${END}, շաբաթ${END}, գարնան${END}, գարուն, ամռ${END}, ամառ${END}, աշն${END}, աշուն, ձմռ${END}, ձմեռ${END}, նոր տար${END}`)
})|개월|(?:다음|이번|내|한|두) ?달|\\d ?주(?! ?일에)|주 ?(?:안에|뒤|후|내|전)|봄(?:에|부터|까지)|여름|가을|겨울|설날|설 (?:전|후|지나|쇠)|추석|연말|내년|올해|새해|[春夏秋冬]|[个個ヶか箇]月|来月|來月|下个月|下個月|週間|周内|周后|下周|下週|礼拜|禮拜|星期|过年|過年|春节|春節|圣诞|聖誕|年底|年初|明年|来年|正月|年明け|年末|เดือน|สัปดาห์|อาทิตย์|ฤดู|หน้า(?:ร้อน|หนาว|ฝน)|ปีใหม่|ปีหน้า|สงกรานต์`, "iu");
