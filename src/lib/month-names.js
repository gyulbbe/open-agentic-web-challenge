// The names of the months in the languages that this site knows, with the endings that their
// grammar adds. The browser has the names in most of them, and this file has the others.

const LANGUAGES = "en de fr es pt ca it nl pl ro tr az sv da nb fi et cs sk hr sl sr hu lt lv uk ru bg el he ar fa ur hi mr bn pa gu ta te kn ml ko ja zh vi th am id sw fil".split(" ");
const LETTER = "[\\p{L}\\p{M}]";
/**
 * What the browser does not list: "w czerwcu", "в июне", "u junu", the months of Beirut, Rabat and
 * Diyarbakır, and those of 13 languages from Welsh to Sinhala, whose names Chrome has not got. One
 * line for each month. A "~" stands for any ending, and "$" for the end of a word.
 */
const OTHER_FORMS = `
  ledn(?:u|em), stycz~, siječ~, січн~, sausį, sausyje, janvār~, jaanuar~, januar~, јануар~, oca[kğ][ıa]~, ιανουάρ~, γενάρ~, كانون ال?ثاني, جانفي, (?:çileya|kanûna) paşîn~, rêbendan~, کانوونی دووەم, იანვ~, urtarril~, tháng (?:giêng|một)$, xaneiro, janúar~, janar~, ionawr, eanáir~, جنوري, ජනවාරි~, հունվար~, jannaayo, janaayo
  veljač~, лютому, vasarį, vasaryje, februār~, veebruar~, februar~, фебруар~, φεβρουάρ~, φλεβάρ~, şuba[td]~, شباط, فيفري, sibat~, reşemî~, شوبات, თებერვ~, otsail~, tháng hai$, febreiro, febrúar~, shkurt~, chwefror, fh?eabhra~, فې?بروري, फेब्रुअरी~, පෙබරවාරි~, փետրվար~, febraayo
  marc(?:i|u|om|em)$, ožuj~, берез(?:н|ень)~, kovą, martā, μάρτ~, اذار, adar[êa]?$, مانگی ئازار, მარტ(?:ი|ს|ის|იდან|ამდე|ში)$, martxo~, mh?árta~, (?<=(?:bulan|mulai|sampai|hingga|dari|pada|sejak|sebelum|akhir|awal) )mac$, tháng ba$, [mf]awrth, මාර්තු~, մարտ~, maarso
  dubn~, kwietni~, travnj~, квітн[іяюе]~, balandį, balandyje, aprīl~, άπρίλ~, απρίλ~, نيسان, افريل, nîsan~, avrêl~, نیسان, აპრილ~, apiril~, aibreá[in]~, ഏപ്രി[ൽല]~, ஏப்ரல~, tháng tư$, prill~, ebrill, अप्रिल~, අප්‍?රේල්~, ապրիլ~, abriil
  květnu, máj[aiu]$, májom$, мај(?:а|у|ем)?$, svibn~, sviban~, травн[іяюе]~, мае$, geguž~, maij~, mai(?:ks|s|st|ni)$, μα[ΐϊίι]ο~, μάη~, ايار, ماي$, gulan[êa]?$, ئایار, მაის~, മെയ്, मे(?= ?(?:महि|पासून|पर्यंत|देखि|सम्म|मा|को|मध्ये|च्या)), મે(?=ના|માં|થી|ની), maiatz~, bh?ealtaine, may(?:ın|da|dan)$, tháng năm$, maí$, مۍ$, මැයි~, մայիս~, maayo
  červn(?:u|em)$, czerwcu, czerwcem, jún(?:a|i|om|u)$, lipnj~, червн~, июн[яею]~, јун(?:а|у|и|ом)?$, biržel~, jūnij~, juuni~, ιούν~, حزيران, جوان, hezîran~, pûşper~, حوزەیران, حزیران, jun[au]$, ივნის~, ജൂണ~, ஜூன(?!ிய)~, ಜೂನ(?!ಿಯ)~, జూన(?!ియ)~, जून(?!\\p{M}), जुन(?=मा|देखि|सम्म|को| महि), জুন(?!ি)~, જૂન(?!\\p{M}), ekain~, mh?eitheamh~, fehefin, iyun~, (?:bulan|mulai|hingga|dari|pada) jun$, tháng sáu$, xuño, júní~, qershor~, [mf]ehefin, जुन$, ජූනි~, հունիս~, juun$
  červenc~, lipcu, lipcem, júl(?:a|i|om|u)$, srpnj~, липн~, июл[яею]~, јул(?:а|у|и|ом)?$, liep(?:ą|os|oje)$, jūlij~, juuli~, ιούλ~, تموز, جويلية, يوليوز, tîrmeh~, temûz~, تەممو?وز, julu$, (?<=(?:od|do|pre|posle|kraja|krajem|početkom|sredinom) )jula$, ივლის~, ജൂലൈ~, జూలై~, uztail~, iúil, orffennaf, gorffenaf, iyul~, julai, tháng b[ảẩ]y$, xullo, júlí~, korrik~, g?orffennaf, جولای, ජූලි~, հուլիս~, luulyo
  srpnu, sierpn~, kolovoz~, серпн~, август~, rugpj~, august~, αύγουστ~, αυγούστ~, شهر اب, غشت, اوت, tebax~, gelawêj~, مانگی ئاب, აგვისტ~, ഓഗസ്റ്റ~, ആഗസ്റ്റ~, ஆகஸ்ட~, abuztu~, lúnasa, avqust~, ogos, tháng tám$, ágúst~, gusht~, awst$, اګست, अगस्ट~, අගෝස්තු~, օգոստոս~
  zářím, wrześni~, septembr~, септембр~, rujn~, вересн~, rugsėj~, σεπτέμβρ~, σεπτεμβρ~, ايلول, شتنبر, îlon~, rezber~, ئەیلوو?ل, სექტემბ~, സെപ്റ്റംബ~, செப்டம்ப~, செப்டெம்ப~, irail~, mh?eán fómhair, fedi$, sentyabr~, سېپتمبر, tháng chín$, shtator~, medi$, سې?پتمبر, सेप्टेम्बर~, සැප්තැම්බර්~, սեպտեմբեր~, sebte?embar
  říjn~, październ~, okt[oó]br~, октобр~, жовтн~, spalį, spalyje, oktoobr~, οκτώβρ~, οκτωβρ~, تشرين ال?اول, cotmeh~, kewçêr~, تشرینی یەکەم, ოქტომბ~, ഒക്ടോബ~, அக்டோப~, urri(?:a|an|aren|ko|tik)$, dh?eireadh fómhair, oktyabr~, tháng mười(?! (?:một|hai))$, tetor~, hydref$, अक्टोबर~, ඔක්තෝබර්~, հոկտեմբեր~, oktoobar
  novembr~, новембр~, studeno(?:g|ga|m)$, lapkri~, νοέμβρ~, νοεμβρ~, تشرين ال?ثاني, نونبر, mijdar~, sermawez~, تشرینی دووەم, ნოემბ~, നവംബ~, நவம்ப~, azaro~, samh(?:ain|na)~, dachwedd, noyabr~, tháng mười một$, nóvember~, nëntor~, tachwedd, नोभेम्बर~, නොවැම්බර්~, նոյեմբեր~, noofeembar
  prosinc~, aralı[kğ]~, grudniu, grudniem, decembr~, децембр~, груд(?:ень|ня|ні|нем|ню)$, gruod~, detsembr~, δεκέμβρ~, δεκεμβρ~, كانون ال?اول, دجنبر, (?:çileya|kanûna) pêşîn~, berfanbar~, کانوونی یەکەم, დეკემბ~, ഡിസംബ~, டிசம்ப~, abendu~, nolla?i?g~, ragfyr, dekabr~, disember, tháng (?:mười hai|chạp)$, dhjetor~, rh?agfyr, डिसेम्बर~, දෙසැම්බර්~, դեկտեմբեր~, diseembar
`.trim().split("\n").map((forms) => forms.trim().normalize("NFC").replaceAll(", ", "|").replaceAll("~", "").replaceAll("$", `(?!${LETTER})`));
/** Arabs often leave out the small signs on an alif. */
const plainAlif = (text) => text.replace(/[أإآ]/g, "ا");

