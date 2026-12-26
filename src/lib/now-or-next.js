// Is a text about the home somebody has now, or about the home they look for? Small models
// file one and the same words under both, and the verbs in the text say which one is meant.

import { bare } from "./home-words.js";
import { remember } from "./remember.js";
import { evenly } from "./spelling.js";
import { oneOf } from "./word-list.js";

const NOW = `
  i live, we live, i rent, we rent, i pay, we pay, i'm in, we're in, my rent, our rent, my flat, our flat, my home, our home, my house, our house, my place, our place
  wohne, wohnen, lebe, leben, zahle, zahlen, meine wohnung, unsere wohnung, meine miete, unsere miete, derzeit, momentan, zurzeit, aktuell
  habite, j'habite, habitons, je vis, nous vivons, paie, payons, mon loyer, mon appartement, notre appartement, actuellement, en ce moment
  vivo, vivimos, mi piso, nuestro piso, mi casa, nuestra casa, mi alquiler, pago, pagamos, ahora tengo, ahora tenemos, actualmente
  moro, moramos, vivemos, o meu apartamento, a minha casa, a minha renda, meu apartamento, agora tenho, agora temos, atualmente
  abito, abitiamo, viviamo, paghiamo, il mio appartamento, il mio affitto, adesso ho, adesso abbiamo, ora ho, ora abbiamo, attualmente
  woon, wonen, betaal, betalen, mijn woning, onze woning, mijn huur, momenteel, mieszkam, mieszkamy, płacę, płacimy, moje mieszkanie, nasze mieszkanie, teraz mam, teraz mamy, obecnie
  locuiesc, locuim, stau, stăm, plătesc, plătim, acum am, acum avem, în prezent, oturuyorum, oturuyoruz, yaşıyorum, yaşıyoruz, kiram, kiramız, evim, evimiz, şu anda, şu an, şu anki, şimdiki
  bor, betalar, betaler, just nu, akkurat nå, lige nu, asun, asumme, maksan, maksamme, tällä hetkellä, živim, živimo, plaćam, plaćamo, stanujem, stanujemo, plačujem, plačujemo, trenutno
  nuomojuosi, nuomojamės, najímám, pronajímám, najmujem, iznajmljujem, ਹੁਣ ਵਾਲ~, ਮੌਜੂਦਾ, मौजूदा, موجودہ, bydlím, bydlíme, platím, platíme, bývam, bývame, momentálně, momentálne, lakom, lakunk, fizetek, fizetünk, jelenleg, gyvenu, gyvename, moku, šiuo metu
  reh rah[aei], r[ea]hta, r[ea]hti, r[ea]hte, rahto, rahtoy, raahto, aahot, thaki, achi, ache, achhe, ekhon, irukken, irukkom, iruken, vasikkir~, untunna~, saken, sakna, sakin, zendegi, meno, menw, menoume, plirono, plironoume, exo spiti, zhivu, zhivem, zhivyom, plachu, platim, mera flat, mera ghar, hamara flat, hamara ghar, mere paas, mere kol, mera kiraya, cambio piso, cambio mi piso, cambio casa, permuto, έχω σπίτι, εχω σπιτι, το σπίτι μου, το σπιτι μου, μενω, μενουμε, πληρωνω, πληρωνουμε
  kam garsonier~, kam apartament~, kam shtëpi~, kam shtepi~, yatak odalı evi~, evimiz, maru ghar, irukken, irukkom, ያለሁት, ቤታችን, sy gen i, sy gynnon ni, دەژین, دەژیم, خانووەکە~
  lakásom, lakásunk, garzonom, garzonunk, házunk, mala min, mala me, apartamenti ynë, apartamenti im, shtëpia jonë, naishi, ninaishi, tunaishi, nalipa, ninalipa, tunalipa
  hier, ici, aquí, aqui, qui (?:non|da noi|ho|abbiamo), tutaj, tady, aici, burada, täällä, tässä, itt, här, šeit, čia, siin, këtu, halkan, hapa, dito, di sini, тут, здесь, εδώ, εδω, هنا, اینجا, یہاں, यहाँ, यहां, এখানে, ਇੱਥੇ, અહીં, இங்கே, ఇక్కడ, እዚህ, ở đây
  dzīvoju, dzīvojam, maksāju, maksājam, pašlaik, elan, elame, maksame, praegu, jetoj, jetojmë, banoj, banojmë, paguaj, paguajmë, dijîm, dijîn, byw, ku nool~, degg?an~, nakatira, umuupa
  живу, живемо, мешкаю, мешкаємо, винаймаю, винаймаємо, наразі, плачу, платимо, живём, живем, снимаю, снимаем, платим, живея, живеем, плащам, плащаме, в момента, μένω, μένουμε, πληρώνω, πληρώνουμε
  גר, גרה, גרים, משלם, משלמת, משלמים, כרגע, أسكن, نسكن, ساكن~, عايش~, أعيش, نعيش, أدفع, ندفع, حالي[اًا]+, زندگی, در حال حاضر, رہتا, رہتی, رہتے, رہ رہ[اےی], فی الحال, (?:میرا|ہمارا) (?:فلیٹ|گھر)
  रहता, रहती, रहते, रह रह[ाीे], फ़?िलहाल, (?:मेरा|हमारा) (?:घर|फ़?्?लैट), থাকি, থাকছি, বর্তমানে, এখন, আছে, ਰਹਿੰਦੇ, ਰਹਿੰਦਾ, ਰਹਿੰਦੀ, ਰਹਿ ਰਹੇ, (?:ਮੇਰਾ|ਸਾਡਾ) ਘਰ, રહીએ, રહું, રહે છે, (?:મારું|અમારું) ઘર
  வசிக்~, வாழ்கி~, ఉంటున్నా~, እንኖራለን, እኖራለሁ, đang ở, sống ở, tôi ở, chúng tôi ở, đang thuê, đang trả, hiện tại, hiện đang`;

