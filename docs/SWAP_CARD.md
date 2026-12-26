# The swap card, version 0.1

A small open format for one household that wants to swap its rented home. Anybody may use it. A
landlord, a tenants' group or a council can publish a file of these cards, and any site's agent can
read it.

The code that reads and checks cards is [`src/lib/swap-card.js`](../src/lib/swap-card.js). It needs no
packages.

## Three promises

1. **No people on it.** A card has a home number, never a name or an address. It never asks for a reason.
2. **Nothing assumed.** What nobody stated is `null`, and `null` never counts as a yes. Where a move needs the fact, ask for
   it. Where it does not, show the household that it is open before it agrees.
3. **The words win.** When a card came from somebody's own note, the note stays on it. Every value that
   was read from the note must be backed by words that are really in it.

## One card

```json
{
  "id": "HR-12",
  "desk": "harbour_row",
  "home":      { "beds": 1, "stairs": 4, "lift": false, "area": "harbour", "rent": 428, "pets": true, "outdoor": "none" },
  "household": { "people": 3, "rooms": 2 },
  "wants":     { "bedsMin": 2, "bedsMax": 2, "stairsMax": 0, "liftOk": true, "areas": ["canalside", "harbour", "ropewalks"],
                 "rentMax": 560, "pets": true, "outdoor": false },
  "from": "2027-02-01",
  "to": "2027-04-30",
  "note": "",
  "ask": []
}
```

| Field | Meaning | Values |
| --- | --- | --- |
| `id` | The number the landlord gave this home for swapping. It is not an address. | text, such as `HR-12` |
| `desk` | The key of the swap desk that publishes the card | text |
| `home.beds` | Bedrooms, 0 for a studio. The living room does not count: a "2-Zimmer-Wohnung" in Berlin has one bedroom | 0 to 8 |
| `home.stairs` | Flights of stairs to the front door. 0 when there are none, or when a lift goes there | 0 to 30 |
| `home.lift` | You need a lift to get there | true, false |
| `home.area` | One of the desk's areas | slug, such as `harbour` |
| `home.rent` | Rent a month, in the desk's currency | whole number |
| `home.pets` | Pets are allowed | true, false |
| `home.outdoor` | Outside space | `none`, `balcony`, `garden` |
| `household.people` | How many people move | 1 to 12 |
| `household.rooms` | How many bedrooms they need, by the landlord's count | 1 to 8 |
| `wants.bedsMin`, `wants.bedsMax` | Fewest and most bedrooms. 0 means that a studio would do | 0 to 8 |
| `wants.stairsMax` | Most flights of stairs. 9 or more means that stairs do not matter | 0 to 30 |
| `wants.liftOk` | Happy to rely on a lift | true, false |
| `wants.areas` | Areas, best first. An empty list means anywhere | list of slugs |
| `wants.rentMax` | Highest rent a month | whole number |
| `wants.pets` | Pets must be allowed | true, false |
| `wants.outdoor` | Needs outside space | true, false |
| `from`, `to` | First and last day on which the household could move | `YYYY-MM-DD` |
| `note` | The household's own words, or empty | text up to 600 letters |
| `lang` | Language of the note, when it is known | BCP 47 tag |
| `ask` | What this household may be asked to bend on. The answer itself is not on the card | list of `stairs`, `area`, `rent`, `beds`, `outdoor`, `pets` |

Every value may be `null`. A card can be used for matching when it has bedrooms on both sides and the
household's size. Everything else can be asked for later.

A home whose number nobody gave is called `NEW-01`, so that it fits wherever a home number does. No desk may use the prefix
`NEW`, nor `AD`, which stands for adverts that a visitor pasted.

## A desk's list

A desk publishes `homes.json`, a list of cards. When another site's agent asks for it, the same list travels as a
table, beside the answer and past the language model:

```json
{ "v": "0.1", "desk": "harbour_row", "name": "Harbour Row Homes", "prefix": "HR", "updated": "2026-12-18",
  "areas": { "harbour": "Harbour" }, "rules": { "spareRooms": 1, "perRoom": 2 }, "replyDays": 42,
  "table": { "columns": ["id", "home_beds", "home_stairs"], "rows": [["HR-12", 1, 4]] } }
```

A column is named after the field it holds: `home_beds` is `home.beds`, `want_rent_max` is `wants.rentMax`. The full list is
`FIELDS` in the code. The table is there because one message may hold 64 KB: the 154 cards of the demo town need
30 KB as a table and 64 KB as cards.

From some 400 homes on, a table is too long as well. Then the message has `"file": "homes.json"` in the place of `table`, and whoever asked reads
that public file, in the desk's own folder and nowhere else. Our page takes the first 2,000 homes of a list. A landlord with more makes one
desk for each area.

Whoever reads a list trusts nothing in it. A value of the wrong kind counts as `null`, an unknown column is left out,
and so is a home whose number does not start with the desk's own prefix.

