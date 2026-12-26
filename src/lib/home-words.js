// The words for what a home has, in the languages that this site knows: its bedrooms, floors,
// stairs and lift, a garden or a balcony. their-words.js looks for them in what people write.
// All of them are parts of patterns without accents, so a text has to go through `bare` first.

const [NO_ACCENT, WITH_ACCENT] = ["ldoiLDOI", "łđøıŁĐØİ"];
/** Many people leave the accents out: "z jedna sypialnia", "πρωτος οροφος". Every letter keeps its place. */
export const bare = (text) => text.normalize("NFC").replace(/[\p{Script=Latin}\p{Script=Greek}]/gu, (letter) => NO_ACCENT[WITH_ACCENT.indexOf(letter)] ?? letter.normalize("NFD")[0]);

const words = (lists) => bare(lists).trim().split(/\s*[,\n]\s*/).join("|");
export const OPEN = "(?<![\\p{L}\\p{M}])";
export const CLOSED = "(?![\\p{L}\\p{M}])";
/** Any ending that a language adds to a word. */
const END = "[\\p{L}\\p{M}]*";

export const BEDROOM = words(`
  bed-? ?rooms?, beds?, schlafzimmer, slaapkamers?, soveværelser?, sovrum${END}, soverom${END}, chambres?, habitaci[oó]n(?:es)?, dormit[oó]a?r${END}, recámaras?, quartos?, camer[ae](?: da letto)?, stanz[ae](?: da letto)?
  sypialni${END}, ložnic${END}, spáln${END}, spavać${END} sob${END}, spalnic${END}, hálószob${END}, hálós?, makuuhuone${END}, magamistoa${END}, miegam${END}, guļamistab${END}, dhoma${END} gjumi, dhom[eë]${END} gjumi
  yatak oda${END}, yatak odalı, od${END} razan${END}, y?stafell${END} wely, qol(?:ka)?(?: jiif)?${END}, phòng ngủ, kwarto, silid-tulugan, kamar tidur
  спал(?:ь|ен|н)${END}, спальн${END}, υπνοδωμ${END}, κρεβατοκ${END}, חדרי? שינה, غرف${END} نوم, [أا]وض${END} نوم, اتاق خواب, خواب${END}, بیڈ ?روم${END}, ژووری نووستن${END}
  बेड ?रूम${END}, शयनकक्ष${END}, বেড ?রুম${END}, শোবার ঘর${END}, ਬੈ[ੱੰ]?ਡ ?ਰੂਮ${END}, બેડ ?રૂમ${END}, படுக்கையற${END}, పడక ?గద${END}, బెడ్ ?రూ${END}, መኝታ ክፍ${END}, ห้องนอน`);
export const BEDROOM_SIGNS = "침실|방|寝室|部屋|卧室|臥室|睡房|房(?![租子价])|室";

export const PERSON = words(`
  people, persons?, person(?:en|er|as|ne)?, personnes?, pessoas, persoane, adults?, os[oó]b${END}, lid[ií], ľud${END}, ljudi, žmon${END}, cilvēk${END}, inimes${END}, henkeä, henkilö${END}, fő(?:s|re|vel|nek)?, kişi${END}, veta, kes[aë], người, orang, tao, qof${END}
  человек${END}, люд${END}, осіб, душ${END}, άτομα, נפשות, [أا]شخاص, [أا]فراد, نفر${END}, لوگ${END}, लोग${END}, जन${END}, জন${END}, ਜੀਅ, ਜਣੇ, ਲੋਕ, લોકો, જણ${END}, பேர்${END}, మంది, ሰዎች`);
export const PERSON_SIGNS = "명|식구|인(?! ?실)|人|口";

/** What is climbed: flights of stairs, or the floors above the ground. */
export const FLIGHT = words(`
  flights?, floors?, storeys?, stor(?:y|ies), trepp${END}, stock${END}, etage${END}, étages?, (?<!un )pisos?, un piso(?= de escaler), plantas?, tramos?, lanços?, lances?, andar(?:es)?, pian[io], ramp[ae], pi[eę]tr${END}, etaj${END}, verdieping(?:en)?, trap(?:pen)?, trapp(?:or|er)
  patr${END}, poschod${END}, kat${END}, emelet${END}, kerros${END}, kerro${END}, korrus${END}, aukšt${END}, stāv${END}, qat, dabaq${END}
  поверх${END}, этаж${END}, етаж${END}, ορόφ${END}, קומות, طابق${END}, طوابق, أدوار, طبقه${END}, منزل${END}, मंज़?िल${END}, তলা${END}, ਮੰਜ਼?ਿਲ${END}, માળ${END}, மாடி${END}`);
