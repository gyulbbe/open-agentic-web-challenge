// Which language somebody writes, told by its letters or by its small common words. The page
// needs to know, because a model that hears "answer in German" does so more often than one
// that hears "answer in the visitor's language".

import { evenly } from "./spelling.js";

const script = (code, name) => [code, new RegExp(`\\p{Script=${name}}`, "u")];

/** Letters that give a language away. The first match counts. */
const LETTERS = [
  script("ko", "Hangul"), ["ja", /[\p{Script=Hiragana}\p{Script=Katakana}]/u], script("zh", "Han"),
  ["ur", /[ٹڈڑںےہ]/], ["fa", /[پچژگکی]|(?<!\p{L})(?:سلام(?! ع)|بله|نه|لطفا|ممنون|خانه|هستم|دارم|است)(?!\p{L})/u], script("ar", "Arabic"), script("he", "Hebrew"),
  ["mr", /ळ|आहे|आणि|नाही/], script("hi", "Devanagari"), script("bn", "Bengali"), script("pa", "Gurmukhi"), script("gu", "Gujarati"),
  script("ta", "Tamil"), script("te", "Telugu"), script("kn", "Kannada"), script("ml", "Malayalam"), script("si", "Sinhala"),
  script("el", "Greek"), script("am", "Ethiopic"), script("th", "Thai"), script("ka", "Georgian"), script("hy", "Armenian"),
  ["uk", /[іїєґ]/i], ["ru", /[ыэё]/i], ["mk", /[ѓќѕ]/i], ["sr", /[ђћјљњџ]/i],
  ["vi", /[ơưạảấầẩậắằặẹẻẽếềểệỉịọỏốồổộớờởợụủứừửựỳỵỷỹ]/i], ["es", /[¿¡]/],
];

