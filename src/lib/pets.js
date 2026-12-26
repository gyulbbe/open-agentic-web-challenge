// "Nie mamy psa" and "У нас є кіт": whether a text says that somebody has a pet, in the languages
// that this site knows. A small model finds such words, and then it now and then writes them down
// where a yes or a no belongs, or files them under every other heading as well.

import { saysNot } from "./not.js";
import { evenly } from "./spelling.js";
import { oneOf } from "./word-list.js";

/** A Dutch or Danish cat. In Turkish, Croatian and Albanian "kat" is a floor. */
const CAT = "(?<=(?<![\\p{L}\\p{M}])(?:een|'n|my|ons|de|mijn|m'n|onze|geen|met|hond(?:en)?|oude|lieve|en|min|vores|ingen|med|og|gammel|gamle|lille|hund|hunden) )kat";
/** A Polish dog, and not the feet of somebody who writes Spanish. */
const DOG = "(?<!(?<![\\p{L}\\p{M}])(?:los|mis|de|a|sus|dos) )pies";

/** A Welsh dog, "ci". In Italian that is "us", and in many other languages something else. */
const WELSH_DOG = "(?<=(?<![\\p{L}\\p{M}])(?:y|fy|a'r|a'n|i'r|o'r|ma'r|mae'r|gyda'r|un|dau|hen|eich|(?:gen(?:nym)?|gynn[oy][nm]|ganddo[nm]|gan) (?:i|ni)) )[cg]i";

/** Animals in Sweden, Denmark and Norway, for those who have them or bring them. Alone, "dyr" is Danish for "dear". */
const NORDIC_ANIMALS = "(?<=(?<![\\p{L}\\p{M}])(?:ha|har|have|hatt|haft|holde|hålla|med|uden|uten|utan|inga|ingen|noen|nogen|några|våra|våre|vores|mina|mine) )(?:djur|dyr)";

/** Their names in scripts of which every word is easy to tell, or that put no space between two. */
const ELSEWHERE = [
  "חי(?:ית|ות) |בעלי? חיים|כלב|חתול|(?<!\\p{L})(?:תוכי|ארנב(?:ת|ים)?|אוגר|צב)(?!\\p{L})|حيوان|كلب|كلاب|قطة|قطط|قطت|(?<!\\p{L})(?:بس[ةه]|طوطي)(?!\\p{L})|ببغاء|[أا]رنب|هامستر|سلحفا|عصفور",
  "حیوان|سگ|گربه|پالتو|جانور|طوط[یا]|خرگوش|همستر|لاک[\u200c ]?پشت|کچھو|(?<!\\p{L})کت[اےی]|بلی|(?<!\\p{L})سپی(?!\\p{L})|پیش[وۍ]|څارو|سەگ|پشیل|تووتی|کەروێشک|ئاژەڵ",
  "पालतू|पाल्तु|पाळीव|घरपालुवा|जानवर|जनावर|कुत्त|कुत्र|कुतिया|कुकुर|डॉग|बिल्ल|बिराल|मांजर|तोत[ाे]|पोपट|सुगा|ख़?रगोश|खरायो|(?<![\\p{L}\\p{M}])सस[ाे](?![\\p{L}\\p{M}])|कासव|कछु",
  "পোষা|কুকুর|বিড়াল|বিড়াল|বেড়াল|বেড়াল|টিয়া|টিয়া|খরগোশ|কচ্ছপ|ਪਾਲਤੂ|ਕੁੱਤ|ਬਿੱਲ|ਤੋਤ|ਖ਼?ਰਗੋਸ਼|ਕੱਛੂ|પાલતુ|પાળેલ|કૂતર|શ્વાન|બિલાડ|પોપટ|સસલ|કાચબ",
  "செல்லப்பிராணி|வளர்ப்பு ?ப?்?பிராணி|நாய்|நாயு|பூனை|கிளி(?![\\p{L}\\p{M}])|முயல்|ஆமை|పెంపుడు|కుక్క|పిల్లి|చిలుక|కుందేల|తాబేల|ಸಾಕು ?ಪ್ರಾಣಿ|ನಾಯಿ|ಬೆಕ್ಕ|ಗಿಳಿ|ಮೊಲ(?![\\p{L}\\p{M}])|വളർത്തുമൃഗ|നായ(?!ക)|പട്ടി(?!ക)|പൂച്ച|തത്ത|മുയ[ലൽ]|සුරතල්|බල්ල|පූස|බළල|ගිරව",
  "እንስሳ|ውሻ|ድመ[ትቴቶ]|በቀቀን|ጥንቸል|ძაღლ|(?<!\\p{L})კატ(?:ა|ით|ის)|თუთიყუშ|კურდღელ|ცხოველ|(?<!\\p{L})շ(?:ուն|ան)|կատու|թութակ|նապաստակ|ճագար|կենդանի",
  "반려|애완|고양이|강아지|앵무새|토끼|햄스터|거북이|(?<!\\p{L})개 ?(?:한|두) ?마리|(?<!\\p{L})개를 (?:키|데)|ペット|わんこ|イヌ|ネコ|ねこ|オウム|インコ|うさぎ|ウサギ|ハムスター|亀|犬|猫|貓|宠物|寵物|狗|兔|鹦鹉|鸚鵡|仓鼠|倉鼠|乌龟|烏龜|สัตว์|สุนัข|หมา|แมว|นกแก้ว|กระต่าย|แฮมสเตอร์|เต่า",
];

