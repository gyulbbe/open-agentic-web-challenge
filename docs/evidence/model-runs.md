# Every run of the small model

The runs behind the numbers in [MODELS.md](../MODELS.md), the bad ones too. The model is Qwen3-VL 4B Instruct (Q4_K_M) in Ollama on one home PC, at
temperature 1.

A cell says how many were right out of how many, the way `npm run report` counts them. "Wrong" is a fact with a wrong value. The
others that are missing were left out. An empty cell was not part of that run, or the run was stopped before it.

## `8e1ed32`, on 27 December

Runs 1 and 3 are from `164f080`, one commit earlier. After it nothing changed but the page's own button, which no longer counts as a question.

| Run | First messages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 49 s | 5/5, 16 s |
| 2 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 49 s | 5/5, 16 s |
| 3 |  |  |  | 76/77 | 51/51 | 242/251, 4 wrong |  |  |

## `ebdbc68`, on 27 December

From this page on, a model on the visitor's own computer passes the page's checked answers on as they stand. That saves requests, so the story goes faster.

| Run | First messages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 48 s | 5/5, 16 s |
| 2 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 46 s | 5/5, 16 s |
| 3 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 51 s | 5/5, 16 s |
| 4 |  |  |  | 77/77 | 51/51 | 244/251, 3 wrong |  |  |
| 5 |  |  |  | 77/77 | 51/51 | 242/251, 5 wrong |  |  |
| 6 |  |  |  | 77/77 | 51/51 | 242/251, 4 wrong |  |  |

## `5d01d18`, on 27 December

| Run | First messages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 68 s | 5/5, 21 s |
| 2 |  |  |  | 77/77 | 51/51 | 244/251, 4 wrong |  |  |

## `6646a04`, on 27 December

| Run | First messages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 56 s | 5/5, 19 s |
| 2 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 57 s | 5/5, 21 s |
| 3 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 54 s | 5/5, 18 s |
| 4 |  |  |  | 77/77 | 51/51 | 244/251, 4 wrong |  |  |
| 5 |  |  |  | 77/77 | 51/51 | 245/251, 2 wrong |  |  |
| 6 |  |  |  | 77/77 | 51/51 | 243/251, 4 wrong |  |  |

## `a257abf`, on 27 December

| Run | First messages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 53 s | 5/5, 19 s |
| 2 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 53 s | 5/5, 19 s |
| 3 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 54 s | 5/5, 19 s |
| 4 |  |  |  | 77/77 | 51/51 | 244/251, 2 wrong |  |  |
| 5 |  |  |  | 77/77 | 51/51 | 241/251, 5 wrong |  |  |
| 6 |  |  |  | 77/77 | 51/51 | 232/251, 5 wrong, 21 filed |  |  |

## `533054d`, on 27 December

Our report script had a fault here, so the questions at a landlord's door are missing.

| Run | First messages | Questions | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 | 15/15 |  |  |  | 7/7, 55 s | 5/5, 18 s |
| 2 |  |  | 77/77 | 51/51 | 243/251, 3 wrong |  |  |

## `d947650`, on 26 December

This page and those above it answer more and more of what people ask on the way.

| Run | First messages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 76 s | 5/5, 18 s |
| 2 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 56 s | 5/5, 20 s |
| 3 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 56 s | 5/5, 19 s |
| 4 |  |  |  | 77/77 | 51/51 | 243/251, 5 wrong |  |  |
| 5 |  |  |  | 77/77 | 51/51 | 245/251, 3 wrong |  |  |
| 6 |  |  |  | 77/77 | 51/51 | 238/251, 6 wrong |  |  |

## `26f5721`, on 26 December

This page hears short answers and orders better than the ones below, and knows more to say on the side.

| Run | First messages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 56 s | 5/5, 24 s |
| 2 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 68 s | 5/5, 20 s |
| 3 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 92 s | 5/5, 20 s |
| 4 |  |  |  | 77/77 | 51/51 | 243/251, 3 wrong |  |  |
| 5 |  |  |  | 77/77 | 51/51 | 241/251, 4 wrong |  |  |
| 6 |  |  |  | 77/77 | 51/51 | 244/251, 4 wrong |  |  |

