// "Nie mamy psa" and "У нас є кіт": whether a text says that somebody has a pet, in the languages
// that this site knows. A small model finds such words, and then it now and then writes them down
// where a yes or a no belongs, or files them under every other heading as well.

import { saysNot } from "./not.js";

/** The animals that people move with, in the forms in which they stand in such sentences. */
const PETS = new RegExp(`(?<![\\p{L}\\p{M}])(?:${`
  pets?, animals?, dogs?, cats?, haustiere?n?, tiere?n?, hunde?n?, katzen?, kater, animaux, chiens?, chienne, chats?, chatte
  mascotas?, perr[oa]s?, perrit[oa]s?, gat[oa]s?, gatit[oa]s?, animal(?:es|i|e), animais, cão, cães, cachorr[oa]s?, cadela, bichos?, can[ei], gatt[oaie], cagnolin[oa]
  huisdier(?:en)?, honden?, hond, kat, katten, poes, zwierz\\p{L}+, pies, psa, psy, psów, kot, kot[ayó]\\p{L}*, câin[ei]\\p{L}*, cățel\\p{L}*, pisic\\p{L}+
  hayvan\\p{L}*, köpe[kğ]\\p{L}*, kedi\\p{L}*, husdjur, hundar?, hunder, katter?, katte?, kjæledyr, kæledyr, husdyr, lemmik\\p{L}+, eläi\\p{L}+, koir[aio]\\p{L}*, kiss[ao]\\p{L}*
  (?:házi)?állat\\p{L}*, kuty[aá]\\p{L}*, macsk[aá]\\p{L}*, cic[aá]\\p{L}*, zvíř\\p{L}+, zvier\\p{L}+, mazlíč\\p{L}+, pes, pse, psi, koč(?:k\\p{L}+|ek), mač(?:k\\p{L}+|ek), životinj\\p{L}*, ljubim\\p{L}+, ljubljenč\\p{L}+, žival\\p{L}*
  gyvūn\\p{L}+, augintin\\p{L}+, šun\\p{L}+, šuo, katę, katė, животн\\p{L}+, тварин\\p{L}*, собак\\p{L}*, собачк\\p{L}+, п[её]с, пса, кот, кота, кіт, кош(?:к\\p{L}+|ек), кішк\\p{L}+, питомц\\p{L}+, любим(?:ц\\p{L}+|ец), куче\\p{L}*, котк\\p{L}+
  ζώ\\p{L}+, κατοικίδι\\p{L}+, σκύλ\\p{L}+, σκυλ\\p{L}+, γάτ\\p{L}+, γατ\\p{L}+, xayawaan\\p{L}*, eey\\p{L}*, bisad\\p{L}*, thú cưng, vật nuôi, chó, mèo
`.trim().split(/\s*[,\n]\s*/).join("|")})(?![\\p{L}\\p{M}])|חי(?:ית|ות) |כלב|חתול|حيوان|كلب|كلاب|قطة|قطط|حیوان|سگ|گربه|پالتو|جانور|کتا|کتے|بلی|पालतू|जानवर|कुत्त|बिल्ल|পোষা|কুকুর|বিড়াল|ਪਾਲਤੂ|ਕੁੱਤ|ਬਿੱਲ|પાલતુ|કૂતર|બિલાડ|செல்லப்பிராணி|நாய்|பூனை|పెంపుడు|కుక్క|పిల్లి|እንስሳ|ውሻ|ድመት|반려|애완|고양이|강아지|ペット|犬|猫|貓|宠物|寵物|狗|สัตว์|สุนัข|หมา|แมว`, "iu");

/** "yes" or "no" when a text names an animal that people move with, otherwise undefined. */
export function petsIn(text) {
  const said = String(text).normalize("NFC");
  return PETS.test(said) ? (saysNot(said) ? "no" : "yes") : undefined;
}