/** Small words of the languages that share their letters with others. */
const WORDS = Object.fromEntries(Object.entries({
  en: `the a an my mine me i i'm i'll i'd i've we us our you your he him his she her they them their it its who whose what which how why when where this that these those here there
    is are am was were be been being has have had do does did done can could may might must will would should shall don't can't won't isn't doesn't didn't couldn't wouldn't
    and or but if so then than because of to for from in on at by with without into out off over up down about after before until as not no none nothing nobody anything anyone something someone everything everyone anywhere
    yes yeah please thanks thank hello hi hey sorry right sure well fine good great nice lovely perfect brilliant cool okay all any some every each both many much more most less few enough
    only also too just still again now later soon today tomorrow first last next another other same one two three four five six ten
    go going goes get got let make take give put send show see look looking read tell ask say said know think mean try find help stop start wait knock keep leave move moving live living work works want wants need needs like love pay cost costs change cancel
    bedroom bedrooms bed beds flat flats house home homes rent stairs floor flight flights lift need month week year january february march june july october landlord pet pets dog cat garden people person name free real safe long far big small old new kind fast care legal deposit due van bin ta cheers g'day fire away ai man men hat rum`,
  de: `ich du er sie wir ihr mir mich dir uns euch ihnen man der die das den dem des ein eine einen einem einer kein keine keinen mein meine meinen dein deine unser unsere wer was wie wo wann warum wieso welche welcher welches wieviel viel viele
    ist sind bin bist seid war hat habe haben hast kann kannst können könnt könnten könnte will wollen wollt möchte möchten muss müssen darf dürfen soll sollen wird werden gibt geht funktioniert kostet kosten macht machen mach zeig zeigen sag sagen frag fragen suche suchen wohne wohnen brauche
    und oder aber wenn weil dann denn als also so in im an am auf aus bei mit ohne für von vom zu zum zur nach bis über nicht nichts etwas alles es ja nein bitte danke hallo guten tag gut gerne gern
    nur auch noch schon mehr weniger sehr mal hier da jetzt später heute wieder zwei drei vier wohnung zimmer schlafzimmer haus miete monat stock treppe treppen aufzug hund katze echt name
    verstehe versteht verstehen lieber liebsten bevorzugen würde würden wäre wären hätte hätten wollten mögen ziehen umziehen leben laut teuer weit ging ginge`,
  fr: `je j'ai j'aimerais tu il elle on nous vous ils elles me te toi lui leur qui que quoi quel quelle quels quelles comment combien pourquoi où quand ce c'est ceci cela ça cette ces
    est es suis sont sommes êtes ai as a ont avons avez avoir être peux peut pouvez pouvons veux veut voudrais voudrait dois doit faut fait faire fais faites va vais vas allez coûte coûtent marche fonctionne montre montrez dites dis cherche cherchons habite
    et ou mais si le la les l' à un une des du de d' au aux en dans sur avec sans pour par chez jusqu'à y ne pas non oui rien plus moins très bien aussi encore déjà maintenant après tout tous merci bonjour salut s'il plaît plait
    mon ma mes notre votre vos sa son ses deux trois quatre appartement logement maison chambre chambres pièces loyer mois étage étages escalier escaliers ascenseur chien chat vrai
    comprends comprend préfère préférons préférerais préférerions adorerais adorerait adorerions aimerait aimerions aimons aime irait irions vivre habiter déménager trop cher loin bruyant`,
  es: `yo tú él ella nosotros me mi mis te tu tus se nos le les lo su sus qué que quién quiénes quien cómo cuánto cuánta cuántos cuántas cuándo cuando dónde donde por porqué cuál cuáles esto eso esta estos estas ese esa
    es son soy eres somos está están estoy he has ha hay hemos tengo tiene tienes tenemos puedo puede puedes pueden podemos podría quiero quiere quieres quisiera necesito necesitamos busco buscamos vivo vivimos funciona cuesta cuestan vale hacer hace haz hazlo dime dame muestra muéstrame va voy vamos
    y e o pero si sí no el la los las un una unos unas del de en con sin para al a hasta más menos muy bien también ahora luego después ya algo nada todo todos aquí gracias favor hola buenos buenas días
    dos tres cuatro da igual mismo cualquiera desde piso casa habitación habitaciones dormitorio dormitorios alquiler mes meses planta escaleras ascensor perro gato gratis real reales verdad legal claro personas gente
    entiendo entendemos comprendo prefiero preferimos preferiría preferiríamos interesa gustaría gusta encanta encantaría iríamos vivir mudarnos mudarme demasiado caro lejos mejor adelante espera`,
  pt: `eu tu você vocês ele ela nós me mim te lhe se meu minha meus minhas seu sua nosso quê que quem como quanto quanta quantos quantas quando onde porquê porque qual quais isto isso esta esse essa
    é são sou somos está estão estou foi ser ter tem têm tenho temos há posso pode podes podem podemos quero queremos queria preciso precisamos procuro moro moramos funciona custa custam faz fazer faça mostra mostre diz diga vou vai vamos
    e ou mas se sim não o a os as um uma uns umas do da dos das de em no na nos nas com sem para pra por ao à até mais menos muito bem também agora depois já algo nada tudo todos aqui obrigado obrigada favor olá oi bom boa dia
    dois duas três quatro apartamento casa quarto quartos renda aluguel aluguer mês meses andar escadas elevador cão cachorro gato grátis real verdade legal pessoas gente
    entendo percebo compreendo prefiro preferimos preferia preferíamos gostaria gostaríamos gostamos adoraria adoraríamos iríamos viver morar mudar demasiado caro longe melhor interessa`,
  it: `io tu lui lei noi voi loro mi ti ci vi si me te mio mia miei mie nostro nostra vostro chi che cosa cos'è come quanto quanta quanti quante quando dove dov'è perché quale quali questo questa questi queste quello
    è sono sei siamo siete ho hai ha abbiamo avete hanno c'è può posso puoi possiamo possono voglio vuole vogliamo vorrei vorremmo devo deve cerco cerchiamo abito abitiamo vivo funziona costa costano fa fare fai fammi mostra dimmi va vado andiamo
    e o ma se sì no non il lo la gli le i un uno una del della dei delle di in nel nella con senza per a al alla da dal su fino più meno molto bene anche adesso ora poi già qualcosa niente nulla tutto tutti qui grazie ciao buongiorno salve favore
    due tre quattro appartamento casa camera camere affitto mese mesi piano scale ascensore cane gatto gratis vero fine
    capisco capiamo preferisco preferiamo preferirei preferiremmo piacerebbe piace andremmo vivere abitare trasferirci trasferirmi troppo caro lontano rumoroso meglio interessa aspettare ancora procedi proceda`,
  nl: `ik jij je u hij zij ze wij we jullie mij me ons onze mijn jouw uw hun wie wat hoe hoeveel waarom waar wanneer welke welk dit dat deze die
    ben bent is zijn was heb hebt heeft hebben had kan kun kunt kunnen wil wilt willen moet moeten mag mogen zou gaat ga gaan doet doe doen werkt werken kost kosten laat zien zoek zoeken woon wonen vraag zeg
    en of maar als dan omdat het de een geen niet niets iets alles van in op te aan bij met zonder voor naar uit om over tot er hier nu later nog ook al meer minder heel erg goed graag ja nee alstublieft alsjeblieft dank bedankt dankje hallo hoi goedendag
    twee drie vier woning huis kamer kamers slaapkamer slaapkamers huur maand verdieping trap trappen lift hond kat gratis echt bed help
    begrijp liever liefst zouden verhuizen duur druk beter interesseert`,
  af: `ek jy hy sy ons julle hulle my jou haar hom hulle wie wat hoe hoeveel waarom waar wanneer watter hierdie daardie dit dié dis die
    is was het kan sal wil moet mag sou gaan kom werk kos wys help sê soek woon bly betaal huur trek
    en of maar as dan omdat 'n een geen nie niks iets alles van in op te aan by met sonder vir na uit om oor tot hier nou later nog ook al meer minder baie goed graag ja nee asseblief dankie hallo
    twee drie vier woonstel huis kamer kamers slaapkamer slaapkamers maand verdieping vloer trap trappe hysbak hond kat gratis eg
    verstaan liewer verhuis duur raserig beter`,
  pl: `ty on ona my wy oni mnie mi mam mój moja moje nasz nam nas ci cię się kto co jak ile dlaczego czemu gdzie kiedy który która które jaki jaka to ten ta te tego
    jest są jestem jesteśmy masz ma mamy mieć mogę może możesz można możemy chcę chce chcemy chciałbym chciałabym muszę trzeba potrzebuję potrzebujemy szukam szukamy mieszkam mieszkamy jesteś kim działa kosztuje kosztują robi zrób pokaż powiedz proszę
    i a albo lub czy ale bo więc że w we z ze na do od po za o u dla bez przez nie tak nic coś wszystko więcej mniej bardzo dobrze też teraz potem już tu tutaj dzięki dziękuję dzień dobry cześć by
    dwa dwie trzy cztery mieszkanie dom pokój pokoje sypialnia sypialnie czynsz miesiąc piętro piętra schody winda pies kot darmo prawdziwe
    rozumiem rozumiemy wolę wolimy wolałbym wolałabym wolelibyśmy chcielibyśmy mieszkać przeprowadzić zamieszkać zbyt drogo daleko głośno lepiej interesuje`,
  ro: `eu tu el ea noi voi mă îmi mi te ne vă îl o meu mea mei mele nostru cine ce cum cât câtă câți câte când unde care asta acesta aceasta ăsta aceștia
    e este sunt suntem ești am ai are avem aveți au pot poate poți putem vreau vrea vrem aș trebuie caut căutăm stau stăm locuiesc funcționează merge costă fă face arată spune
    și sau dar dacă că pentru un în din de de la pe cu fără până nu da nimic ceva tot toate mai mult puțin foarte bine acum apoi aici mulțumesc bună ziua salut rog
    doi două trei patru apartament casă cameră camere dormitor dormitoare chirie luna etaj etaje scări lift câine pisică gratis adevărat legal oameni
    înțeleg înțelegem preferăm prefera dori dorim locui mutăm prea scump departe zgomotos interesează`,
  tr: `ben sen o biz siz onlar bana sana bize benim senin bizim kim ne nedir nasıl kaç kaça neden niye niçin nerede ne nereden hangi bu şu bunlar
    var yok mı mi mu mü mıyım misin musunuz misiniz değil istiyorum istiyoruz istiyor olur olabilir çalışıyor çalışır yap göster söyle arıyorum arıyoruz oturuyorum yaşıyoruz lazım gerek
    ve veya ya da de ama çünkü bir için ile gibi kadar çok az daha en evet hayır şey hiç bir her şimdi sonra burada lütfen teşekkürler teşekkür merhaba selam iyi
    iki üç dört ev daire oda odalı kira ay kat katta merdiven asansör köpek kedi para ücretsiz ücretli gerçek
    anlamıyorum anladım tercih ederim ederiz yaşamak taşınmak oturmak istemiyorum istemiyoruz isteriz fazla pahalı uzak gürültülü`,
  fi: `minä mä sinä sä hän me te he minun mun sinun sun meidän teidän minulla mulla meillä sinulla minulle meille mikä mitä mitkä mistä missä mihin kuka ketkä ketä miten kuinka miksi milloin paljonko montako tämä tää tämän tästä tässä se ne nämä nuo
    on ovat olen olet olemme ole oli onko ovatko ei en et emme eikö voi voin voit voiko voinko voimme voitko haluan haluaa haluamme haluaisin haluaisimme pitää täytyy saa saako tarvitsen tarvitsemme halua etsin etsimme asun asumme maksaa maksaako toimii tapahtuu näytä kerro kysy tee
    ja tai vai mutta jos että kun koska kanssa ilman mitään jotain joku kaikki enemmän vähemmän paljon hyvin hyvä niin no nyt sitten vielä myös vain täällä tänne joo kyllä kiitos moi hei terve
    kaksi kolme neljä asunto asunnon asuntoa koti kodin talo huone huonetta makuuhuonetta vuokra vuokran kuukausi kerros kerroksessa portaita hissi koira kissa ilmainen ilmaista oikeita oikeasti
    ymmärrä ymmärrän mieluummin mieluiten asua muuttaa liian liikaa melua kallis kaukana sopii sopisi käy kävisi`,
  da: `jeg du han hun vi i de dem mig dig os jer min mit mine vores hvem hvad hvordan hvorfor hvornår hvor hvilken hvilket hvilke det den dette denne her der
    er har have kan kunne vil ville skal skulle må virker fungerer koster gør gøre vis sig søger bor findes få får
    og eller men hvis om at så på af til for fra med uden ikke en et ingen intet noget alt mere mindre meget mange kun bare også nu ja jo nej tak hej godt god
    to tre fire lejlighed hus værelse værelser soveværelse husleje leje måned etage trapper elevator hund kat gratis rigtige by send let ind ud over
    forstår foretrækker hellere helst flytte dyrt langt larmende`,
  sv: `jag du han hon vi ni de dem mig dig oss min mitt mina vår vem vad hur varför när var vilken vilket vilka det den detta denna här där
    är har kan kunna vill ska skulle måste får fungerar funkar kostar gör göra visa säg söker behöver bor finns
    och eller men om att så i på av till för från med utan inte en ett ingen inget något allt mer mindre mycket många bara också nu sedan redan ja jo nej tack snälla hej bra
    två tre fyra lägenhet hus rum sovrum hyra månad våning trappor hiss hund katt gratis riktiga by
    förstår föredrar hellre helst flytta dyrt långt bullrigt`,
  no: `jeg du han hun vi dere de dem meg deg oss min mitt mine vår hvem hva hvordan hvorfor når hvor hvilken hvilket hvilke det den dette denne her der
    er har ha kan kunne vil ville skal skulle må virker fungerer koster gjør gjøre vis si søker trenger bor finnes få får
    og eller men hvis om at så i på av til for fra med uten ikke en ei et ingen noe alt mer mindre mye mange bare også nå ja jo nei takk hei bra god
    to tre fire leilighet hus rom soverom husleie leie måned etasje trapper heis hund katt gratis ekte by send inn ut over
    forstår foretrekker heller helst flytte dyrt langt bråkete`,
  cs: `já ty on ona my vy oni mě mi nám nás můj moje naše kdo co jak kolik proč kde kdy který která které jaký to tohle toto ten ta ti
    je jsou jsem jsi jsme není mám má máme máte můžu mohu může můžeš můžeme chci chce chceme chtěl chtěla musím potřebuju potřebuji potřebujeme hledám hledáme bydlím bydlíme funguje stojí udělej ukaž řekni prosím
    a i nebo ale když protože že v ve na do z ze s se si o od po pro bez ne ano jo nic něco všechno víc více méně moc velmi dobře taky také teď pak už tady děkuji díky dobrý den ahoj
    dva dvě tři čtyři byt byty dům pokoj pokoje ložnice nájem měsíc patro patře schody výtah pes kočka zdarma opravdu by
    rozumím rozumíme raději radši nejraději bydlet přestěhovat příliš drahé daleko hlučné`,
  sk: `ja ty on ona my vy oni mňa mi nám nás môj moja moje naše kto čo ako koľko prečo kde kedy ktorý ktorá ktoré aký to toto ten tá tí
    je sú som si sme nie mám má máme môžem môže môžeš môžeme chcem chce chceme musím potrebujem potrebujeme hľadám hľadáme bývam bývame funguje stojí urob ukáž povedz prosím
    a i alebo ale keď lebo že v vo na do z zo s so sa si o od po pre bez áno hej nič niečo všetko viac menej veľmi dobre tiež teraz potom už tu ďakujem dobrý deň ahoj
    dva dve tri štyri byt byty dom izba izby spálne nájom mesiac poschodie poschodí schody výťah pes mačka zadarmo naozaj by
    rozumiem rozumieme radšej najradšej bývať presťahovať príliš drahé ďaleko hlučné`,
  hr: `ja ti on ona mi vi oni me nam nas mene moj moja moje naš tko ko što šta kako koliko zašto gdje kada koji koja koje kakav to ovo ovaj ova te taj ta tu
    je su sam si smo ste ima imam imamo može mogu možeš možemo želim želimo trebam trebamo treba moram tražim tražimo živim živimo radi košta napravi pokaži reci
    i ili ali ako jer da ne u na za s sa o od do iz bez li se nešto ništa sve više manje jako vrlo dobro također sada onda već ovdje hvala molim bok dobar dan by
    dva dvije tri četiri stan stanovi kuća soba sobe najam stanarina mjesec kat katu stepenice lift pas mačka besplatno stvarno
    razumijem razumijemo radije najradije živjeti preseliti previše skupo daleko bučno`,
  hu: `én te ő mi ti nekem nekünk engem minket ki kik mi mit milyen hogy hogyan mennyi mennyibe hány miért hol mikor melyik ez az ezek azok ezt azt
    vagyok van vannak vagyunk volt nincs lehet tudok tud tudsz tudunk akarok szeretnék szeretnénk kell keresek keresünk lakom lakunk működik kerül csinál mutasd mondd kérem kérek
    a és vagy de ha mert nem igen egy is csak még már most aztán itt ott valami semmi minden több kevesebb nagyon jó jól el meg fel köszönöm köszi szia helló napot most
    két kettő három négy lakás lakást ház szoba szobás hálószoba bérlet bérleti díj hónap emelet emeleten lépcső lift kutya macska ingyen ingyenes valódi igazi
    értem értjük inkább leginkább élni lakni költözni túl drága messze hangos`,
  lt: `aš tu jis ji mes jūs jie man mums mano mūsų kas ką kaip kiek kodėl kur kada kuris kuri koks kokia tai šis ši šie čia
    yra esu esame nėra turiu turime galiu gali galime noriu norime reikia ieškau ieškome gyvenu gyvename veikia kainuoja padaryk parodyk pasakyk
    ir ar arba bet jei nes su be į iš ant nuo iki apie ne taip nieko kažkas viskas daugiau mažiau labai gerai taip pat dabar tada jau prašau prašom ačiū labas diena
    du dvi trys keturi butas butą namas kambarys kambariai miegamasis nuoma nuomos mėnuo aukštas aukšte laiptai liftas šuo katė nemokama nemokamai tikri
    suprantu suprantame nenoriu nenorime gyventi persikelti mieliau labiausiai brangu toli triukšminga norėčiau norėtume`,
  lv: `es tu viņš viņa mēs jūs man mums mans mana kas ko kā cik kāpēc kur kad kurš kura kāds tas tā šis šī šeit
    ir esmu esam nav varu var varam gribu gribam vēlos vajag meklēju meklējam dzīvoju dzīvojam strādā darbojas maksā parādi pasaki
    un vai bet ja jo ar bez no uz par līdz nē jā nekas kaut viss vairāk mazāk ļoti labi arī tagad tad jau lūdzu paldies sveiki labdien
    divi divas trīs četri dzīvoklis dzīvokli māja istaba istabas guļamistabas īre mēnesī stāvs stāvā kāpnes lifts suns kaķis īsti
    saprotu saprotam negribu negribam nevēlos nevēlamies dzīvot pārcelties labprātāk pārāk dārgi tālu skaļi`,
  sq: `unë ti ai ajo ne ju ata mua na im ime kush çfarë ç'është si sa pse ku kur cili cila kjo ky këto këtu
    është janë jam je jemi ka kam kemi mund dua duam duhet kërkoj kërkojmë jetoj jetojmë punon funksionon kushton bëj trego
    dhe e ose por nëse sepse në nga me pa për të një jo po asgjë diçka gjithçka më shumë pak mirë edhe tani pastaj faleminderit përshëndetje lutem
    dy tre katër apartament banesë shtëpi dhomë dhoma gjumi qira qiraja muaj kati shkallë ashensor qen mace falas vërtetë
    kuptoj preferoj preferojmë jetuar shtrenjtë larg`,
  cy: `fi ti chi ni nhw fy ein pwy beth sut faint pam ble pryd pa hwn hon hyn yma
    mae ydy yw ydw ydych oes sydd bod gallaf gallu eisiau angen chwilio byw gweithio costio dangos dweud
    a ac neu ond os y yr yn i o ar at gyda gan heb am unrhyw le dim nid nac nage ie mwy llai iawn da hefyd nawr wedyn diolch gwelwch dda helo shwmae bore
    dau dwy tri tair pedwar fflat tŷ tai ystafell ystafelloedd gwely rhent mis llawr grisiau lifft ci cath rhad
    deall symud rhy ddrud swnllyd gennym`,
  so: `aniga adiga isaga waxaan waxaad waxa waa ayaa aan aad guri guriga ma maxaa maxay muxuu yaa sidee immisa meeqa xaggee goorma kan tani kani waxan halkan
    yahay tahay ahay leeyahay rabaa rabnaa karaa kartaa u shaqeeya shaqaynaysaa kacaysaa tus sheeg
    iyo ama laakiin haddii ku ka la leh haa wax waxba badan yar aad hadda kadib mahadsanid salaan fadlan
    laba saddex afar qol kiro kirada bil bishii dabaq jaranjar eey bisad lacag bilaash
    fahmin fahmay doorbidaa doorbidnaa degno degnaan guuro qaali dooneynaa doonaynaa`,
  tl: `ako ko akin ikaw ka mo siya niya kami namin tayo natin kayo ninyo sila nila sino ano paano magkano bakit saan kailan alin ilan ito iyan nito dito
    ang ng mga sa na at ay si ni kay may mayroon wala walang gusto pwede puwede kailangan nakatira naninirahan naghahanap gumagana ipakita sabihin
    o pero kung kasi hindi oo opo po ba rin din lang pa isang salamat kumusta magandang paki
    dalawa dalawang tatlo tatlong apat bahay kuwarto kwarto silid upa buwan palapag aso pusa libre totoo totoong tao
    naiintindihan maintindihan tumira lumipat mahal malayo maingay ayaw`,
  vi: "tôi bạn anh chị em mình ai là gì cái này đó sao thế nào bao nhiêu khi nào đâu có không được cho và hay với của nhà căn phòng tiền xin chào ơn vâng dạ rồi hai ba",
  // The languages of South Asia and a few others, as people write them on a phone with Latin letters.
  "hi-Latn": `hai hain hoon hun mera meri mere hamara hamari hamare mujhe humein hamein aap aapka tum kya kaise kaisa kab kahan kyun kyon kaun kitna kitne kitni iska uska aur lekin magar agar nahi nahin haan theek accha acha bahut zyada sirf abhi koi kuch
    chahiye chahie chaiye chahte chalega chalegi hoga hogi raha rahi rahe rehta rehti rehte rahta rahti rahte karna sakte sakta sakti dena dijiye batao bataiye dikhao makaan makan kamra kamre kiraya mahina mahine hafte manzil seedhi seedhiyan seedhiyon kutta kutte billi bhai behen dost teen paanch chhe wala wali wale saath sath liye pehle baad namaste dhanyavaad dhanyawad shukriya ghar bhi`,
  "pa-Latn": `mainu sanu saanu sadda saada kinna kiven kithe haiga haigi chahida chahidi chahide rehnde rehnda rehndi aundi aunda jaana vich ton naal darvaze zaroori kamre kiraya mahina ghar koi nahi hor kol lai paaji tuhada`,
  "gu-Latn": `che chhe chhu chhiye maru maro mari amaru amari mare amne tamaru kem cho nathi joie joiye joiae joiye hova hoy sudhi sathe kutro biladi mahine mahino athvadiye bhadu chalse shakish sakish avse avshe karvu kyare ketlu ketla ghar bedroom nu thi`,
  "mr-Latn": `aahe ahe aahet ahet mala aamhala amhala maza majha majhe mazi majhi aamcha amcha tumhi tumcha kasa kashi kiti kuthe kadhi kon nahi nako pahije havay hava havi kholi kholya bhade bhada mahina mahinyala aathavda ani aani kinva amhi aamhi rahto rahte rahto aahot chalel sathi madhe madhye kutra manjar namaskar krupaya ghar`,
  "bn-Latn": `ami amar amra amader tumi apni apnar keno kothay kokhon koto kemon ache achhe achi nei lagbe lagbena chai chaina chacchi bari barite basa basha bashay bhara bhalo mash mase soptahe shoptahe tolay kukur biral ekta duto tinte charte ebong kintu jodi hobe hole theke jonno sathe shathe ekhon dhonnobad ghor`,
  "ta-Latn": `naan enakku engalukku ennoda engalode ungal enna eppadi evlo evvalavu enge illa illai iruken irukken irukkom irukku irukanum irukkanum venum vendum vendam veedu veetla vaadagai vadagai maadi maasam masam varum kooda varaikkum oru rendu moonu naalu nandri vanakkam naai poonai padi`,
  "te-Latn": `nenu naaku naku maaku maku meeru enti emiti ela enta ekkada eppudu undi unnayi unnaru untunnam untunnanu ledu levu kavali kaavali vaddu illu adde nela vaaram okati rendu moodu nalugu kukka pilli metlu mariyu kani`,
  "ar-Latn": `ana ehna nehna ayez ayza ayzin aayez andi andna bde bdi bdna badi badna sha'a shaqqa bayt beit oda ghorfa ghoref egar ijar shahr osbo asanser mish mesh mafish mafi keef lesh shu shou aywa aiwa shokran shukran marhaba ahlan min fadlak`,
  "fa-Latn": `salam mikham mikhaham mikhahim nemikham nemikhaym daram darim nadaram nadarim khane khoone khune khoob otagh otaghe khab khabe ejare ejareh mahi hafte tabaghe asansor pele pelleh gorbe baraye bedoone bedoon kojast chand chera hast hastim hastam nist merci mamnoon lotfan bale chahar`,
  "el-Latn": `einai eimai eimaste exo exw exoume echo echoume eho ehoume thelo thelw theloume psaxno psaxnw psaxnoume psachno meno menw menoume spiti diamerisma ypnodomatio ypnodomatia domatio domatia enoikio enikio noiki orofos orofo isogeio skales asanser skylo skili gata mina evdomada kai gia apo mexri mechri mou mas sto sti ston nai oxi ohi efxaristo eyxaristo kalimera kalispera geia yeia poso pos`,
  "ru-Latn": `menya mne nam moya kto chto kak skolko pochemu gde kogda eto est net nado nuzhno nuzhen nuzhna nuzhny ishchu ishu ischem ishem zhivu zhivem zhivyom kvartira kvartiru komnata komnaty spalnya spalni arenda plachu platim mesyats mesyac nedelyu etazh etazhe sobaka koshka spasibo pozhaluysta pozhaluista privet zdravstvuyte esli dlya`,
  uk: "я ти він вона ми ви вони мене мені нас нам мій моя хто що як скільки чому де коли який яка яке це цей ця тут є був має маю маємо можу може можемо хочу хочемо треба потрібно шукаю шукаємо працює коштує покажи скажи та й або чи але якщо не ні на з до за про без від в у щось нічого все більше менше дуже добре також зараз потім вже так дякую будь ласка добрий день два дві три чотири квартира квартиру будинок кімната кімнати оренда місяць поверх сходи собака справжні",
  ru: "я ты он она мы вы они меня мне нас нам мой моя кто что как сколько почему где когда какой какая какое это этот эта тут здесь есть был имеет могу может можем хочу хотим нужно надо ищу ищем работает стоит покажи скажи и или ли но если не нет на с до за про о без от в у к что-то ничего все всё больше меньше очень хорошо также сейчас потом уже да спасибо пожалуйста добрый день привет два две три четыре квартира квартиру дом комната комнаты аренда месяц этаж лестница собака кошка бесплатно настоящие",
  bg: "аз ти той тя ние вие те мен ми нас ни моят моя кой какво как колко защо къде кога който коя кое това този тази тук е са съм сте има имам имаме мога може можем искам искаме трябва търся търсим живея работи струва покажи кажи и или ли но ако не няма на с до за от в у към нещо нищо всичко повече по-малко много добре също сега после вече да благодаря моля добър ден здравей два две три четири апартамент къща стая стаи наем месец етаж стълби асансьор куче котка безплатно истински",
}).map(([code, text]) => { const words = text.trim().split(/\s+/); return [code, new Map([...words.map((word) => [plain(word), 0.9]), ...words.map((word) => [word, 1])])]; }));