`rules` are the landlord's own limits: how many spare bedrooms a swap may leave (`spareRooms`), how many
people to a bedroom (`perRoom`), and whether homes without steps are kept for people who cannot manage
steps (`stepFreeForNeed`). For these rules the one room of a studio counts as a bedroom.

## From a spreadsheet

The desk kit reads a CSV file with one row for each household. `ref` is the home's number, `note` the household's own words, and the other columns are
named like those of the table above. An empty cell means "not stated". A cell that does not fit its column is reported, and nothing is guessed.

A sheet that a landlord has already will do as well. The kit knows the usual names for each column, such as `Property Ref`, `Bedrooms`,
`Floor`, `Weekly rent` or `Areas wanted`. The [Make a desk](https://gyulbbe.github.io/open-agentic-web-challenge/make-a-desk.html) page
lists them all, and they stand in [`src/lib/csv.js`](../src/lib/csv.js). The cells may stand there as people write them:

| Cell | What the kit makes of it |
| --- | --- |
| `£98 pw`, or any amount under `Weekly rent` | A rent by the month. When one rent column says "week" and another does not say, the amounts decide, and the kit tells you |
| `2-3`, `2 or 3`, `2+` or `at least 2` bedrooms needed | The fewest and the most. `Min bedrooms` without a column for the most means "or more" |
| `2 adults 1 child` | Three people |
| `Ground`, `2nd floor` | Flights of stairs |
| `1/2/2027`, `1 February 2027` | A date, always with the day first |

Every other column stays out of the desk, and the kit says which ones do. `Comments` stays out on purpose, because nobody writes those
for the public. A row whose `ref` is an address, or a number of more than five digits, stays out too. And when somebody's own words
hold a phone number, an email or a street address, the kit names the row and leaves the words out. It cannot tell a name from
any other word, so read the notes before you publish them.

Many people would take a little more than they write down, if somebody asks. That is what these columns are for:

| Column | What the household would also take |
| --- | --- |
| `would_stairs_max` | This many flights of stairs |
| `would_rent_max` | This rent a month |
| `would_beds_max` | This many bedrooms |
| `would_areas` | These areas as well |
| `would_say` | Its answer in its own words, or empty |

The kit puts the topics into the card's `ask` and the answers into a file of their own, `flex.json`, for the desk's agent. A desk
without a server serves that file like all others, so anybody can read it. Put nothing into the sheet that must stay private.

A landlord with a system of its own can keep the answers there. With `"answers": "https://…"` in `desk.json`, the kit publishes no
answers. When a card and a home do not fit, the desk's agent asks that address:

```json
{ "v": 1, "desk": "saint_brigids", "home": "SB-19", "topics": ["stairs"],
  "offered": { "beds": 1, "stairs": 4, "lift": false, "area": "harbour", "rent": 428, "pets": true, "outdoor": null } }
```

It answers `{ "answer": "yes", "says": "Four flights is fine, if the cat can come." }`. `answer` is `yes`, `no` or `no_answer`, and
`says` is one line that the asking household may read. The address has to let the desk's page in (CORS). Everybody may ask a desk, so
everybody may ask this address too: it should say no more than the household agreed to. If nothing usable comes back, the desk says that
it has no answer.

## When does a ring close?

Household A can move into B's home when every one of these holds: bedrooms, stairs and lift, area, rent,
pets, outside space, and the rules of B's landlord. A ring is a circle of such moves. The dates of all its
households must share at least 14 days.

What happens with a `null`:

- **A's wish is known and B's home does not say.** The move is not certain, so the ring is not offered as one that closes.
- **A never said how many bedrooms, which area, how many stairs or how much rent.** Not certain either.
- **A can climb no stairs, and never said whether a lift would do.** A home with a lift is not certain, because a lift can break down.
- **A never said anything about pets, outside space or dates.** That is no condition, as on any advert. But Round the Houses says so
  before it searches, and names a home that forbids pets before anybody agrees to it.

## A signed ring

A yes covers one household's own move and nothing else:

```json
{ "v": 1, "leave": "HR-12", "get": "CQ-05", "from": "2027-02-01", "to": "2027-04-15", "answer": "yes", "at": "2027-01-05T18:30:00.000Z" }
```

The browser makes a key pair (ECDSA, P-256), signs this text with its keys in alphabetical order, and
publishes `{ "home", "at", "key", "sig" }`. The private key cannot be read out of the browser, not even by
the page. So:

- Change a date or a home, and that household's yes no longer holds.
- Mend another part of the ring, and it still does, as long as the dates stay the same. Nobody is asked again for a move that has not
  changed.
- Anybody can check a ring without a server: every move forms one circle, every household's move is signed, and no key signed
  twice.

What a signature does not show is who held the phone. One person can make as many keys as they like. A landlord still has to ask its own tenant, which is
why handing in a ring ends with the tenant's name and tenancy number in the landlord's own window.

A ring's code, such as `FNJV-K7XJ`, comes from a SHA-256 hash of its terms. It has no 0, O, 1, I or L, so
people can read it out to each other on the phone.
