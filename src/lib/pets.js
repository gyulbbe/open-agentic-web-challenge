// "Nie mamy psa" and "У нас є кіт": whether a text says that somebody has a pet, in the languages
// that this site knows. A small model finds such words, and then it now and then writes them down
// where a yes or a no belongs, or files them under every other heading as well.

import { saysNot } from "./not.js";
import { evenly } from "./spelling.js";

/** A Dutch or Danish cat. In Turkish, Croatian and Albanian "kat" is a floor. */
const CAT = "(?<=(?<![\\p{L}\\p{M}])(?:een|de|mijn|m'n|onze|geen|met|hond(?:en)?|oude|lieve|en|min|vores|ingen|med|og|gammel|gamle|lille|hund|hunden) )kat";
/** A Polish dog, and not the feet of somebody who writes Spanish. */
const DOG = "(?<!(?<![\\p{L}\\p{M}])(?:los|mis|de|a|sus|dos) )pies";

/** A Welsh dog, "ci". In Italian that is "us", and in many other languages something else. */
const WELSH_DOG = "(?<=(?<![\\p{L}\\p{M}])(?:y|fy|a'r|a'n|i'r|o'r|ma'r|mae'r|gyda'r|un|dau|hen|eich|(?:gen(?:nym)?|gynn[oy][nm]|ganddo[nm]|gan) (?:i|ni)) )[cg]i";

/** The animals that people move with, in the forms in which they stand in such sentences. */
const PETS = new RegExp(`(?<![\\p{L}\\p{M}])(?:${`
  pets?, animals?, dogs?, cats?, haustiere?n?, tiere?n?, hunde?n?, katzen?, kater, animaux, chiens?, chienne, chats?, chatte
  mascotas?, perr[oa]s?, perrit[oa]s?, gat[oa]s?, gatit[oa]s?, animal(?:es|i|e(?:le|lor)?), animais, cão, cães, cachorr[oa]s?, cadela, bichos?, can[ei], gatt[oaie], cagnolin[oa]
  huisdier(?:en)?, honden?, hond, ${CAT}, katten, poes, zwierz\\p{L}+, ${DOG}, psa, psy, psów, kot, kot[ayó]\\p{L}*, câin[ei]\\p{L}*, cățel\\p{L}*, pisic\\p{L}+
  hayvan\\p{L}*, köpe[kğ]\\p{L}*, kedi\\p{L}*, husdjur, hundar?, hunder, katter?, katte?, kjæledyr, kæledyr, husdyr, lemmik\\p{L}+, eläi\\p{L}+, koir[aio]\\p{L}*, kiss[ao]\\p{L}*
  (?:házi)?állat\\p{L}*, kuty[aá]\\p{L}*, macsk[aá]\\p{L}*, cic[aá]\\p{L}*, zvíř\\p{L}+, zvier\\p{L}+, mazlíč\\p{L}+, pes, pse, psi, koč(?:k\\p{L}+|ek), mač(?:k\\p{L}+|ek), životinj\\p{L}*, ljubim\\p{L}+, ljubljenč\\p{L}+, žival\\p{L}*
  gyvūn\\p{L}+, augintin\\p{L}+, šun\\p{L}+, šuo, katę, katė, животн\\p{L}+, тварин\\p{L}*, собак\\p{L}*, собачк\\p{L}+, п[её]с, пса, кот(?:а|у|ом|ы|и|ів|ов|ик\\p{L}*)?, кіт, heywan\\p{L}*, kafsh\\p{L}*, кош(?:к\\p{L}+|ек), кішк\\p{L}+, питомц\\p{L}+, любим(?:ц\\p{L}+|ец), куче\\p{L}*, котк\\p{L}+
  suns, suņ\\p{L}+, kaķ\\p{L}+, mājdzīvniek\\p{L}*, koer(?:a\\p{L}*)?, kass(?:i|id|iga|il|e)?, kutt[aei], billi, paltu, janwar, (?:mga |ang |aming |may |ng )?(?:aso|pusa|alagang? hayop), mbwa, paka, wanyama
  ${WELSH_DOG}, nghi, cŵn, cath(?:od)?, gath, nghath, anifail\\p{L}*, anifeiliaid
  ζώ\\p{L}+, κατοικ[ιί]δι\\p{L}+, σκύλ\\p{L}+, σκυλ\\p{L}+, γάτ\\p{L}+, γατ\\p{L}+, xayawaan\\p{L}*, eey\\p{L}*, bisad\\p{L}*, thú cưng, vật nuôi, chó, mèo
`.trim().split(/\s*[,\n]\s*/).join("|")})(?![\\p{L}\\p{M}])|חי(?:ית|ות) |כלב|חתול|حيوان|كلب|كلاب|قطة|قطط|حیوان|سگ|گربه|پالتو|جانور|(?<!\\p{L})کت[اےی]|بلی|पालतू|जानवर|कुत्त|बिल्ल|পোষা|কুকুর|বিড়াল|ਪਾਲਤੂ|ਕੁੱਤ|ਬਿੱਲ|પાલતુ|કૂતર|બિલાડ|செல்லப்பிராணி|நாய்|பூனை|పెంపుడు|కుక్క|పిల్లి|እንስሳ|ውሻ|ድመት|반려|애완|고양이|강아지|ペット|犬|猫|貓|宠物|寵物|狗|สัตว์|สุนัข|หมา|แมว`, "iu");

