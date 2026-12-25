# A first trial with real homes

Nobody outside has used Round the Houses yet. This is how we would find out whether it helps, with two landlords, one tenants' group, and a clear
point at which to stop.

## 1. Count first, and publish nothing

Each landlord saves the homes of its tenants who want to swap as a CSV file, without names. One computer then says how many of them could find a ring in their own
list, and how many with the others:

```
npx github:gyulbbe/open-agentic-web-challenge count our-desk their-desk
```

No list goes online for this, and no AI model is asked. If the second number is hardly higher than the first, the trial ends here.

## 2. Ask every household

A desk shows homes by a number, with rooms, stairs, rent and wishes, and never a name. In a small street people may still guess. So a home goes on
the desk only after its household has seen the card and said yes, and it comes off when they say so. Whoever is hiding from somebody should not be
on a public list at all. They need their landlord to move them, and not a swap.

## 3. Put up the desks

Each landlord puts its folder on a web host of its own, and names one person who keeps the list right and takes in the rings. Notes from the
group's own board can be pasted into the page, under "The doors", if their writers agree. Reading them takes a model: a key from a provider, or a
small open one on the group's own PC.

## 4. Sit beside people

[Residents say themselves](evidence/evidence_facts.md) who has a hard time with such swaps: people with little practice with computers, or with little
English. So the group opens its room on a few afternoons, and a helper sits beside them. With a model the page reads what they say in their own
language, and every step has a button.

## 5. Take each ring through the usual door

A signed ring is not a move. Every landlord checks its own tenant, as it does for any swap. A council in England has 42 days to say no, and only for
the reasons that the law lists ([the records](evidence/swap_law.source.json)). No keys change hands before every landlord has agreed in writing.

## What we would count

| Number | What it tells |
| --- | --- |
| Households with a pair in their own list, with a ring there, and with a ring across all lists | whether joining the lists is worth it |
| Rings put to everyone, how many got a no, and how many of those were mended | whether rings hold |
| Rings handed in, agreed, and refused, with the reason | whether landlords can work with them |
| Households that moved, and what they say a year later | the only number that matters in the end |

## When we would stop at once

- A household is recognised from its card and did not want that.
- Somebody pays money, or hands over papers, because of a note that got through.
- Landlords refuse rings as such.

## What we do not know yet

How many real households write down what they would accept, and how many say yes when a ring is there. Our town is made up, and its answers are
written beforehand. That is why this trial comes before anything bigger.

If you work for a landlord or help in a tenants' group, [open an issue](https://github.com/gyulbbe/open-agentic-web-challenge/issues). One list and one afternoon are enough
for the first step.
