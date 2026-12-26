# Round the Houses

**Home pages used to join webrings. Now homes can.**

If you rent from a council or a housing charity, you can wait on a list for another home, or you can swap. But the person
who wants your home rarely has the home you want. So go round: you take theirs, they take the next one, and the last household
takes yours. Everybody moves once.

Round the Houses finds that ring. Your own browser knocks on every landlord's site, reads the notes on the tenants'
noticeboard too, asks one polite question where a ring almost closes, collects everybody's yes, and hands the signed
ring to your landlord.

- **Try it:** <https://gyulbbe.github.io/open-agentic-web-challenge/> (no account, no key)
- **Checked after every change:** [the challenge's conformance check](https://github.com/gyulbbe/open-agentic-web-challenge/actions/workflows/official-check.yml)
  on all five live sites, and once a day until the judging ends. With the script as the voice, the whole story in Chrome, Firefox and
  WebKit, the engine of Safari
- Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) on the open source
  [agentic-web runtime](https://github.com/cognizant-ai-labs/agentic-web)

![Four brick houses on a ring road, each with a green tick, around a sign that reads VG6W-VC3B. Beside them the chat: Noor's landlord answers one question, the ring is put to everybody, and all four say yes.](docs/images/ring-complete.png)

Saltmere is made up: its three landlords, its tenants' union and its 154 cards, two of them scams. The sites, the calls between them, the
arithmetic, the signatures and the law are real. Without a key, a script speaks for the agents. In the picture a 4B open model on a home PC
does the talking.

## One minute with Maya

1. Open the site and press **Be Maya for a minute**. She has one bedroom, four flights of stairs and a baby due in April.
   Her words become a card, and each fact shows the words it came from.
2. **Knock on the four doors.** Three landlords and a tenants' union share their public lists, each from its own website. Her card stays on the page. Nobody in town can
   swap with her one to one.
3. **Read the notes that matter.** The Canal Quarter's list is a noticeboard: 22 cards in people's own words, in 15
   languages. An agent reads six of them. One is a scam and is set aside. One is from a family of five, in Portuguese, and it
   closes a ring of four.
4. **Put the ring to everyone.** Tomasz says no. His job changed. The page finds a way to mend the ring that needs one
   question: would Noor take a flat up four flights? Her landlord's agent knows: yes, if the cat may come.
5. **Hand it in.** Everybody has signed. Maya's landlord opens its own window, checks every signature again, and gives a
   reference number.

You can also start with your own home, paste adverts from anywhere, add another landlord's desk by its address, or send a ring round as a link that
real people sign.

## What agents do here that the plain web cannot

- **They ask four websites at once, on your side.** Each landlord has its own site, list and rules. No shared
  platform is needed, and a fifth landlord needs nobody's permission to join.
- **They read what people write to people.** "Up to two flights of stairs is no trouble", in Portuguese, on a card on a board. In
  Saltmere the lists alone give 100 of 152 households a ring. With the notes read it is 135, and 16 of those 35 never wrote a note.
- **They ask what no list shows.** Noor's list entry says three flights at most. Her landlord knows she would take four. In the
  demo that answer lies in a file, because no landlord is there. A real one connects its own system, and no file shows it.
- **They stay small.** Agents read, ask and explain. Whether a ring closes is decided by tested code. So a 4B open model on
  a home PC is enough for the whole story, [measured](docs/MODELS.md).

## For landlords, councils and tenants' groups: the swap desk kit

In 2026 the residents' group of landlords with some 880,000 homes in England [wrote to the government](https://g15.london/wp-content/uploads/2026/10/ALLOCATIONS-G15RG-MHCLG-Allocations-Call-for-Evidence-Oct-25-003-1.pdf)
that a swap often takes a chain of three or more households. It asked for better "matching systems across housing providers and local authority boundaries".

A swap desk is a small website with your list, your rules and one agent that any other site can ask. All four desks in the
demo come out of this kit. What comes out is a complete agentic site: it passes the
[conformance check](https://github.com/cognizant-ai-labs/agentic-web/tree/main/conformance) of the Open Agentic Web Challenge as it is.

**In the browser:** [Make a desk](https://gyulbbe.github.io/open-agentic-web-challenge/make-a-desk.html). Open a CSV file and press a button. The sheet that you
have already will do: the page knows the usual column names, and says which columns stay out. The desk runs at once, in your own browser: put its door on
the ring road and see which rings it opens. With the example, a fifth landlord with four homes, Maya gets a
ring that the four lists alone do not have. Then download the desk as a ZIP file for any web host. Nothing is uploaded. A desk may hold up to
2,000 homes.

**On the command line:**

```
npx github:gyulbbe/open-agentic-web-challenge init my-desk
npx github:gyulbbe/open-agentic-web-challenge build my-desk
```

**Before you talk anybody into joining,** count what it would bring. Two landlords can do this on one computer, with nothing published
and no AI model asked:

```
npx github:gyulbbe/open-agentic-web-challenge count our-desk their-desk
```

For Harbour Row Homes in the made-up town it says that 13 of 58 households could find a ring in their own list. With the lists of the
two other landlords it is 44.

Every desk has a link that opens Round the Houses with its door on the ring road. Signed rings reach the landlord by email or in
a system of its own, and the desk checks every signature again. The format behind it is small and open: [the swap card](docs/SWAP_CARD.md).

Nobody has tried it with real homes yet. [How a first trial would go](docs/PILOT.md), what we would count, and when we would stop.

## Take a part

Each of these can be used without the rest. The two libraries need no packages, only the few small files that they import.

| Part | What it does |
| --- | --- |
| [The swap desk kit](#for-landlords-councils-and-tenants-groups-the-swap-desk-kit) | Turns a spreadsheet of homes into an agentic website, in the browser or with one command |
| [The swap card](docs/SWAP_CARD.md) | A small open format: one home, one household's needs, no names, and nothing assumed that nobody said |
| [`ring-finder.js`](src/lib/ring-finder.js) | Finds rings of two to five homes, mends a broken one, and says which small change would open one. It counts a list of 2,000 homes in a second |
| [`quotes.js`](src/lib/quotes.js) | "Quote or drop": a fact that an agent files counts only if its words are in the text |
| [`small-models.js`](src/lib/assistant/small-models.js) | Puts right the usual slips of a small model in the agentic-web runtime |
| [The gate for visits](src/lib/assistant/visits.js) | Lets words and data out to another site only after the visitor has read them and said yes |
| [`again.js`](src/lib/again.js) and [`start.js`](src/lib/start.js) | Get a page of many small files over the one that its host has just lost, and ask for all of them at once instead of one after another |
| [The model report](docs/MODELS.md) | Plays a whole story in Chrome with any model, and checks what the agents did |
| [Messages with answer keys](docs/evidence/unseen/README.md) | 524 tests in 49 languages, written by agents that had never seen our code, what a 4B model filed for 180 of them, and 320 chat messages with judged answers |

## Swap Day

What if a whole town moved on one day? Rings compete for the same homes, so the question is which rings to pick.
[Swap Day](https://gyulbbe.github.io/open-agentic-web-challenge/swap-day.html) evolves a plan while you watch. On 3 May, two-way
swaps inside each landlord's own list would move 6 of 152 households. Two-way swaps across all lists would move 22. Rings of up to
five move 74, and an exact solver confirms that no such plan can do better. (The town has 154 cards. Two are scams and are left out.)

The page also draws what chance alone finds with as many plans, and what changes when more landlords open their lists. With 2,400 made-up
households, 89 can move when each of 48 landlords keeps to its own list, and 1,389 when sixteen of them open their lists to each other.
[How we compared, also with an exact solver in bigger towns](docs/ARCHITECTURE.md#swap-day)

## Run it yourself

You need Node 22 or newer.

```
npm install --ignore-scripts
npm run dev        # five sites on ports 4100 to 4104, or on five others with PORT=5000
npm test
```

| Command | What it does |
| --- | --- |
| `npm run build:local` | Builds the five sites and runs the agentify-website skill's own check on each |
| `npm run build:github` | The same for GitHub Pages |
| `node scripts/build.mjs own` | The same for any other hosts. `SITE_AT` is the main site's address, and `DESKS_AT="https://{desk}.example.org"` gives every desk an address of its own |
| `npm run report` | Plays Maya's story in Chrome and checks what the agents did. Every push plays it in Firefox and in WebKit, the engine of Safari, too. With `--model` it is [a report card for any model](docs/MODELS.md) |
| `npm run replay` | Files the recorded answers of the 4B model once more: at its word, and through our checks. Needs no model |
| `npm run town` | Makes the town again, counts its rings, and proves the best Swap Day plans (needs Python with scipy) |

## Read more

- [How it is built](docs/ARCHITECTURE.md): the agents, what each may do, what leaves the page, and what happens when a
  note gives orders or another site misbehaves
- [How small can the model be?](docs/MODELS.md) What a 4B open model on a home PC does here, what helped it, and what it
  still gets wrong
- [The swap card](docs/SWAP_CARD.md): the format, and what a signature does and does not show
- [A first trial](docs/PILOT.md) with real homes: five steps, and what would make us stop
- [The evidence](docs/evidence/evidence_facts.md): every number about real housing, with its source, and claims we checked and do not make

## Limits, plainly

- Rings are not our idea. Some swap services look for them among their own members. We found none that looks across
  separate websites, in the tenant's own browser, with nobody in the middle.
- A ring falls apart if one household or one landlord says no. That is why mending matters.
- The page hands the signed ring in to your landlord only. The others get it from their own tenants, each of whom has the same ring and
  the same link. A card on a noticeboard does not name its landlord, so that household takes the ring there itself.
- Rings do not build homes. If a town has too few big homes, some families stay stuck.
- A signature shows that a browser agreed, not who held it. The landlord still checks its own tenant.
- In the demo the page plays the other households: their yes or no is written down, and each gets a signing key of its own. The landlords are made
  up too, so a ring that you hand in goes to nobody.
- The rights panel quotes the law. It is not legal advice.

## Licence

[Apache License 2.0](LICENSE). The runtime in `vendor/agentic-web` is by Cognizant AI Lab, under the same licence. The fonts are Hammersmith One,
Atkinson Hyperlegible and Patrick Hand, under the SIL Open Font License.
