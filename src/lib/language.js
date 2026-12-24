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
  en: "the my me is are was has have what who how which can could i i'm we you your please and of to for in with it yes hello hi thanks this that if am no bedroom bedrooms flat house home rent stairs floor lift need want looking month pets",
  de: "ich wir und der die das ist nicht ein eine einen mit für bitte mein meine zu im auf den haben ja nein kannst gibt es danke",
  fr: "je j'ai nous et le la les est pas un une avec pour mon ma mes oui vous du des dans au s'il merci",
  es: "yo el los las es una con para mi mis por favor sí vivo somos del en y muy sin gracias",
  pt: "eu os não um uma com para meu minha por favor sim do da em e nós moro somos sem obrigado obrigada",
  it: "io il lo gli è non un una con per mio mia sì di della siamo e abito vorrei senza grazie",
  nl: "ik wij we het een niet met voor mijn ja graag van en de op te geen alstublieft dank",
  pl: "w z na jest nie do mam mój moja proszę tak się i dla czy bez jesteśmy mieszkam mieszkamy dzięki",
  ro: "și este nu un o cu pentru în din da sunt vreau stau pe care fără mulțumesc",
  tr: "ve bir bu için çok evet hayır var yok istiyorum ile lütfen biz ben teşekkürler",
  sv: "jag vi och det är inte en ett med för på min mitt ja tack vill har som",
  da: "jeg vi og det er ikke en et med for på min mit ja tak vil har af",
  no: "jeg vi og det er ikke en et med for på min mitt ja takk vil har av",
  fi: "minä me ja on ei että meillä kiitos kyllä haluan asun mutta ole se ilman",
  hr: "ja mi i je ne u na se za da molim hvala imam imamo sam smo bez",
  cs: "já my a je není na pro prosím ano mám máme bydlím v se bez děkuji",
  hu: "én és a az nem egy igen kérem van szeretnék lakom nincs köszönöm",
  lt: "ir ne mes aš yra su taip prašau mano be ačiū",
  so: "waa iyo ma ka ku haa waxaan aan guri mahadsanid",
  uk: "та не що це в на з до як мені нас нам хочу дуже дякую так будь ласка немає",
  ru: "и не что это в на с как мне нас нам хочу очень спасибо да пожалуйста нет я",
  bg: "и не че това в на с как ми ни искам много благодаря да моля няма аз съм",
}).map(([code, words]) => [code, new Set(words.split(" "))]));

/**
 * The language of a text as a code such as "de", or "und" for one that is not listed here.
 *
 * @param {string} text what somebody wrote
 * @param {string} before what they wrote before, for texts too short to show it, such as "OK"
 */
export function languageOf(text, before = "en") {
  const foreign = LETTERS.find(([, letters]) => letters.test(text));
  if (foreign) return foreign[0];
  const said = String(text).toLowerCase().match(/[\p{L}'’]+/gu)?.map((word) => word.replace("’", "'")) || [];
  const scores = Object.entries(WORDS).map(([code, words]) => [code, said.filter((word) => words.has(word)).length]);
  const most = Math.max(...scores.map(([, score]) => score));
  const best = scores.filter(([, score]) => score === most).map(([code]) => code);
  // One small word proves little in a longer text, except that nothing speaks against English.
  if (most > 1 || (most && (best.includes("en") || said.length < 4))) return best.includes(before) ? before : best[0];
  return said.length > 3 ? "und" : before;
}

const NAMES = new Intl.DisplayNames("en", { type: "language" });

/** What to call a language in an instruction, such as "German". */
export const languageName = (code) => (code === "und" ? "the visitor's own language" : NAMES.of(code));
