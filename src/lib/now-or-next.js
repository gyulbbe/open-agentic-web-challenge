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
  रहता, रहती, रहते, रह रह[ाीे], फ़?िलहाल, (?:मेरा|हमारा) (?:घर|फ़?्?लैट), থাকি, থাকছি, বর্তমানে, এখন, আছে(?! এমন), ਰਹਿੰਦੇ, ਰਹਿੰਦਾ, ਰਹਿੰਦੀ, ਰਹਿ ਰਹੇ, (?:ਮੇਰਾ|ਸਾਡਾ) ਘਰ, રહીએ, રહું, રહે છે, (?:મારું|અમારું) ઘર
  வசிக்~, வாழ்கி~, ఉంటున్నా~, እንኖራለን, እኖራለሁ, đang ở, sống ở, tôi ở, chúng tôi ở, đang thuê, đang trả, hiện tại, hiện đang, (?<!có thể |được )trả(?= \\d), tiền (?:thuê|nhà) (?:của|hiện)
  ich miete, wir mieten, je loue, nous louons, notre loyer, alquilamos, nuestro alquiler, alugamos, arrendamos, (?:o )?nosso aluguel, (?:a )?nossa renda, il nostro affitto, ik huur, wij? huren, ons huur, onze huur, wynajmuj[eę]~, (?:mój|nasz) czynsz, chiria (?:mea|noastră), închiriez, închiriem, ödüyorum, ödüyoruz
  hyr, (?:vi|jag|jeg|eg) har(?! (?:brug|behov|lyst|lust|råd|inte råd|ikke råd)(?!\\p{L})), vår hyra, min hyra, vores husleje, min husleje, vi lejer, jeg lejer, vi leier, jeg leier, husleia (?:vår|mi), vuokramme, vuokrani, üürime, üürin, (?:meie|minu|mu) üür, (?:mūsu|mana) īre, īrējam, īrēju, mokame, (?:mūsų|mano) nuom~, (?:náš|můj) nájem, (?:náš|môj) nájom, (?:naša|moja) (?:najamnina|stanarina|kirija|najemnina)
  bérleti díj(?:unk|am), lakbér(?:ünk|em), qiraja (?:jonë|ime), rydyn ni'n talu, dw i'n talu, (?:ein|fy) rhent, (?:наша|моя) (?:оренда|аренда|квартплата), орендуємо, орендую, живимо, живим, плаћамо, плаћам, станујемо, станујем, (?:наша|моја) (?:кирија|станарина), живееме, живеам, плаќаме, плаќам, (?:нашата|мојата) кирија, наемът (?:ни|ми)
  ν[οό][ιί]κι μας, ν[οό][ιί]κι μου, ενο[ιί]κι[οό] (?:μας|μου), שכר (?:ה)?דירה (?:שלנו|שלי), שוכר~, إيجارنا, إيجاري, نستأجر, أستأجر, می[‌ ]?پرداز(?:یم|م), اجاره[‌ ]?(?:مان|ام|مون), (?:ہمارا|میرا) کرایہ, دیتے ہیں, دیتا ہوں, دیتی ہوں, देते हैं, देता हूँ, देती हूँ, दे रह[ाीे], (?:हमारा|मेरा) किराया
  राहतो~, राहते~, राहत आह~, देतो, देते, भरतो, भरते, (?:आमचं|आमचे|माझं|माझे) (?:भाडं|भाडे|घर), बस्छ~, बस्दै~, बसेक~, तिर्छ~, तिर्दै~, (?:हाम्रो|मेरो) (?:भाडा|घर|कोठा|फ्ल्याट), দিই, দিচ্ছি, দেই, (?:আমাদের|আমার) (?:ভাড়া|ভাড়া|বাসা), ਦਿੰਦੇ, ਦਿੰਦਾ, ਦਿੰਦੀ, (?:ਸਾਡਾ|ਮੇਰਾ) ਕਿਰਾਇਆ, ચૂકવીએ, ચૂકવું, (?:અમારું|મારું) ભાડું
  கட்டுகிறோ~, கட்டுகிறே~, கட்டுற~, (?:எங்கள்|என்|எங்க) (?:வாடகை|வீடு), కడుతున్నా~, చెల్లిస్తున్నా~, (?:మా|నా) (?:అద్దె|ఇల్లు|ఇంటి~), ವಾಸಿಸು~, ವಾಸವಾಗಿ~, ಕಟ್ಟುತ್ತ~, (?:ನಮ್ಮ|ನನ್ನ) (?:ಬಾಡಿಗೆ|ಮನೆ), താമസിക്കുന്ന~, കൊടുക്കുന്ന~, അടയ്ക്കുന്ന~, (?:ഞങ്ങളുടെ|എന്റെ) (?:വാടക|വീട്), ජීවත්, පදිංචි~, ඉන්නව~, ඉන්නෙ~, ගෙවනව~, ගෙවන්නෙ~, (?:අපේ|මගේ) (?:කුලිය|ගෙදර|නිවස)
  nagbabayad, (?:upa|renta) (?:namin|ko), nangungupahan, (?:saya|kami|kita|aku) (?:tinggal|sewa|menyewa|bayar|membayar), tinggal di, (?:sewa|sewanya|rumah|rumahnya|kontrakan) (?:saya|kami|sekarang), kodi (?:yetu|yangu), bixinn~, bixiy~, kirad(?:een|ay)~, እንከፍላለን, እከፍላለሁ, ኪራያችን, ኪራዬ, didin, didim, kirêya (?:me|min), دەدەین, دەدەم, کرێ(?:کەمان|کەم), اوسېږ~, اوسیږ~, ورکو~, (?:زموږ|زما) (?:کرایه|کور)
  ვცხოვრობ~, ვიხდი~, (?:ჩვენი|ჩემი) (?:ქირა|ბინა), ապրում, վճարում, (?:մեր|իմ) (?:վարձ|տուն|բնակարան)~, yaşayır~, ödəyir~, kirayəmiz, kirayəm, vivim, visc, tinc, tenim, paguem, (?:nostre|meu) (?:lloguer|pis), cónaí, íocaim~, (?:ár|mo) g?ch?íos, við búum, ég bý, við borgum, ég borga, við leigjum, leigan (?:okkar|mín), bizi (?:gara|naiz), ordaintzen, gure alokairua, nire alokairua, (?:noso|meu) (?:alugueiro|aluguer)`;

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
  kërkoj, kërkojmë, dua(?= (?:një|nje|të|te|dy|tre|me|vetëm|vetem|ballkon~|kopsht~|ashensor~|shtëpi|shtepi|apartament)(?!\\p{L})), duam, na duhen?, na duhet, më duhen?, chwilio, angen, eisiau, hoffwn, hoffem, digerin, digerim, dixwazin, dixwazim, raadin~, baahan~, rabaa, rabnaa, doon~, naghahanap, kailangan, gusto (?:ko|namin~)
  треба, надо, шукаю, шукаємо, потрібна, потрібно, потрібні, потрібен, хочу, хочемо, хотіл[аи] б, хотів би, можемо платити, платити можемо, можу платити, ищу, ищем, нужен, нужна, нужно, нужны, хотим, хотел[аи]? бы, можем платить, платить можем, могу платить
  търся, търсим, искам, искаме, бих искал[а]?, бихме искали, трябва ни, трябват ни, ни трябва, ни трябват, можем да плащаме, мога да плащам, ψάχνω, ψάχνουμε, χρειάζομαι, χρειαζόμαστε, θέλω, θέλουμε, θα ήθελα, θα θέλαμε, ζητάμε, ζητάω, μπορούμε να πληρώσουμε, μπορώ να πληρώσω
  מחפש, מחפשת, מחפשים, צריך, צריכה, צריכים, רוצה, רוצים, זקוק~, מעוניי?נ~, أبحث, نبحث, أحتاج, نحتاج, أريد, نريد, بدي, بدنا, عايز~, محتاج~, يلزمن[اي], نتمنى, أتمنى, نستطيع أن ندفع, نستطيع دفع, أستطيع دفع, يمكننا دفع, يمكنني دفع
  دنبال, نیاز, می‌گردیم, می‌گردم, می گردیم, می گردم, ترجیح, چاہیے, چاہئے, چاہیئے, چاہئیں, چاہییں, چاہیں, تلاش, ضرورت, درکار, دے سکت[اےی], चाहिए, चाहिये, चाहिएँ, तलाश, ज़?रूरत, ज़रूरत, पसंद, दे सकत[ाीे], ढूँ?ं?ढ़?~
  খুঁজছি, দরকার, চাই, চাচ্ছি, চাইছি, প্রয়োজন, লাগবে, থাকতে হবে, হতে হবে, দিতে পারব, দিতে পারবো, দিতে পারি, ਚਾਹੀਦ[ਾੀੇ], ਲੱਭ, ਲੋੜ, ਚੱਲੇਗ[ਾੀੇ], ਦੇ ਸਕਦ[ਾੀੇ], જોઈએ, શોધ~, ઇચ્છ~
  வேண்டும், தேவை~, தேடு~, కావాలి, అవసరం, వెతుకు~, እንፈልጋለን, እፈልጋለሁ, ያስፈልገናል, ያስፈልገኛል
  نود, أود, می‌خواهیم, می‌خواهم, می خواهیم, می خواهم, نمی‌خواهیم, نمی‌خواهم, نمی خواهیم, نمی خواهم, لازم داریم, لازم دارم, چاہتے, چاہتا, چاہتی, चाहते, चाहता, चाहती, ਚਾਹੁੰਦੇ, ਚਾਹੁੰਦਾ, ਚਾਹੁੰਦੀ
  tìm, cần, muốn, có thể trả, tối đa
  brug for, behov for, sooviksin, sooviksime, chcel[aio]? by, htjel[aio] bi~, volio bih, treba (?:nam|mi), ht?j?el[aio] bi~, želj?el[aio] bi~, тражимо, тражим, потребн~, желимо, желим, [жх]т?елел?[аио] би~, највише, бараме, барам, (?:ни|ми) треб~, би сакал[аие], сакаме, сакам, најмногу
  हव[ाीे], हवं, हव्यात, पाहिजे~, शोध~, गरज~, चाहिन्छ, चाहि(?:ँ|ं)दैन~, (?:भए|भएमा) (?:पनि )?(?:हुन्छ|पुग्छ), सक्दिन~, सक्दैन~, चाहिएको, चाहियो, खोज्~, खोजि~, चाहन्छ~, જરૂર, కావాల~, చూస్తున్నా~, ಬೇಕು, ಬೇಕಾಗಿ~, ಬೇಕಿದೆ, ಅಗತ್ಯ~, ಹುಡುಕು~, വേണം, ആവശ്യ~, അന്വേഷിക്ക~, തിരയു~, ആഗ്രഹിക്ക~, ඕනේ, ඕනෙ, ඕනෑ, අවශ්‍ය~, හොයනව~, හොයන්~, සොයන~, කැමති~
  butuh, membutuhkan, memerlukan, perlu, perlukan, mencari, ingin, pengen, pengin, (?:saya|kami|kita|aku) (?:mau|mahu|nak|cari), (?:lagi|sedang) cari, maunya, sanggup, mampu, paling (?:banyak|mahal|tinggi), maksimal, دەگەڕێ~, دەوێ~, اړتیا, غواړ~, لټوو, لټوم, پکار
  ვეძებ~, გვჭირდება, მჭირდება, გვინდა, მინდა, გვსურს, მსურს, փնտրում, պետք, ուզում, կցանկանա~, ցանկանում, axtarır~, ehtiyacımız, ehtiyacım, istəyir~, busquem, necessitem, necessito, m'agradaria, ens agradaria, vull, volem, voldria, voldríem, com a màxim, puc pagar, podem pagar, puc pujar
  ag lorg, teastaíonn, teastódh, ba mhaith, ag cuardach, de dhíth, við leitum, ég leita, vantar, þurfum, viljum, í mesta lagi, bilatzen, behar, nahi (?:dut|dugu), nahiko (?:nuke|genuke), gehienez, gustar[ií]a~, soek`;

