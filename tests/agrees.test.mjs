// The demo voice hears a yes in whole sentences too, as long as they ask for nothing but the step
// on offer. Whatever wants to know something, or puts something in front, is no yes.

import { test } from "node:test";
import assert from "node:assert/strict";
import { agreesTo } from "../src/site/js/agrees.js";

const KNOCK = "Your card is ready. Shall I knock on the four doors and ask for their lists?";
const RING = "Ring FNJV-K7XJ is possible. You would get CQ-05: 2 bedrooms, Canalside, lift to the door, £498. Three other households move too, each into the next home. Shall I put it to everyone?";
const MEND = "One question could mend the ring. Shall I ask Saint Brigid's Trust: “Would SB-19 take HR-12: 4 flights of stairs, no lift, 1 bedroom, Harbour, £428, pets allowed?”";
const HAND = "Everybody has said yes. Shall I hand the ring in to Harbour Row Homes?";

test("a yes in a whole sentence", () => {
  for (const [question, texts] of [
    [KNOCK, ["Might as well, we've come this far.", "go ahead when you're ready", "It can't hurt.", "you may proceed", "I'd be grateful if you could ask them", "go ahead and ask the landlords", "ya knock on em all", "why not, go ahead", "whatever you think is best", "you decide", "please have a look at the lists", "OK then, let's try it", "yeh have a look what they say"]],
    [RING, ["£498 works for me, count me in", "I agree. Kindly proceed with the enquiry.", "ok, deal!", "do it quickly before Tomasz changes his mind again", "ask everyone", "put it to all of them", "Oh how wonderful. Do ask them, please.", "I'd love that. Please ask the others.", "omg yes, ask them", "ya ask everybdy", "Great, love it", "Please do, I hope they like it."]],
    [MEND, ["Try it, asking costs nothing", "ask the trust please", "ask St Brigid's", "worth a try I suppose", "ask Noor", "If it helps, ask them."]],
    [HAND, ["You have my permission to submit it.", "submit", "send it to my landlord", "finally, off you go", "Yes please, and thank you very much"]],
  ]) for (const text of texts) assert.ok(agreesTo(text, question), text);
});

test("what wants to know something, or puts something in front, is no yes", () => {
  for (const [question, texts] of [
    [KNOCK, ["ask them what they know about me", "only ask my own landlord", "ask them after Christmas", "do they get my name?", "why not Canalside?", "we have a dog", "go away", "don't ask them"]],
    [RING, ["Only if I can view the flat first. Then yes.", "That doesn't work for me", "I agree with Tomasz", "Moving is a big deal", "you may not", "let's do it tomorrow", "I'm in Harbour", "works for me if Walter agrees", "go ahead and show me another", "ask everybody but Walter", "ask them tomorrow", "ask them if they mind the noise", "put it to nobody", "great, but is it far?", "ask me again next week", "all of the other rings"]],
    [MEND, ["ask Harbour Row instead", "ask Tomasz", "worth asking, but not today", "try another one"]],
    [HAND, ["Go ahead once you've shown me what the letter says", "please do not send it", "send it back", "send it to me first", "submit it when I have read it", "give me the link", "not without my sister"]],
  ]) for (const text of texts) assert.ok(!agreesTo(text, question), text);
});