/** The animals that people move with, in the forms in which they stand in such sentences. */
const PETS = new RegExp(`(?<![\\p{L}\\p{M}])(?:${oneOf(`
  pets?, animals?, dogs?, cats?, puppy, puppies, kittens?, rabbits?, bunny, bunnies, budgies?, parrots?, tortoises?, guinea[- ]pigs?, greyhounds?, lurchers?, whippets?, terriers?, spaniels?, labradors?, collies?, hamster\\p{L}*, hámster(?:es)?
  haustiere?n?, tiere?n?, hunde?n?, hündin, dackel, katzen?, kater, papagei(?:en)?, kaninchen, wellensittich\\p{L}*, meerschwein\\p{L}*, schildkröten?, animaux, chiens?, chienne, chiots?, chats?, chatte, chatons?, perroquets?, lapins?, perruches?, tortues?, cochons? d'inde
  mascotas?, perr[oa]s?, perrit[oa]s?, gat[oa]s?, gatit[oa]s?, animal(?:es|i|e(?:le|lor)?), (?<=(?:mi|nuestro|el) )loro, conej[oa]s?, periquitos?, tortugas?, cobayas?, animais, cão, cães, cachorr(?:inh)?[oa]s?, cadela, bichos?, papagaios?, coelh[oa]s?, tartarug(?:as?|he), can[ei], gatt[oaie], cagnolin[oa], pappagall[oi], conigli[oi]?, cricet[oi]
  ${NORDIC_ANIMALS}, troeteldier\\p{L}*, hondjie, konyn\\p{L}*, skilpad, skilpaaie, budjies?, huisdier(?:en)?, honden?, hond(?:je)?, ${CAT}, katten, poes, papegaai\\p{L}*, konijn\\p{L}*, parkiet\\p{L}*, schildpad\\p{L}*, cavia(?:'s)?, zwierz\\p{L}+, ${DOG}, psa, psem, psy, psów, pies(?:ek|k\\p{L}+), kot, kot(?:em|ek|k[aęiąu])\\p{L}*, kot[ayó]\\p{L}*, papug\\p{L}*, królik\\p{L}*, chomik\\p{L}*, śwink\\p{L}+ morsk\\p{L}+, żół[wf]\\p{L}*
  c[âa]in[ei]\\p{L}*, cățel\\p{L}*, pisic\\p{L}+, papagal\\p{L}*, iepur\\p{L}*, [țt]estoas\\p{L}*
  hayvan\\p{L}*, köpe[kğ]\\p{L}*, kedi\\p{L}*, papağan\\p{L}*, tavşan\\p{L}*, muhabbet kuş\\p{L}*, kaplumbağa\\p{L}*, husdjur, hundar?, hunder, katter?, katte?, kjæledyr, kæledyr, husdyr, papegoj\\p{L}*, papeg[øo]y?j?e\\p{L}*, kanin\\p{L}*, undulat\\p{L}*, sk(?:öld|ild|il)padd\\p{L}*, marsvin\\p{L}*
  lemmik\\p{L}+, eläi\\p{L}+, koir[aio]\\p{L}*, kiss[ao]\\p{L}*, papukaija\\p{L}*, kani(?:n|a|t|ni|mme)?, undulaat\\p{L}*, kilp(?:ikonn|konn)\\p{L}*, marsu\\p{L}*, papagoi\\p{L}*, küülik\\p{L}*, merisiga\\p{L}*
  (?:házi|kis)?állat\\p{L}*, kuty[aá]\\p{L}*, macsk[aá]\\p{L}*, cic[aá]\\p{L}*, papagáj\\p{L}*, nyúl\\p{L}*, nyul[aá]\\p{L}*, nyusz\\p{L}*, hörcsög\\p{L}*, teknős\\p{L}*, tengerimalac\\p{L}*, zvíř\\p{L}+, zvier\\p{L}+, mazlíč\\p{L}+, pes, pse, psi, ps[eo]m, pejs(?:ek|k\\p{L}+), psík\\p{L}*, koč(?:k\\p{L}+|ek), kocour\\p{L}*, kocúr\\p{L}*, mač(?:k\\p{L}+|ek|ak), papouš\\p{L}+
  králí?[ck]\\p{L}*, králik\\p{L}*, křeč(?:ek|k\\p{L}+), škreč\\p{L}+, želv\\p{L}+, korytnačk\\p{L}+, morč\\p{L}+, zajac\\p{L}*, životinj\\p{L}*, ljubim\\p{L}+, (?<=(?:imam|imamo|moj|naš|jedan|mali|veliki|stari) )pas, papig\\p{L}+, papagaj\\p{L}*, kuni[ćc]\\p{L}*, zec(?:a|om)?, hrč(?:ak|ek|k\\p{L}+), kornjač\\p{L}+, ljubljenč\\p{L}+, žival\\p{L}*, zaj(?:ec|c[aeu]\\p{L}*)
  gyvūn\\p{L}+, augintin\\p{L}+, šun\\p{L}+, šuo, katę, katė, (?<=su )kate, katin\\p{L}+, papūg\\p{L}*, triuš\\p{L}+, žiurkėn\\p{L}+, vėžl\\p{L}+, животн\\p{L}+, тварин\\p{L}*, собак\\p{L}*, собачк\\p{L}+, п[её]с(?:ик\\p{L}*)?, псо?[амі]\\p{L}*, кот(?:а|у|ом|ы|и|ів|ов|ик\\p{L}*)?, кіт, кош(?:к\\p{L}+|ек), кішк\\p{L}+, питом(?:ц\\p{L}+|ец), улюблен(?:ц\\p{L}+|ець), любим(?:ц\\p{L}+|ец)
  папуг\\p{L}*, попуга\\p{L}+, крол\\p{L}+, хом['’]?як\\p{L}*, черепах\\p{L}*, морськ\\p{L}+ свинк\\p{L}+, морск\\p{L}+ свин\\p{L}+, куче\\p{L}*, котк\\p{L}+, котарак\\p{L}*, папага[лјй]\\p{L}*, за(?:ек|йч\\p{L}+|јак|јач\\p{L}+), хамстер\\p{L}*, костенурк\\p{L}*, (?<=(?:имам|имамо|мој|наш|један|стари|мали) )пас, мачк\\p{L}+, мачак, зец\\p{L}*, хрч(?:ак|к\\p{L}+), корњач\\p{L}+, љубим\\p{L}+, животињ\\p{L}*, миленич\\p{L}+
  heywan\\p{L}*, heyvan\\p{L}*, k[uû][çc]ik\\p{L}*, p[iî][sş][iî]k\\p{L}*, pişiy\\p{L}*, tût[iî], tutî, kevro[sş]k\\p{L}*, tutuquş\\p{L}*, dovşan\\p{L}*, tısbağa\\p{L}*, itim(?:iz)?, kafsh\\p{L}*, qen(?:i|in|it|ush\\p{L}*)?, mac(?:e|ja|en|es), papagall\\p{L}*, lepur\\p{L}*, breshk\\p{L}*
  suns, suni(?:m)?, suņ\\p{L}+, kaķ\\p{L}+, mājdzīvniek\\p{L}*, mīluļ\\p{L}*, papagai[lļ]\\p{L}*, trus(?:is|i|im|us|īt\\p{L}+), kāmis?\\p{L}*, bruņurupuc\\p{L}*, koer(?:a\\p{L}*)?, kass(?:i|id|iga|il|e)?, kutt[aei], billi, paltu, janwar, (?:mga |ang |aming |may |ng )?(?:aso|pusa|alagang? hayop), kuneho, pagong, mbwa, paka, wanyama, mnyama, kasuku, sungura
  anjing\\p{L}*, kucing\\p{L}*, burung\\p{L}*, kelinci, arnab, kura-kura, (?:hewan|haiwan|binatang) peliharaan, gos(?:sa|sos|set)?, (?<=(?:un|el|meu|nostre|tenim|tinc) )gat, lloro, conills?, mascotes, coell?o, mh?adraí?, madadh, pear[oó]id\\p{L}*, coin[ií]n\\p{L}*, peata[ií]?, hund(?:ur|inn|inum), kött(?:ur|inn), gæludýr\\p{L}*, kanín\\p{L}*, páfagauk\\p{L}*, txakur\\p{L}*, katuak, katuekin, untxi\\p{L}*, maskota\\p{L}*
  ${WELSH_DOG}, nghi, cŵn, cath(?:od)?, gath, nghath, parot(?:iaid)?, [cg]wning\\p{L}*, bochdew\\p{L}*, crwban\\p{L}*, anifail\\p{L}*, anifeiliaid
  ζώ\\p{L}+, ζωάκι\\p{L}*, κατοικ[ιί]δι\\p{L}+, σκύλ\\p{L}+, σκυλ\\p{L}+, γάτ\\p{L}+, γατ\\p{L}+, παπαγάλ\\p{L}+, κουν[έε]λ\\p{L}+, χάμστερ, χελών\\p{L}+, xayawaan\\p{L}*, eey\\p{L}*, bisad\\p{L}*, baqbaqaa\\p{L}*, bakayl\\p{L}*, thú cưng, vật nuôi, chó, mèo, vẹt, thỏ, rùa
`)})(?![\\p{L}\\p{M}])|${ELSEWHERE.join("|")}`, "iu");

/** Words about what a landlord allows. "No pets" without one of them is about the household. */
const PERMITS = new RegExp(`(?<!\\p{L})(?:${`
  allow, permit, welcome, ok, problem, erlaub, gestatt, dürf, darf, verbot, permis, admit, acept, accept, prohib, autoris, interdi, ammess, ammett, consent, vietat, proib, aceit
  dozwol, wolno, zakaz, toegest, mogen, verbod, izin, yasak, sallit, kiellet, tillåt, tillat, förbj, forbud, leidžia, draudž, atļau, aizlieg, lubat, keela, engedély, megenged, tilos
  voie, povolen, dovolen, dovoľ, zakáz, dozvoljen, dopušt, zabran, dovoljen, prepoved, interzis, lejo, lejuar, ndaloh, caniat, gwahardd, oggol, ruhus, marufuku, được phép, cho phép, cấm
  toelaat, toegelaat, får (?:man |vi |jag |jeg |du )?(?:inte |ikke |ej )?ha, må (?:man |vi |jeg |du )?(?:ikke |ej )?(?:ha|holde), får ikke, saa (?:ei )?pitää, ei saa, nem lehet, nem tarthat, nem szabad, nie można, nie wolno, nesmí, nesmie, nesmím, nesmiem, ne smij, ne sme, no deixen, (?:nos |me |ens |em )?deixen tenir, (?:nos |me )?dejan tener, não deixam, nao deixam, ei tohi, nedrīkst, negalima, nesmo, nu e voie, nuk lejo, boleh, dilarang, hairuhusiwi, bawal, puwede, pwede, não podemos ter, no podemos tener, non possiamo tenere, on ne peut pas avoir
  дозвол, заборон, нельзя, не можна, не може да, не смее, не сме да, разреш, запрещ, позволен, забран, дават, επιτρ, απαγορ, מותר, אסור, مسموح, ممنوع, مجاز, اجازه, اجازت, अनुमति, इजाज़?त, मनाही, অনুমতি, নিষেধ, নিষিদ্ধ, ਇਜਾਜ਼?ਤ, ਮਨਾਹੀ, મંજૂરી, પરવાનગી
  परवानगी, परवाना, ಅನುಮತಿ, അനുവദ, അനുമതി, අවසර, නෑ ගන්න, ნებადართ, აკრძალ, თ?არ შეიძლება, թույլատր, արգել, icazə, qadağan, نەهێشت, ڕێگە, اجازه نشته, اجازت
  அனுமதி, అనుమతి, ይፈቀዳ, አይፈቀድ, ተፈቅ
`.trim().split(/\s*[,\n]\s*/).join("|")})|허용|금지|안 ?돼|안 ?된|(?:키울|기를) 수|允许|允許|禁止|不准|不许|不許|不让|不能养|不能養|不可以养|ペット ?(?:可|不可|OK|NG)|飼え|飼っては|飼うの(?:は|が)|อนุญาต|ห้าม|เลี้ยง(?:สัตว์)?ไม่ได้`, "iu");
const FORBIDS = /(?<!\p{L})(?:forbid|forbidden|banned|verbot|prohib|interdi|vietat|proib|zakaz|zakáz|verbod|yasak|kiellet|förbj|forbud|заборон|запрещ|забран|ممنوع|tilos|απαγορ|אסור|interzis|draudž|aizlieg|keelatud|prepoved|ndaloh|gwahardd|marufuku|cấm|নিষেধ|নিষিদ্ধ|मनाही|ਮਨਾਹੀ|dilarang|hairuhusiwi|bawal|нельзя|qadağan|აკრძალ|արգել)|금지|禁止|不准|不许|不許|不让|ペット ?(?:不可|NG)|ห้าม/iu;
export const aboutPermission = (text) => PERMITS.test(evenly(text));
/** True when a text forbids something without a "not": "les animaux y sont interdits". */
export const forbids = (text) => FORBIDS.test(evenly(text));

/** "Our dog lives with my parents because we aren't allowed animals here" says two things. */
const BECAUSE = new RegExp(`(?<![\\p{L}\\p{M}])(?:${oneOf(`
  weil, denn, parce que, puisque, car, porque, ya que, já que, pois, perché, siccome, poiché, omdat, want, bo, ponieważ, gdyż, pentru că, fiindcă, eftersom, därför att, fordi, siden, koska, sest, kuna, jo, tāpēc ka, nes, kadangi, protože, jelikož, lebo, pretože
  jer, zato što, pošto, ker, mert, mivel, sepse, pasi, achos, oherwydd, çünkü, çünki, perquè, xa que, mar, toisc, því að, af því að, delako, vì, bởi vì, kasi, dahil, karena, soalnya, kerana, sebab, kwa sababu, sababtoo ah, waayo, ji ber ku, çimkî
  јер, зато што, пошто, бидејќи, бо, тому що, оскільки, потому что, так как, защото, понеже, επειδή, διότι, כי, لأن, لانه?م?, چون, زیرا, کیونکہ, چونکە, لەبەر ئەوەی, ځکه, क्योंकि, कारण, किनभने, কারণ, ਕਿਉਂਕਿ, કારણ કે, ஏனெனில், ஏன்னா, ఎందుకంటే, ಏಕೆಂದರೆ, കാരണം, මොකද, ምክንያቱም, იმიტომ რომ, რადგან, քանի որ, որովհետև
`)})(?![\\p{L}\\p{M}])|เพราะ|因为|因為`, "iu");
/** The parts of some words before and behind their "because", each with the place where it stands. */
export function reasonsIn(text) {
  const hit = BECAUSE.exec(evenly(text));
  return hit?.index ? [{ said: text.slice(0, hit.index), at: 0 }, { said: text.slice(hit.index), at: hit.index }] : [{ said: text, at: 0 }];
}

/** "yes" or "no" when a text names an animal that people move with, otherwise undefined. */
export function petsIn(text) {
  const said = evenly(text);
  return PETS.test(said) ? (saysNot(said) ? "no" : "yes") : undefined;
}