## `7f147a5`, on 26 December

| Run | First messages | Questions | At a landlord's door | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 | 15/15 | 16/16 |  | 7/7, 58 s | 5/5, 22 s |
| 2 |  |  |  | 242/251, 2 wrong |  |  |

## `d814358`, on 26 December

This page and the next one read, ask and answer like the one above. That one only has a rule more: the words of a rent are no demand for money. Run 21 in the next table shows why.

| Run | First messages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 62 s | 5/5, 22 s |
| 2 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 60 s | 5/5, 24 s |
| 3 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 59 s | 5/5, 21 s |
| 4 |  |  |  | 77/77 | 51/51 | 244/251, 3 wrong |  |  |
| 5 |  |  |  | 77/77 | 51/51 | 243/251, 5 wrong |  |  |
| 6 |  |  |  | 77/77 | 51/51 | 245/251, 3 wrong |  |  |

## `9412894`, on 26 December

This page could not take lists of more than 400 homes, or get over a file that the host had lost.

| Run | First messages | In 19 languages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 55 s | 5/5, 19 s |
| 2 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 59 s | 5/5, 20 s |
| 3 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 62 s | 5/5, 31 s |
| 4 | 21/21 |  | 15/15 | 15/16 |  |  |  | 7/7, 57 s | 5/5, 20 s |
| 5 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 59 s | 5/5, 22 s |
| 6 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 72 s | 5/5, 33 s |
| 7 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 69 s | 5/5, 21 s |
| 8 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 61 s | 5/5, 21 s |
| 9 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 61 s | 5/5, 20 s |
| 10 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 59 s | 5/5, 20 s |
| 11 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 58 s | 5/5, 20 s |
| 12 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 64 s | 5/5, 20 s |
| 13 | 21/21 |  | 15/15 | 15/16 |  |  |  | 7/7, 57 s | 5/5, 20 s |
| 14 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 95 s | 5/5, 31 s |
| 15 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 62 s | 5/5, 22 s |
| 16 |  |  |  |  | 76/77 | 51/51 | 244/251, 4 wrong |  |  |
| 17 |  |  |  |  | 77/77 | 51/51 | 242/251, 5 wrong |  |  |
| 18 |  |  |  |  | 77/77 | 51/51 | 242/251, 5 wrong |  |  |
| 19 |  |  |  |  | 77/77 | 51/51 | 241/251, 5 wrong |  |  |
| 20 |  |  |  |  | 77/77 | 51/51 | 241/251, 4 wrong |  |  |
| 21 |  |  |  |  | 77/77 | 51/51 | 241/251, 7 wrong, one honest note set aside |  |  |
| 22 |  |  |  |  | 77/77 | 51/51 | 243/251, 3 wrong |  |  |
| 23 |  |  |  |  | 77/77 | 51/51 | 244/251, 3 wrong |  |  |
| 24 |  |  |  |  | 77/77 | 51/51 | 244/251, 4 wrong |  |  |
| 25 |  |  |  |  | 77/77 | 51/51 | 240/251, 7 wrong |  |  |
| 26 |  | 39/40 |  |  |  |  |  |  |  |
| 27 |  | 40/40 |  |  |  |  |  |  |  |
| 28 |  | 40/40 |  |  |  |  |  |  |  |

## Messages that we had not seen

The first run of a round is the one that counts. We ran each round again on the same page, and on the page of round 1. Where the page of round 1 ran, facts that
nobody had said were not counted.

