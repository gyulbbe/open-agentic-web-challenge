# The swap card, version 0.1

A small open format for one household that wants to swap its rented home. Anybody may use it. A
landlord, a tenants' group or a council can publish a file of these cards, and any site's agent can
read it.

The code that reads and checks cards is [`src/lib/swap-card.js`](../src/lib/swap-card.js). It has no
dependencies.

## Three promises

1. **No people on it.** A card has a home number, never a name, an address or a reason.
2. **Nothing assumed.** A fact that nobody stated is `null`. Software must treat `null` as "ask", never
   as "yes".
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
| `home.beds` | Bedrooms | 1 to 8 |
| `home.stairs` | Flights of stairs to the front door. 0 when there are none, or when a lift goes there | 0 to 30 |
| `home.lift` | You need a lift to get there | true, false |
| `home.area` | One of the desk's areas | slug, such as `harbour` |
| `home.rent` | Rent a month, in the desk's currency | whole number |
| `home.pets` | Pets are allowed | true, false |
| `home.outdoor` | Outside space | `none`, `balcony`, `garden` |
| `household.people` | How many people move | 1 to 12 |
| `household.rooms` | How many bedrooms they need, by the landlord's count | 1 to 8 |
| `wants.bedsMin`, `wants.bedsMax` | Fewest and most bedrooms | 1 to 8 |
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

Whoever reads a table trusts nothing in it. A value of the wrong kind counts as `null`, an unknown column is left out,
and so is a home whose number does not start with the desk's own prefix.

`rules` are the landlord's own limits: how many spare bedrooms a swap may leave (`spareRooms`), how many
people to a bedroom (`perRoom`), and whether homes without steps are kept for people who cannot manage
steps (`stepFreeForNeed`).

## From a spreadsheet

The desk kit reads a CSV file with one row for each household. `ref` is the home's number, `note` the household's own words, and the other columns are
named like those of the table above. An empty cell means "not stated". A cell that does not fit its column is reported, and nothing is guessed.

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

## When does a ring close?

Household A can move into B's home when every one of these holds: bedrooms, stairs and lift, area, rent,
pets, outside space, and the rules of B's landlord. A ring is a circle of such moves. The dates of all its
households must share at least 14 days. If any fact is `null`, the move is not certain and the ring is not
offered as one that closes.

## A signed ring

A yes covers one household's own move and nothing else:

```json
{ "v": 1, "leave": "HR-12", "get": "CQ-05", "from": "2027-02-01", "to": "2027-04-15", "answer": "yes", "at": "2027-01-05T18:30:00.000Z" }
```

The browser makes a key pair (ECDSA, P-256), signs this text with its keys in alphabetical order, and
publishes `{ "home", "at", "key", "sig" }`. The private key cannot be read out of the browser, not even by
the page. So:

- Change a date or a home, and that household's yes no longer holds.
- Mend another part of the ring, and it still does. Nobody is asked twice for the same thing.
- Anybody can check a ring without a server: every move forms one circle, every household signed its own
  move, and no two households used the same key.

What a signature does not show is who held the phone. A landlord still has to ask its own tenant, which is
why handing in a ring ends with the tenant's name and tenancy number in the landlord's own window.

A ring's code, such as `FNJV-K7XJ`, comes from a SHA-256 hash of its terms. It has no 0, O, 1, I or L, so
people can read it out to each other on the phone.