export const FLIGHT_SIGNS = "층|階段?|层楼梯|楼梯|[几哪][楼樓层]";

/** The first to the fifth, for the languages in which the first floor is the ground. */
const FROM_THE_GROUND = [
  // Ukrainian, Russian, Finnish, Estonian, Latvian, Lithuanian and Norwegian.
  [["перш", "перв", "ensimmäi", "esime", "pirm", "først"], ["друг", "втор", "toi[ns]", "tei[ns]", "otr", "antr", "andre"], ["трет", "kolma", "treš", "treč", "tredje"], ["четв[её]рт", "neljä(?:nn|s)", "nelja", "ceturt", "ketvirt", "fjerde"], ["п['’]?ят", "viide", "viie", "piekt", "penkt", "femte"]]
    .map((starts, i) => `(?:${OPEN}(?:${starts.join("|")})${END}|(?<!\\d)${i + 1}(?:\\.|-?(?:й|му|м|ом|ий|го|ше|ой)(?!\\p{L}))?) (?:поверс|поверх|этаж|kerro|korrus|stāv|aukšt|etasj)${END}|${OPEN}(?:этаж|поверх) (?:${starts.slice(0, 2).join("|")}|${i + 1})${END}`),
  // Korean, Japanese, the Chinese of the mainland, and Vietnamese. In Hong Kong 三樓 is three floors up.
  ["1일", "2이", "3삼", "4사", "5오"].map((signs) => `(?<!\\d)[${signs}]층`),
  ["1１一", "2２二", "3３三", "4４四", "5５五"].map((signs) => `(?<!\\d)[${signs}](?:階(?!段)|楼(?!梯))`),
  ["1|một", "2|hai", "3|ba", "4|tư|bốn", "5|năm"].map((signs) => `${OPEN}tầng (?:${signs})(?![\\p{L}\\d])`),
  // Bengali has one word for "on the second storey".
  ["একতল", "দোতল|দোতাল|দুতল|দ্বিতীয় তল", "তিনতল|তেতল|তৃতীয় তল", "চারতল|চতুর্থ তল", "পাঁচতল|পঞ্চম তল"].map((starts) => `${OPEN}(?:${starts})${END}`),
];
export const FLOORS_FROM_THE_GROUND = [0, 1, 2, 3, 4].map((flights) => new RegExp(bare(FROM_THE_GROUND.map((names) => names[flights]).join("|")), "iu"));

/** The third floor in the languages that count as Britain does, from the one above the ground. */
const ORDINAL = [
  "first, 1st, erste${END}, premier, 1er, primer[oa]?, primeir[oa], prim[oa], eerste, pierwsz${END}, prvn${END}, prv${END}, první${END}, první, első${END}, birinci, primul, întâi, първ${END}, πρώτο${END}, πρωτο${END}, الأول, اول, पहली, پہلی, cyntaf, i parë",
  "second, 2nd, zweite${END}, deuxième, 2e, segund[oa], second[oa], tweede, drug${END}, druh${END}, második${END}, ikinci, doi(?:lea)?, втор${END}, δεύτερο${END}, δευτερο${END}, الثاني, دوم, दूसरी, دوسری, ail, i dytë",
  "third, 3rd, dritte${END}, troisième, 3e, tercer[oa]?, terceir[oa], terz[oa], derde, trzeci${END}, třetí${END}, tret${END}, treć${END}, harmadik${END}, üçüncü, trei(?:lea)?, трет${END}, τρίτο${END}, τριτο${END}, الثالث, سوم, तीसरी, تیسری, trydydd, i tretë",
  "fourth, 4th, vierte${END}, quatrième, 4e, cuart[oa], quart[oa], vierde, czwart${END}, čtvrt${END}, štvrt${END}, četvrt${END}, negyedik${END}, dördüncü, patru(?:lea)?, четвърт${END}, τέταρτο${END}, τεταρτο${END}, الرابع, چهارم, चौथी, چوتھی, pedwerydd, i katërt",
  "fifth, 5th, fünfte${END}, cinquième, 5e, quint[oa], vijfde, piąt${END}, pát${END}, piat${END}, pet[ioa]${END}, ötödik${END}, beşinci, cinci(?:lea)?, пет${END}, πέμπτο${END}, πεμπτο${END}, الخامس, پنجم, पाँचवीं, پانچویں, pumed, i pestë",
].map((names) => words(names.replaceAll("${END}", END)));
export const ORDINALS = ORDINAL.map((name, i) => new RegExp(`${OPEN}(?:${name}|(?<!\\d)${i + 1}[.ºª°]?)(?![\\p{L}\\p{M}\\d])`, "giu"));
export const STOREY = words(`
  floor, stock${END}, obergeschoss, (?<=\\. ?)og(?! ?\\d), etage, étage, (?<!un )piso, planta, andar, piano, verdieping, pi[eę]tr${END}, etaj${END}, patr${END}, poschod${END}, kat${END}, emelet${END}, етаж${END}, όροφο${END}, οροφο${END}, sal, llawr
  الطابق, الدور, طبقه, मंज़?िल${END}, منزل${END}`);
