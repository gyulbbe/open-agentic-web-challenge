// Which question about the page a plain English message asks. The demo voice answers by it, and
// the page's line (page-line.js) names the topic, so that a small model need not guess it.
// The answers themselves stand in about.js.

/** Several patterns as one. Any of them will do. */
const any = (...patterns) => new RegExp(patterns.map((one) => `(?:${one.source})`).join("|"), "iu");

const ASKS = [
  // A key to a model, not to a flat.
  ["key", any(
    /\bapi[ \-]?keys?\b/,
    /^(?!.*\b(?:door|flat|home|house|landlord)s?\b).*(?:\b(?:my|the|a|your) key\b.*\b(?:go(?:es)?|stored?|safe|secure|happens?|sent)\b|\b(?:stor|keep|sav|send|see|read|steal|leak|need|happens? (?:to|with))\w*\b.*\b(?:my|the|a|your) key\b)/,
  )],
  ["reuse", any(
    /\b(?:reuse|re-use|library|libraries|npm|sdk|building blocks?|swap cards?|(?:open|standard|data) formats?)\b/,
    /\b(?:developers?|builders|other (?:projects|sites)|parts?|pieces?)\b.*\b(?:use|copy|borrow|build on|fork)\b|\bothers? (?:people )?use (?:this|it)\b|\b(?:use|copy|fork) (?:the |your |this |some )?(?:code|parts?)\b/,
    /\buse[- ]cases?\b|\b(?:shifts?|allotments?|schools?|nurser(?:y|ies)|kidneys?|jobs|parking (?:spaces?|spots?)|holiday (?:homes?|lets?))\b.*\b(?:swaps?|rings?|too|as well|this)\b|\b(?:works?|helps?|used?|useful|appl(?:y|ied|ies)|good|suit(?:s|ed|able)?|extend(?:ed)?|swaps?)\b.*\b(?:schools?|shifts?|allotments?|nurser(?:y|ies)|kidneys?|jobs|parking|holiday (?:homes?|lets?)|(?:something|anything) else|other (?:things|goods|domains|areas of life|fields|uses|purposes|problems|industries|sectors))\b/,
  )],
  ["landlords", any(
    // Why any of them would, and not what the visitor's own one has to do.
    /^(?!.*\b(?:my|our|your|their|his|her|the) (?:landlord|council)\b).*\b(?:why|would|will|do|does|should|has|have|is|are)\b.*\b(?:landlords?|councils?|housing associations?)\b.*\b(?:(?:uses?|used|wants?)(?= (?:this|it|that|such|agents?)\b|\W*$)|adopt(?:ed)?|join(?:ed)?|publish|share(?!.*\b(?:my|our) )|open up|benefit|gain|bother|care|interested|take part|taken part|sign(?:ed)? up)\b/,
    /\bin it for\b.*\b(?:landlords?|councils?|housing associations?|them)\b|\bincentives?\b|\b(?:convince|persuade)\b.*\b(?:landlords?|councils?|housing associations?)\b|\b(?:landlords?|councils?|housing associations?)\b.*\b(?:gets?|benefits?|gains?)\b.*\b(?:out of|from) (?:this|it)\b|\b(?:nobody|no one|no landlords?)\b.*\bjoins?\b/,
  )],
  ["scams", any(
    // What this visitor's own reader has set aside, and not a ring that they did not want.
    /^(?=.*\b(?:was|were|there|show|see|read|say|said|which|notes?|cards?|adverts?)\b)(?!.*\b(?:is|are) (?:this|it)\b).*\bscam(?:my)?\b/,
    /^(?!.*\brings?\b)\W*(?:what|which|why|who|show|where|how many)\b.*\b(?:set|put) (?:\S+ ){0,3}aside\b/,
    /\b(?:ai|agents?|models?|assistant|you|it)\b.*\bfall for\b/,
    /\bscams\b|\bscammers?\b|\bfraudsters?\b|\binjections?\b|\bmalicious\b|\bhonest\b|\b(?:rogue|hostile|evil|compromised)\b.*\b(?:landlords?|(?:web)?sites?|desks?|agents?|partners?)\b|\b(?:sites?|websites?|desks?|agents?|partners?|landlords?)\b.*\b(?:rogue|hostile|evil|compromised|hacked)\b|\b(?:fake|dishonest|false) (?:notes?|adverts?|listings?|homes?|cards?)\b/,
    /\b(?:trick|fool|hack|attack|manipulate|hijack|abuse|deceive)\w*\b.*\b(?:agents?|ai|models?|assistant|page|site|it|this|you|them)\b/,
  )],
  ["numbers", any(
    /\b(?:statistics?|stats|figures|(?<!home )numbers|evidence|(?<!open )sources?(?! code))\b.*\b(?:from|right|true|correct|real|checked|accurate|reliable|made up)\b/,
    /\b(?:what|where)\b.*\b(?:statistics|figures|evidence|(?<!open )sources?(?! code))\b/,
    /\b(?:(?:an?|any|some) (?:research |scientific |academic )?(?:paper|research|stud(?:y|ies))|(?:research|scientific|academic) papers?)\b.*\b(?:about|on|behind|for|show|prove|say)\b|\b(?:is|are) there (?:any )?(?:research|stud(?:y|ies)|literature)\b|\bpeer[- ]review/,
  )],
  ["mistakes", any(
    /\b(?:fake[ds]?|real|honest|cherry-?pick\w*|true|trust\w*|see|show|where)\b.*\b(?:test (?:results?|runs?)|model results?|results|measurements?|benchmarks?|test runs?)\b|\b(?:results|measurements?|benchmarks?|runs)\b.*\b(?:fake[ds]?|real|honest|cherry-?pick\w*|true)\b/,
    /\b(?:what|which|any|how many|the) (?:\w+ )?(?:mistakes?|errors?)\b.*\b(?:models?|ai|agents?|it|you|they|qwen)\b(?!.*\bmy\b)/,
    /\b(?:hallucinat\w*|makes? (?:things |it |stuff )?up|makes? (?:a |any )?(?:mistakes?|errors?))\b/,
    /\b(?:ai|models?|agents?|assistant|you|it)\b.*\b(?:wrong|mistaken|lie|lies|lying)\b.*\?|\bhow (?:sure|certain|accurate|reliable|correct) (?:are|is)\b/,
    /\b(?:which|what) (?:parts?|things?|bits?|steps?)\b.*\b(?:ai|code|models?)\b/,
    /\bhow well (?:does|do|did)\b.*\bwork\b|\bhow (?:do|did|have) you (?:test|measure|evaluate)\w*\b|\b(?:benchmark|evaluat|success rate|test result)\w*\b/,
  )],
  ["fair", any(
    // A question, and not "We are left out in the cold".
    /^(?=.*\?|\W*(?:how|is|are|isn['’]t|aren['’]t|does|do|what|why|who|which)\b)(?!.*\b(?:rents?|prices?)\b).*(?:\b(?:un)?fair(?:ness|er|ly)?\b(?! enough)|\bdiscriminat\w*|\bbias(?:ed|es)?\b|\bprejudic\w*|\bfavou?r(?:s|ed|itism)\b|\bdisabled (?:people|tenants?|residents?|users?|households?)\b|\b(?:left behind|left out)\b)/,
    /\bwho (?:decides|chooses|picks)\b.*\bwho\b|\bwho (?:gets|comes|goes) first\b|\b(?:which|what) rings?\b.*\b(?:come|comes|shown?|offered) first\b/,
  )],
  ["separate", any(
    /\b(?:web)?sites?\b.*\b(?:really|truly|actually|genuinely)? ?(?:separate|independent)\b|\b(?:separate|independent)\b.*\b(?:web)?sites?\b.*\?|\breally (?:four|five|\d|several|separate|different|independent)\b.*\b(?:web)?sites?\b/,
    /^(?!.*\b(?:live[sd]?|living|mov(?:e[sd]?|ing)|stay(?:s|ed|ing)?|homes?|flats?|parents|mum|dad)\b).*\b(?:sites?|websites?|landlords?|desks?|agents?|they|all|everything)\b.*\bsame (?:web )?(?:address|origin|domain|host|server|url|repo(?:sitory)?)\b|\b(?:one|single|same) (?:origin|domain|url|repo(?:sitory)?)\b|\bgithub pages\b|\bcross-?origin\b/,
  )],
  ["limits", any(
    // "What if somebody drops out at the last minute?", and not "We can move at the last minute".
    /^(?=.*\?|\W*(?:(?:but|and|so) )?(?:what|why|how|who)\b).*\b(?:moving day|last (?:minute|moment))\b/,
    /\bsign(?:s|ed|ing)?\b.*\b(?:for (?:somebody|someone|others?|another|everybody|everyone)|(?:one|same) (?:browser|computer|person|phone)|twice)\b|\bpretend\w*\b|\bimpersonat\w*\b|\b(?:one person|somebody|someone|anybody|anyone)\b.*\bsign\b.*\bfor\b/,
    /\b(?:limits|limitations?|drawbacks?|downsides?|weakness(?:es)?|disadvantages?)\b|\bwhat\b.*\b(?:can(?:['’]t|not| not)|could|might)\b.*\b(?:it|this|you|the page) do\b|\bgo(?:es)? wrong\b/,
    /\bwho(?:['’]s| is| are| would be| will be)?\b.*\b(?:liable|responsible|accountable|to blame)\b(?!.*\brepairs?\b)|\bliability\b/,
  )],
  ["trust", any(
    /\bi\b.*\bapprove\b|\b(?:agents?|ai|page|it|you)\b.*\b(?:without (?:my|me|asking)|on (?:its|their|your) own)\b|\b(?:genuine|authentic)\b/,
    /\btrust (?:you|this|it|the|them|that|these|any)\b|\bto trust\b/,
    /\b(?:legit|legitimate|scam|fraud|phishing|trustworthy)\b|\b(?:this|you|page|site|agents?|models?|ai)\b.*\breliable\b/,
    /\bis (?:it|this)(?: page| site| website)? (?:safe|secure)\b|\b(?:landlords?|tenants?|people|somebody|someone|households?)\b.*\b(?:lie|lies|lying|cheats?|cheating|dishonest)\b/,
    /^(?!.*\bmy\b)(?=.*\?).*(?:\b(?:lists?|entry|entries|details)\b.*\b(?:wrong|false|untrue|out of date|outdated)\b|\b(?:wrong|false|untrue|outdated)\b.*\b(?:lists?|entry|entries|details)\b)/,
  )],
  ["different", any(
    /\b(?:how|why) (?:is|are|does|do) (?:this|it|that|you|round the houses|the (?:page|site))\b.*\b(?:differ\w*|better|compare)\b/,
    /\bwhat(?:['’]s| is| makes| sets)\b.*\b(?:new(?! (?:home|flat|house|place|landlord|ring|rent|area|one|neighbour))|novel|special|unique|different|original|innovative|apart)\b/,
    /\bexists? already\b|\balready (?:exists?|been done)\b|\bhome ?swapper\b|\bhouse ?exchange\b/,
    /\b(?:competitors?|alternatives?)\b|\byou\b.*\bcompet(?:e|ing) with\b|\bwhere(?:['’]s| is) the (?:ai|llm|(?:language )?model)\b/,
    /\bwhy not (?:just |simply |only )?(?:use )?(?:plain |ordinary )?(?:code|an? (?:script|program|algorithm))\b/,
    /\bwhy (?:not|use|(?:do|does|did|would|should) (?:i|we|you|it|this|they|anybody|anyone) (?:need|use|want))\b.*\b(?:agents?|ai|search (?:box|engine)|database|platform|app|(?:web)?site)\b/,
    /^\W*(?:but |and |so )?why (?:the |all these |so many |an? )?(?:agents?|ai|llms?|(?:language )?models?)\b/,
    /\b(?:ai|llms?|(?:language )?models?|agents?)\b.*\b(?:value|worth it|overkill|pointless|gimmick|necessary)\b|\b(?:value|point|use) of (?:the |an? |using )?(?:ai|llms?|(?:language )?models?|agents?)\b/,
    /\bwhat (?:does|do|is|are|did) (?:the |an? )?(?:ai|llms?|(?:language )?models?)\b.*\b(?:do|does|doing|for|contribute|add)\b/,
    /\b(?:do|does|did|would|should) (?:this|it|you|we|they|that|the (?:page|site))\b (?:even |really |actually )?(?:need|require)\b.*\b(?:ai|llms?|agents?|(?:language )?models?)\b/,
    /\b(?:can|could)(?:n['’]t|['’]t|not| not)?\b (?:just |simply )?(?:plain |ordinary |normal |simple )?(?:code|scripts?|programs?|software|algorithms?|an? (?:script|program|algorithm))\b|\b(?:code|scripts?|programs?|software|algorithms?)\b (?:\w+ )?(?:can|could|cannot)(?:n['’]t|['’]t)?\b/,
    /\b(?:is|are|isn['’]t|aren['’]t|this|it|that)\b.*\b(?:just|only|simply|merely|basically|nothing but)\b (?:(?:a|an|some|another|plain)\b )?(?:[\w-]+ ){0,3}(?:algorithms?|graphs?|search|solvers?|database|filters?|matching|wrapper|gimmick|maths?)\b/,
    /\b(?:could|couldn['’]t|can|can['’]t|would|wouldn['’]t|isn['’]t)\b.*\b(?:database|spreadsheet|search (?:box|engine)|(?:normal|ordinary|central) (?:web)?site)\b/,
  )],
  ["rivals", any(
    /^(?=.*(?:\?|\b(?:what|if|how)\b)).*\b(?:wants?|likes?|needs?|takes?|gets?|picks?|two|both|several)\b.*\bsame (?:home|flat|house|place|one)\b/,
    /\b(?:somebody|someone|anybody|anyone) else\b.*\b(?:first|before (?:me|us))\b|\bfirst come\b|\bcompet(?:e|es|ing|ition)\b/,
  )],
  ["search", any(
    /\balgorithms?\b|\bgenetic\b|\bevol(?:ution|v)\w*\b|\boptimi[sz]\w*\b|\boptimal\b|\bswap day\b|\bcomplexity\b|\bnp-?(?:hard|complete)\b|\bbig-?o\b|\bexponential(?:ly)?\b|\bscal(?:ing|able|ability)\b|\b(?:it|this|that|you|does|do|can|will|would|to|at) scales?\b/,
    /^(?!.*\bnotes?\b).*\b(?:ai|llms?|models?|agents?|you)\b.*\b(?:reads?|sees?|saw|seen|(?:go|goes|went|going) through|look(?:s|ed)? (?:at|through))\b.*\b(?:all|every|entire|whole|each|\d{2,}|the lists?)\b/,
    /\bhow\b.*\b(?:matching|search)\b.*\bworks?\b/,
    /\bhow (?:do|does|did|can|will) (?:you|it|this|they|the \w+)\b.*\b(?:find|search|look for|match|work out|calculate|choose|pick)\b.*\brings?\b/,
    /\bhow (?:long|big|large) (?:can|could|may|does|do|is|are)\b.*\ba ring\b|\bhow many (?:people|homes|households|flats|families)\b.*\b(?:a|one|each|per|every) ring\b/,
    /\b(?:max(?:imum)?|longest|biggest|largest) (?:ring|size|length)\b|\bring size\b|\bwhy (?:only |just )?(?:up to )?(?:three|four|five|[345])\b/,
  )],
  // "How do the agents talk to each other?" is about the sites, not about who the agents are.
  ["tech", any(
    /\b(?:mcp|a2a|sly.?data|orchestrat\w*|protocols?|runtime|frameworks?|back[ \-]?end|servers?|serverless|hosted|hosting|architecture|tech(?:nical)? stack|programming language)\b/,
    /\bbuilt (?:on|with|in|using)\b|\bunder the hood\b|\bagentic web\b|\bwhere (?:does|do|is|are) (?:it|this|they|the (?:agents?|page|site))\b.*\brun(?:ning|s)?\b/,
    /\b(?:agents?|(?:web)?sites?)\b.*\b(?:talk|speak|communicate|connect)(?:ing|s)?\b/,
    /\bdiscover(?:s|y|ed|ing|able)?\b|\b(?:registry|central directory)\b|\bhow\b.*\b(?:agents?|(?:web)?sites?)\b.*\b(?:find|know|meet|locate|learn about)\b.*\b(?:each other|one another|(?:web)?sites?|landlords?)\b/,
    /\bhow\b.*\b(?:finds?|knows?|discovers?|reach(?:es)?|calls?)\b.*\b(?:other|partner|those|these|their|landlords['’]?) (?:web)?sites?\b|\b(?:can|could|may)\b.*\b(?:other|another|any) (?:web)?sites?\b.*\b(?:use|call|ask)\b/,
  )],
  ["agents", any(
    /\bagentic\b|\bmulti-?agent\b/,
    // Not "Ask your agent to knock", and not the agent of a landlord.
    /^(?!.*\binstructions?\b|.*\b(?:(?:letting|estate|housing|managing) agents?|(?:ask|tell|let|have|get|send) (?:the|your|an?) agents?)\b)\W*(?:(?:so|and|ok|okay|hi|hello)\b\W*)?(?:how|what|which|who|why|where|show|tell|explain|list|describe|introduce|are|is|do|does|can)\b.*\bagents?\b/,
  )],
  ["cost", any(
    /\bwho (?:funds?|funded|finances?|financed|sponsors?|sponsored|pays for) (?:this|it|you|the (?:site|page|project))\b/,
    /\b(?:cost|charge|for free|free of charge|subscription|fees?|commission|who pays for (?:this|it))\b|\bpay (?:openai|anthropic|google|mistral|a provider|for (?:this|it|the model))\b|\bis (?:it|this) free\b|\bneed (?:an? )?(?:account|login|password)\b|\b(?:register|log ?in)\b/,
    /\b(?:make|makes|making|earn|earns) (?:any |your |some )?money\b|\bbusiness (?:model|plan|case)\b|\bmoneti[sz]\w*|\brevenue\b|\bprofit\w*|\bfund(?:ed|ing)\b|\bsustainab\w+/,
  )],
  ["ai", any(
    // "Did a model read the notes?", and not what they say or what happens after that.
    /^(?!.*\b(?:many|all|every|out|after|before|once|if|why|should|i|we|read in)\b).*\b(?:who|which|what|how|did|do|does)\b.*\bread(?:s|ing)?\b.*\b(?:notes?|cards?|adverts?|(?:notice)?board)\b/,
    /\bhow (?:long|fast|quick(?:ly)?|slow(?:ly)?)\b.*\b(?:models?|ai|agents?|demo|story)\b/,
    /\b(?:is|are) (?:this|it|that|you|there)\b.*\b(?:ai|bot|robot|chatbot|human|machine|person)\b|\bam i (?:talking|speaking|writing|chatting) (?:to|with)\b/,
    /\b(?:what|which)(?: (?:kind|sort) of)?(?: language)? (?:ai|models?|llms?)\b|\b(?:use|connect|add|plug in|switch|change)\b(?: \w+)? (?:ai|(?:ai |language |real )?models?|llms?)\b/,
    /\b(?:own|real) (?:ai|(?:language )?models?|llms?)\b|\bown key\b|\b(?:local|small(?:er)?|big(?:ger)?|large(?:r)?|other|open) (?:models?|llms?)\b|\b(?:chat)?gpt\b|\b(?:openai|claude|gemini|llama|mistral|qwen|ollama|openrouter|otari)\b/,
    /\b(?:speak|understand|read|write in|talk) (?:any )?(?:other languages?|\p{Lu}\p{L}+(?:ish|an|ese|ench|utch|ic|ki|i))\b|\b(?:what|which|how many|other|any) languages?\b/,
  )],
  ["real", any(
    /\b(?:end(?:ing|s)?|answers?|refusals?|(?:his|her|their|the) no|story|replies)\b.*\b(?:always the same|every time|beforehand|in advance|written|random|fake[ds]?|staged)\b|\b(?:fake[ds]?|stage[ds]?|write|wrote|script(?:ed)?)\b.*\b(?:answers?|refusals?|(?:his|her|their|the) no|ending|story|replies)\b/,
    /\bwho (?:plays|answers for|speaks for|writes)\b/,
    /\bsimulat(?:e[ds]?|ing|ions?)\b/,
    /\b(?:is|are|was|were)\b.*\b(?:real|fake|fictional|invented|made up|true)\b|\bfor real\b|\breal life\b|\b(?:mock-?up|scripted|simulated|staged|hard-?coded|prototype)\b/,
    /\b(?:has|have|did)\b.*\b(?:tested|tried|used|piloted)\b.*\b(?:tenants?|people|users?|landlords?)\b|\b(?:people|tenants?|anybody|anyone|landlords?|users)\b.*\b(?:tested|tried|used) (?:it|this)\b/,
  )],
  ["maker", any(
    /\bwho\b.*\b(?:made|built|runs?|behind|owns?)\b|\b(?:source code|open source|github|repo(?:sitory)?|licen[cs]ed?|webrings?)\b/,
    /\b(?:see|read|where(?:['’]s| is)|show me|look at) (?:the |your )?code\b(?!.*\bring\b)|\bwhy\b.*\bcalled\b|\binspir\w*|\bidea (?:come|came) from\b|\bname\b.*\b(?:mean|come from)\b/,
  )],
  ["privacy", any(
    /\b(?:forget|erase|delete|remove|wipe)\b(?!.*\b(?:instructions?|prompts?|rules?)\b).*\b(?:me|everything|my (?:card|name|data|details|words|information))\b/,
    /\b(?:privacy|private(?! (?:rent|landlord|tenan|sector|garden))|my data|personal data|my (?:words|details|information)(?!.*\b(?:wrong|incorrect|mistaken|change|correct)\b)|track(?:ing|ed)?|cookies|gdpr|recorded|logged)\b|\bmy (?:real )?name\b|\bmy card (?:public|visible)\b/,
    /\bwho\b.*\b(?:sees?|reads?|gets?)\b.*\b(?:write|type|say|this|it|my card)\b|\b(?:store|share|sell|collect)\b.*\b(?:i (?:say|write|type)|my card|about me|data|information)\b/,
    /\b(?:what|which)\b.*\b(?:send|tell|share|show|give|ask)\b.*\b(?:them|landlords?|others?|everybody|websites|sites)\b/,
    /\b(?:do|does|will) (?:my|the) (?:landlord|council) know\b/,
    /\bwhat (?:do|does|can|will|would)\b.*\b(?:landlords?|council|they|others?)\b.*\b(?:see|know|get|learn)\b/,
    /\b(?:do|does|will|can)\b (?!you\b).*\b(?:know|see|find out|learn)\b.*\b(?:that i|i'm|i am|my|about me|who i am|where i live)\b/,
    /\bwhat\b.*\b(?:data|information|messages?)\b.*\b(?:shared?|sen[dt]|collect|stored?|keep|leaves?|left)\b|\bwhat (?:did |have |has )?(?:you|it|this|the (?:page|agents?)) (?:send|sent|shared?|told)\b/,
    /\b(?:left|leaves?|leaving) (?:the|this|my) (?:page|browser|tab|computer)\b|\bwhat (?:was|were|is|gets?) sent\b|\bagainst (?:me|us)\b/,
  )],
  ["yes", any(
    /\b(?:chang|alter|fak|forg|tamper)\w*\b.*\b(?:the ring|signatures?|papers|(?:a|my|the) yes)\b/,
    /\bwho (?:decides|(?:has|have|needs?) to agree|must agree|agrees)\b|\blose my (?:home|flat|house|place|tenancy)\b/,
    /^(?!.*\b(?:landlord|council)\b).*(?:\b(?:binding|contract|commit(?:ted|s|ment)?|obliged|cryptograph\w*|encrypt\w*)\b|\b(?:change|changed|changes) (?:my|their|his|her|your) minds?\b(?!.*\b(?:rent|bedrooms?|area|stairs|dates?)\b)|(?<!\bcheck\w* .*)\bsignatures?\b|\bhow\b.*\bsign(?:ed|ing)?\b|\b(?:back|pull|drop) out\b|\b(?:certain|for sure|guaranteed?|guarantees?)\b)/,
    /^(?!.*\b(?:landlord|council)\b).*\b(?:if|when)\b.*\b(?:says? no|drops? out|refuses|pulls? out|backs? out|changes? (?:their|his|her) mind|dies?|passes away|(?:falls?|gets?|is) (?:ill|sick)|disappears?|vanish(?:es)?|stops? answering)\b/,
    /^(?!.*\b(?:landlord|council)\b).*\b(?:can|could|may|how|what if|want to|like to)\b.*\b(?:cancel|withdraw|undo|revoke|step back|take (?:it|that|(?:my|a|the) yes) back)\b/,
    /^(?!.*\b(?:landlord|council)\b).*\b(?:can|could|may|do|must|am|are)\b.*\b(?:i|we|they|people|anybody|anyone|somebody|someone)\b.*\b(?:say(?:ing)? no|refuse|decline|opt out|turn (?:it|this|that|a ring) down)\b/,
    /\b(?:my|their|his|her|your|a|the|that) yes(?:es)?\b.*\b(?:count|stand|mean|valid|hold|good)s?\b/,
  )],
  ["join", any(
    /\b(?:add|join|include|bring|sign up)\b.*\b(?:my|our|a|another|new) (?:own )?(?:landlord|council|desk|door|association|building)\b|\b(?:landlord|council|association)s?\b.*\b(?:join|sign up|take part)\b/,
    /\bi(?:'m| am) (?:a |the )?landlord\b|\bwe are (?:a )?(?:landlord|housing (?:association|co-?op|charity))\b|\b(?:desk kit|make a desk|own desk)\b|\bhousing (?:association|co-?op|charity)\b.*\buse\b/,
    /\bintegrat\w*|\bdeploy\w*|\broll(?:ed|ing|s)? (?:it |this )?out\b|\badopt(?:s|ed|ing)? (?:this|it)\b|\b(?:housing|existing|legacy|it|management|landlord['’]s|council['’]s|own) (?:management )?(?:systems?|software)\b/,
  )],
  ["problem", any(
    /\bdemand for\b|\b(?:the|any|your) (?:real )?impact\b|\bwhy should (?:i|we|anybody|anyone|people) care\b|\bwhy does (?:this|it) matter\b/,
    /\b(?:what|which) problems?\b|\bproblems?\b.*\b(?:solves?|fix(?:es)?)\b|\bwho (?:is|are) (?:this|it|that|these|they)\b.*\bfor\b|\bwho (?:needs|uses|would use|benefits)\b|\bwhy (?:does|do|did) (?:this|you|we|it)\b.*\b(?:exist|matter|build|make)\b/,
    /\b(?:is|are) (?:this|it) (?:only |just )?for\b|\b(?:overcrowd\w*|homeless\w*|housing crisis|waiting lists?|private (?:renters?|tenants?|landlords?))\b.*\?/,
    /\bhow many (?:people|households|tenants|families)\b.*\b(?:england|britain|uk|waiting|need|real)\b|\bwhy\b.*\b(?:need a ring|swap (?:directly|with (?:one|just one|somebody|someone|a single)))\b/,
  )],
  ["how", any(
    /\bhow (?:does|do|will|would|can) (?:this|it|that|you|we|i|a ring|rings?|the (?:page|site))\b.*\b(?:works?|find a match|match|help)\b|\b(?:explain|walk me through)\b.*\b(?:this|it|how)\b/,
    /\bhow\b.*\b(?:start|begin)\b|\bwhere (?:do|should) i (?:start|begin)\b|\bwhat (?:should|do|must) i (?:have to |need to )?(?:do|say|type|write)(?: first| now| here)?\W*$/,
    /\bbehind the scenes\b|\bstep by step\b|\b(?:if|when) i say (?:yes|no)\b|\bi (?:don['’]t|do not|didn['’]t) (?:understand|get it|follow)\W*$|\bi(?:['’]m| am) (?:lost|confused)\b/,
  )],
  ["what", any(
    /^\W*(?:hi|hello|hey|hiya|yo|howdy|good (?:morning|afternoon|evening)|hallo|hola|bonjour|ciao|olá|hej|hei|merhaba|cześć|dzień dobry|guten tag)(?:\W+(?:there|all|everyone|everybody|again|how are you|what['’]s up))*[\s\p{P}\p{S}]*$/,
    /\bwhat(?:['’]s| is| are) (?:this|round the houses|a (?:home |house )?(?:ring|swap)|rings|the (?:point|idea)|a mutual exchange|swapping|going on)\b|\bwtf\b|\bwhat am i (?:looking at|seeing|doing)\b|\blast (?:person|household|one|home|family)\b.*\bring\b|\bdifference between\b.*\brings?\b|\bwho are you\b|\bwhat (?:can|do) (?:you|i) (?:do|ask(?: you)?)(?: here| for me| with this)?\W*$|\bwhat is it for\b/,
    /\bwhat does (?:this|it|the (?:page|site|app))(?: page| site| app)? do\b|\btell me (?:more )?about (?:this|the|your) (?:project|page|site|website|demo|app|idea)\b|\bintroduce yourself\b|\bwhat (?:have|did) you (?:made?|built|build)\b|\b(?:tour|overview|summary|summari[sz]e|one sentence)\b(?!.*\b(?:flat|home|house|ring|notes?|lists?|cards?)\b)/,
    /^\W*(?:help|help me|info|about|explain|test|testing)\W*$/,
  )],
];

/** Which topic a plain English question about the page is about, or "". One that names a home is about that home. */
export const aboutTopic = (text) => (/\b[A-Z]{1,4}-\d/.test(text) ? "" : ASKS.find(([, pattern]) => pattern.test(text))?.[0] || "");

/** Words that point to a topic. They are too weak to send a model there, but better than no answer. */
const HINTS = Object.entries({
  problem: "problem solve purpose audience matter overcrowded crowding shortage crisis tenants renters users benefit useful impact help",
  mistakes: "mistake error fail fails wrong lie accurate accuracy correct check verify verified quality guess invent bug",
  fair: "unfair equal bias biased discriminate vulnerable elderly disabled",
  separate: "independent origin domain",
  scams: "scam fraud attack safety security secure hack spam abuse liar dishonest criminal",
  search: "optimal fast faster fastest slow speed compute combinations matching match solver chain chains longest",
  different: "competitor alternative instead better existing compare comparison unique novel innovative facebook",
  agents: "agent agents agentic assistant assistants autonomous",
  tech: "offline site sites browser browsers server files api protocol standard runtime framework website websites software technology technical javascript hosted install",
  ai: "ai model models llm intelligent script chatbot language languages translate translation",
  privacy: "data share shared public record store stored see visible anonymous consent delete spy personal",
  yes: "sign signed signs signature agreement agree binding valid promise refuse",
  landlords: "councils adopt adoption incentive incentives demand interested",
  join: "landlords desk join spreadsheet partner partners organisation",
  numbers: "number statistics evidence source percent study research proof",
  real: "real tested pilot demo simulated simulation example",
  cost: "price money pay free account expensive business",
  maker: "author team challenge contest hackathon project licence license",
}).map(([topic, words]) => [topic, new RegExp(`\\b(?:${words.replaceAll(" ", "|")})\\b`, "gi")]);

/** The topic to which most words of a question point, or "". */
export function nearestTopic(text) {
  const [[topic, hits]] = HINTS.map(([name, words]) => [name, new Set(text.toLowerCase().match(words)).size]).sort(([, a], [, b]) => b - a);
  return hits ? topic : "";
}
