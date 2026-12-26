// "Wir sind zu viert", "втроём" and "vivo sola": how people say how many they are, in words
// that a dictionary does not give for the number. A small model often reads them rightly and
// then quotes "vier Personen", which nobody wrote.

import { saysNot } from "./not.js";
import { plainDigits } from "./numbers.js";
import { evenly } from "./spelling.js";

/**
 * "I live alone" and "I'm moving by myself", as people write it who are asked about their home:
 * the verbs and the words for "alone", in the order in which they stand. Up to three words may
 * stand between the two. A "~" stands for any ending.
 */
const ALONE = [
  ["wohne|lebe|ziehe|bin", "alleine?"], ["alleine?", "wohne|lebe|umziehe|einziehe|bin"], ["woon|leef|verhuis|ben|bly|trek", "alleen(?! maar)"], ["ik (?:nu )?alleen", "woon|verhuis|ben"], ["ek (?:nou )?alleen", "woon|bly|trek"],
  ["je vis|j'habite|je déménage~|j'emménage|je serai|je suis", "seule?"], ["vivo|mudo|mudar[ée]|mudaría|voy|estoy", "sol[oa]"], ["vivo|moro|mudo(?:-me)?|mudar|mudarei|vou|estou", "sozinh[oa]"], ["vivo|múdome|mudareime", "só|soa"],
  ["vivo|abito|trasferisco|trasferirò|trasloco|sto", "da sol[oa]"], ["visc|mudo|mudaré|vaig", "sola?"], ["locuiesc|stau|trăiesc|mut|muta|sunt", "singur[ăa]?"],
  ["mieszkam|przeprowadzam|przeprowadzę|wprowadzam|wprowadzę|jestem", "sama?"], ["sama?", "mieszkam|przeprowadzam|przeprowadzę"], ["bydlím|žiji|žiju|stěhuji|stěhuju|přestěhuji|jsem|bývam|žijem|sťahujem|presťahujem", "s[aá]ma?"], ["s[aá]m|sama", "bydlím|žiji|žiju|bývam|žijem|stěhuji|stěhuju|sťahujem"],
  ["živim|stanujem|selim|preselim|doselim|useljavam|preseljavam", "sama?"], ["sama", "živim|stanujem|selim"], ["živim|станујем|живим|селим|преселим|пресељавам|живеам|преселувам|преселам|живея|местя|премествам|преместя", "сама?"], ["сама", "живим|живеам|живея|местя"],
  ["живу|проживаю|мешкаю|переезжаю|перееду|переїжджаю|переїду|буду", "сама?|(?<!(?:на|в|за|ещё|ще) )(?:один|одна)"], ["сама?|один|одна", "живу|проживаю|мешкаю|переезжаю|перееду|переїжджаю|переїду"],
  ["bor|flyttar|flytter|lever", "ensam|alene|aleine"], ["ensam|alene|aleine", "bor|flyttar|flytter"], ["bý|flyt", "einn?|einsömul|einsamall"], ["asun|muutan|muuttaisin|elän|olen", "yksin"], ["yksin", "asun|muutan|muuttaisin|elän|asuva~"], ["elan|kolin|olen", "üksi"], ["üksi", "elan|kolin"],
  ["dzīvoju|pārceļos|pārcelšos|esmu", "viena|viens"], ["viena|viens", "dzīvoju|pārceļos|pārcelšos"], ["gyvenu|kraustausi|persikraustysiu|persikraustau|esu", "viena|vienas"], ["viena|vienas", "gyvenu|kraustausi|persikraustysiu"],
  ["egyedül", "élek|lakom|laknék|költöz~|vagyok"], ["élek|lakom|költöz~", "egyedül"], ["yalnız|tek başıma", "yaşıyorum|yaşayacağım|yaşarım|oturuyorum|taşın~|kalıyorum"], ["tək|təkbaşına|tək başıma", "yaşayıram|köç~|qalıram"], ["μένω|ζω|μετακομί[ζσ]ω|είμαι", "μόν(?:ος|η)"],
  ["jetoj|banoj|zhvendosem|shpërngulem|jam", "vetëm|vetem"], ["byw|symud", "ar fy mhen|ar ben fy hun"], ["ch?ónaí|bogadh|aistriú", "i m'aonar|liom féin"], ["bakarrik", "bizi|nago|joango"], ["bizi naiz", "bakarrik"], ["naishi|ninaishi|nahama|ninahama|nitahama|nakaa", "peke yangu"], ["noolah~|degan~|guur~", "k[ea]lig?[ae]e?y"], ["k[ea]lig[ae]e?y", "noolah~|degan~|guur~|ahay"],
  ["mag-?isa", "ako(?:ng)?|nakatira|lilipat"], ["nakatira|lilipat|ako(?:ng)?", "mag-?isa"], ["tinggal|pindah|hidup|duduk", "(?<!rumah |kamar |bilik )(?:sendiri(?:an)?|seorang diri|sorang)"], ["sống|ở|chuyển|dọn|thuê", "một mình"], ["bi ?tenê", "dijîm|me|diçim"], ["dijîm|me", "bi ?tenê"],
  ["גרה?|חי|חיה|עובר|עוברת|אעבור|לעבור", "לבד"], ["[أا]عيش|[أا]سكن|س[أا]نتقل|[أا]نتقل|ساكنة?|عايشة?", "لوحدي|وحدي|بمفردي"], ["تنها(?:یی)?", "زندگی|اسباب|نقل|هستم"], ["اکیل[اےی]", "رہ~|منتقل|شفٹ|ہوں"], ["یوازې", "اوس~|ژوند"], ["بە ?ته?ە?ن[هیە]ا", "دەژیم|دەگوازمەوە"],
  ["अकेल[ाीे]", "रह~|शिफ्ट|हूँ|हूं"], ["एकट[ाीं]च?", "राह~|आह~"], ["एक्लै|एक्लो", "बस~|सर~|छु"], ["একাই?|একলা", "থাক~|উঠ~"], ["ਇਕੱਲ[ਾੀੇ]", "ਰਹਿ~|ਹਾਂ"], ["એકલ[ોીા]", "રહ~|છું"], ["தனியா(?:க~)?", "வசி~|இரு~|வாழ~|குடி~"], ["ఒంటరిగా", "ఉం~|ఉన్న~|నివ~|మార~"],
  ["ಒಬ್ಬಂಟಿ~|ಒಂಟಿಯಾಗಿ|ಒಬ್ಬನೇ|ಒಬ್ಬಳೇ", "ವಾಸ~|ಇರ~|ಇದ್ದ~"], ["ഒറ്റയ്ക്ക~|ഒറ്റക്ക~|തനിച്ച~", "താമസ~|മാറ~|കഴിയ~"], ["තනියම|තනිව~", "ජීවත්|ඉන්න~|පදිංචි~"], ["მარტო", "ვცხოვრობ|გადავ~|ვარ"], ["ვცხოვრობ", "მარტო"], ["մենակ|միայնակ", "եմ|ապրում"], ["ապրում եմ|տեղափոխվում եմ", "մենակ|միայնակ"],
];
/** The same in one word, or in a script that puts no space between two. */
const BY_ITSELF = [
  "für mich alleine?|voor mij alleen|vir my alleen|ఒక్కడినే|ఒక్కదాన్నే|ఒక్కదానినే|నేనొక్క~|ብቻዬን", "혼자(?:서)? ?(?:살|삽|사는|이사|지내|입주|들어)", "(?:一人|独り|ひとり|1人)(?:暮らし|(?:だけ)?で(?:住|暮|引っ越|生活))",
  "(?:一个人|一個人|独自|獨自|自己)(?:一个人|一個人)?(?:住|居住|搬|生活)|独居|獨居", "(?:อยู่|ย้าย|พัก|อาศัย)(?:ไป|มา|ออก|เข้า|ที่นี่| )*(?:คน|ตัวคน|เพียงคน)เดียว|ตามลำพัง",
];
const [LETTERS, ENDING] = ["[\\p{L}\\p{M}]", "[\\p{L}\\p{M}]*"];
let livesAlone;
/** The pattern is long, so it is made when somebody first asks for it. */
const aloneIn = (plain) => (livesAlone ??= new RegExp(`(?<!${LETTERS})(?:${ALONE.map(([first, then]) => `(?:${first}) (?:[^\\s\\p{P}]+ ){0,3}(?:${then})`).join("|")})(?!${LETTERS})|${BY_ITSELF.join("|")}`.replaceAll("~", ENDING).normalize("NFC"), "iu")).exec(plain);