/** "A home with a lift would do too." Nobody says so of the home that they have. These count where no other word tells. */
const WOULD_DO = `
  would do, will do, would suit~, would work, would be (?:just |perfectly |quite )?(?:fine|ok|okay|acceptable|all right|alright|welcome|great), (?:ok|okay|fine) too, (?:is|are) (?:also|too) (?:ok|okay|fine), (?:is|are) (?:ok|okay|fine|good) (?:as well|also)
  auch (?:ok|okay|in ordnung|recht|möglich|denkbar|kein problem), (?:geht|gehen|ginge|gingen|passt|passen|passte) (?:uns |mir )?auch, auch (?:gehen|passen), kommt auch in frage, (?:irait|iraient|va|vont|convient|conviendrait|conviendraient) (?:très bien )?(?:aussi|également), aussi possible
  también (?:me |nos )?(?:vale|valen|valdría|sirve|sirven|serviría|va bien|vendría bien|estaría bien|está bien|puede ser|podría ser), también (?:sería |es )?(?:posible|aceptable), também (?:me |nos )?(?:serve|servem|servia|serviria|dá|dava|daria|pode ser|está bem|está bom|estaria bem), também (?:é |seria )?(?:possível|ok)
  anche (?:[\\p{L}']+ )?(?:[\\p{L}']+ )?(?:[\\p{L}']+ )?(?:va bene|andrebbe bene), (?:va|andrebbe|andrebbero|vanno) bene anche, ci andrebbe~ bene, può andare, (?:is|zijn) ook (?:goed|prima|ok|oké|okay), mag ook, mogen ook, kan ook, też (?:może być|nam pasuje|pasuje|mi pasuje|jest ok|w porządku|dobrze|odpowiada), może (?:też|również) być, może być (?:też|również), (?:nam|mi) (?:też |również )?(?:pasuje|odpowiada)
  ar merge, merge și, e bine și, e ok și, (?:ne|îmi) convine, ar fi (?:și )?(?:bună|bun|bine), d[ea] olur, d[ea] olabilir, (?:bize|bana) (?:de )?uyar, d[ea] uygun
  också (?:bra|ok|okej|fint), (?:går|funkar|passar|passa) (?:också|även), også (?:fint|ok|okay|i orden|greit|bra), (?:går|passer|passe) (?:det )?(?:også|fint også), også (?:passe|gå)
  kävisi, kävisivät, käy(?! (?:töissä|koulu~|kaup~|lääkär~)), käyvät, sopii, sopisi, sopivat, kelpaa, kelpaisi, sobib, sobiks, käib ka, kõlbab, derētu, arī der, der arī, arī būtu labi, tiktų, tinka, irgi gerai
  by (?:to )?(?:také|taky|taktéž|tiež) (?:šel|šiel|šl[aoyi]), (?:také|taky|tiež) (?:v pořádku|v poriadku|vyhovuje|vyhovoval~|ok|fajn), vyhovuje, v pořádku, v poriadku, nevadí
  može i, može biti i, odgovara(?:la|lo|o) bi, bi odgovara(?:la|lo|o), (?:bi )?isto (?:bi )?(?:bilo )?(?:dobro|u redu), dolazi u obzir, može tudi, bi bil[aoi]? v redu, bi (?:tudi )?šl[oai], ustrezal[oai]? bi, bi (?:tudi )?ustrezal[oai]?, pride v poštev, tudi v redu
  може и, одговара(?:ла|ло|о|л) би, би одговара(?:ла|ло|о|л), исто било добро, би било добро, долази у обзир, доаѓа предвид, теж підійде, підійде, підійдуть, підійш(?:ла|ло|ли|ов) би?, теж добре, також добре, влаштує, згодиться
  подойд[её]т, подойдут, подош(?:ла|ло|ли|[её]л) бы, тоже (?:можно|хорошо|нормально|ок), сойд[её]т, устроит, устроил[аои]? бы, ще свърши работа, също става, става и, би бил[аои]? добре, също е добре, (?:ни|ме) устройва
  is (?:jó|megfelel|szóba jöhet|oké|rendben), megfelel~, szóba jöhet, jó lenne, belefér, (?:na|më) bën, do të ishte mirë, në rregull, s'ka problem, nuk ka problem, yn iawn hefyd, gwneud y tro
  (?:μας|μου) (?:κάνει|έκανε|κάνουν|βολεύει|βόλευε), επίσης εντάξει, είναι εντάξει, δεν (?:πειράζει|υπάρχει πρόβλημα), יתאים, תתאים, יתאימו, גם (?:זה )?(?:בסדר|טוב|מתאים~), זה גם בסדר, מקובל~, אין בעיה
  [يت]ناسبن[يا], لا (?:بأس|مشكلة|مانع), ممكن [أا]يض[اًا]+, هم خوب~, هم می[‌ ]?ش[وه]د?, هم میشه, هم به ما می[‌ ]?خور[هد], (?:مشکلی نیست|اشکالی ندار[هد]), بھی (?:ٹھیک|چل~), ٹھیک رہے گ[اےی], کوئی (?:مسئلہ|حرج) نہیں
  भी (?:ठीक|चल~), ठीक रहेग[ाी], कोई (?:दिक्कत|परेशानी|समस्या) नहीं, bhi (?:theek|thik|chal~), theek rahega, चालेल, चालतील, हरकत नाही, (?:पण|ही) ठीक, पनि (?:हुन्छ|ठीक~), भए ?पनि, फरक पर्दैन, হলেও (?:হবে|চল~), থাকলেও (?:হবে|চল~), (?:সমস্যা|অসুবিধা|আপত্তি) নেই
  ਵੀ (?:ਠੀਕ|ਚੱਲ~), ਠੀਕ ਰਹੇਗ[ਾੀ], ਕੋਈ (?:ਦਿੱਕਤ|ਸਮੱਸਿਆ|ਗੱਲ) ਨਹੀਂ, ચાલશે, ફાવશે, વાંધો નથી, வீடும் சரி~, பரவாயில்லை, சரியாக இருக்கும், பிரச்ச?ி?னை இல்லை, [పఫ]ర్వాలేదు, ఉన్నా సరే, సరిపోతుంది, సమస్య లేదు
  ಆಗುತ್ತ~, ಇದ್ದರೂ (?:ಸರಿ|ಪರವಾಗಿಲ್ಲ), ಸರಿಹೋಗುತ್ತ~, ಪರವಾಗಿಲ್ಲ, ತೊಂದರೆ ಇಲ್ಲ, മതി, കുഴപ്പമില്ല, ശരിയാകും, ശരിയാവും, പ്രശ്നമില്ല, ව[ුූ][ණන]ත් හොඳයි, කමක් (?:නැහැ|නෑ|නැත), සුදුසුයි
  cũng (?:được|tốt|ổn|ok), không sao, pu?wede (?:rin|din), ayos lang, ok(?:ay)? (?:lang|rin|din), walang problema, (?:juga|pun) (?:boleh|bisa|oke|ok|tidak apa-apa|tak apa|cocok|sesuai), (?:boleh|bisa) juga, (?:tidak|nggak|gak|tiada) masalah, tak kisah
  (?:i|li|zi|u|ya|ki|pa)(?:ta|na)faa, pia (?:ni )?sawa, hakuna (?:shida|tatizo), waa (?:ii|noo) fiican~, waa caadi, (?:noo|ii) shaqeyn~, dhib ma ?laha, dhib ma leh, ይሆናል, ችግር የለም, ይስማማ(?:ናል|ኛል), ይመቸ(?:ናል|ኛል)
  jî (?:dibe|baş e), ji me re dibe, هەر باشە, باشە, گونجاوە, کێشە ن[یێ]*ە, هم (?:سم|سمه|ښه|راته ښه|موږ ته ښه), გამოდგება, \\p{L}*ც კარგია, (?:მოგვ|მომ)ეწონებოდა, (?:მ|გვ)აწყობს, მისაღებია, էլ (?:հարմար|կլինի), կհարմարի, հարմար կլինի, խնդիր (?:չէ|չկա)
  d[əa] (?:olar|yaraşar), (?:bizə |mənə )?uyğundur, també (?:em |ens )?(?:va|van|aniria|estaria|està) bé, també (?:em |ens )?(?:serviria|serveix|pot ser), cúis freisin, ceart go leor, d'oirfeadh, líka (?:í lagi|fínt|henta~), (?:hentar|myndi) (?:líka )?henta~, er í lagi
  ondo legoke, ere (?:ondo|balio~), balio (?:digu|dit), ez dago arazorik, tamén (?:me |nos )?(?:vale|valen|valería|serve|serven|serviría), tamén (?:me |nos )?(?:estaría|está|vai|iría) ben, ook (?:reg|oukei|gaan|werk)`;

