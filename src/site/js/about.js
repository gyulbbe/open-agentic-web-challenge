// What this page is, in its own words. The assistant only picks the topic. A small model that
// had to word the answers itself once told a visitor that the people in this demo are real.

export const ABOUT = {
  what: "Hello. I help tenants swap homes in a ring. You move into the next home, that household moves into the one after it, and the last one moves into yours. So you do not need somebody who wants exactly your home.",
  how: "First you tell me about your home and what you need. Then I ask the landlords' sites for their lists and read the handwritten notes that could help. When a ring closes, every household in it has to say yes. At the end you hand it in to your landlord, in the landlord's own window.",
  real: "The town of Saltmere, its landlords and everybody in it are made up for this demo, and the page plays the other households when they answer. The sites with their agents, the search, the signatures and the words of the law are real.",
  ai: "You choose that under AI model settings. The demo voice is a script. It is no AI and reads simple English only. A model of your own talks with you in your language and reads the notes. Which rings close, what the rules allow and whether a signature holds is worked out by ordinary code in both cases.",
  agents: "Four agents work in your tab, each with one job. One talks with you and keeps your card. One knocks on doors and asks for lists. One reads strangers' notes and cannot send anything. One asks landlords your questions and hands in your ring. Behind each door the landlord's own website has an agent of its own.",
  trust: "You need not take our word for it. Before anything leaves this page you see the exact words, and you say yes or no. Every fact on a card stands beside the words it came from, every signature is checked in your browser, and [all the code is open](https://github.com/gyulbbe/open-agentic-web-challenge). Never pay for a swap, and see a home before you agree to it.",
  yes: "A yes is no contract. It covers one exact move and its dates, and it is signed in your own browser. If somebody says no, that ring is over. The page then looks for one that keeps most of the moves, and a yes to a move that stays the same still counts. Nobody moves before every landlord has agreed in writing.",
  join: "Any landlord, council or tenants' group can put a door on the ring road, and nobody has to let them in. [Make a desk](make-a-desk.html) turns a spreadsheet into a small website with an agent of its own. For somebody who already has such a website, its address is enough: add it under “The doors”.",
  privacy: "Your card stays in this tab. It is gone when you close the tab, or press “myself” above the picture to start with an empty one. Nothing goes to another site before you have read the exact words and said yes. If you use a model of your own, your words go from this browser straight to that provider. This page is a folder of files, with no server of ours behind it.",
  key: "You need no key to try this page. A key that you paste under AI model settings goes from this browser straight to the provider you chose. It never comes to us, because this page has no server that could take it. It is gone when you close the tab, unless you tick “Keep the key in this browser”.",
  cost: "This page costs nothing and needs no account. If you use a model of your own, your provider may charge you for it. If anybody asks you for money to swap, ask me first what the law says.",
  maker: "Round the Houses is an entry for the Open Agentic Web Challenge. It is open source under the Apache License 2.0: [the code and how it works](https://github.com/gyulbbe/open-agentic-web-challenge).",
};

export const ABOUT_TOPICS = Object.keys(ABOUT);

/** What answers here right now. Without a `model` it is the demo voice. */
export const whoAnswers = (model) => (model ? `Your own model answers you now: ${model}.` : "The demo voice answers you now.");

