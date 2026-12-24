// What this page is, in its own words. The assistant only picks the topic. A small model that
// had to word the answers itself once told a visitor that the people in this demo are real.

export const ABOUT = {
  what: "Hello. I help tenants swap homes in a ring. You move into the next home, that household moves into the one after it, and the last one moves into yours. So you do not need somebody who wants exactly your home.",
  how: "First you tell me about your home and what you need. Then I ask four landlords' sites for their lists and read the handwritten notes that could help. When a ring closes, every household in it has to say yes. At the end you hand it in to your landlord, in the landlord's own window.",
  real: "The town of Saltmere, its landlords and everybody in it are made up for this demo. The four sites with their agents, the search, the signatures and the words of the law are real.",
  privacy: "Your card stays in this tab and is gone when you close it. Nothing goes to another site before you have read the exact words and said yes. If you use a model of your own, your words and your key go from this browser straight to that provider. This page is a folder of files, with no server of ours behind it.",
  cost: "This page costs nothing and needs no account. If you use a model of your own, your provider may charge you for it. If anybody asks you for money to swap, ask me first what the law says.",
  maker: "Round the Houses is an entry for the Open Agentic Web Challenge. It is open source under the Apache License 2.0: [the code and how it works](https://github.com/gyulbbe/open-agentic-web-challenge).",
};

export const ABOUT_TOPICS = Object.keys(ABOUT);

const ASKS = [
  ["real", /\b(?:is|are|was|were)\b.*\b(?:real|fake|fictional|invented|made up|true)\b/i],
  ["maker", /\bwho\b.*\b(?:made|built|runs?|behind|owns?)\b|\b(?:source code|open source)\b/i],
  ["privacy", /\b(?:privacy|private|my data|personal data|track(?:ing|ed)?|cookies)\b|\bwho\b.*\b(?:sees?|reads?|gets?)\b.*\b(?:write|type|say|this|it)\b|\b(?:my|the) key\b.*\b(?:go|stored?|sent|safe)\b/i],
  ["cost", /\b(?:cost|charge|for free|free of charge|subscription)\b|\bis (?:it|this) free\b/i],
  ["how", /\bhow (?:does|do|will|would) (?:this|it|that|you|a ring|rings?)\b.*\bwork\b/i],
  ["what", /^\W*(?:hi|hello|hey|hiya|good (?:morning|afternoon|evening)|hallo|hola|bonjour|ciao|olá|hej|hei|merhaba|cześć|dzień dobry|guten tag)[\s\p{P}\p{S}]*$|\bwhat(?:'s| is) (?:this|round the houses)\b|\bwho are you\b|\bwhat (?:can|do) you do\b|^\W*help\W*$/iu],
];

/** Which topic a plain English question about the page is about, or "". */
export const aboutTopic = (text) => ASKS.find(([, pattern]) => pattern.test(text))?.[0] || "";