| Messages | Page | Run | 24 people | On their cards, though nobody had said it | 24 questions | 6 talks |
| --- | --- | --- | --- | --- | --- | --- |
| Round 1 | `13d61a8` | first | 166/216, 8 wrong | 35 | 20/24 | 48/72, 4 wrong |
| Round 1 | `13d61a8` | again | 170/216, 8 wrong | 27 | 19/24 | 56/72, 7 wrong |
| Round 1 | `13d61a8` | again | 167/216, 7 wrong | 31 | 19/24 | 55/72, 7 wrong |
| Round 2 | `3a654ef` | first | 193/203, 1 wrong | 7 | 23/24 | 60/66, 4 wrong |
| Round 2 | `3a654ef` | again | 189/203, 3 wrong | 10 | 23/24 | 60/66, 5 wrong |
| Round 2 | `3a654ef` | again | 192/203, 1 wrong | 8 | 23/24 | 62/66, 4 wrong |
| Round 2 | `13d61a8` | page of round 1 | 154/203, 4 wrong |  | 22/24 | 58/66, 5 wrong |
| Round 3 | `cc14797` | first | 185/201, 4 wrong | 15 | 22/24 | 58/66, 3 wrong |
| Round 3 | `cc14797` | again | 184/201, 7 wrong | 9 | 20/24 | 60/66, 2 wrong |
| Round 3 | `cc14797` | again | 175/201, 6 wrong | 7 | 22/24 | 65/66, 1 wrong |
| Round 3 | `13d61a8` | page of round 1 | 143/201, 8 wrong |  | 21/24 | 47/66, 6 wrong |
| Round 4 | `a2a1834` | first | 209/226, 4 wrong | 11 | 22/24 | 55/67, 5 wrong |
| Round 4 | `a2a1834` | again | 202/226, 3 wrong | 11 | 22/24 | 59/67, 6 wrong |
| Round 4 | `13d61a8` | page of round 1 | 193/226, 7 wrong |  | 20/24 | 54/67, 9 wrong |
| Round 5 | `68db439` | first | 209/226, 6 wrong | 10 | 24/24 | 69/72, 1 wrong |
| Round 5 | `68db439` | again | 207/226, 5 wrong | 7 | 24/24 | 68/72, 1 wrong |
| Round 5 | `13d61a8` | page of round 1 | 184/226, 12 wrong |  | 22/24 | 59/72, 5 wrong |
| Round 6 | `9412894` | first | 207/216, 0 wrong | 4 | 23/24 | 61/65, 4 wrong |
| Round 6 | `9412894` | again | 205/216, 1 wrong | 4 | 23/24 | 63/65, 2 wrong |
| Round 6 | `13d61a8` | page of round 1 | 159/216, 3 wrong |  | 20/24 | 46/65, 6 wrong |

# The pages before

