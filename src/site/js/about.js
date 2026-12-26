// What this page is, in its own words. The assistant only picks the topic. A small model that
// had to word the answers itself once told a visitor that the people in this demo are real.

import { HARD_SOURCES } from "./hard-questions.js";

const CODE = "https://github.com/gyulbbe/open-agentic-web-challenge";
/** What England's regulator asks of councils and housing associations. We read it on 25 December 2026. */
const STANDARD = "https://www.gov.uk/government/publications/tenancy-standard";
/** What residents of big landlords told the government in September 2026, on pages 8 and 15. */
const RESIDENTS = "https://g15.london/wp-content/uploads/2026/10/ALLOCATIONS-G15RG-MHCLG-Allocations-Call-for-Evidence-Oct-25-003-1.pdf";

export const ABOUT = {
  what: "Hello. I help tenants swap homes in a ring. You move into the next home, that household moves into the one after it, and the last one moves into yours. So you do not need somebody who wants exactly your home.",
  problem: `In England 365,000 households in social housing have too few bedrooms, and 389,000 have two or more to spare. They may swap, but the person who wants your home rarely has the one you want. [Residents of big landlords](${RESIDENTS}) say that it often takes a chain of three or more. This page looks for such chains across landlords. It is for tenants, for their unions and for their landlords.`,
  how: "First you tell me about your home and what you need. Then I ask the landlords' sites for their lists and read the handwritten notes that could help. In a ring you move into the next home, that household into the one after it, and the last one into yours. Every household in it has to say yes. At the end you hand it in to your landlord, in the landlord's own window.",
  real: "The town and everybody in it are made up. The page plays the other households, so their answers were written beforehand. Without a model of your own, a script speaks for the agents. The sites, the calls between them, the search, the signatures and the law are real. Real homes work the same way: paste adverts, and send a ring round as a link that real people sign. No real tenant has used it yet.",
  ai: "You choose that under AI model settings. The demo voice is a script, no AI. It reads simple English only, and for the notes it repeats what a small open model once filed. A model of your own talks with you in any language and reads the notes itself. It can run at a provider or on your computer. A small one on a home PC plays the story in about a minute. Code always works out which rings close.",
  agents: "Four agents work in your tab, each with one job. One talks with you and keeps your card. One knocks on doors and asks for lists. One reads strangers' notes and cannot send anything. One asks landlords your questions and hands in your ring. Behind each door the landlord's own website has an agent of its own. Watch them at work under “Behind the doors”, below the chat.",
  different: "Swap services look among their own members, and some of them look for rings too. Here nobody has to join a platform: your own browser asks every landlord's website. Code counts which rings close. But agents have to ask the sites, read what people wrote in their own words, and ask what no list says. In this town, code alone finds a ring for 100 of 152 households, and with the notes read for 135.",
  search: "Code finds the rings, not a model. The lists go straight to this page, and no model reads them. Code follows every move that suits both sides, from bedrooms to house rules, in about a hundredth of a second. A ring has two to five homes here, because a long one breaks easily. [Swap Day](swap-day.html) plans a whole town at once. That is a hard problem, so an evolutionary search looks for the best set of rings.",
  rivals: "One home can be part of many possible rings, but each household moves only once. So everybody says yes to one exact move, and nothing is settled before all of them have signed and every landlord has agreed. On [Swap Day](swap-day.html) you can watch rings compete for the same homes, and a search pick those that move the most people.",
  mistakes: `A model can be wrong, so here it never has the last word. In our tests one took “Me sobra una habitación”, a room to spare, for a one-bedroom home, and the union's own list knew better. A fact counts only if code finds its words in the text. Code also finds the rings, words the law and checks every signature. [What we measured](${CODE}/blob/main/docs/MODELS.md), with every run, the bad ones too.`,
  fair: "Nobody is ranked here, and no model decides who gets a home. Code first shows the ring that suits its least lucky household best, and every household in it can say no. You say how many flights of stairs you can manage, and nobody asks why. But a ring needs somebody who wants your home. Whoever has one that few people want finds fewer rings, and this page cannot change that.",
  limits: "A ring breaks if one household or one landlord says no, so this page can mend one. Rings build no homes: with too few big flats in a town, some families stay stuck. A signature shows that a browser agreed, not who sat in front of it, so each landlord still checks its own tenant. This page brings people together. What binds them is the paper each landlord signs. And the law here is no legal advice.",
  scams: "A note that asks for money or private papers, or gives orders to an AI, is set aside with the words that gave it away. Plain code looks for such words too, so a note cannot talk a model round. The agent that reads strangers' notes cannot send anything, and the one that can send never sees a note. If another site's answer gave orders, still nothing would leave this page without your yes.",
  tech: `Every site here is a folder of files, with no server of ours. The agents run in your tab, on the open source [agentic-web runtime](https://github.com/cognizant-ai-labs/agentic-web). Each site publishes its agents in a file that any other site can call, and they ask each other in plain words. This page knows four addresses from the start, and you can add any other. No directory stands in between. [How it is built](${CODE}/blob/main/docs/ARCHITECTURE.md).`,
  separate: "Each site is a folder of its own, with its own list, rules and agent, and they only meet through their agents. But this demo's free host gives all five one web address. So here only our code keeps them apart, and the page itself asks before every visit. On addresses of their own, the browser keeps them apart too. A site on any other host joins in the same way: add its address under “The doors”.",
  trust: `You need not take our word for it. Before anything leaves this page you see the exact words, and you say yes or no. Every fact on a card stands beside the words it came from, every signature is checked in your browser, and [all the code is open](${CODE}). Nobody has checked what a household says about its home, so see it before you agree. And never pay for a swap.`,
  yes: "A yes is no contract. Your own browser signs it, for one exact move and its dates, so nobody can change them afterwards. If somebody says no, that ring is over. The page then looks for one that keeps most of the moves, and a yes to a move that stays the same still counts. Nobody moves before every landlord has agreed in writing. Until then you can step back too: tell the others, and your landlord.",
  join: "Any landlord, council or tenants' group can put a door on the ring road, and nobody has to let them in. [Make a desk](make-a-desk.html) turns a spreadsheet into a small website with an agent of its own. A big landlord can make it anew every night from an export of its own system, and that system can take in the rings. If such a website is there already, its address is enough: add it under “The doors”.",
  landlords: `In England councils and housing associations have to help: their tenants must be able to see “all (or the greatest practicable number of) available matches” for a swap, [without a fee](${STANDARD}). A landlord who joins shows homes and wishes, but no names. In our made-up town 13 of 58 council homes find a ring in their own list. With two more lists it is 44. No real landlord has joined yet.`,
  reuse: `Take any part of it. The desk kit makes a website with an agent out of a spreadsheet, in the browser or with one command. The swap card is an open format for homes. The ring finder, “quote or drop”, the gate for visits and a report card for models work without this page. [They are all here](${CODE}#take-a-part), free to use. Shifts or allotments could go round in rings too, but nobody has tried that yet.`,
  privacy: "Your card stays in this tab, and is gone when you close it or press “myself” above the picture. Nothing goes to another site before you have read the exact words and said yes, and all that went out stands under “What has left this page”. If you use a model of your own, your words go from this browser straight to that provider. We have no server, so we hold nothing about you.",
  key: "You need no key to try this page. A key that you paste under AI model settings goes from this browser straight to the provider you chose. It never comes to us, because this page has no server that could take it. It is gone when you close the tab, unless you tick “Keep the key in this browser”.",
  cost: "This page costs nothing, needs no account and sells nothing. It is a folder of files, so any tenants' group can put a copy on an ordinary web host. If you use a model of your own, your provider may charge you for it. If anybody asks you for money to swap, ask me first what the law says.",
  numbers: `The numbers about England and Berlin come from public statistics and studies, and each has its source beside it. [This file](${CODE}/blob/main/docs/evidence/evidence_facts.md) lists what we checked, and what we do not claim. The numbers about Saltmere are counted in a made-up town.`,
  maker: `Round the Houses is an entry for the Open Agentic Web Challenge. It is open source under the Apache License 2.0: [the code and how it works](${CODE}). Home pages used to join webrings, each of them leading to the next, and here homes do. “Round the houses” is also what people in Britain call the long way.`,
};

/** The pages outside this project that these answers lead to. */
export const SOURCES = [STANDARD, RESIDENTS, ...Object.values(HARD_SOURCES)];

export const ABOUT_TOPICS = Object.keys(ABOUT);

/** Questions to press, the most useful first. Each leads to one topic. */
const TO_PRESS = {
  different: "Why agents, and not a search box?",
  real: "What is real here, and what is made up?",
  scams: "How do you stop scams and tricks?",
  agents: "Which agents are at work here?",
  mistakes: "What if the AI is wrong?",
  problem: "Which problem does this solve?",
  tech: "How do the sites talk to each other?",
  separate: "Are these sites really separate?",
  search: "How do you find the rings?",
  reuse: "Which parts can I use myself?",
  landlords: "Why would a landlord join?",
  join: "How can a landlord join?",
  privacy: "Who sees what I write here?",
};

/** The next questions about the page for somebody who has already read about some topics. */
export const pageQuestions = (read, most) => Object.entries(TO_PRESS).filter(([topic]) => !read.has(topic)).slice(0, most).map(([, words]) => words);

/** What answers here right now. Without a `model` it is the demo voice. */
export const whoAnswers = (model) => (model ? `Your own model answers you now: ${model}.` : "The demo voice answers you now.");