/** Scripts that write without spaces, or add endings to a word. */
const JOINED_FINE = "도 (?:괜찮|좋|됩니다|돼요|상관없|가능)|(?:でも|ても)(?:いい|良い|よい|大丈夫|OK|可|構|かま)|[也都](?:可以|行|没问题|沒問題|冇問題|能接受|得(?!到)|OK|ok)|ก็(?:ได้|โอเค|ดี)|ไม่เป็นไร|ไม่มีปัญหา";
const JOINED_NOW = "여기|ここ|这里|這裡|这边|ที่นี่|살아|살고|삽니다|사는|거주|지금 집|(?:저희|우리) 집|住んで|住んでい|今の|現在の|住在|我住|我们住|我們住|我的是|我家|目前|房租是|现在(?:付|住|租|交|的)|現在(?:付|住|租|交|的)|(?:而家|依家)(?:租|住|交|俾)|住喺|払って|今は|내고 있|อาศัย|พักอยู่|เช่าอยู่|ตอนนี้ ?(?:อยู่|เช่า|พัก|จ่าย)|ค่าเช่าตอนนี้";
const JOINED_NEXT = "찾고|찾습니다|찾아요|구해|구하고|구합니다|필요|원해|원하고|원합니다|원하지|싶어|싶고|싶은|싶습니다|싶지|좋겠|있어야|探して|希望|必要|欲しい|ほしい|みたい|みたくない|たいです|寻找|想要|想住|想搬|想换|想找|需要|在找|最好|尋找|想換|想搵|搵緊|払え|出せ|ต้องการ|อยาก|มองหา|กำลังหา|หาบ้าน|หาห้อง|จ่ายได้|ไม่เกิน";

