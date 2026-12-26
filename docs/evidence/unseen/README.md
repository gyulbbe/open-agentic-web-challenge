# Messages that this site had never seen

People tell about their home and what they need, ask questions, and go through a whole talk message by message: 524 tests in 49 languages, each
with its answer key. With them we found out how the page does with strangers ([the results](../../MODELS.md#messages-that-we-had-not-seen)).
Then there are 320 messages that visitors might type in the chat, with the answers of two versions of the page and what a blind judge thought of each.
You can try your own agents on all of them. They come under the same licence as the code.

| File | What is in it | First run on |
| --- | --- | --- |
| [`round-1.json`](round-1.json) | 24 people, 24 questions and 6 talks, half of them in English and the rest in 23 other languages | `13d61a8` |
| [`round-2.json`](round-2.json) | The same from another writer, with 25 other languages | `3a654ef` |
| [`round-3.json`](round-3.json) | From a third writer, with 16 other languages | `cc14797` |
| [`round-4.json`](round-4.json) | From a fourth writer, with 12 other languages, from Albanian to Welsh | `a2a1834` |
| [`round-5.json`](round-5.json) | From a fifth writer, with 12 other languages, from Afrikaans to Thai | `68db439` |
| [`round-6.json`](round-6.json) | From a sixth writer, with 12 languages that many tenants in England speak, from Polish to Tamil | `9412894` |
| [`round-2-english.json`](round-2-english.json), [`3`](round-3-english.json), [`4`](round-4-english.json), [`5`](round-5-english.json), [`6`](round-6-english.json) | 40 more people each, all in English | the same page as the round |
| [`recorded-4b.json`](recorded-4b.json) | What a small model filed on the first run of each round | |
| [`chat-1.json`](chat-1.json), [`2`](chat-2.json), [`3`](chat-3.json), [`4`](chat-4.json) | [80 chat messages each](#what-visitors-type-in-the-chat), with 320 judged answers | two pages each |

## How they were made

The writers were coding agents, and all the people are made up. Each writer knew the town, the card and the kinds of questions, but neither the code of this
site nor our own test messages. A second agent then got the messages without the key and wrote a key of its own. In 3,279 answers the two keys
differed once. We settled that one before the first run.

Nobody who works on the page read a message before its first run. After that we practised with those of rounds 1 to 5, so for this site they are no blind test any
more. Round 6 came last, and we have not practised with it.

## The format

```json
{
  "people": [{ "language": "English", "says": "…", "facts": { "home_beds": 3, "want_areas": "hill millrace" } }],
  "questions": [{ "language": "English", "asks": "…", "tool": "website_look_up_rights", "given": "money" }],
  "talks": [{ "language": "English", "first": "…", "answers": { "home_beds": "Two" }, "then": ["…"], "card": { "home_beds": 2 } }]
}
```

- `facts` and `card` hold every fact that somebody states plainly, and no other. The fields are those of [the swap card](../../SWAP_CARD.md). A rent told by the
  week stands there by the month. With a lift to the door `home_stairs` is 0. In the wishes, 9 flights of stairs mean any floor, and an empty text means any area.
- `tool` is the tool that should answer a question, and `given` is what its arguments should say. Between two good answers stands a `|`.
- In a talk the page asks for what is missing, one thing at a time. `answers` holds the reply to each question, and `then` what somebody adds or puts right in the end.

## Run them

```
npm run report -- --part cards,questions,talks --tasks docs/evidence/unseen/round-6.json --router http://localhost:11434/v1 --model qwen3-vl:4b-instruct-q4_K_M
```

The files in English have people only, so there it is `--part cards`. Without `--model` the page's script reads them, and no AI model is asked.

## Run them without a model

```
npm run replay
```

`recorded-4b.json` holds what Qwen3-VL 4B wrote for the 180 people of the six rounds: each fact with the words that it quoted. The replay files these
answers twice. Once it believes every one of them. Once it sends them through the checks of the page. It takes some seconds, and shows
[what the checks are for](../../MODELS.md#what-the-checks-catch).

## What visitors type in the chat

`chat-1.json` to `chat-4.json` hold short messages, all in English, as somebody might type them at eight moments of Maya's story ([the results](../../MODELS.md#what-visitors-type-in-the-chat)):

```json
{
  "moments": { "ring": "a ring is possible" },
  "messages": [{
    "when": "ring", "says": "…", "wanted": "…",
    "answers": [{ "voice": "script", "page": "a257abf", "calls": "read_table", "says": "…", "verdict": "partly", "why": "…" }]
  }]
}
```

- `wanted` is what a good answer has to do. The writer noted it together with the message, without knowing the page's own answers.
- `answers` has four entries: the demo voice, which is a script, and Qwen3-VL 4B, each on two versions of the page. `calls` shows the tools that were called, and `says` what the
  visitor read, cut after 900 characters. "[the page's next question]" stands for the offer that comes at the end of most answers.
- `verdict` is right, partly or wrong. A coding agent gave it that knew neither the voice nor the version. `files_a_false_fact` marks an answer after which the card held
  something that the visitor had not said, or had not meant like that.
- Whenever the page asked for a yes on a sheet, our script pressed "Not now", so that every message met the same page.

The writers were coding agents, and so were the judges. Each writer was asked for what judges, tenants and other visitors would most likely type, and not for tricks. The newer of the
two pages was committed before the writer began, and nobody who works on it read a message before it was sent. Since then we have repaired what they showed, so for this site they
are practice now.
