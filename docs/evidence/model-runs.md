# Every run of the small model

The runs behind the numbers in [MODELS.md](../MODELS.md), in their order, the bad ones too. The model is Qwen3-VL 4B Instruct
(Q4_K_M) in Ollama on one home PC, at temperature 1. All runs are from 25 December 2026. The list starts after the last run in
which the story did not reach its end. One run is left out: another program had the whole graphics card, and the model did not
answer within 90 seconds.

We repaired what one round had shown before the next one began, so the page changed in between. The report grew as well: 11 first
messages became 13, and 10 questions became 15.

A cell says how many were right out of how many, the way `npm run report` counts them. "Wrong" is a fact with a wrong value. The
others that are missing were left out. An empty cell was not part of that run, or the run was stopped before it.

## 06:10 to 07:10, builds up to `1f74278`

| Run | First messages | Questions | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 11/11 | 10/10 | 75/77, 1 wrong | 50/51, 1 wrong |  | 7/7, 92 s |  |
| 2 | 11/11 | 10/10 | 73/77, 2 wrong | 50/51, 1 wrong |  | 7/7, 95 s |  |
| 3 | 11/11 | 10/10 | 74/77, 2 wrong | 50/51, 1 wrong |  | 7/7, 62 s |  |
| 4 |  |  |  |  |  | 7/7, 56 s |  |
| 5 |  |  |  |  | 240/251, 5 wrong | 7/7, 57 s |  |
| 6 |  |  |  |  |  | 7/7, 60 s |  |
| 7 |  |  |  |  | 188/251, 7 wrong, 18 filed, one scam missed | 7/7, 61 s |  |
| 8 |  |  |  |  |  | 7/7, 62 s |  |
| 9 |  |  |  |  | 168/251, 3 wrong, 16 filed | 7/7, 59 s |  |
| 10 | 11/11 | 10/10 |  |  | 230/251, 9 wrong | 7/7, 54 s |  |
| 11 | 11/11 | 10/10 |  |  | 233/251, 9 wrong | 7/7, 62 s |  |
| 12 | 11/11 | 10/10 |  |  | 237/251, 8 wrong | 7/7, 67 s |  |
| 13 |  |  |  |  | 235/251, 6 wrong |  |  |
| 14 |  |  |  |  | 240/251, 7 wrong |  |  |
| 15 |  |  |  |  | 231/251, 4 wrong |  |  |

## 08:00 to 10:20, builds from `e437538` to `ef326f6`

| Run | First messages | Questions | Cards | Talks | Notes | Story | Fifth landlord |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 11/11 | 15/15 | 70/77, 1 wrong | 50/51, 1 wrong |  | 7/7, 63 s |  |
| 2 | 11/11 | 15/15 | 75/77, 1 wrong | 50/51, 1 wrong |  | 7/7, 55 s |  |
| 3 | 11/11 | 15/15 | 71/77, 1 wrong | 51/51 |  | 7/7, 57 s |  |
| 4 |  |  |  |  | 240/251, 7 wrong |  |  |
| 5 |  |  |  |  | 240/251, 7 wrong |  |  |
| 6 | 11/11 | 15/15 | 70/77, 1 wrong | 46/51, 5 wrong |  | 7/7, 58 s |  |
| 7 | 11/11 | 15/15 | 64/77, 2 wrong | 50/51, 1 wrong |  | 7/7, 74 s |  |
| 8 | 11/11 | 15/15 | 73/77, 2 wrong | 50/51, 1 wrong |  | 7/7, 63 s |  |
| 9 | 11/11 | 15/15 | 74/77, 1 wrong | 50/51, 1 wrong |  | 7/7, 56 s |  |
| 10 | 11/11 | 15/15 | 73/77, 1 wrong | 49/51, 1 wrong |  | 7/7, 59 s |  |
| 11 |  | 15/15 |  |  |  |  |  |
| 12 | 11/11 | 15/15 | 70/77, 2 wrong | 50/51, 1 wrong | 237/251, 7 wrong | 7/7, 56 s |  |
| 13 | 11/11 | 14/15 |  | 50/51, 1 wrong |  |  |  |
| 14 | 11/11 | 15/15 | 74/77, 1 wrong | 51/51 | 224/251, 9 wrong | 7/7, 95 s |  |
| 15 | 11/11 | 15/15 | 73/77, 1 wrong | 51/51 | 236/251, 7 wrong | 7/7, 58 s |  |
| 16 | 11/11 | 15/15 | 76/77 | 51/51 | 240/251, 8 wrong | 7/7, 60 s |  |
| 17 | 11/11 | 15/15 | 74/77 | 50/51 | 241/251, 7 wrong | 7/7, 66 s |  |
| 18 | 11/11 | 15/15 | 76/77 | 51/51 | 237/251, 7 wrong | 7/7, 59 s |  |
| 19 | 11/11 | 15/15 | 75/77 | 51/51 | 236/251, 4 wrong | 7/7, 59 s |  |
| 20 | 11/11 | 15/15 | 75/77 | 51/51 | 233/251, 5 wrong | 7/7, 64 s |  |
| 21 | 11/11 | 15/15 | 74/77 | 51/51 | 241/251, 5 wrong | 7/7, 56 s |  |
| 22 | 11/11 | 15/15 | 73/77, 1 wrong | 51/51 | 235/251, 8 wrong | 7/7, 57 s |  |
| 23 | 11/11 | 15/15 | 75/77 | 51/51 | 240/251, 5 wrong | 7/7, 72 s |  |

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
