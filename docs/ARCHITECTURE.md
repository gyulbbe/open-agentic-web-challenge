# How it is built

Five static websites, and room for any number of others. No server of ours, no database, no build step in the browser. The agents
run in the visitor's own tab, on the [agentic-web runtime](https://github.com/cognizant-ai-labs/agentic-web).

![On the left Maya's browser tab with four agents. The front door cannot reach any other site, the door knocker never sees her card, the card reader cannot send anything, and the go-between never sees a note. Below them plain code decides: ring finder, quote or drop, signatures, the law. Arrows lead to four desks on the right: a request for the list, one question or the signed ring, and back come 154 homes past the model and a reference number.](images/how-it-is-built.png)

## Who may do what

The network is [`src/site/network.hocon`](../src/site/network.hocon). Each agent has few tools and one job.

| Agent | Its job | It cannot |
| --- | --- | --- |
| `front_door` | Talks with the visitor, keeps the card, looks up the law, explains the page | reach any other site |
| `door_knocker` | Asks the desks for their lists, starts the search | read the visitor's card or a note |
| `card_reader` | Reads strangers' notes in any language, files facts and warnings | call anybody, or change anything but a note's file |
| `go_between` | Asks one desk one question, puts a ring to everyone, hands it in | read the visitor's card or a note |

Every desk has one agent of its own ([`network.hocon`](../src/desk-kit/template/network.hocon)). It answers people
on the desk's page and agents that knock from elsewhere.

## Seven decisions

**1. Code counts, agents read.** Whether a ring closes is arithmetic, so
[`ring-finder.js`](../src/lib/ring-finder.js) decides it, and tests compare it with trying every possibility. Agents do
what code cannot: understand a visitor in any language, read *"Precisamos de três quartos"* on a noticeboard, notice a
note that wants money, put one clear question to another site.

**2. The lists come to the visitor.** A search sends each desk five words. The card stays on the page, and
the matching happens there. No landlord learns who is looking, or for what.

**3. Lists travel past the model.** A partner's answer has two parts: a sentence for the agent, and the list
itself in the runtime's private channel (`sly_data`). The model never sees 154 homes, so a small model can do the
job, and nothing that stands in a list gets near an agent that can act. One message holds some 400 homes. A longer list stays in the desk's
[public file](SWAP_CARD.md#a-desks-list), and the page reads it there. It takes up to 2,000 homes from each landlord. In Chrome on our PC the
search then holds the page up for less than a second.

**4. Quote or drop.** A fact is filed only with the words it came from. [`quotes.js`](../src/lib/quotes.js) looks those
words up in the note or in the visitor's message. If they are not there, the fact is dropped and the page says so. The
words also correct the value: *"£428 a month"* cannot become a rent of 482. And they have to be about the right thing. A small model likes to file
*"one flight up"* as one bedroom too, so code knows what people call bedrooms, stairs, lifts, rents and pets in 69 languages
([`home-words.js`](../src/lib/home-words.js), [`filing.js`](../src/site/js/filing.js)). Answers about the law work the same way: the
agent picks the country and the topic, and code writes the answer from [records with quotes and links](evidence/). So do
answers about the page itself. There are 25 of them, from "what is real here?" to "why agents?" ([`about.js`](../src/site/js/about.js)).

**5. A yes covers one exact move.** Every household signs its own move and dates in its own browser
([`ring-terms.js`](../src/lib/ring-terms.js)). When somebody drops out and the ring is mended, the yeses for moves that
stayed the same still hold. The desk checks every signature again before it takes a ring.

**6. Code says what comes next.** Every tool result brings `say`: what happened and which step fits now, worded by code. An
agent passes it on in the visitor's language. The page also adds one line under each message, which tells the front
agent which tool fits, what a plain "yes" would mean and which language to write. Code picks that line by what it can see: a
question, a whole story, an answer to the page's own question, or a fact that comes unasked. It sees that in English. When somebody writes
in another language, the page first has their own model put the message into English. That version only helps to point: a fact still
needs the visitor's own words. When a message says more than the agent has filed, code names what is missing, once. The same offer stands above the
page's main button, so a visitor without any model can press it. A desk's page adds such a line too, when somebody asks about its
rules or about one of its homes. [What it can answer](#what-visitors-ask) stands below.

**7. The table remembers, not the model.** The front agent sees only the last question and its answer. Everything else is on
the table, one tool call away. An answer that used no tool is thrown away once and asked for again, without the earlier
messages. If the second one used none either, the page answers in its own words and says that nothing was asked, sent or
changed. We added this after a small model told us it had handed in a ring, and had not.

Together these let a 4B model on a home computer run the whole way from the first message to the landlord's receipt.
[MODELS.md](MODELS.md) has the measurements, and [`small-models.js`](../src/lib/assistant/small-models.js) has what the
page does about a small model's slips, and about a large one that uses an answer before it is there.

## One more landlord

The published network names four desks and is closed to all others. But a visitor can add any swap desk by its address, or follow a link with
`?desk=` in it, which every desk made with the kit has. Nobody has to let it in. This is what happens ([`doors.js`](../src/site/js/doors.js)):

1. The page reads the desk's public `desk.json`. When a link brought the address, and it is another site, the page asks first.
2. It takes only what has the right shape: short plain names, areas, two house rules. The desk's own prose is never read. A desk with the
   name or the letters of another one is refused, because nobody could tell their homes apart.
3. The copy of the network that runs in this tab gets one more partner tool, one more allowed peer and one more list that it may take in. The
   four agents, their instructions and their limits stay the same.
4. Every question to the new desk needs the visitor's yes, like all the others. One message may reach four sites, so the page
   knocks on the first four doors and offers the new one next.

The page where people [make a desk](https://gyulbbe.github.io/open-agentic-web-challenge/make-a-desk.html) lets them try this before the desk is on any web host.
A small service worker ([`sw.js`](../src/site/sw.js)) serves the new site out of the browser's own storage, with its own page, agent and bridge. To the
ring road it is a desk like any other.

## The specification, part by part

What the [minimum specification](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md) asks for, and where it is here.

| Part | Here |
| --- | --- |
| 2. One representation of a network | [`src/site/network.hocon`](../src/site/network.hocon) and [the kit's](../src/desk-kit/template/network.hocon), published as `.network.json` on every site |
| 3.1 Running in the browser | the runtime in [`vendor/agentic-web`](../vendor/agentic-web), byte for byte, served by every site |
| 3.2 Calling another site | four desks with manifests of their own. Only named fields of `sly_data` pass between the networks |
| 3.3 Public files | `agent-manifest.json`, the network and the actions of each site, written by [`scripts/build.mjs`](../scripts/build.mjs) |
| 4. Any model | the settings dialog: provider address, model and key, or signing in to a router. The key stays in the tab unless the visitor asks the browser to keep it |
| 5. Security and privacy | consent with the exact address and words before each contact, [one gate](#when-another-site-misbehaves) for everything that passes between two sites, notes treated as data, limits on calls and time from the runtime |

`node conformance/check_site.mjs` from the organisers' repository passes for all five addresses. It also passes for a desk fresh from the
kit, made in the browser from the example spreadsheet and unpacked on another host. After every publishing, and once a day until the judging ends,
GitHub asks it again: about the five live sites, and about a new desk made with the command line ([`official-check.yml`](../.github/workflows/official-check.yml),
[its runs](https://github.com/gyulbbe/open-agentic-web-challenge/actions/workflows/official-check.yml)).

Every push plays Maya's story and the one with a fifth landlord to the end in Chrome, Firefox and WebKit, the engine of Safari, once with the
demo voice and once with [a stand-in for a large model](MODELS.md#large-models-have-habits-too)
([`pages.yml`](../.github/workflows/pages.yml), [`browsers.yml`](../.github/workflows/browsers.yml)).

## When a note gives orders

Strangers write the notes, so a note is the obvious place for an attack. One card on the demo's noticeboard tries it.
It cannot get far:

- The agent that reads notes has two tools, `take_note` and `file_note`. Neither sends anything.
- It sees one note at a time, never two together, and code words its report at the end. So a note cannot colour how
  another one is read, or slip its own words into the answer.
- It can only file facts from a fixed list of fields, each with a quote that code checks.
- Warnings also come from a plain word search in code, so a note cannot talk the reader out of one.
- A card with a warning is set aside. The ring finder never sees it.
- The agent that can send things never gets a note's text.
- Anything that leaves the page, or cannot be undone, waits for the visitor's own press on a button that shows
  exactly what will happen.

## When another site misbehaves

Anybody can put a desk on the ring road, so the page trusts none of them. Every visit to another site's agent goes through one
gate, [`visits.js`](../src/lib/assistant/visits.js):

- The visitor sees each address, the exact words and what goes along with them. The gate lets out nothing else, whatever an
  agent on either side asks for.
- Only one thing ever goes along: the signed ring, to the visitor's own landlord, in the visit that hands it in.
- A desk speaks for itself only. Its list and its answers count for its own homes, whatever name it writes on them. A list too long for a
  message is read in the desk's own folder, whatever address the message names. A receipt counts only from the landlord who was just given that
  ring ([`doors.js`](../src/site/js/doors.js)).
- A partner's network may think with its own agents and use its own site's actions. One that wants to call a third site
  is not run, because nobody has asked the visitor about that one.
- A site that does not answer within 20 seconds is left alone. It may open a window only while something is handed to it.
- In an answer, an address becomes a link only when it leads to this site, to a desk on the ring road, to a source that the page
  itself quotes, to our code or to the runtime's. Any other one stays plain text.

When the page knocks, the browser's console warns that a frame with `allow-scripts` and `allow-same-origin` can leave its sandbox. The runtime
sets both, and we use it unchanged. On GitHub Pages our five sites also share one origin, so there the frame is no wall anyway. The gate is.

We played the other side ourselves, with desks that borrow a landlord's name, pass a question on to a third site, forge a yes or a
receipt, send a broken list, or never answer. [`visits.test.mjs`](../tests/visits.test.mjs) and
[`notebook.test.mjs`](../tests/notebook.test.mjs) keep what we learned.

## When the host loses a file

The page is a hundred small files, the same ones as in this repository, so anybody can read them in a browser too. But a browser runs none of
them when a single one is missing, and every host has bad moments. We opened our pages 56 times from a machine at GitHub. Of some 2,200 files
that GitHub Pages did not have at hand, it refused one with a "503". That sounds rare, but the first visitor in a while asks for a hundred such
files, and twice it has hit the organisers' check, which then calls the site down. So all our pages, and every desk that the kit makes, help
themselves:

- [`start.js`](../src/lib/start.js) asks for all files at once, up to three times for each, and then starts the page. The browser no
  longer finds them one after another. When a host takes 0.2 seconds for each file, the assistant is ready after 1.5 seconds instead of 3,
  and a desk shows its homes after 1.1 instead of 2.1.
- When a part is missing even so, the page loads itself again, up to three times ([`again.js`](../src/lib/again.js)).
- A desk that does not answer is knocked on a second time.

We let our own server lose three of every hundred files. Maya's story, played ten times, ended with the landlord's receipt every time. A desk,
opened thirty times, always came up, and had to load itself again once. [`bad-moments.test.mjs`](../tests/bad-moments.test.mjs) keeps this.

## What leaves the page

| When | To | What |
| --- | --- | --- |
| Knocking | each desk the visitor ticks | "Please share your swap list." If the list is too long for a message, also a request for the desk's public file |
| Asking | one desk | one question about one household, by home number. When it is about the visitor's home, the question describes that home: bedrooms, stairs, area, rent, pets |
| Handing in | the visitor's own landlord | the signed ring: home numbers, what each home is like, dates, signatures. No names |
| Adding a landlord | that landlord's site | a request for its public file. Nothing about the visitor |
| Always | the model provider the visitor chose | the conversation, with the visitor's own key, straight from the browser |

The page asks before each of the first three, every time, also when a desk happens to share its web address. The runtime
alone would not ask in that case, because it compares origins.

The visitor's card stays in the tab. It outlasts a reload, and signing in at a model provider, because the page keeps it in the tab's session storage
([`keep-card.js`](../src/site/js/keep-card.js)), together with the addresses of the doors that the visitor has added and the names of the sites to which
something has gone. Once a landlord has taken a ring in, the page keeps that ring too, with its signatures and its receipt, so the reference and the link for
the other households are still there after a reload. The browser empties all of it when the tab closes. The lists, the notes and a ring that nobody has taken
in yet are not kept.

The landlord's own window asks for the tenant's name and tenancy number, and waits for three minutes. The page that opened it gets back a reference
and a date, nothing else. Between two web addresses the browser enforces that. Our five sites share one address on
GitHub Pages, so there it is only our code that keeps them apart.

Where the ring goes then depends on the landlord ([`delivery.js`](../src/desk-kit/template/bridge/delivery.js)). A desk is a folder of files and cannot store
anything. So a real landlord names an address of its own that takes in rings, or an email address. The email has a link to the
desk's own page, which checks every signature again. The kit refuses to make a desk that takes in rings and has neither. The landlords of
Saltmere are made up: their window says that nothing is sent.

A desk's agent also knows what a household would take if somebody asks. On a desk without a server these answers lie in a public
file, like the list itself. A landlord who wants to keep them private needs a server for them.

## No key, no problem

`agent-manifest.json` names a demo voice as the default model. It is a script that answers inside the page, in the same
streaming format as a provider ([`demo-voice.js`](../src/lib/assistant/demo-voice.js)). The network, the tools, the
questions to the visitor and the calls to the other sites are all real. What a model would do is scripted: which tool to call, and
what a text says.

What visitors write in English it reads in three steps. It brings the text into one spelling, so that "2nd flr", "two bedder" and "£98pw" become
"2nd floor", "2 bed" and "£98 a week" ([`plain-english.js`](../src/lib/plain-english.js)). It finds every number, area, lift, garden and pet. And it
gives each one to the home that somebody has or to the next one, by the words around it: "I'm in", "we'd like", "my sister pays"
([`cues.js`](../src/site/js/cues.js), [`story-reader.js`](../src/site/js/story-reader.js)). What stays unclear it leaves out, and the page asks. From 40
messages that we had never seen, it got 252 of 266 facts right and 3 wrong ([how we measured](MODELS.md#messages-that-we-had-not-seen)).

It reads no other language, and it cannot read a note. So for the noticeboard's 22 cards it files what
Qwen3-VL 4B filed in one of our test runs, on 25 December 2026 ([`readings.json`](../src/desks/canal-quarter/readings.json)). Nothing was put right by hand.
The page checks these facts like those of any model, fills in what a note's own words make plain, and says where they come from. Then 243 of
251 facts are right, 5 are wrong and 3 are missing, 5 more are not in our key, and both scams are noticed.

With a key from any OpenAI-compatible provider, or a model on the visitor's own computer, the same network runs on that
model. The key goes straight from the browser to the provider whose address stands in the settings, and to nobody else. When the page
does not know whose key it is, it asks for that address first and sends nothing. The key is gone when the tab is closed, unless
the visitor asks the browser to keep it, and one button forgets it ([`key-store.js`](../src/lib/assistant/key-store.js)).

## What visitors ask

People do not only say yes. At any step they ask who sees their words, why there are agents, whether Walter has agreed, what happens after a
no, or whether they can keep the cat. A wrong answer about somebody's home can cost them that home, so no answer here is made up on the spot,
by the script or by a model.

| Who words the answer | What it is about |
| --- | --- |
| [`about.js`](../src/site/js/about.js) | the page itself, in 25 topics |
| [`law.js`](../src/site/js/law.js) | rights, from records with quotes and links |
| [`table-talk.js`](../src/site/js/table-talk.js), [`ring-talk.js`](../src/site/js/ring-talk.js) | what lies on the table: homes, notes, doors, rings, who said what, what comes next |
| [`hard-questions.js`](../src/site/js/hard-questions.js), [`project-questions.js`](../src/site/js/project-questions.js) | for those who want to know exactly: ranking, signatures, scale, how it was made |
| [`homes-like.js`](../src/site/js/homes-like.js) | the homes on the lists, for somebody who only wants to look: "Which flats in Canalside have a lift?", "What comes closest to my wishes?" |
| [`worries.js`](../src/site/js/worries.js) | whether something stands in the way: "There are five of us, is that too many?" |
| [`what-if.js`](../src/site/js/what-if.js) | "What if I took two flights of stairs?", tried out on the real lists, with nothing filed |
| [`short-words.js`](../src/site/js/short-words.js) | "Really?", "Why?", "I'm stuck": a word or two, whose meaning depends on the step on offer |
| [`small-talk.js`](../src/site/js/small-talk.js), [`why-asked.js`](../src/site/js/why-asked.js) | everything around a visit, also what the page cannot know or do |

**The nearest known question.** Patterns only find what somebody foresaw. So the page also keeps [309 questions](../src/site/data/known-questions.json), each
with the moment of the visit from which it makes sense, and 3,383 other ways to ask them. [`nearby.js`](../src/site/js/nearby.js) compares a message
with all of them: words, pairs of words and pieces of words, and the rarer one is, the more it counts. When one question is well ahead of the others, the demo voice says
"I read that as ..." and answers it. When none is, it offers the three nearest ones to press. All of this runs in the tab, in a few milliseconds.
[How often it is right](MODELS.md#what-visitors-type-in-the-chat)

**With a model of the visitor's own.** The model decides what a message is about, and which tool it calls. A model at a provider gets the page's
answer as `known`, beside the facts, and words it in the visitor's language. A model on the visitor's own computer is mostly a small one. Ours found
the right tool, and then said something else than what came back. So there an English answer of the page goes out as it stands, and so does what
a helper brings. When the page's note names one tool that only looks something up, that is the one that answers, whichever of them the model has
called. A question never sends a helper off. And when the visitor takes a sheet away without a yes, the page says that nothing was sent.

**Two things in one message.** "After Easter. Does my landlord see any of this?" is an answer and a question. [`asking.js`](../src/site/js/asking.js) splits a
message into sentences, the card gets the one and [`several.js`](../src/site/js/several.js) answers the other. When the page has an answer to
only one of two questions, it says which one it leaves open. Somebody who wonders aloud, talks of their sister's flat or repeats what the
page has just said tells us nothing about their own home. [`remarks.js`](../src/site/js/remarks.js) and [`others.js`](../src/site/js/others.js)
keep that off the card.

**A yes with a question.** "Yes please. How long do they have to answer?" is a yes, so the page goes ahead. The answer stands on top of the
consent sheet, where the visitor still decides, and once more in what the page says next. "Yes, but what does it cost?" wants to hear
something first, so nothing goes ahead. The same holds for "yes, only if Walter agrees".

**A wish in the shape of a question.** "Can we have a garden?" and "Any chance of a balcony?" want no explanation. Before the lists are in, such a
wish goes on the card. With the lists on the table the page tries it out on them first, like "What if ...", says what it would open or close, and
files nothing. "Nice, but is it legal?" and "So it's free?" are read as the bare question that they hold.

**What a word means depends on what came before.** "April" or "as soon as possible" is a whole answer when the page has just said that the
card has no dates, and says nothing of a move anywhere else ([`when.js`](../src/site/js/when.js)). "I could also move in May" adds a month to the
dates on the card, and "we can only move in May" replaces them. "Something bigger" counts from the bedrooms that the card has already
([`next-size.js`](../src/site/js/next-size.js)). "Yes, I have a question" is no yes
([`agrees.js`](../src/site/js/agrees.js)). And "undo that" takes back what the message just before has changed, and nothing older.

## Swap Day

[`swap-day.js`](../src/lib/swap-day.js) picks the best set of rings for a whole town on one day. Rings compete for homes, which makes
it a packing problem: cycles of limited length, at most one for each home. With a limit of three or more this is NP-hard. Kidney
exchanges have the same problem, mostly with a limit of three, because [all the operations of a cycle have to happen at
once](https://arxiv.org/abs/1705.09328).

The page evolves plans. Its crossover works part by part: where two parents' rings overlap, they form a tangle, and
within each tangle the child takes the better parent's rings. A child is therefore never worse than its better
parent before mutation. A few random rings then push in, and small repairs follow.

**Is it worth the trouble?** [`prove-swap-day.mjs`](../scripts/prove-swap-day.mjs) solves all 104 settings of the page exactly with an
integer programming solver. The page finds a best plan at every one of them. With `--compare` simpler searches get the same task, and as many plans
to try. Each runs ten times for each setting, with other dice every time:

| Way to search | Found a best plan | At worst short by |
| --- | --- | --- |
| Two parents, as on the page | 1,034 of 1,040 | 1 household |
| One parent, and a few changes | 1,008 of 1,040 | 1 household |
| Chance alone, each plan made from nothing | 827 of 1,040 | 7 households |
| No search: always the ring with the fewest rivals | 54 of 104 | 11 households |

**In bigger towns it depends.** `node scripts/more-lists.mjs --solver` rolls bigger towns with Saltmere's own dice and gives the exact solver
(HiGHS) one minute for each. Both choose among the same rings. The evolution ran on one core of our PC, and so did the solver.

| Homes | Rings | The evolution moves | The solver moves, after a minute | No plan moves more than |
| --- | --- | --- | --- | --- |
| 200 | 397 to 839 | 96, 88, 67 in about 1 s | 96, 88, 67 | 96, 88, 67 |
| 400 | 2,710 to 4,237 | 221, 190, 218 in 4 to 7 s | 231, 199, 232 | 237, 199, 232 |
| 800 | 8,000 to 10,431 | 471, 487, 431 in 15 s | 483, 504, 456 | 508, 532, 471 |
| 1,600 | 15,767 to 16,902 | 993, 933, 1,012 in 31 to 38 s | 916, 847, 969 | 1,074, 1,019, 1,121 |

So in a town like ours the evolution is as good as the solver, and it needs nothing but a browser. With some hundred homes more, whoever plans a
real Swap Day should let an exact solver run. Where the solver no longer gets through in its minute, the evolution is ahead.

**What one more landlord changes.** The same script without `--solver` takes 2,400 made-up households on 48 lists and only changes how many lists lie open to each
other. [The page shows the result](https://gyulbbe.github.io/open-agentic-web-challenge/swap-day.html): on 3 May 2027, rings of up to five move 89 of them when every list stays alone,
955 with four lists together and 1,389 with sixteen. In a big town a household finds far more homes that fit than anybody could list rings for. There each
one looks at ten: the five that the fewest others want, and five by chance.

**The search for one visitor** does not plan for a town. It lists every ring of up to five homes through one home, and stops at 2,000. On our PC the
first search took 8 ms among 150 homes, 74 ms among 1,000, a quarter of a second among 2,000 and 6 seconds among 10,000. Later ones took less than 30 ms.

**Does it pay to tell the truth?** On the main page there is little to gain from a false wish. Visitors see all the rings that are possible for them and pick one
themselves, and a stricter wish only takes some of them away. A home that is described too well fails at the first visit. On a Swap Day one plan is made for everybody. There a
household could gain by naming only its favourite home, as in every exchange that counts moves. A real Swap Day would need a rule for that, and we have none.

## Folders

```
src/site/        the visitor's site: pages, network, actions
src/desk-kit/    the desk kit, which makes all four desks
src/desks/       the four desks' lists and rules
src/lib/         shared code: cards, rings, quotes, signatures, drawings, the assistant panel
src/styles/      one Tailwind file with the colours of day, night and each desk
scripts/         build, serve, the kit's command line, the town generator, the checks and measurements
tests/           run with npm test
vendor/          the agentic-web runtime and its scripts, unchanged
docs/            this file, the swap card, the evidence
```