/** Without its accents, such a word is another one: "placę" would be a place, and "würde" what something became. */
const NEEDS_ACCENTS = /^(?:här|płacę|cần|tìm|muốn|vēlos|divên?|(?:möcht|könn|würd|hätt|bräucht|wär|wünsch|höchst)\p{L}*)$/u;
/** Many people leave the accents out: "szukam mieszkania, potrzebuje dwoch sypialni". */
const bothWays = (phrase) => (bare(phrase) === phrase || NEEDS_ACCENTS.test(phrase.split(" ")[0]) ? [phrase] : [phrase, bare(phrase)]);
/** A "~" in the lists stands for any ending. */
const any = (phrases, joined) => new RegExp(`(?<![\\p{L}\\p{M}])(?:${oneOf(phrases.trim().split(/\s*[,\n]\s*/).flatMap(bothWays).join(","))})(?![\\p{L}\\p{M}])|${joined}`, "iu");
const [SAYS_NOW, SAYS_NEXT, SAYS_FINE] = [any(NOW, JOINED_NOW), any(NEXT, JOINED_NEXT), any(WOULD_DO, JOINED_FINE)];

/** "home" or "want" when a text has the words of only one of them, otherwise "". */
export const nowOrNext = remember((text) => {
  const said = evenly(text);
  const [now, next] = [SAYS_NOW.test(said), SAYS_NEXT.test(said)];
  if (now !== next) return now ? "home" : "want";
  return !now && SAYS_FINE.test(said) ? "want" : "";
});