/** Letters that point to a language without proving it: a name in an English text may have them too. */
const SIGNS = {
  de: /ß|ä|ö|ü/, fr: /[çèêœ]|\p{L}'\p{L}{3}/u, it: /\p{L}'\p{L}{3}|[èòù]$/u, es: /ñ/, pt: /[ãõ]/, pl: /[łśźżńąęć]/, ro: /[șțăşţ]/, tr: /[ğışçöü]/, sv: /[åäö]/, da: /[æøå]/, no: /[æøå]/, fi: /ää|öö|yö|ä/,
  cs: /[řěůý]|í$/, sk: /[ľĺŕôťý]/, hu: /[őűöü]/, lt: /[ėįųūž]/, lv: /[āēīģķļņ]/, sq: /ë/, cy: /[ŵŷ]/, hr: /[đžć]/, bg: /ъ/, vi: /[đăâêôơư]/,
};

/** A word without its accents, as people type it on a keyboard that has none. */
function plain(word) {
  return word.normalize("NFD").replace(/\p{M}/gu, "").replaceAll("ł", "l").replaceAll("ı", "i").replaceAll("đ", "d").replaceAll("ø", "o");
}

/**
 * The language of a text as a code such as "de", or "und" for one that is not listed here.
 *
 * @param {string} text what somebody wrote
 * @param {string} before what they wrote before, for texts that do not show it, such as "OK"
 */
