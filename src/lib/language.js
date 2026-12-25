// Which language somebody writes, told by its letters or by its small common words. The page
// needs to know, because a model that hears "answer in German" does so more often than one
// that hears "answer in the visitor's language".

/** Letters that give a language away. The first match counts. */
const LETTERS = [
  ["ko", /\p{Script=Hangul}/u], ["ja", /[\p{Script=Hiragana}\p{Script=Katakana}]/u], ["zh", /\p{Script=Han}/u],
  ["ur", /[ٹڈڑںے]/], ["fa", /[پچژگ]/], ["ar", /\p{Script=Arabic}/u], ["he", /\p{Script=Hebrew}/u],
  ["bn", /\p{Script=Bengali}/u], ["pa", /\p{Script=Gurmukhi}/u], ["gu", /\p{Script=Gujarati}/u], ["ta", /\p{Script=Tamil}/u], ["hi", /\p{Script=Devanagari}/u],
  ["uk", /[іїєґ]/i], ["ru", /[ыэё]/i],
  ["el", /\p{Script=Greek}/u], ["am", /\p{Script=Ethiopic}/u], ["th", /\p{Script=Thai}/u], ["vi", /[ơưạảấầẩậắằặẹẻẽếềểệỉịọỏốồổộớờởợụủứừửựỳỵỷỹ]/i],
];

/** Small words of the languages that share their letters with others. */
const WORDS = Object.fromEntries(Object.entries({
  en: "the my me is are was has have what who how which can could i i'm we you your please and of to for in with it yes hello hi thanks this that if am no bedroom bedrooms flat house home rent stairs floor lift need want looking month pets why when where did does nothing anything would should there they them about tell ask any only don't can't good people next",
  de: "ich wir und der die das ist nicht ein eine einen mit für bitte mein meine zu im auf den haben ja nein kannst gibt es danke hallo guten tag möchte suchen wohnung zwei drei bis oder",
  fr: "je j'ai nous et le la les est pas un une avec pour mon ma mes oui vous du des dans au s'il merci bonjour voudrais appartement deux trois jusqu'à ou",
  es: "yo el los las es una con para mi mis por favor sí vivo somos del en y muy sin gracias hola buenos quiero piso dos tres hasta o no",
  pt: "eu os não um uma com para meu minha por favor sim do da em e nós moro somos sem obrigado obrigada olá bom quero apartamento dois três até ou",
  it: "io il lo gli è non un una con per mio mia sì di della siamo e abito vorrei senza grazie ciao buongiorno appartamento due tre fino o no",
  nl: "ik wij we het een niet met voor mijn ja graag van en de op te geen alstublieft dank hallo goedendag wil woning twee drie tot of",
  pl: "w z na jest nie do mam mój moja proszę tak się i dla czy bez jesteśmy mieszkam mieszkamy dzięki dzień dobry chcę mieszkanie dwa dwie trzy lub albo",
  ro: "și este nu un o cu pentru în din da sunt vreau stau pe care fără mulțumesc bună ziua apartament două trei până sau",
  tr: "ve bir bu için çok evet hayır var yok istiyorum ile lütfen biz ben teşekkürler merhaba daire iki üç kadar veya",
  sv: "jag vi och det är inte en ett med för på min mitt ja tack vill har som hej lägenhet två tre eller",
  da: "jeg vi og det er ikke en et med for på min mit ja tak vil har af hej lejlighed to tre eller",
  no: "jeg vi og det er ikke en et med for på min mitt ja takk vil har av hei leilighet to tre eller",
  fi: "minä me ja on ei että meillä kiitos kyllä haluan asun mutta ole se ilman hei moi asunto kaksi kolme tai",
  hr: "ja mi i je ne u na se za da molim hvala imam imamo sam smo bez dobar dan želim stan dva dvije tri ili",
  cs: "já my a je není na pro prosím ano mám máme bydlím v se bez děkuji dobrý den chci byt dva dvě tři nebo",
  hu: "én és a az nem egy igen kérem van szeretnék lakom nincs köszönöm szia jó napot lakás két három vagy",
  lt: "ir ne mes aš yra su taip prašau mano be ačiū labas diena noriu butas du trys arba",
  so: "waa iyo ma ka ku haa waxaan aan guri mahadsanid salaan laba saddex ama",
  uk: "та не що це в на з до як мені нас нам хочу дуже дякую так будь ласка немає добрий день квартиру дві три або",
  ru: "и не что это в на с как мне нас нам хочу очень спасибо да пожалуйста нет я добрый день квартиру две три или",
  bg: "и не че това в на с как ми ни искам много благодаря да моля няма аз съм добър ден апартамент две три или",
}).map(([code, words]) => [code, new Set(words.split(" "))]));

/** Letters that point to a language without proving it: a name in an English text may have them too. */
const SIGNS = { de: /ß|ä|ö|ü/, fr: /[çèêœ]|\p{L}'\p{L}{3}/u, es: /[ñ¿¡]/, pt: /[ãõ]/, pl: /[łśźżńąęć]/, ro: /[șță]/, tr: /[ğışç]/, sv: /[åäö]/, da: /[æøå]/, no: /[æøå]/, fi: /ää|öö|yö|ä/, cs: /[řěů]/, hu: /[őű]/, lt: /[ėįųūž]/, hr: /[đžć]/ };

/**
 * The language of a text as a code such as "de", or "und" for one that is not listed here.
 *
 * @param {string} text what somebody wrote
 * @param {string} before what they wrote before, for texts that do not show it, such as "OK"
 */
export function languageOf(text, before = "en") {
  const foreign = LETTERS.find(([, letters]) => letters.test(text));
  if (foreign) return foreign[0];
  const said = String(text).toLowerCase().match(/[\p{L}'’]+/gu)?.map((word) => word.replace("’", "'").replace(/(?<=\p{L}{2})'(?:s|re|ll|ve|d)$/u, "")) || [];
  const scores = Object.entries(WORDS).map(([code, words]) => [code, said.filter((word) => words.has(word) || SIGNS[code]?.test(word)).length]);
  const most = Math.max(...scores.map(([, score]) => score));
  const best = scores.filter(([, score]) => score === most).map(([code]) => code);
  // One small word proves little in a longer text, except that nothing speaks against English.
  if (most > 1 || (most && (best.includes("en") || said.length < 4))) return best.includes(before) ? before : best[0];
  return said.length > 3 && before === "en" ? "und" : before;
}

const NAMES = new Intl.DisplayNames("en", { type: "language" });

/** Is this the code of a language, such as "pt" or "zh-Hant"? */
export const isLanguage = (code) => { try { return Boolean(NAMES.of(code)); } catch { return false; } };

/** What to call a language in an instruction, such as "German". */
export const languageName = (code) => (code === "und" ? "the visitor's own language" : NAMES.of(code));