/** What stands before the number, the words for two to six, and what stands after it. For English see people.js. */
const TOGETHER = [
  ["(?:zu|wir sind|sind wir|familie mit) ", "zwei|zweit drei|dritt vier|viert fünf|fünft sechs|sechst"],
  ["(?:(?:pour )?nous|(?:vit|vivre|vivons|habite|habitons|sera|serons) à) ", "deux trois quatre cinq six", "(?! (?:chambre|pi[eè]ce|étage|mois|an))"],
  ["(?:für uns|uns|wir) ", "zwei drei vier fünf sechs", "(?! \\p{L}*(?:zimmer|räume|treppe|etage|stock|monat|woche|jahr|kinder|hunde|katzen))"],
  ["(?:para |per |pentru |por )?(?:nosotros|nosotras|nós|noi) ", "dos|dois|duas|due|doi|două tres|três|tre|trei cuatro|quatro|quattro|patru cinco|cinque|cinci seis|sei|șase", "(?! (?:dormitor|habitaci|quarto|camer|stanz|pisos?|piani|mes|años|anni|luni|gat|perr|cani|c[ãa]e))"],
  ["(?:pro |pre |za )?n[aá]s ", "dva|dvou|dvoch tři|tri|troch čtyři|štyri|štyroch pět|päť|piatich šest|šesť|šiestich", "(?! (?:pokoj|izb|spáln|ložnic|patr|poschod))"],
  ["(?:(?:för |for |til |oss )?oss|for os) ", "två|to tre fyra|fire fem sex|seks", "(?! (?:rum|rom|sovrum|soverom|værelse|våning|etasje|måna|måne|år))"],
  ["нас ", "двух|двоих|двох трёх|трех|троих|трьох четырёх|четырех|четверых|чотирьох пяти|пятерых|п['’]яти|п['’]ятьох шести|шестерых|шістьох", "(?! (?:комнат|кімнат|спал))"],
  ["(?:ние(?: сме)?|нас|сме) ", "двама|двамата|двајца трима|тримата|тројца четирима|четиримата|четворица петима|петимата|петмина шестима|шестимата|шестмина"],
  ["(?:για (?:εμάς )?τους|(?:εμάς )?τους|οι) ", "δύο|δυο τρεις τέσσερις πέντε έξι", " μας"],
  ["", "kettőnk hármunk négyünk ötünk hatunk", "\\p{L}*"],
  ["(?:meille|meidän|meitä) ", "kahdelle|kahden|kahta kolmelle|kolmen|kolmea neljälle|neljän|neljää viidelle|viiden|viittä kuudelle|kuuden|kuutta"],
  ["(?:tous les |toutes les |(?:los|las|os|as|nosotros|nosotras|nós|noi|we) ?|tutti e |alle )", "deux|dos|dois|duas|due|twee trois|tres|três|tre|drie quatre|cuatro|quatro|quattro|vier cinq|cinco|cinque|vijf six|seis|sei|zes", "(?=[\\s\\p{P}]*(?:$|[.,;!?]))"],
  ["met (?:z['’]n|ons|zijn) ", "tweeën drieën vieren vijven zessen"],
  ["(?:nous sommes|on est|famille de|on sera) ", "deux trois quatre cinq six"],
  ["nas (?:je )?", "dvoje|dva troje|trije četvero|četvoro|štirje petero|petoro|pet šestero|šestoro|šest"],
  ["", "dva|dve trije|tri štirje|štiri pet šest", " (?:nas je|smo)"],
  ["нас (?:је )?", "двоје троје четворо петоро шесторо"],
  ["", "kahekesi kolmekesi neljakesi viiekesi kuuekesi"],
  ["", "ikimiz üçümüz dördümüz beşimiz altımız", "[ei]?"],
  ["kami ", "berdua bertiga berempat berlima berenam"],
  ["(?:kaming|tayong) ", "dalawa tatlo apat lima anim"],
  ["", "dalawa tatlo apat lima anim", " (?:kami|kaming|tayo|tayong)"],
  ["(?:sisi|tuko|tupo) ", "wawili watatu wanne watano sita"],
  ["", "dau|dwy tri|tair pedwar|pedair pump|pum chwech|chwe", " ohonom(?: ni)?"],
  ["(?:somos|família de|familia de) (?:una familia de |uma família de )?", "dos|dois|duas|dous tres|três cuatro|quatro|catro cinco seis"],
  ["(?:som|serem|família de) ", "dos|dues tres quatre cinc sis"],
  ["", "beirt triúr ceathrar cúigear seisear", "(?: againn)?"],
  ["við (?:erum|verðum) ", "tvö|tveir|tvær þrjú|þrír|þrjár fjögur|fjórir|fjórar fimm sex"],
  ["", "bi hiru lau bost sei", " (?:gara|izango gara)"],
  ["(?:meid|meie peres) on ", "kaks kolm neli viis kuus"],
  ["mūsų ", "du|dvi|dviese trys|trise keturi|keturiese penki|penkiese šeši|šešiese"],
  ["(?:אנחנו|היינו) ", "שניים|שתיים שלושה|שלוש ארבעה|ארבע חמישה|חמש שישה|שש"],
  ["", "שנינו|שתינו שלושתנו ארבעתנו חמשתנו ששתנו"],
  ["", "ორნი სამნი ოთხნი ხუთნი ექვსნი"],
  ["(?:siamo in|viviamo in|abitiamo in|famiglia di) ", "due tre quattro cinque sei"],
  ["(?:suntem|familie de) ", "doi|două trei patru cinci șase"],
  ["(?:(?:jest|mieszka|będzie) nas|we|w) ", "dwoje|dwójkę troje|trójkę czworo|czwórkę pięcioro|piątkę sześcioro|szóstkę"],
  ["(?:naszej|nas|dla) ", "dwójki|dwojga trójki|trojga czwórki|czworga piątki|pięciorga szóstki|sześciorga"],
  ["(?:jsme|sme) ", "dva|dvě|dvaja tři|traja čtyři|štyria pět|piati šest|šiesti"],
  ["", "вдвоём|вдвоем|вдвох|удвох втроём|втроем|втрьох|утрьох вчетвером|вчотирьох|учотирьох впятером|вп['’]ятьох вшестером|вшістьох"],
  ["нас(?: в семье| в сім['’]ї)? ", "двое|двоє трое|троє четверо пятеро|п['’]ятеро шестеро"],
  ["", "двама трима четирима петима шестима", " сме"],
  ["", "kahdestaan kolmestaan neljästään viidestään kuudestaan"],
  ["meitä on ", "kaksi kolme neljä viisi kuusi"],
  ["(?:vi är|vi er) ", "två|to tre fyra|fire fem sex|seks"],
  ["", "ketten|kettesben hárman|hármasban négyen|négyesben öten|ötösben hatan|hatosban"],
  ["", "dviese trise keturiese penkiese šešiese"],
  ["(?:divatā|esam|mēs esam) ?", "divi trīs|trijatā četri|četratā pieci|piecatā seši"],
  ["(?:jemi|të) ", "dy tre|tri katër pesë gjashtë"],
  ["", "iki üç dört beş altı", " kişi\\p{L}*"],
  ["(?:είμαστε|και οι|εμείς οι) ", "δύο|δυο τρεις τέσσερις|τέσσερα πέντε έξι"],
  ["(?:نحن|عددنا|أسرة من|عائلة من) ", "اثنان|اثنين ثلاثة|الثلاثة أربعة|الأربعة خمسة|الخمسة ستة|الستة"],
  ["", "دو سه چهار پنج شش", " نفر\\p{L}*"],
  ["هر ", "دو سه چهار پنج شش", "(?:(?:ی)? ما|تایمان|مان| نفرمان|تامون|مون)"],
  ["", "هەردووکمان هەرسێکمان هەرچوارمان هەرپێنجمان هەرشەشمان"],
  ["ہم ", "دونوں تینوں چاروں پانچوں چھیوں|چھ"],
  ["हम ", "दोनों तीनों चारों पाँचों|पांचों छहों"],
  ["आम्ही ", "दोघे|दोघं|दोघी तिघे|तिघं|तिघी चौघे|चौघं|चौघी पाचजण|पाच सहाजण|सहा"],
  ["ਅਸੀਂ ", "ਦੋਵੇਂ|ਦੋਨੋਂ ਤਿੰਨੇ|ਤਿੰਨੋਂ ਚਾਰੇ|ਚਾਰੋਂ ਪੰਜੇ ਛੇਈ"],
  ["(?:અમે|અમારા) ", "બંને|બન્ને ત્રણેય|ત્રણે ચારેય|ચારે પાંચેય|પાંચે છએ"],
  ["", "இருவர் மூவர் நால்வர் ஐவர் அறுவர்", "[\\p{L}\\p{M}]*"],
  ["", "ఇద్దరం ముగ్గురం నలుగురం ఐదుగురం ఆరుగురం"],
  ["", "ሁለታችን(?:ም)? (?:ሦስታችን|ሶስታችን)(?:ም)? አራታችን(?:ም)? አምስታችን(?:ም)? ስድስታችን(?:ም)?"],
  ["(?:हम|परिवार में) ", "दो तीन चार पाँच|पांच छह|छः", " (?:लोग|जन|सदस्य)"],
  ["(?:আমরা|পরিবারে) ", "দুই|দু তিন চার পাঁচ ছয়|ছয়", " ?জন"],
  ["(?:ہم|خاندان میں) ", "دو تین چار پانچ چھ", " (?:لوگ|افراد)"],
  ["(?:ਅਸੀਂ|ਪਰਿਵਾਰ ਵਿੱਚ) ", "ਦੋ ਤਿੰਨ ਚਾਰ ਪੰਜ ਛੇ", " (?:ਜਣੇ|ਲੋਕ|ਜੀਅ)"],
  ["(?:我们|我們|咱们|一家|家里有?|家裡有?)", "[两兩二] 三 四 五 六", "(?:口|个人|個人|人)", ""],
  ["", "[二2] [三3] [四4] [五5] [六6]", "人(?:暮らし|家族|で住)", ""],
  ["", "둘이|두 셋이|세 넷이|네 다섯 여섯", "(?:서 (?:살|삽|사는)| ?(?:명|식구|가족|사람))\\p{L}*"],
  ["(?:chúng tôi|chúng tôi có|gia đình tôi có|nhà tôi có) ", "hai ba bốn năm sáu", " người"],
  ["(?:waxaan nahay|waxaannu nahay) ", "laba saddex afar shan lix"],
  ["(?:vir |met )?ons (?:is )?", "twee drie vier vyf ses", "(?! (?:slaap|kamer|vloer|maand|jaar))"],
  ["(?:รวม(?:กัน|ทั้งหมด)?(?:เป็น|แล้ว)?|เป็น|เรา(?:มี|อยู่)?(?:กัน)?|อยู่(?:ด้วย)?กัน|กัน|ทั้งหมด|ครอบครัว(?:เรา)?(?:มี)?|บ้านเรา(?:มี)?) ?", "สอง สาม สี่ ห้า หก", " ?คน", ""],
].map(([before, words, after = "", apart = "(?![\\p{L}\\p{M}\\d-])"]) => {
  const numbers = words.normalize("NFC").split(" ").map((word, i) => `(?<n${i + 2}>${word}${before ? `|${i + 2}` : ""})`);
  // Chinese and Japanese put no spaces between words, so there is nothing to look for around them.
  return new RegExp(`${apart && "(?<!\\p{L})"}${before.normalize("NFC")}(?:${numbers.join("|")})${after.normalize("NFC")}${apart}`, "giu");
});

/**
 * The words in which a text says how many people live together, such as "zu viert", when it says
 * so once and the number is the one asked for. Otherwise "".
 */
export function householdOf(people, text) {
  const source = text.normalize("NFC");
  const plain = plainDigits(evenly(source));
  const words = (hit) => source.slice(hit.index, hit.index + hit[0].length);
  // "Je ne vis pas seul" has a "not" in it, and "nie mieszkam sama" one in front.
  const denied = (hit) => saysNot(`${plain.slice(0, hit.index).trim().split(/\s+/).at(-1)} ${hit[0]}`);
  if (Number(people) === 1) return [aloneIn(plain)].filter((hit) => hit && !denied(hit)).map(words)[0] ?? "";
  const found = TOGETHER.flatMap((pattern) => [...plain.matchAll(pattern)]);
  return found.every(({ groups }) => groups[`n${people}`]) ? found.map(words).reduce((longest, one) => (one.length > longest.length ? one : longest), "") : "";
}