export const STOREYS = new RegExp(`${OPEN}(?:${STOREY})(?![\\p{L}\\p{M}\\d])`, "giu");

export const GROUND = new RegExp(`${OPEN}(?:${words(`
  ground floor, erdgeschoss, eg, parterre, hochparterre, rez[- ]de[- ]chaussée, rdc, planta baja, un bajo, piso bajo, r[eé]s[- ]do[- ]ch[aã]o, t[eé]rreo, pian ?terreno, piano terra, begane grond, parter${END}, zemin kat${END}, giriş kat${END}
  bottenvåning${END}, stueetage${END}, bottenplan, pohjakerro${END}, földszint${END}, přízem${END}, prízem${END}, prizem${END}, партер${END}, ισόγει${END}, ισογει${END}, קומת קרקע, (?:الطابق|الدور) الأرضي, (?:ال)?[أا]رضي, همکف, گراؤنڈ فلور
  ग्राउंड फ़?्?लोर, भूतल, নিচ ?তলা${END}, নিচের তলা${END}, ਗਰਾਊਂਡ ਫਲੋਰ, ભોંયતળિ${END}, தரைத்தள${END}, tầng trệt, dabaqa (?:dhulka|hoose), kati${END} përdhes${END}, llawr gwaelod, qata erdê, نهۆمی زەمین${END}`)})${CLOSED}`, "iu");

const STAIRS = words(`
  stairs, steps, treppen?, stufen, escaliers?, marches, (?<=(?<!\\p{L})(?:une?|aucune|seule|petite) )marche(?!\\p{L}), escaleras?, escadas?, scale, schod${END}, sch[uů]d${END}, trap(?:pen)?, trapp(?:or|er|a)?, portai${END}, lépcső${END}, stepenic${END}, stopnic${END}, laipt${END}, kāp${END}, trepp${END}, merdiven${END}, scări, scari
  сход${END}, лестниц${END}, ступен${END}, стълб${END}, σκάλ${END}, σκαλ${END}, מדרגות, درج, سلالم, سلم, پله${END}, سیڑھ${END}, सीढ़?ि?${END}, সিঁড়ি${END}, ਪੌੜੀ${END}, દાદર${END}, படி${END}, cầu thang, jaranjaro${END}, shkall${END}, grisiau`);
export const STAIRS_AT_ALL = new RegExp(`${OPEN}(?:${STAIRS})|계단|階段|楼梯|樓梯|บันได`, "iu");

export const LIFT = new RegExp(`${OPEN}(?:${words(`
  lif[tf]${END}, elevator${END}, aufzug${END}, aufzüge, fahrstuhl${END}, ascenseur, ascensor${END}, elevador, wind(?:a|y|ę|ą|zie), asansör${END}, asansor${END}, ashensor${END}, hiss${END}, heis${END}, výtah${END}, výťah${END}, dizal${END}, dvigal${END}, felvonó${END}, wiish${END}, thang máy
  лифт${END}, ліфт${END}, асансьор${END}, ασανσ${END}, ανελκυστ${END}, מעלית, [وب]?(?:ال)?مصعد, [وب]?(?:ال)?[اأآ]سانسي?و?ر, لفٹ, लिफ़?्?ट${END}, লিফ${END}, ਲਿਫ਼?${END}, લિફ${END}, லிஃப்ட்${END}, లిఫ్ట్, ሊፍት, ئاسانس${END}`)})|엘리베이터|승강기|エレベーター|电梯|電梯|ลิฟต์`, "iu");

