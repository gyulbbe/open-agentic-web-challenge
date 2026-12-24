// Is a text about the home somebody has now, or about the home they look for? Small models
// file one and the same words under both, and the verbs in the text say which one is meant.

const NOW = `
  i live, we live, i rent, we rent, i pay, we pay, i'm in, we're in, my rent, our rent, my flat, our flat, my home, our home, my house, our house, my place, our place
  wohne, wohnen, lebe, leben, zahle, zahlen, meine wohnung, unsere wohnung, meine miete, unsere miete
  habite, j'habite, habitons, je vis, nous vivons, paie, payons, mon loyer, mon appartement, notre appartement
  vivo, vivimos, mi piso, nuestro piso, mi casa, nuestra casa, mi alquiler, pago, pagamos
  moro, moramos, vivemos, o meu apartamento, a minha casa, a minha renda, meu apartamento
  abito, abitiamo, viviamo, paghiamo, il mio appartamento, il mio affitto
  woon, wonen, betaal, betalen, mijn woning, onze woning, mijn huur, mieszkam, mieszkamy, płacę, płacimy, moje mieszkanie, nasze mieszkanie
  locuiesc, locuim, stau, stăm, plătesc, plătim, oturuyorum, oturuyoruz, yaşıyorum, yaşıyoruz, kiram, kiramız, evim, evimiz
  bor, betalar, betaler, asun, asumme, maksan, maksamme, živim, živimo, plaćam, plaćamo, bydlím, bydlíme, platím, platíme, lakom, lakunk, fizetek, fizetünk, gyvenu, gyvename, moku
  живу, живемо, мешкаю, мешкаємо, плачу, платимо, живём, живем, платим, живея, живеем, плащам, плащаме, μένω, μένουμε, πληρώνω, πληρώνουμε
  גר, גרה, גרים, משלם, משלמת, משלמים, أسكن, نسكن, أعيش, نعيش, أدفع, ندفع, زندگی, رہتا, رہتی, رہتے, रहता, रहती, रहते, থাকি, ਰਹਿੰਦੇ, ਰਹਿੰਦਾ, ਰਹਿੰਦੀ
  đang ở, sống ở, tôi ở, chúng tôi ở`;

const NEXT = `
  looking for, need, i want, we want, would like, i'd like, we'd like, hoping for, up to, at most, no more than
  suche, suchen, brauche, brauchen, möchte, möchten, höchstens
  cherche, cherchons, besoin, voudrais, voudrions, aimerais, aimerions, au plus
  busco, buscamos, necesito, necesitamos, quiero, queremos, quisiera, gustaría, hasta, como mucho
  procuro, procuramos, preciso, precisamos, quero, gostaria, gostávamos, no máximo
  cerco, cerchiamo, bisogno, vorrei, vorremmo, voglio, vogliamo, al massimo
  zoek, zoeken, nodig, wil, willen, hoogstens, szukam, szukamy, potrzebuję, potrzebujemy, chcę, chcemy, najwyżej
  caut, căutăm, nevoie, vreau, vrem, cel mult, arıyorum, arıyoruz, istiyorum, istiyoruz, lazım, en fazla
  söker, behöver, högst, leter, trenger, søger, har brug for, højst, etsin, etsimme, tarvitsen, tarvitsemme, haluan, tražim, tražimo, trebam, trebamo, hledám, hledáme, potřebuji, potřebujeme, chci, keresek, keresünk, szeretnék, szeretnénk, ieškau, ieškome, reikia
  шукаю, шукаємо, потрібна, потрібно, потрібні, хочу, хочемо, ищу, ищем, нужна, нужно, нужны, хотим, търся, търсим, искам, искаме, ψάχνω, ψάχνουμε, χρειάζομαι, χρειαζόμαστε, θέλω, θέλουμε
  מחפש, מחפשת, מחפשים, צריך, צריכה, צריכים, רוצה, רוצים, أبحث, نبحث, أحتاج, نحتاج, أريد, نريد, دنبال, نیاز, چاہیے, چاہئے, चाहिए, तलाश, খুঁজছি, দরকার, চাই, ਚਾਹੀਦਾ, ਲੱਭ
  tìm, cần, muốn`;

/** Scripts that write without spaces, or add endings to a word. */
const JOINED_NOW = "살아|살고|삽니다|사는|거주|住んで|住んでい|住在|我住|我们住|อาศัย|พักอยู่";
const JOINED_NEXT = "찾고|찾습니다|찾아요|구해|구합니다|필요|원해|원합니다|探して|希望|欲しい|寻找|想要|需要|在找|ต้องการ|อยากได้|มองหา|กำลังหา";

const any = (phrases, joined) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${phrases.trim().split(/\s*[,\n]\s*/).join("|")})(?![\\p{L}\\p{M}])|${joined}`, "iu");
const [SAYS_NOW, SAYS_NEXT] = [any(NOW, JOINED_NOW), any(NEXT, JOINED_NEXT)];

/** "home" or "want" when a text has the words of only one of them, otherwise "". */
export function nowOrNext(text) {
  const said = String(text).normalize("NFC").replaceAll("’", "'");
  const [now, next] = [SAYS_NOW.test(said), SAYS_NEXT.test(said)];
  return now === next ? "" : now ? "home" : "want";
}
