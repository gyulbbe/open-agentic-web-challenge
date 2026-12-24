# How it is built

Five static websites. No server of ours, no database, no build step in the browser. The agents run in
the visitor's own tab, on the [agentic-web runtime](https://github.com/cognizant-ai-labs/agentic-web).

```mermaid
flowchart LR
  subgraph tab["The visitor's browser tab"]
    card["Your card<br/>(never leaves on its own)"]
    front["front_door"] --> knocker["door_knocker"]
    front --> reader["card_reader"]
    front --> go["go_between"]
    finder["Ring finder<br/>(plain code)"]
  end
  knocker -- "Please share your swap list." --> HR["Harbour Row Homes"] & MC["Millrace Co-op"] & SB["Saint Brigid's Trust"] & CQ["Canal Quarter board"]
  HR & MC & SB & CQ -. "list, past the model" .-> finder
  go -- "one question, or a signed ring" --> HR & MC & SB
```

## Who may do what

The network is [`src/site/network.hocon`](../src/site/network.hocon). Each agent has few tools and one job.

| Agent | Its job | It can not |
| --- | --- | --- |
| `front_door` | Talks with the visitor, keeps the card, looks up the law | reach any other site |
| `door_knocker` | Asks the four desks for their lists, starts the search | see the visitor's card |
| `card_reader` | Reads strangers' notes in any language, files facts and warnings | call anybody, or change anything but a note's file |
| `go_between` | Asks one desk one question, puts a ring to everyone, hands it in | see a stranger's note |

Every desk has one agent of its own ([`network.hocon`](../src/desk-kit/template/network.hocon)). It answers people
on the desk's page and agents that knock from elsewhere.

## Seven decisions

**1. Code counts, agents read.** Whether a ring closes is arithmetic, so
[`ring-finder.js`](../src/lib/ring-finder.js) decides it, and tests compare it with trying every possibility. Agents do
what code cannot: understand a visitor in any language, read *"Preciso de 3 quartos"* on a handwritten card, notice a
note that wants money, put one clear question to another site.

**2. The lists come to the visitor.** A search sends each desk five words. The card stays on the page, and
the matching happens there. No landlord learns who is looking, or for what.

**3. Lists travel past the model.** A partner's answer has two parts: a sentence for the agent, and the list
itself in the runtime's private channel (`sly_data`). The model never sees 154 homes, so a small model can do the
job, and no stranger's text gets near an agent that can act.

**4. Quote or drop.** A fact is filed only with the words it came from. [`quotes.js`](../src/lib/quotes.js) looks those
words up in the note or in the visitor's message. If they are not there, the fact is dropped and the page says so. The
words also correct the value: *"£428 a month"* cannot become a rent of 482. Answers about the law work the same way: the
agent picks the country and the topic, and code writes the answer from [records with quotes and links](evidence/).

**5. A yes covers one exact move.** Every household signs its own move and dates in its own browser
([`ring-terms.js`](../src/lib/ring-terms.js)). When somebody drops out and the ring is mended, the yeses for moves that
stayed the same still hold. The desk checks every signature again before it takes a ring.

**6. Code says what comes next.** Every tool result brings `say`: what happened and which step fits now, worded by code. An
agent passes it on in the visitor's language. The page also adds one line under each message, which tells the front
agent which tool fits, what a plain "yes" would mean and which language to write. The same offer stands above the page's
main button, so a visitor without any model can press it.

**7. The table remembers, not the model.** The front agent sees only the last question and its answer. Everything else is on
the table, one tool call away. An answer that used no tool is thrown away once and asked for again, without the earlier
messages. If the second one used none either, the page writes under it that nothing was asked, sent or changed. We added
this after a small model told us it had handed in a ring, and had not.

Together these let a 4B model on a home computer run the whole way from the first message to the landlord's receipt.
[MODELS.md](MODELS.md) has the measurements, and the three slips in tool calls that
[`small-models.js`](../src/lib/assistant/small-models.js) puts right.

## When a note gives orders

Strangers write the notes, so a note is the obvious place for an attack. One card on the demo's noticeboard tries it.
It cannot get far:

- The agent that reads notes has two tools, `take_note` and `file_note`. Neither sends anything.
- It can only file facts from a fixed list of fields, each with a quote that code checks.
- Warnings also come from a plain word search in code, so a note cannot talk the reader out of one.
- A card with a warning is set aside. The ring finder never sees it.
- The agent that can send things never gets a note's text.
- Anything that leaves the page, or cannot be undone, waits for the visitor's own press on a button that shows
  exactly what will happen.

## What leaves the page

| When | To | What |
| --- | --- | --- |
| Knocking | each desk the visitor ticks | "Please share your swap list." |
| Asking | one desk | one question about one household, by home number |
| Handing in | the visitor's own landlord | the signed ring: home numbers, dates, signatures. No names |
| Always | the model provider the visitor chose | the conversation, with the visitor's own key, straight from the browser |

The page asks before each of the first three, every time, also when a desk happens to share its web address. The runtime
alone would not ask in that case, because it compares origins.

The landlord's own window asks for the tenant's name and tenancy number. The page that opened it gets back a reference
and a date, nothing else. Between two web addresses the browser enforces that. Our five sites share one address on
GitHub Pages, so there it is only our code that keeps them apart.

## No key, no problem

`agent-manifest.json` names a demo voice as the default model. It is a script that answers inside the page, in the same
streaming format as a provider ([`demo-voice.js`](../src/lib/assistant/demo-voice.js)). The network, the tools, the
questions to the visitor and the calls to the other sites are all real. Only the choice of words is scripted, and the
page always says so.

With a key from any OpenAI-compatible provider, or a model on the visitor's own computer, the same network runs on that
model.

## Swap Day

[`swap-day.js`](../src/lib/swap-day.js) picks the best set of rings for a whole town on one day. Rings compete for homes, which makes
it a packing problem: cycles of limited length, at most one for each home. With a limit of three or more this is NP-hard.

The page evolves plans. Its crossover works part by part: where two parents' rings overlap, they form a tangle, and
within each tangle the child takes the better parent's rings. A child is therefore never worse than its better
parent before mutation. A few random rings then push in, and small repairs follow.

[`prove-swap-day.mjs`](../scripts/prove-swap-day.mjs) solves all 104 settings of the page exactly with an integer programming
solver. The evolved plan was as good as the proven best in every one.

## Folders

```
src/site/        the visitor's site: pages, network, actions
src/desk-kit/    the desk kit, which makes all four desks
src/desks/       the four desks' lists and rules
src/lib/         shared code: cards, rings, quotes, signatures, drawings, the assistant panel
src/styles/      one Tailwind file with the colours of day, night and each desk
scripts/         build, serve, the kit's command line, the town generator, the checks
tests/           run with npm test
vendor/          the agentic-web runtime and its scripts, unchanged
docs/            this file, the swap card, the evidence
```