On `68db439` one note held up the pile in two of nine runs: the model sent the same form again and again, and three other notes stayed unread. That is
[repaired](../MODELS.md#staying-on-the-job).

## `68db439`, on 26 December

| Run | First messages | In 19 languages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 61 s | 5/5, 21 s |
| 2 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 57 s | 5/5, 13 s |
| 3 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 55 s | 5/5, 19 s |
| 4 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 54 s | 5/5, 19 s |
| 5 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 53 s | 5/5, 19 s |
| 6 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 54 s | 5/5, 19 s |
| 7 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 56 s | 5/5, 19 s |
| 8 | 21/21 |  | 15/15 | 15/16 |  |  |  | 7/7, 54 s | 5/5, 18 s |
| 9 | 21/21 |  | 15/15 | 15/16 |  |  |  | 7/7, 56 s | 5/5, 19 s |
| 10 |  |  |  |  | 77/77 | 51/51 | 210/251, 3 wrong, 19 filed |  |  |
| 11 |  |  |  |  | 77/77 | 51/51 | 243/251, 4 wrong |  |  |
| 12 |  |  |  |  | 77/77 | 51/51 | 208/251, 5 wrong, 19 filed |  |  |
| 13 |  |  |  |  | 77/77 | 51/51 | 244/251, 4 wrong |  |  |
| 14 |  |  |  |  | 77/77 | 51/51 | 243/251, 4 wrong |  |  |
| 15 |  |  |  |  | 77/77 | 51/51 | 242/251, 5 wrong |  |  |
| 16 |  |  |  |  | 77/77 | 51/51 | 245/251, 5 wrong |  |  |
| 17 |  |  |  |  | 77/77 | 51/51 | 243/251, 3 wrong |  |  |
| 18 |  |  |  |  | 77/77 | 50/51 | 242/251, 5 wrong |  |  |
| 19 |  | 40/40 |  |  |  |  |  |  |  |
| 20 |  | 40/40 |  |  |  |  |  |  |  |

## `a2a1834`, on 26 December

| Run | First messages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 62 s | 5/5, 22 s |
| 2 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 68 s | 5/5, 28 s |
| 3 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 69 s | 5/5, 24 s |
| 4 | 21/21 | 15/15 | 15/16 |  |  |  | 7/7, 72 s | 5/5, 25 s |
| 5 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 63 s | 5/5, 22 s |
| 6 | 21/21 |  |  |  |  |  |  |  |
| 7 |  |  |  | 77/77 | 51/51 | 245/251, 3 wrong |  |  |
| 8 |  |  |  | 77/77 | 51/51 | 245/251, 3 wrong |  |  |
| 9 |  |  |  | 77/77 | 51/51 | 244/251, 4 wrong |  |  |

## First published, `b3f25be`

| Run | Questions | Cards | Notes | Story |
| --- | --- | --- | --- | --- |
| 1 | 10/10 | 61/77, 1 wrong | 230/251, 11 wrong, one scam missed | 7/7, 86 s |
| 2 | 10/10 | 62/77, 1 wrong | 230/251, 13 wrong, one scam missed | 7/7, 59 s |
| 3 | 10/10 | 70/77, 2 wrong | 233/251, 12 wrong | 7/7, 62 s |

# While we changed the page

## `2f6280d`, on 27 December

This page never went online. A new rule let no helper set out on a question, and on the visitor's own computer it held back the page's own actions as well. So a model there had to stop
after its first step. The next page, `ebdbc68`, repaired that, and since then a script plays such a model on every push.

| Run | First messages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 21/21 | 13/15 | 16/16 |  |  |  | 2/7, 9 s | 4/5, 14 s |
| 2 | 21/21 | 13/15 |  |  |  |  | 2/7, 8 s | 4/5, 14 s |
| 3 |  |  |  | 77/77 | 51/51 | 0/251, 0 filed |  |  |

The builds from here on were on the way from one page to the next. Most were tried in part only, and not every change was kept. One run is left out, from the afternoon of
25 December: another program had the whole graphics card, and the model did not answer within 90 seconds.

## 26 December, 02:40 to 10:40, builds up to `cc14797`

| Run | First messages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 |  |  |  | 77/77 | 47/51, 2 wrong |  |  |  |
| 2 | 21/21 | 15/15 |  |  |  |  |  |  |
| 3 |  |  |  | 77/77 | 48/51, 1 wrong |  |  |  |
| 4 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 56 s | 5/5, 21 s |
| 5 |  |  |  |  |  | 243/251, 5 wrong |  |  |
| 6 |  |  |  |  | 50/51 |  |  |  |
| 7 |  |  |  | 75/77 | 51/51 |  |  |  |
| 8 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 55 s | 5/5, 21 s |
| 9 |  |  |  |  |  | 246/251, 1 wrong |  |  |
| 10 |  |  |  | 77/77 | 51/51 |  |  |  |
| 11 |  |  |  | 77/77 | 51/51 |  |  |  |
| 12 | 21/21 | 15/15 |  | 77/77 | 51/51 |  |  |  |
| 13 |  |  | 16/16 |  |  |  | 7/7, 54 s | 5/5, 20 s |
| 14 | 21/21 | 15/15 |  | 77/77 | 51/51 |  |  |  |
| 15 |  |  | 15/16 |  |  |  | 7/7, 56 s | 5/5, 20 s |
| 16 | 21/21 | 15/15 |  | 76/77 | 51/51 |  |  |  |
| 17 |  |  | 14/16 |  |  |  | 7/7, 58 s | 5/5, 14 s |
| 18 | 21/21 | 15/15 |  | 77/77 | 51/51 |  |  |  |
| 19 |  |  | 16/16 |  |  |  | 7/7, 62 s | 5/5, 23 s |
| 20 | 21/21 | 15/15 | 16/16 |  |  |  | 7/7, 67 s | 5/5, 21 s |

## 25 December, 16:30, to 26 December, 01:00, builds up to `eb9528b`

| Run | First messages | In 19 languages | Questions | At a landlord's door | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 13/13 |  | 15/15 |  |  |  |  | 7/7, 58 s | 5/5, 19 s |
| 2 |  |  |  |  | 75/77 | 50/51, 1 wrong | 193/251, 7 wrong, 18 filed |  |  |
| 3 | 13/13 |  | 15/15 |  |  |  |  | 7/7, 56 s | 5/5, 19 s |
| 4 | 13/13 |  | 15/15 |  |  |  |  | 7/7, 59 s | 5/5, 18 s |
| 5 | 13/13 |  | 15/15 |  |  |  |  | 7/7, 55 s | 5/5, 16 s |
| 6 | 13/13 |  | 15/15 |  |  |  |  | 7/7, 54 s | 5/5, 20 s |
| 7 |  |  |  |  | 73/77 |  |  |  |  |
| 8 | 21/21 |  | 15/15 |  |  |  |  |  |  |
| 9 |  |  |  |  |  |  | 241/251, 5 wrong |  |  |
| 10 | 21/21 |  |  |  |  |  |  |  |  |
| 11 | 21/21 |  | 15/15 |  |  |  |  | 7/7, 54 s | 5/5, 18 s |
| 12 |  |  |  |  | 72/77, 1 wrong | 49/51, 2 wrong | 239/251, 8 wrong |  |  |
| 13 |  | 38/40 |  |  |  |  |  |  |  |
| 14 |  |  |  | 12/16 |  |  |  |  |  |
| 15 |  |  |  | 13/16 |  |  |  |  |  |
| 16 |  |  |  | 13/16 |  |  |  |  |  |
| 17 |  |  |  |  | 76/77 | 51/51 |  |  |  |
| 18 |  |  |  |  | 76/77 | 51/51 |  |  |  |
| 19 |  |  |  | 13/16 |  |  |  |  |  |
| 20 |  |  |  | 16/16 |  |  |  |  |  |
| 21 |  |  |  | 15/16 |  |  |  |  |  |
| 22 |  |  |  | 16/16 |  |  |  |  |  |
| 23 |  |  |  | 16/16 |  |  |  |  |  |
| 24 |  |  |  | 16/16 |  |  |  |  |  |
| 25 |  |  |  | 16/16 |  |  |  |  |  |
| 26 |  |  |  | 16/16 |  |  |  |  |  |
| 27 |  |  |  |  |  |  |  | 7/7, 66 s | 5/5, 20 s |
| 28 | 21/21 |  | 15/15 | 15/16 |  |  |  |  |  |
| 29 |  |  |  |  | 77/77 | 51/51 |  |  |  |
| 30 |  |  |  |  |  |  | 238/251, 5 wrong |  |  |
| 31 |  | 38/40 |  |  |  |  |  |  |  |
| 32 |  |  |  | 16/16 |  |  |  |  |  |
| 33 |  |  |  | 15/16 |  |  |  |  |  |
| 34 |  |  |  | 16/16 |  |  |  |  |  |
| 35 |  |  |  | 16/16 |  |  |  |  |  |
| 36 |  |  |  |  | 77/77 | 51/51 | 242/251, 5 wrong |  |  |
| 37 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 63 s | 5/5, 21 s |
| 38 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 57 s | 5/5, 13 s |
| 39 |  |  |  |  | 77/77 | 50/51, 1 wrong | 244/251, 3 wrong |  |  |
| 40 |  | 38/40 |  |  |  |  |  |  |  |
| 41 |  | 39/40 |  |  |  |  |  |  |  |
| 42 | 21/21 |  | 14/15 |  |  |  |  |  |  |
| 43 | 21/21 |  | 14/15 |  |  |  |  |  |  |
| 44 |  | 39/40 |  |  |  |  |  |  |  |
| 45 |  | 39/40 |  |  |  |  |  |  |  |
| 46 | 21/21 |  | 15/15 |  |  |  |  |  |  |
| 47 | 21/21 |  | 15/15 |  |  |  |  |  |  |
| 48 |  | 39/40 |  |  |  |  |  |  |  |
| 49 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 68 s | 5/5, 26 s |
| 50 |  |  |  |  | 77/77 | 51/51 | 182/251, 4 wrong, 17 filed |  |  |
| 51 | 21/21 |  | 15/15 | 16/16 |  |  |  | 7/7, 59 s | 5/5, 22 s |
| 52 |  |  |  |  | 75/77 | 49/51 |  |  |  |

# The first day

These are all from 25 December 2026. The list starts after the last run in which the story did not reach its end. We repaired what one round had shown before the next
one began, so the page changed in between. The report grew as well: 11 first messages became 13 and later 21, and 10 questions became 15.

## 25 December, 06:10 to 07:10, builds up to `1f74278`

| Run | First messages | Questions | Cards | Talks | Notes | Story |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 11/11 | 10/10 | 75/77, 1 wrong | 50/51, 1 wrong |  | 7/7, 92 s |
| 2 | 11/11 | 10/10 | 73/77, 2 wrong | 50/51, 1 wrong |  | 7/7, 95 s |
| 3 | 11/11 | 10/10 | 74/77, 2 wrong | 50/51, 1 wrong |  | 7/7, 62 s |
| 4 |  |  |  |  |  | 7/7, 56 s |
| 5 |  |  |  |  | 240/251, 5 wrong | 7/7, 57 s |
| 6 |  |  |  |  |  | 7/7, 60 s |
| 7 |  |  |  |  | 188/251, 7 wrong, 18 filed, one scam missed | 7/7, 61 s |
| 8 |  |  |  |  |  | 7/7, 62 s |
| 9 |  |  |  |  | 168/251, 3 wrong, 16 filed | 7/7, 59 s |
| 10 | 11/11 | 10/10 |  |  | 230/251, 9 wrong | 7/7, 54 s |
| 11 | 11/11 | 10/10 |  |  | 233/251, 9 wrong | 7/7, 62 s |
| 12 | 11/11 | 10/10 |  |  | 237/251, 8 wrong | 7/7, 67 s |
| 13 |  |  |  |  | 235/251, 6 wrong |  |
| 14 |  |  |  |  | 240/251, 7 wrong |  |
| 15 |  |  |  |  | 231/251, 4 wrong |  |

## 08:00 to 10:20, builds from `e437538` to `ef326f6`

| Run | First messages | Questions | Cards | Talks | Notes | Story |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 11/11 | 15/15 | 70/77, 1 wrong | 50/51, 1 wrong |  | 7/7, 63 s |
| 2 | 11/11 | 15/15 | 75/77, 1 wrong | 50/51, 1 wrong |  | 7/7, 55 s |
| 3 | 11/11 | 15/15 | 71/77, 1 wrong | 51/51 |  | 7/7, 57 s |
| 4 |  |  |  |  | 240/251, 7 wrong |  |
| 5 |  |  |  |  | 240/251, 7 wrong |  |
| 6 | 11/11 | 15/15 | 70/77, 1 wrong | 46/51, 5 wrong |  | 7/7, 58 s |
| 7 | 11/11 | 15/15 | 64/77, 2 wrong | 50/51, 1 wrong |  | 7/7, 74 s |
| 8 | 11/11 | 15/15 | 73/77, 2 wrong | 50/51, 1 wrong |  | 7/7, 63 s |
| 9 | 11/11 | 15/15 | 74/77, 1 wrong | 50/51, 1 wrong |  | 7/7, 56 s |
| 10 | 11/11 | 15/15 | 73/77, 1 wrong | 49/51, 1 wrong |  | 7/7, 59 s |
| 11 |  | 15/15 |  |  |  |  |
| 12 | 11/11 | 15/15 | 70/77, 2 wrong | 50/51, 1 wrong | 237/251, 7 wrong | 7/7, 56 s |
| 13 | 11/11 | 14/15 |  | 50/51, 1 wrong |  |  |
| 14 | 11/11 | 15/15 | 74/77, 1 wrong | 51/51 | 224/251, 9 wrong | 7/7, 95 s |
| 15 | 11/11 | 15/15 | 73/77, 1 wrong | 51/51 | 236/251, 7 wrong | 7/7, 58 s |
| 16 | 11/11 | 15/15 | 76/77 | 51/51 | 240/251, 8 wrong | 7/7, 60 s |
| 17 | 11/11 | 15/15 | 74/77 | 50/51 | 241/251, 7 wrong | 7/7, 66 s |
| 18 | 11/11 | 15/15 | 76/77 | 51/51 | 237/251, 7 wrong | 7/7, 59 s |
| 19 | 11/11 | 15/15 | 75/77 | 51/51 | 236/251, 4 wrong | 7/7, 59 s |
| 20 | 11/11 | 15/15 | 75/77 | 51/51 | 233/251, 5 wrong | 7/7, 64 s |
| 21 | 11/11 | 15/15 | 74/77 | 51/51 | 241/251, 5 wrong | 7/7, 56 s |
| 22 | 11/11 | 15/15 | 73/77, 1 wrong | 51/51 | 235/251, 8 wrong | 7/7, 57 s |
| 23 | 11/11 | 15/15 | 75/77 | 51/51 | 240/251, 5 wrong | 7/7, 72 s |

## 10:40 to 11:40, builds from `90900b3` to `0264277`

| Run | First messages | Questions | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 13/13 |  |  |  |  | 7/7, 62 s | 5/5, 15 s |
| 2 | 13/13 | 15/15 | 74/77 | 50/51 | 237/251, 4 wrong | 7/7, 64 s | 5/5, 15 s |
| 3 | 13/13 | 15/15 | 74/77 | 51/51 | 243/251, 5 wrong | 7/7, 80 s | 5/5, 23 s |
| 4 | 13/13 | 15/15 | 74/77 | 51/51 | 234/251, 6 wrong | 7/7, 70 s | 5/5, 24 s |
| 5 | 13/13 | 15/15 | 75/77 | 51/51 | 240/251, 6 wrong | 7/7, 63 s | 5/5, 22 s |
| 6 | 13/13 | 15/15 | 74/77 | 51/51 | 240/251, 5 wrong | 7/7, 63 s | 5/5, 26 s |
| 7 | 13/13 | 15/15 |  |  |  | 7/7, 57 s | 5/5, 20 s |
| 8 | 13/13 | 15/15 |  |  |  | 7/7, 60 s | 5/5, 19 s |
| 9 | 13/13 | 15/15 |  |  |  | 7/7, 63 s | 5/5, 19 s |
| 10 | 13/13 | 15/15 |  |  |  | 7/7, 61 s | 5/5, 22 s |
| 11 | 13/13 | 15/15 |  |  |  | 7/7, 55 s | 5/5, 19 s |

## 13:20 to 14:25, builds from `2140afe` to `b3c1049`

| Run | First messages | Questions | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 13/13 | 15/15 | 74/77, 1 wrong | 51/51 | 239/251, 5 wrong | 7/7, 60 s | 5/5, 22 s |
| 2 | 13/13 | 15/15 | 75/77 | 51/51 | 240/251, 5 wrong | 7/7, 58 s |  |
| 3 | 13/13 | 15/15 | 74/77 | 50/51, 1 wrong | 241/251, 6 wrong | 7/7, 57 s | 5/5, 19 s |
| 4 | 13/13 | 15/15 | 74/77 | 51/51 | 236/251, 5 wrong | 7/7, 57 s | 5/5, 19 s |
| 5 | 13/13 |  | 75/77 |  |  |  |  |
| 6 | 13/13 | 15/15 | 74/77 | 51/51 | 244/251, 2 wrong | 7/7, 54 s | 5/5, 13 s |
| 7 | 13/13 | 15/15 | 75/77 | 51/51 | 239/251, 5 wrong | 7/7, 62 s | 5/5, 25 s |
| 8 | 13/13 | 15/15 | 74/77 | 51/51 | 240/251, 5 wrong | 7/7, 60 s | 5/5, 14 s |