let known;
/** The names of all months, as they stand alone, beside a day and beside a year ("marzec" and "marca"), each with its number, and a pattern for them. */
function months() {
  if (known) return known;
  const numbers = new Map();
  for (const language of LANGUAGES) for (const beside of [{}, { day: "numeric" }, { year: "numeric" }]) {
    const format = new Intl.DateTimeFormat(`${language}-u-ca-gregory-nu-latn`, { ...beside, month: "long", timeZone: "UTC" });
    for (let month = 1; month <= 12; month += 1) {
      // Behind a word like "from", a Greek month loses its last letter.
      const name = format.formatToParts(Date.UTC(2027, month - 1, 1)).find(({ type }) => type === "month").value.normalize("NFC").toLowerCase().replace(/(?<=[α-ω])ς$/u, "");
      // "Listopad" is October in Zagreb and November in Prague. Such a name tells nothing.
      const plain = plainAlif(name);
      // "मे" is May in Pune, and "in" for many who write Hindi.
      if (/\p{L}/u.test(plain) && plain !== "मे") numbers.set(plain, numbers.has(plain) && numbers.get(plain) !== month ? 0 : month);
    }
  }
  const names = [...numbers].filter(([, month]) => month).map(([name]) => name).sort((a, b) => b.length - a.length);
  // Many languages add an ending: "maaliskuusta". Behind a short name the word has to end, except where nobody writes spaces: "三月以后".
  const written = names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + (name === "march" || (name.length < 4 && !/\p{Script=Han}/u.test(name)) ? `(?:(?!${LETTER})|(?<=maj)(?=(?:u|em|it)(?!${LETTER})))` : ""));
  // Thai puts no space in front of a month. In Hebrew, Arabic and Amharic "in" and "from" are written together with it.
  const start = `(?:(?<!(?![\\p{Script=Han}\\p{Script=Thai}])${LETTER})|(?<=(?<!${LETTER})(?:[ובלמהשכ]{1,2}|[وبلف]|[ከበለየእ])))`;
  known = { numbers, pattern: new RegExp(`${start}(?:(${written.join("|")})|${OTHER_FORMS.map((forms, i) => `(?<m${i + 1}>${forms})`).join("|")})|(?<figure>\\d{1,2}) ?[月월]`, "giu") };
  return known;
}

