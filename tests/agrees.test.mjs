// The demo voice hears a yes in whole sentences too, as long as they ask for nothing but the step
// on offer. Whatever wants to know something, or puts something in front, is no yes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { agreesFirst, agreesTo, askedWithYes, otherStep, refusesFirst } from "../src/site/js/agrees.js";
import { plainAnswer } from "../src/lib/yes-no.js";
import { notPassedOn } from "../src/site/js/small-talk.js";

const KNOCK = "Your card is ready. Shall I knock on the four doors and ask for their lists?";
const RING = "Ring FNJV-K7XJ is possible. You would get CQ-05: 2 bedrooms, Canalside, lift to the door, £498. Three other households move too, each into the next home. Shall I put it to everyone?";
const MEND = "One question could mend the ring. Shall I ask Saint Brigid's Trust: “Would SB-19 take HR-12: 4 flights of stairs, no lift, 1 bedroom, Harbour, £428, pets allowed?”";
const HAND = "Everybody has said yes. Shall I hand the ring in to Harbour Row Homes?";

test("a yes in a whole sentence", () => {
  for (const [question, texts] of [
    [KNOCK, ["Might as well, we've come this far.", "go ahead when you're ready", "It can't hurt.", "you may proceed", "I'd be grateful if you could ask them", "go ahead and ask the landlords", "ya knock on em all", "why not, go ahead", "whatever you think is best", "you decide", "please have a look at the lists", "OK then, let's try it", "yeh have a look what they say"]],
    [RING, ["£498 works for me, count me in", "I agree. Kindly proceed with the enquiry.", "ok, deal!", "do it quickly before Tomasz changes his mind again", "ask everyone", "put it to all of them", "Oh how wonderful. Do ask them, please.", "I'd love that. Please ask the others.", "omg yes, ask them", "ya ask everybdy", "Great, love it", "Please do, I hope they like it."]],
    [RING, ["Yes please, no rush", "yes, no question about it", "Yes, no need to wait", "Yes, and don't worry about the cat", "yes, no problem"]],
    [MEND, ["Yes, send Saint Brigid's the question", "Try it, asking costs nothing", "ask the trust please", "ask St Brigid's", "worth a try I suppose", "ask Noor", "If it helps, ask them."]],
    [HAND, ["You have my permission to submit it.", "submit", "send it to my landlord", "finally, off you go", "Yes please, and thank you very much"]],
  ]) for (const text of texts) assert.ok(agreesTo(text, question), text);
});

test("what wants to know something, or puts something in front, is no yes", () => {
  for (const [question, texts] of [
    [KNOCK, ["ask them what they know about me", "only ask my own landlord", "ask them after Christmas", "do they get my name?", "why not Canalside?", "we have a dog", "go away", "don't ask them"]],
    [RING, ["Only if I can view the flat first. Then yes.", "That doesn't work for me", "I agree with Tomasz", "Moving is a big deal", "you may not", "let's do it tomorrow", "I'm in Harbour", "works for me if Walter agrees", "go ahead and show me another", "ask everybody but Walter", "ask them tomorrow", "ask them if they mind the noise", "put it to nobody", "great, but is it far?", "ask me again next week", "all of the other rings",
      "yes, I have a question", "OK, one question first", "ok sure, though I have questions", "yes and also no", "Yes. Actually no", "Sure, sure. Whatever. Stop", "yes, let me think"]],
    [MEND, ["ask Harbour Row instead", "ask Tomasz", "worth asking, but not today", "try another one"]],
    [HAND, ["Go ahead once you've shown me what the letter says", "please do not send it", "send it back", "send it to me first", "submit it when I have read it", "give me the link", "not without my sister"]],
  ]) for (const text of texts) assert.ok(!agreesTo(text, question), text);
});

test("a yes that goes on, without taking anything back", () => {
  for (const [question, texts] of [
    [KNOCK, ["Sure, all four. And be polite to Harbour Row, they still owe me an intercom", "Yes, and we have a cat."]],
    [RING, ["Go on then. But tell the old gentleman there's no hurry", "ask them, ask them now, before somebody else gets it", "Okay, send it to everyone, I hope nobody changes their mind this time"]],
    [MEND, ["Worth a shot. And someone tell Tomasz no hard feelings, day shifts beat nights", "yes ask the trust, but be straight about the stairs"]],
    [HAND, ["Hand it in!! I've got goosebumps and I'm not even Maya", "Yes, kindly submit it, and might I trouble you for a copy"]],
  ]) for (const text of texts) assert.ok(agreesTo(text, question), text);
  for (const [question, text] of [
    [KNOCK, "Yes, but only the union"], [KNOCK, "Yes, tomorrow"], [RING, "Yes, ask them. But if they refuse, what comes next?"], [RING, "Yes, unless Walter minds"], [RING, "hand it in"], [MEND, "ask everybody but the trust"], [HAND, "OK, what does it cost?"], [HAND, "Ja, aber erst morgen"],
  ]) assert.ok(!agreesFirst(text, question) && !agreesTo(text, question), text);
});