const NEXT = `
  looking for, need, i want, we want, would like, i'd like, we'd like, hoping for, up to(?= (?:£|€|\\d|one|two|three|four|five|six|an?\\b|about|around)), at most, no more than
  moechten?, hoechstens, koennten?, wuerden?, h[äa]e?tten? gerne?, waeren?, braeuchten?, wuenschen?
  suche, suchen, brauche, brauchen, möchte, möchten, höchstens, ich will, wir wollen, kann, können, könnte, könnten, würde, würden, hätte gern, hätten gern, bräuchte, bräuchten, wäre, wären, wünsche, wünschen
  cherche, cherchons, besoin, voudrais, voudrions, aimerais, aimerions, au plus, je veux, voulons, veut pas, veux pas, me faut, nous faut, me faudrait, nous faudrait, il faudrait, souhaite, souhaitons, souhaiterais, souhaiterions, pourrais, pourrions, serait, seraient
  busco, buscamos, necesito, necesitamos, quiero, queremos, quisiera, gustaría, hasta, como mucho, preferimos, preferiría, preferiríamos, hace falta, hacen falta, querría, querríamos, prefiero, podría, podríamos, puedo pagar, podemos pagar, puedo subir, podemos subir, el próximo, la próxima
  procuro, procuramos, preciso, precisamos, quero, gostaria, gostaríamos, gostávamos, preferimos, preferíamos, no máximo, prefiro, queria, queríamos, precisava, precisávamos, posso pagar, podemos pagar, consigo subir, conseguimos subir, no próximo, na próxima
  cerco, cerchiamo, bisogno, vorrei, vorremmo, voglio, vogliamo, al massimo, mi serve, ci serve, mi servirebbe, ci servirebbe, preferiremmo, mi servono, ci servono, preferirei, desidero, desideriamo, posso pagare, possiamo pagare, ci vorrebbe, sarebbe, potrei, potremmo
  zoek, zoeken, nodig, wil, willen, kan, kunnen, zou, zouden, hoogstens, op zoek, graag, liefst
  szukam, szukamy, potrzebuję, potrzebujemy, chcę, chcemy, chciałbym, chciałabym, chcielibyśmy, wolelibyśmy, najwyżej, potrzebn[aey], poszukuj[eę]~, wolałbym, wolałabym, przydał(?:by|aby|oby), mog[ęe] (?:za)?płacić, możemy (?:za)?płacić
  caut, căutăm, nevoie, vreau, vrem, dorim, ne trebuie, îmi trebuie, am vrea, aș vrea, cel mult, doresc, am dori, aș dori, preferăm, putem plăti, pot plăti, ar fi
  arıyorum, arıyoruz, istiyorum, istiyoruz, istemiyorum, istemiyoruz, isterim, isteriz, ihtiyacım, ihtiyacımız, lazım, en fazla, olsun, olmalı, şart, ödeyebilir~, çıkabilir~
  söker, behöver, högst, vill, letar, önskar, skulle, helst, kan betala, leter, trenger, vil, ønsker, søger, har brug for, højst, leder efter, ser etter, gjerne, kan betale
  etsin, etsimme, tarvitsen, tarvitsemme, haluan, haluamme, halua, haluaisin, haluaisimme, toivon, toivomme, voin maksaa, voimme maksaa
  tražim, tražimo, trebam, trebamo, želim, želimo, voljeli, htjeli, iščem, iščemo, potrebujem, potrebujemo, želeli, radi bi, rada bi, rad bi, hľadám, hľadáme, potrebujeme, chcem, chceli
  hledám, hledáme, potřebuji, potřebujeme, chci, chceme, nechci, nechceme, chtěl[ai]?, sháním, sháníme, keresek, keresünk, szeretnék, szeretnénk, akarok, akarunk, szükségünk, szükségem, kellene, kéne, legyen
  ieškau, ieškome, reikia, norime, noriu, norėtume, norėčiau, galime mokėti, galiu mokėti, meklēju, meklējam, vajag, vajadzīg~, vēlos, vēlamies, gribu, gribam, varam maksāt, varu maksāt, otsin, otsime, vajan, vajame, soovin, soovime, tahan, tahame, sooviks, tahaks
  ch[ao]*hiye, chahie, chahte, chahta, chahti, pahije, havay, shodhat, lagbe, chai, khuj~, dorkar, vendum, kaavali, kavali, joiye, joiae, joie, ayez, ayza, ayzin, bde, bdi, bdna, badi, badna, mikham, mikhaham, mikhahim, donbal, thelo, thelw, theloume, psa[xc]h?n[ow], psa[xc]h?noume, ishu, ishchu, ischem, ishem, nuzhn~, hochu, khochu, hotim, khotim
  chaiye, chahida, chahide, chahidi, dhoond~, dhund~, lagbe, venum, vendum, ψαχνω, ψαχνουμε, θελω, θελουμε, χρειαζομαι, χρειαζομαστε, isio, dan ni isio, پێویستم~, دەمەوێ~, دەمانەوێ~, ይበቃኛል, የምንፈልገው, የምፈልገው
  chalega, chalegi, chalse, chalshe, cholbe, irukanum, irukkanum, zaroori, zaruri, चलेगा, चलेगी, चालेल, चल जाएगा, ज़रूरी, जरूरी, چلے گا, چلے گی, ضروری, চলবে, ਜ਼ਰੂਰੀ, ચાલશે, જરૂરી, nahitaji, ninahitaji, tunahitaji, natafuta, ninatafuta, tunatafuta, ningependa, tungependa, divên, divê, pêdivî
  kërkoj, kërkojmë, dua, duam, na duhen?, na duhet, më duhen?, chwilio, angen, eisiau, hoffwn, hoffem, digerin, digerim, dixwazin, dixwazim, raadin~, baahan~, rabaa, rabnaa, doon~, naghahanap, kailangan, gusto (?:ko|namin~)
  треба, надо, шукаю, шукаємо, потрібна, потрібно, потрібні, потрібен, хочу, хочемо, хотіл[аи] б, хотів би, можемо платити, платити можемо, можу платити, ищу, ищем, нужен, нужна, нужно, нужны, хотим, хотел[аи]? бы, можем платить, платить можем, могу платить
  търся, търсим, искам, искаме, бих искал[а]?, бихме искали, трябва ни, трябват ни, ни трябва, ни трябват, можем да плащаме, мога да плащам, ψάχνω, ψάχνουμε, χρειάζομαι, χρειαζόμαστε, θέλω, θέλουμε, θα ήθελα, θα θέλαμε, ζητάμε, ζητάω, μπορούμε να πληρώσουμε, μπορώ να πληρώσω
  מחפש, מחפשת, מחפשים, צריך, צריכה, צריכים, רוצה, רוצים, זקוק~, מעוניי?נ~, أبحث, نبحث, أحتاج, نحتاج, أريد, نريد, بدي, بدنا, عايز~, محتاج~, يلزمن[اي], نتمنى, أتمنى, نستطيع أن ندفع, نستطيع دفع, أستطيع دفع, يمكننا دفع, يمكنني دفع
  دنبال, نیاز, می‌گردیم, می‌گردم, می گردیم, می گردم, ترجیح, چاہیے, چاہئے, چاہیئے, چاہئیں, چاہییں, چاہیں, تلاش, ضرورت, درکار, دے سکت[اےی], चाहिए, चाहिये, चाहिएँ, तलाश, ज़?रूरत, ज़रूरत, पसंद, दे सकत[ाीे], ढूँ?ं?ढ़?~
  খুঁজছি, দরকার, চাই, চাচ্ছি, চাইছি, প্রয়োজন, লাগবে, থাকতে হবে, হতে হবে, দিতে পারব, দিতে পারবো, দিতে পারি, ਚਾਹੀਦ[ਾੀੇ], ਲੱਭ, ਲੋੜ, ਚੱਲੇਗ[ਾੀੇ], ਦੇ ਸਕਦ[ਾੀੇ], જોઈએ, શોધ~, ઇચ્છ~
  வேண்டும், தேவை~, தேடு~, కావాలి, అవసరం, వెతుకు~, እንፈልጋለን, እፈልጋለሁ, ያስፈልገናል, ያስፈልገኛል
  نود, أود, می‌خواهیم, می‌خواهم, می خواهیم, می خواهم, نمی‌خواهیم, نمی‌خواهم, نمی خواهیم, نمی خواهم, لازم داریم, لازم دارم, چاہتے, چاہتا, چاہتی, चाहते, चाहता, चाहती, ਚਾਹੁੰਦੇ, ਚਾਹੁੰਦਾ, ਚਾਹੁੰਦੀ
  tìm, cần, muốn`;