/** Words about what a landlord allows. "No pets" without one of them is about the household. */
const PERMITS = new RegExp(`(?<!\\p{L})(?:${`
  allow, permit, welcome, ok, problem, erlaub, gestatt, dürf, darf, verbot, permis, admit, acept, accept, prohib, autoris, interdi, ammess, ammett, consent, vietat, proib, aceit
  dozwol, wolno, zakaz, toegest, mogen, verbod, izin, yasak, sallit, kiellet, tillåt, tillat, förbj, forbud, leidžia, draudž, atļau, aizlieg, lubat, keela, engedély, megenged, tilos
  voie, povolen, dovolen, dovoľ, zakáz, dozvoljen, dopušt, zabran, dovoljen, prepoved, interzis, lejo, lejuar, ndaloh, caniat, gwahardd, oggol, ruhus, marufuku, được phép, cho phép, cấm
  дозвол, заборон, разреш, запрещ, позволен, забран, дават, επιτρ, απαγορ, מותר, אסור, مسموح, ممنوع, مجاز, اجازه, اجازت, अनुमति, इजाज़?त, मनाही, অনুমতি, নিষেধ, নিষিদ্ধ, ਇਜਾਜ਼?ਤ, ਮਨਾਹੀ, મંજૂરી, પરવાનગી
  அனுமதி, అనుమతి, ይፈቀዳ, አይፈቀድ, ተፈቅ
`.trim().split(/\s*[,\n]\s*/).join("|")})|허용|금지|允许|允許|禁止|不准|不让|อนุญาต|ห้าม`, "iu");
const FORBIDS = /(?<!\p{L})(?:forbid|forbidden|banned|verbot|prohib|interdi|vietat|proib|zakaz|zakáz|verbod|yasak|kiellet|förbj|forbud|заборон|запрещ|забран|ممنوع|tilos|απαγορ|אסור|interzis|draudž|aizlieg|keelatud|prepoved|ndaloh|gwahardd|marufuku|cấm|নিষেধ|নিষিদ্ধ|मनाही|ਮਨਾਹੀ)|금지|禁止|不准|不让|ห้าม/iu;
export const aboutPermission = (text) => PERMITS.test(evenly(text));
/** True when a text forbids something without a "not": "les animaux y sont interdits". */
export const forbids = (text) => FORBIDS.test(evenly(text));

/** "yes" or "no" when a text names an animal that people move with, otherwise undefined. */
export function petsIn(text) {
  const said = evenly(text);
  return PETS.test(said) ? (saysNot(said) ? "no" : "yes") : undefined;
}