export const GARDEN = new RegExp(`${OPEN}(?:${words(`
  gardens?, garten, gärten, jardins?, jard[ií]n${END}, jardim, quintal, giardin${END}, tuin, trädgård${END}, hage, (?:med|egen|en|lille|stor|uden|og|eller) have, puutarha${END}, ogr[oó]d${END}, zahrad${END}, záhrad${END}, vrt${END}, kert${END}, gr[aă]din${END}, bahçe${END}, sod${END}, dārz${END}, aed${END}, beer${END}, kopsht${END}, baxçe, gardd, vườn
  сад(?!и)${END}, градин${END}, κήπο${END}, κηπο${END}, גינה, حديقة, باغ${END}, बगीच${END}, বাগান${END}, ਬਗੀਚ${END}, ਬਾਗ${END}, બગીચ${END}, தோட்ட${END}`)})${CLOSED}|정원|마당|庭|花园|花園`, "iu");
export const BALCONY = new RegExp(`${OPEN}(?:${words(`
  balcon${END}, balcón, balc[oõ]n?es, balk[oó]n${END}, balkong${END}, altan${END}, varanda${END}, veranda${END}, terra[sz]${END}, parveke${END}, erkély${END}, ban công
  балкон${END}, μπαλκ${END}, מרפסת, شرف[ةه], بلكون[ةه], بالکن${END}, बा?ल्?कनी${END}, বারান্দা${END}, ਬਾਲਕ${END}, બાલ્ક${END}, பால்கனி${END}`)})${CLOSED}|발코니|베란다|ベランダ|バルコニー|阳台|陽台`, "iu");