/** Scripts that write without spaces, or add endings to a word. */
const JOINED_NOW = "여기|ここ|这里|這裡|这边|ที่นี่|살아|살고|삽니다|사는|거주|지금 집|(?:저희|우리) 집|住んで|住んでい|今の|現在の|住在|我住|我们住|我們住|我的是|我家|目前|房租是|อาศัย|พักอยู่|ตอนนี้อยู่|เช่าอยู่";
const JOINED_NEXT = "찾고|찾습니다|찾아요|구해|구하고|구합니다|필요|원해|원하고|원합니다|원하지|싶어|싶고|싶은|싶습니다|싶지|좋겠|있어야|探して|希望|必要|欲しい|ほしい|みたい|みたくない|たいです|寻找|想要|想住|想搬|想换|想找|需要|在找|最好|尋找|想換|想搵|搵緊|ต้องการ|อยากได้|มองหา|กำลังหา|หาบ้าน|หาห้อง";

/** Without its accents, such a word is another one: "placę" would be a place, and "würde" what something became. */
const NEEDS_ACCENTS = /^(?:płacę|cần|tìm|muốn|vēlos|divên?|(?:möcht|könn|würd|hätt|bräucht|wär|wünsch|höchst)\p{L}*)$/u;
/** Many people leave the accents out: "szukam mieszkania, potrzebuje dwoch sypialni". */
const bothWays = (phrase) => (bare(phrase) === phrase || NEEDS_ACCENTS.test(phrase.split(" ")[0]) ? [phrase] : [phrase, bare(phrase)]);
/** A "~" in the lists stands for any ending. */
const any = (phrases, joined) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${oneOf(phrases.trim().split(/\s*[,\n]\s*/).flatMap(bothWays).join(","))})(?![\\p{L}\\p{M}])|${joined}`, "iu");
const [SAYS_NOW, SAYS_NEXT] = [any(NOW, JOINED_NOW), any(NEXT, JOINED_NEXT)];

/** "home" or "want" when a text has the words of only one of them, otherwise "". */
export const nowOrNext = remember((text) => {
  const said = evenly(text);
  const [now, next] = [SAYS_NOW.test(said), SAYS_NEXT.test(said)];
  return now === next ? "" : now ? "home" : "want";
});