/** "Mai" is "more" in Romanian and "never" in Italian: "mai sus", "non ho mai avuto". */
const NO_MAY = /(?<!\p{L})(?:non [^.,;!?\n]{0,24}mai|mai(?= (?:sus|jos|mult|mulți|multe|mare|mari|mic|mică|mici|pu[țt]in|bun|bună|bine|ieftin|ieftină|scump|aproape|departe|devreme|t[âa]rziu|nou|nouă|lini[șs]tit|spațios|e|am|avem|sunt|stau|st[ăa]m|pot|putem|poate|vreau|vrem|merge|urc|[îi]nc[ăa]pem|rezist|suport|degrabă|pi[ùu])(?!\p{L})))/giu;

/** The numbers of the months that a text names, one after the other, and where they stand. */
export function monthsIn(said) {
  const { numbers, pattern } = months();
  const plain = plainAlif(said).replace(NO_MAY, (words) => "-".repeat(words.length));
  return [...plain.matchAll(pattern)].map((hit) => {
    const { figure, ...forms } = hit.groups;
    return { hit, month: hit[1] ? numbers.get(hit[1].toLowerCase()) : Number(figure ?? Object.keys(forms).find((one) => forms[one])?.slice(1)) };
  }).filter(({ month }) => month >= 1 && month <= 12);
}