export const ANYWHERE = new RegExp(`(?:${words(`
  any (?:area|part|where), n['’]importe (?:quel|où), peu importe, indifferent[ei]?, da igual, cualquier${END}, tanto faz, tanto (?:me|nos) faz, qualquer${END}, qualunque, qualsiasi, egal, wszystko jedno, orice, oriunde, fark etmez, farketmez, olursa olsun, koi bhi, bet kur${END}, bárhol, mindegy
  не має значення, значення не має, неважно, не важно, вс[её] равно, все одно, все едно, οπουδήποτε, οπουδηποτε, אין העדפה, לא משנה, لا يهم, أي منطقة, فرقی نمی, کوئی بھی, कोई भी, যেকোনো, যে কোনো, ਕੋਈ ਵੀ, કોઈ પણ, எந்த${END}
  مهما كان${END}, [أا]ي طابق, 상관 ?없, 아무 ?데나, 아무 ?층, 어디든, どこでも, 都可以, 都行, 无所谓, 無所謂, đâu cũng được`)})`, "iu");
export const AREA = /area|part of|quartier|zon[ae]|barrio|bairro|viertel|gegend|stadtteil|dzielnic|okolic|cartier|mahalle|semt|rajon|kerület|alue|område|район|квартал|περιοχ|πόλη|πολη|אזור|منطقة|منطقه|محله|علاق|इलाक|এলাকা|ਇਲਾਕ|વિસ્તાર|பகுதி|지역|동네|地区|地區|区域|エリア|khu/iu;

/** Something is above the ground floor: "dos plantas por encima de la planta baja". */
export const ABOVE = new RegExp(words(`
  above, über, au-dessus, par encima, encima, acima, sopra, powyżej, deasupra, nad, boven, över, over, yläpuolel, felett, üstünde, li ser, mbi, uwch
  над, выше, вище, πάνω, מעל, فوق, بالاتر, اوپر, سەرووی, ऊपर, উপরে, ਉੱਪਰ, ਉਪਰ, ઉપર, மேல, పైన`), "iu");
/** "With a lift it is no problem": this "not" is a yes. */
export const NO_MATTER = /problem|проблем|objec|inconv|gêne|dérang|stör|macht nichts|import|matter|mind|заважа|мешает|בעיה|مشكل|مانع|مشکل|مسئل|हर्ज|दिक्कत|সমস্যা|ਦਿੱਕਤ|વાંધો|பிரச்ச|문제|상관|问题|問題|关系|關係|要紧|要緊|介意|构い|構い/iu;
/** "Not a building where I would depend on a lift": whoever relies on something says so in the same breath, and its "not" may stand far away. */
export const RELIES = /depend|dependr|abhang|angewiesen|verlass|afhank|aangewezen|zalez|polega|zavis|spoleh|spolieh|priklaus|pasikliau|atkar|palau|soltu|luot|lit[ai] pa|stole pa|beroende|avheng|afhængig|fugg|bizn|bazeaz|fid[ae]|bagl|bagiml|guven|завис|залеж|полаг|покла|довер|довір|разчит|εξαρτ|βασιστ|תלוי|לסמוך|اعتم|متک|وابست|بھروس|انحصار|भरोस|निर्भर|ভরস|নির্ভর|ਭਰੋਸ|ਨਿਰਭਰ|ભરોસ|નિર્ભર|நம்ப|ఆధార|phụ thuộc|의존|믿고|頼|依赖|依賴|指望/iu;

/** Rooms of any kind. Many people count these and not the bedrooms: "dwa pokoje", "3 pièces". */
export const ROOM = new RegExp(`${OPEN}(?:${words(`
  rooms?, bed, zimmer${END}, r[aä]um${END}, pièces?, cuartos?, ambientes?, c[oô]modos?, vani, kamers?, pok[oó]j${END}, poko${END}, camer${END}, oda${END}, rum${END}, rom, vaerelse${END}, huone${END}, szob${END}, izb${END}, sob${END}, kambar${END}, istab${END}, tub${END}
  комнат${END}, кімнат${END}, ста[ия]${END}, δωματι${END}, חדר${END}, غرف${END}, اتاق${END}, کمر${END}, कमर${END}, ঘর${END}, ਕਮਰ${END}, ઓરડ${END}, அறை${END}, గది${END}, ክፍ${END}, phòng`)})|部屋|间|間|居室|[一二两兩三四1-5][室房]|LDK|ห้อง`, "iu");
/** Something outside, whatever it is. */
export const OUTSIDE = new RegExp(`${OPEN}(?:${words(`
  outdoors?, outside, patio, yard, courtyard, roof, green, extérieur${END}, dehors, exterior, aire libre, draußen, freisitz, außen${END}, hof, fuori, esterno, cortile, buiten${END}, zewnątrz, podwór${END}, afară, curte${END}, dışarı${END}, avlu, ulkona, piha${END}, venku, dvor${END}, udvar${END}, kiem${END}
  двор${END}, двір${END}, подвір${END}, αυλή${END}, αυλη${END}, חצר, حوش, فناء, حیاط${END}, صحن, आँगन, आंगन, উঠান`)})|야외|외부|室外|院子`, "iu");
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
  weeks?, months?, spring, summer, autumn, winter, christmas, easter, new year, tomorrow, woche${END}, monat${END}, frühling, frühjahr, sommer${END}, herbst, weihnacht${END}, ostern, semaines?, mois, printemps, été, automne, hiver, noël, pâques
  semanas?, mes(?:es)?, primavera, verano, otoño, invierno, navidad${END}, m[eê]s, verão, outono, natal, settiman${END}, mes[ei], estate, autunno, natale, pasqua, weken, maand${END}, lente, zomer, herfst, kerst${END}, tygod${END}, miesi${END}, wiosn${END}, lat(?:o|em|a), jesien${END}, świ[eę]t${END}
  săptăm${END}, lun[aăi]${END}, primăvar${END}, var[aăi], toamn${END}, hafta${END}, ay${END}, yaz${END}, kış${END}, bahar${END}, veck${END}, månad${END}, sommar${END}, uke${END}, måned${END}, viik${END}, kuukau${END}, kesä${END}, syksy${END}, joul${END}
  недел${END}, тиж${END}, месяц${END}, місяц${END}, весн${END}, лет${END}, літ${END}, осен${END}, осін${END}, зим${END}, εβδομ${END}, μήν${END}, άνοιξη, καλοκαίρι, חודש, שבוע, قיץ, شهر${END}, [أا]سبوع${END}, صيف, شتاء, ماه${END}, هفته${END}, تابستان, बहार, महीन${END}, हफ़्त${END}, গ্রীষ্ম${END}, মাস${END}`.replace("قיץ, ", ""))})|개월|다음 ?달|[春夏秋冬]|个月|個月|ヶ月|か月|来月|下个月`, "iu");