export function languageOf(text, before = "en") {
  const foreign = LETTERS.find(([, letters]) => letters.test(text));
  if (foreign) return foreign[0];
  const said = evenly(text).toLowerCase().match(/[\p{L}'’]+/gu)?.map((word) => word.replace(/(?<=\p{L}{2})'(?:s|re|ll|ve|d)$/u, "")) || [];
  const scores = Object.entries(WORDS).map(([code, words]) => [code, said.reduce((sum, word) => sum + (words.get(word) ?? (SIGNS[code]?.test(word) ? 0.8 : 0)), 0)]);
  const most = Math.max(...scores.map(([, score]) => score));
  const best = scores.filter(([, score]) => score === most).map(([code]) => code);
  // Nobody goes over from French to Portuguese with "à partir de mars", though it has a word more of that.
  const same = scores.find(([code]) => code === before)?.[1] ?? 0;
  if (before !== "en" && !best.includes("en") && same && said.length < 6 && most - same <= 1) return before;
  // One small word proves little in a longer text, and neither do a few in a much longer one. "Ada lift juga tidak apa-apa" is no English.
  if (most && ((best.includes("en") && (most > 1 || said.length < 5)) || said.length < 4 || most > Math.max(1, 0.3 * said.length))) return best.includes(before) ? before : best[0];
  return (said.length > 3 && before === "en") || /(?!\p{Script=Latin})\p{L}/u.test(text) ? "und" : before;
}

const NAMES = new Intl.DisplayNames("en", { type: "language" });

/** Is this the code of a language, such as "pt" or "zh-Hant"? */
export const isLanguage = (code) => { try { return Boolean(NAMES.of(code)); } catch { return false; } };

/** Hindi is "hi", also when somebody writes it with Latin letters. */
export const spoken = (code) => code.replace("-Latn", "");

/** What to call a language in an instruction, such as "German" or "Hindi in Latin letters". */
export const languageName = (code) => (code === "und" ? "the visitor's own language" : `${NAMES.of(spoken(code))}${code.endsWith("-Latn") ? " in Latin letters" : ""}`);
