// One to seven in the languages that this site knows, with the endings that their grammar adds:
// "dwie", "dwóch" and "dwiema" are all two. A small model reads most of these rightly, and then
// it quotes "two bedrooms", which nobody wrote. See their-words.js.

const WORDS = [
  `one, ein(?:e[nmrs]?)?, une?, uno, una, um, uma, een, één, eén, jed(?:en|n\\p{L}+), yksi, yhden, yhtä, en(?= trapp[ae]? (?:upp|opp?)), egy, bir, tek, ett?, ena, en[aeo], één, üks, ühe, viens, viena, vien[ąao]\\p{L}*, një, yek
   один, одн\\p{L}+, един, една, едно, един, ένας?, έναν?, μία, μια, אחד, אחת, واحدة?, یک, ایک, یەک, एक, এক, ਇੱਕ, એક, ஒரு, ஒன்று, ఒక, ఒకటి, አንድ, một, hal, isang?, isa, un, 하나,
   jedan, један, еден, eden, unu, einn, amháin, aon, unha, satu, moja, mmoja, kimoja, bat, ಒಂದು, ഒന്ന്, ഒരു, එක(?:ක්)?, ერთი?, մեկ, یوه, یو(?= \\p{L})`,
  `two, zwei, deux, dos, dois, duas, due, dwa, dwaj, dwie, dwóch, dwoma, dwiema, dwu, twee, două, doi, két, kettő, iki, två, to, kaksi, kahden, kahta, kaks, kahe, dva, dvě, dvje, dvije, dvoj\\p{L}*, dvou, dvěma, dvoma, dviem, dviej\\p{L}*, dvi, du, dve, divi, divas, dy, dau, dwy
   два, две, двух, двумя, двум, дві, двох, двома, двоє, двое, δύο, δυο, שני, שתי, שניים, اثنان, اثنين, اثنتين, دو, دوو, दो, দুই, দু, ਦੋ, બે, இரண்டு, ரெண்டு, రెండు, ሁለት, hai, laba, dalawa(?:ng)?, dua, 둘,
   dveh, dous, dúas, dues, dhá, beirt, tveir, tvær, tvö, tveggja, tveimur, mbili, wawili, viwili, bi(?= (?:logela|gela|solairu|pisu|pertsona|lagun|gara)), двама, двајца, दोन, दुई(?:टा|वटा)?, दुइटा, ఇద్దరు, ಎರಡು, ಇಬ್ಬರು, രണ്ട്, രണ്ടു, දෙක(?:ක්|ේ)?, ორი?, երկու, دوه`,
  `three, drei, trois, tres, três, tre, trzy, trzech, trzema, drie, trei, három, üç, kolme, kolmen, kolmea, kolm, tři, třemi, tří, tri, tr[iy]s, trijų, trīs, tri, tair, tri, tre, sê
   три, тр[её]х, тремя, тр[её]м, трьох, трьома, трое, троє, τρεις, τρία, τρια, τριών, שלוש, שלושה, ثلاثة?, تلات[ةه]?, سه, سێ, تین, तीन, তিন, ਤਿੰਨ, ત્રણ, மூன்று, మూడు, ሦስት, ሶስት, ba, saddex, tatlo(?:ng)?, tiga, 셋,
   treh, trije, triúr, þrír, þrjár, þrjú, þriggja, þremur, mitatu, watatu, vitatu, tatu, hiru, трима, тројца, तीनवटा, ముగ్గురు, ಮೂರು, ಮೂವರು, മൂന്ന്, മൂന്നു, තුන(?:ක්|ේ)?, სამი?, երեք, درې`,
  `four, vier, quatre, cuatro, quatro, quattro, cztery, czterech, czterema, patru, négy, dört, fyra, fire, neljä, neljän, neljää, neli, nelja, čtyři, čtyř, štyri, četiri, keturi\\p{L}*, četri, katër, pedwar, pedair, çar
   четыре, четыр[её]х, четырьмя, чотири, чотирьох, чотирма, четири, τέσσερις?, τέσσερα, τεσσερ\\p{L}+, ארבע, ארבעה, [أا]ربعة?, [أا]ربع, چهار, چار, چوار, चार, চার, ਚਾਰ, ચાર, நான்கு, నాలుగు, አራት, bốn, afar, apat, empat, 넷,
   štiri, štirje, štirih, štyria, štyroch, catro, ceithre, ceathrar, fjórir, fjórar, fjögur, fjögurra, fjórum, nne, wanne, vinne, lau(?= (?:logela|gela|solairu|pisu|pertsona|lagun|gara)), четирима, четворица, चारवटा, నలుగురు, ನಾಲ್ಕು, ನಾಲ್ವರು, നാല്, നാലു, හතර(?:ක්|ේ)?, ოთხი?, չորս, څلور, dörd`,
  `five, fünf, cinq, cinco, cinque, pięć, pięciu, pięcioma, vijf, vyf, cinci, öt, beş, fem, viisi, viiden, viittä, viis, pět, päť, pet, penki\\p{L}*, pieci\\p{L}*, pesë, pum, pump, pênc
   пять, пяти, п['’]ять, п['’]яти, пет, πέντε, πεντε, חמש, חמישה, خمسة?, پنج, پێنج, پانچ, पाँच, पांच, পাঁচ, ਪੰਜ, પાંચ, ஐந்து, ఐదు, አምስት, năm, shan, lima(?:ng)?, 다섯,
   cinc, cúig, cúigear, fimm, tano, watano, vitano, bost, петима, पाच, ఐదుగురు, ಐದು, ಐವರು, അഞ്ച്, അഞ്ചു, පහ(?:ක්|ේ)?, ხუთი?, հինգ, پنځه`,
  `six, sechs, seis, sei, sześć, sześciu, zes, ses, șase, hat, altı, sex, seks, kuusi, kuuden, kuutta, kuus, šest, šesť, šeši\\p{L}*, seši\\p{L}*, gjashtë, chwe, chwech, şeş
   шесть, шести, шість, шест, έξι, εξι, שש, שישה, ستة?, شش, شەش, چھ, छह, छः, ছয়, ਛੇ, છ, ஆறு, ఆరు, ስድስት, sáu, lix, anim, enam, 여섯,
   sita, шестима, सहा, ఆరుగురు, ಆರು, ആറ്, හය(?:ක්|ේ)?, ექვსი?, վեց, شپږ`,
  `seven, sieben, sept, siete, sete, sette, siedem, siedmiu, zeven, sewe, șapte, hét, yedi, sju, syv, seitsemän, seitse, sedm, sedem, sedam, septyn\\p{L}+, septiņ\\p{L}+, shtatë, saith, heft
   семь, семи, сім, седем, επτά, εφτά, שבע, שבעה, سبعة?, هفت, حەوت, سات, सात, সাত, ਸੱਤ, સાત, ஏழு, ఏడు, ሰባት, bảy, toddoba, pito(?:ng)?, tujuh, 일곱,
   saba, sjö, yeddi, ಏಳು, ഏഴ്, හත(?:ක්|ේ)?, შვიდი?, յոթ, اووه`,
];
/** Korean counts with other words in front of what it counts: "두 개", "세 명". */
const BEFORE_A_THING = ["한", "두", "세", "네", "다섯", "여섯", "일곱"];
/** Han signs and digits, which need no space around them. */
const SIGNS = ["1１一壱", "2２二两兩", "3３三", "4４四", "5５五", "6６六", "7７七"];

