# Round the Houses

**Home pages used to join webrings. Now homes can.**

If you rent from a council or a housing charity, you can wait on a list for another home, or you can swap. But the person
who wants your home rarely has the home you want. So go round: you take theirs, they take the next one, and the last household
takes yours. Everybody moves once.

Round the Houses finds that ring. Your own browser knocks on every landlord's site, reads the handwritten notes on the
noticeboard too, asks one polite question where a ring almost closes, collects everybody's yes, and hands the signed
ring to your landlord.

- **Try it:** <https://gyulbbe.github.io/open-agentic-web-challenge/> (no account, no key)
- Built for the [Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) on the open source
  [agentic-web runtime](https://github.com/cognizant-ai-labs/agentic-web)

Saltmere, its four landlords and its 154 households are made up. The agents, the arithmetic, the signatures and the law
are real.

## One minute with Maya

1. Open the site and press **Be Maya for a minute**. She has one bedroom, four flights of stairs and a baby due in April.
   Her words become a card, and each fact shows the words it came from.
2. **Knock on the four doors.** Four websites share their public lists. Her card stays on the page. Nobody in town can
   swap with her one to one.
3. **Read the notes that matter.** The Canal Quarter's board is handwritten, in 15 languages. An agent reads six notes.
   One is a scam and is set aside. One is from a family of five, in Portuguese, and it closes a ring of four.
4. **Put the ring to everyone.** Tomasz says no. His job changed. The page finds a way to mend the ring that needs one
   question: would Noor take a flat up four flights? Her landlord's agent knows: yes, if the cat may come.
5. **Hand it in.** Everybody has signed. Maya's landlord opens its own window, checks every signature again, and gives a
   reference number.

You can also start with your own home, paste adverts from anywhere, or send a ring round as a link that real people sign.

## What agents do here that the plain web cannot

- **They ask four websites at once, on your side.** Each landlord has its own site, list and rules. No shared
  platform is needed, and no landlord has to join one.
- **They read between the lines.** "Third floor but the lift is new", in Portuguese, on a card on a board.
- **They ask what no list shows.** Noor's list entry says three flights at most. Her landlord knows she would take four.
- **They stay small.** Agents read, ask and explain. Whether a ring closes is decided by tested code. So a 4B open model on
  a home PC is enough for the whole story, [measured](docs/MODELS.md).

## For landlords, councils and tenants' groups: the swap desk kit

A swap desk is a small website with your list, your rules and one agent that any other site can ask. All four desks in the
demo come out of this kit.

**In the browser:** [Make a desk](https://gyulbbe.github.io/open-agentic-web-challenge/make-a-desk.html). Open a CSV file, press a button, get a ZIP file with
a complete site. Nothing is uploaded.

**On the command line:**

```
npx github:gyulbbe/open-agentic-web-challenge init my-desk
npx github:gyulbbe/open-agentic-web-challenge build my-desk
```

The format behind it is small and open: [the swap card](docs/SWAP_CARD.md).

## Swap Day

What if a whole town moved on one day? Rings compete for the same homes, so the question is which rings to pick.
[Swap Day](https://gyulbbe.github.io/open-agentic-web-challenge/swap-day.html) evolves a plan while you watch. On 3 May, two-way swaps inside each landlord's own list would move 6 of
152 households. Swaps across all lists would move 22. Rings move 74, and an exact solver confirms that no plan can do
better.

## Run it yourself

You need Node 22 or newer.

```
npm install --ignore-scripts
npm run dev        # five sites on ports 4100 to 4104
npm test
```

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the five sites and runs the agentify-website skill's own check on each |
| `npm run build:github` | The same for GitHub Pages |
| `npm run report` | Plays Maya's story in Chrome and checks what the agents did. With `--model` it is [a report card for any model](docs/MODELS.md) |
| `npm run town` | Makes the town again, counts its rings, and proves the best Swap Day plans (needs Python with scipy) |

## Read more

- [How it is built](docs/ARCHITECTURE.md): the agents, what each may do, what leaves the page, and what happens when a
  note gives orders
- [How small can the model be?](docs/MODELS.md) What a 4B open model on a home PC does here, what helped it, and what it
  still gets wrong
- [The swap card](docs/SWAP_CARD.md): the format, and what a signature does and does not show
- [The evidence](docs/evidence/evidence_facts.md): every number about real housing, with its source, and claims we checked and do not make

## Limits, plainly

- Rings are not our idea. Some swap services look for them among their own members. New here is that it works across
  separate sites, in the tenant's own browser, with nobody in the middle.
- A ring falls apart if one household or one landlord says no. That is why mending matters.
- Rings do not build homes. If a town has too few big homes, some families stay stuck.
- A signature shows that a browser agreed, not who held it. The landlord still checks its own tenant.
- The rights panel quotes the law. It is not legal advice.

## Licence

[Apache License 2.0](LICENSE). The runtime in `vendor/agentic-web` is by Cognizant AI Lab, under the same licence. The fonts are Hammersmith One,
Atkinson Hyperlegible and Patrick Hand, under the SIL Open Font License.