test("a sigh about the bad news stands in front of the answer, and is none", () => {
  for (const text of ["Oh no. OK, try SB-19 then", "What a pity! Yes, ask them.", "poor Tomasz. yes please", "Aw, shame. Go ahead"]) assert.ok(agreesTo(text, MEND), text);
  for (const text of ["Oh no.", "What a pity!", "poor Tomasz.", "Oh no, not again", "What a shame. Is there another one?"]) assert.ok(!agreesTo(text, MEND), text);
});

test("what somebody asks together with a yes", () => {
  for (const [question, text, asked] of [
    [KNOCK, "Yes please. How long do they have to answer?", ["How long do they have to answer?"]], [RING, "Yes go ahead, although I'm a bit nervous. Can I still pull out later?", ["Can I still pull out later?"]], [RING, "Sure, who is Walter?", ["who is Walter?"]],
    [RING, "OK do it, but don't tell them I'm pregnant", ["but don't tell them I'm pregnant"]], [KNOCK, "Yes please. I smoke. Does that matter?", ["I smoke. Does that matter?"]], [HAND, "yes and what happens then?", ["what happens then?"]],
  ]) { assert.ok(agreesFirst(text, question, true), text); assert.deepEqual(askedWithYes(text, question).map((one) => one.replace(/^and /, "")), asked, text); }
  // Whoever wants to hear something first has not said yes yet.
  for (const [question, text] of [[KNOCK, "Yes but what does it cost?"], [RING, "Yes, tell me more"], [RING, "Yes, only if Walter agrees?"], [HAND, "Yes. But first, what does it cost?"], [HAND, "yes, wait, what does it cost?"], [RING, "Is that safe?"], [RING, "Yes please"]]) assert.deepEqual(askedWithYes(text, question), [], text);
});

test("a no that only goes on with why", () => {
  for (const text of ["Nope. I need to sit down with my partner and a calculator first", "no, that is £70 more a month", "not on a friday afternoon mate, itll sit in a tray till someone loses it. monday"]) assert.ok(refusesFirst(text) || plainAnswer(text) === "no", text);
  for (const text of ["No, show me another one", "no, what else is there?", "Not Canalside, the Hill", "no, change my rent to £431"]) assert.ok(!refusesFirst(text), text);
});

test("a yes takes no message along, and says so", () => {
  for (const text of ["Yes please, and could you let Noor know that the cat would like the top floor", "yes, and say hi to Walter", "Go on then. But tell the old gentleman there's no hurry"]) assert.match(notPassedOn(text), /did not go along/, text);
  for (const text of ["yes, let them know", "tell everyone about it", "OK tell them I'm in", "put it to everyone"]) assert.equal(notPassedOn(text), "", text);
});

test("whoever asks for another step does not agree to the one on offer", () => {
  for (const [question, text, step] of [
    [RING, "ok read the notes", "read"], [RING, "ok knock on the doors again", "knock"], [RING, "yes, hand it in", "hand"], [RING, "right, look for a ring", "knock"], [KNOCK, "yes, read the notes", "read"], [KNOCK, "ok put the ring to everyone", "put"], [HAND, "yes and read the other notes", "read"],
  ]) { assert.equal(otherStep(text, question), step, text); assert.ok(!agreesTo(text, question) && !agreesFirst(text, question), text); }
  for (const [question, text] of [[RING, "ok put it to everyone"], [KNOCK, "yes, knock on the doors"], [HAND, "yes, hand it in"], [KNOCK, "yes, fetch the lists"], [RING, "yes"], [RING, "did you read the notes?"], [RING, "don't read the notes"]]) assert.equal(otherStep(text, question), "", text);
});

test("a yes of somebody else is no yes of the visitor", () => {
  for (const text of ["My landlord agreed", "Walter agrees", "my landlord is fine with it", "they said yes", "everyone agreed", "The Duartes are happy with the swap"]) assert.ok(!agreesTo(text, RING), text);
  for (const text of ["we both agree", "ok, they agreed, go ahead", "all agreed", "that's fine", "it's good for me", "yes, my partner agrees"]) assert.ok(agreesTo(text, RING), text);
});