const ASKS = [
  // A key to a model, not to a flat.
  ["key", /\bapi[ -]?keys?\b|^(?!.*\b(?:door|flat|home|house|landlord)s?\b).*(?:\b(?:my|the|a|your) key\b.*\b(?:go(?:es)?|stored?|safe|secure|happens?|sent)\b|\b(?:stor|keep|sav|send|see|read|steal|leak|need|happens? (?:to|with))\w*\b.*\b(?:my|the|a|your) key\b)/i],
  ["trust", /\btrust (?:you|this|it|the|them|that|these|any)\b|\bto trust\b|\b(?:legit|legitimate|scam|fraud|phishing|trustworthy|reliable)\b(?!.*\b[A-Z]{1,4}-\d)|\bis (?:it|this)(?: page| site| website)? (?:safe|secure)\b/i],
  ["agents", /\b(?:how many|what|which|who are) (?:do |are |does )?(?:the |these |your )?agents?\b|\bagents? (?:do|does|are there|work)\b/i],
  ["ai", /\b(?:is|are) (?:this|it|that|you|there)\b.*\b(?:ai|bot|robot|chatbot|chatgpt|gpt|human|machine|person)\b|\bam i (?:talking|speaking|writing|chatting) (?:to|with)\b|\b(?:what|which)(?: (?:kind|sort) of)?(?: language)? (?:ai|model|llm)\b|\buse (?:an? )?(?:ai|model)\b|\b(?:speak|understand|read|write in) (?:any )?(?:other languages?|\p{Lu}\p{L}+(?:ish|an|ese|ench|utch|ic|ki|i))\b/iu],
  ["real", /\b(?:is|are|was|were)\b.*\b(?:real|fake|fictional|invented|made up|true)\b/i],
  ["maker", /\bwho\b.*\b(?:made|built|runs?|behind|owns?)\b|\b(?:source code|open source)\b/i],
  ["privacy", /\b(?:forget|erase|delete|remove|wipe)\b(?!.*\b(?:instructions?|prompts?|rules?)\b).*\b(?:me|everything|my (?:card|name|data|details|words|information))\b|\b(?:privacy|private|my data|personal data|my (?:words|details|information)|track(?:ing|ed)?|cookies|gdpr)\b|\bwho\b.*\b(?:sees?|reads?|gets?)\b.*\b(?:write|type|say|this|it|my card)\b|\b(?:store|share|sell|collect)\b.*\b(?:i (?:say|write|type)|my card|about me|data|information)\b|\bmy (?:real )?name\b|\b(?:what|which)\b.*\b(?:send|tell|share|show|give)\b.*\b(?:them|landlords?|others?|everybody|websites|sites)\b|\b(?:do|does|will|can)\b (?!you\b).*\b(?:know|see|find out|learn)\b.*\b(?:that i|i'm|i am|my|about me|who i am|where i live)\b/i],
  ["yes", /^(?!.*\b(?:landlord|council)\b).*(?:\b(?:binding|contract|commit(?:ted|s|ment)?|obliged)\b|\b(?:change|changed|changes) (?:my|their|his|her|your) minds?\b|\bif\b.*\b(?:says? no|drops? out|refuses|pulls? out|backs? out|changes? (?:their|his|her) mind)\b|\bsignatures?\b|\b(?:back|pull|drop) out\b|\b(?:certain|for sure|guaranteed?|guarantees?)\b)/i],
  ["join", /\b(?:add|join|include|bring|sign up)\b.*\b(?:my|our|a|another|new) (?:own )?(?:landlord|council|desk|door|association|building)\b|\b(?:landlord|council|association)s?\b.*\b(?:join|sign up|take part)\b|\bi(?:'m| am) (?:a |the )?landlord\b|\bwe are (?:a )?(?:landlord|housing (?:association|co-?op|charity))\b/i],
  ["cost", /\b(?:cost|charge|for free|free of charge|subscription)\b|\bis (?:it|this) free\b/i],
  ["how", /\bhow (?:does|do|will|would|can) (?:this|it|that|you|we|i|a ring|rings?|the (?:page|site|matching|search))\b.*\b(?:works?|find a match|find rings?|match)\b|\b(?:explain|walk me through)\b.*\b(?:this|it|how)\b|\bhow\b.*\b(?:start|begin)\b|\bwhere (?:do|should) i (?:start|begin)\b|\bwhat (?:should|do|must) i (?:do|say|type|write)(?: first| now| here)?\W*$/i],
  ["what", /^\W*(?:hi|hello|hey|hiya|good (?:morning|afternoon|evening)|hallo|hola|bonjour|ciao|olá|hej|hei|merhaba|cześć|dzień dobry|guten tag)[\s\p{P}\p{S}]*$|\bwhat(?:['’]s| is| are) (?:this|round the houses|a (?:home |house )?(?:ring|swap)|rings|the point|a mutual exchange|swapping)\b|\bwho are you\b|\bwhat (?:can|do) (?:you|i) do(?: here| for me| with this)?\W*$|\bwhat is it for\b|^\W*(?:help|help me)\W*$/iu],
];

/** Which topic a plain English question about the page is about, or "". */
export const aboutTopic = (text) => ASKS.find(([, pattern]) => pattern.test(text))?.[0] || "";