const LETTER = "[\\p{L}\\p{M}]";
/** Korean writes on behind a number, and Bengali ends it with a word for things: "তিনটে", "একটি". */
const WRITES_ON = /\p{Script=Hangul}/u;
/** Thai has no spaces around it either, and it can, a husband and a square begin like three and four. */
const THAI = ["หนึ่ง", "สอง", "สาม(?!ี|าร)", "สี่(?!เหลี่ยม|แยก)", "ห้า(?!ม)", "หก(?!ล้ม)", "เจ็ด"];
const OF_THINGS = "(?:(?:ট[িােো]?|খানা|জন)[ইও]?)?";

/**
 * What stands for this number, one to seven, as a part of a pattern. Arabic and Hebrew stick their "and" and
 * their "with" to it, and "the four of us" has an article. English
 * reads "a bedroom" by itself, see plain-reader.js.
 */
export function countPattern(n) {
  const names = WORDS[n - 1].normalize("NFC").trim().split(/\s*[,\n]\s*/);
  const [open, closed] = [true, false].map((on) => names.filter((name) => WRITES_ON.test(name) === on).join("|"));
  return `(?:(?<!${LETTER})(?:(?:[وبلובלה]|ال)?(?:${closed})${OF_THINGS}(?!${LETTER})|(?:${open})|${BEFORE_A_THING[n - 1]}(?= ?(?:개|명|방|침실|층|칸|식구|가족|사람)))|${THAI[n - 1]}|(?<![\\d.,£€$]|[十百])[${SIGNS[n - 1]}](?![\\d十百]|[.,]\\d))`;
}
