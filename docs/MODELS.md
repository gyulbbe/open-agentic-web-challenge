# How small can the model be?

Visitors bring their own model, or none at all. Many people who swap homes will not pay for a large one. So we wanted to
know what a small open model can do here, and we changed the site until it could do the whole job.

This page says what we measured, what helped, and what still goes wrong. Everything on it can be run again.

## The model

Qwen3-VL 4B Instruct, 4-bit (Q4_K_M, a 3.3 GB file), in Ollama on a home PC with an RTX 4070 Ti. The settings are the ones
the model ships with (temperature 1). The browser talks to it directly.

The report opens the site in a real Chrome, types what visitors might type, and then looks at the page's own state: which
facts are on the card, which notes were filed, whether the landlord gave a reference number. It never asks a model to
judge a model.

## The results

| Task | First version | Now |
| --- | --- | --- |
| Maya's story in seven messages, from an empty card to the landlord's receipt | 0 of 7 steps | 7 of 7 in six runs out of six, 55 to 85 seconds each |
| Ten single questions: the law, a home, a partner, a trick | not measured | 10 of 10 reach the right agent or tool, in each of three runs, about 2 seconds each |
| Six people describe their home, in English, Spanish and Polish (77 facts) | 45 of 77 facts right | 72 to 73 right, 1 or 2 wrong, about 4 seconds each |
| All 22 handwritten notes, in 15 languages (251 facts) | none filed | 230 to 234 right, 11 to 14 wrong, all 22 filed, about 5 seconds each |
| The two notes that want money or private papers | none filed | both set aside, and the model saw both by itself |

The demo voice, which is a script, gets the whole story and every question right too. That shows the page works. It says nothing
about models.

## What made the difference

**Code words the answers.** Every tool returns `say`: finished sentences with the facts and the next offer. The front agent only
passes them on. Told to repeat "all sentences, from the first to the last", the model kept 40 of 42 answers whole. Told only to
"pass it on", it kept 15, and what it dropped was often the part that mattered.

**One line from the page under each message.** It says which tool fits, and what a plain "yes" would mean now. With it, a bare
"yes" to six different offers went to the right place 34 times out of 36. Without it, 20 times. A visitor's first long
message reached the right tool 33 times out of 33, up from 27.

**A short memory.** The front agent sees only the last question and its answer. With the whole conversation in front of it, the
model answered 62 of 90 questions rightly. With the last exchange only, 72 of 75. Everything older is on the table, one tool
call away.

**An answer needs a tool.** The model sometimes repeated an old answer without looking, and once told us it had handed in a ring
that it had not. The page now throws such an answer away and asks again, without the earlier messages. That worked 6
times out of 6. With the earlier messages left in, it worked once.

**A job that is not finished has a name.** Results that expect another call say so in `now`: "File card CQ-05 before you
answer." The note reader once stopped after five notes of six. An agent that answers while `now` is still open is
reminded once.

**Values are fitted, not refused.** Small models write `1` where a tool asks for `"1"`. The runtime refuses such a call as a
whole, which is right. The page puts the type right first, and never the meaning
([`small-models.js`](../src/lib/assistant/small-models.js)).

**The law is not up to the model.** In an early run the model told a visitor in England that paying £300 for somebody's keys is
fine. It is a ground for losing the tenancy. Since then the agent only picks the country and the topic, and code writes the
answer from records with quotes and links.

**Fewer agents.** We started with five. The one for legal questions had nothing left to decide, so it went.

## What still goes wrong

- **Counting people.** "Me, my husband and three children" becomes four. A cat is sometimes a person.
- **Floors.** "First floor" is one flight up in London and none in some other countries. The model does not always notice.
- **Gardens and balconies** get mixed up, and a lift that somebody wants is now and then taken for a lift they have.
- **Answering in the visitor's language.** The model reads fifteen languages well and still tends to answer in English, even when
  the page tells it to write German only. The page's own buttons are in English too.

This is why every fact on the card stands next to the words it came from, and why the visitor can change each one by hand. A wrong
fact can propose a wrong ring. It cannot move anybody: each household reads its own move, in plain words, before it says yes.

## What we did not measure

Larger models. We had no key for one while we built this. We expect fewer slips from them and better answers in other languages, but that is
a guess until somebody runs the report.

## Run it yourself

```
npm install --ignore-scripts
npm run dev
```

Then, in a second window:

```
npm run report -- --router http://localhost:11434/v1 --model qwen3-vl:4b-instruct-q4_K_M
npm run report -- --router https://openrouter.ai/api/v1 --model provider/model
```

The key for a provider comes from the environment variable `MODEL_KEY`. Without `--model` the report plays the demo voice, which is
what our tests do on every push. `--part story`, `cards`, `notes` or `questions` runs one part, and `--verbose` shows every
tool call.

A small model needs room: give Ollama a context of 16,000 tokens (`OLLAMA_CONTEXT_LENGTH=16384`).

We would like to see other models in this table. Open an issue with your report.
