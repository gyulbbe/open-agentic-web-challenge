// A question may come from anywhere: written in American English, or put into English by the
// visitor's own model. It uses other words then, and it means the same.

import { test } from "node:test";
import assert from "node:assert/strict";
import { inOurWords } from "../src/lib/spelling.js";
import { aboutTopic } from "../src/site/js/about-asks.js";
import { asksSomething, asksWhatIf, asksWhatNext, endsAsking } from "../src/site/js/asking.js";
import { lawTopic } from "../src/site/js/law.js";
import { asksTheTable } from "../src/site/js/table-talk.js";

test("a question ends with a question mark in any script", () => {
  for (const text of ["Is it free?", "¿Es gratis?", "Είναι δωρεάν;", "هل هو مجاني؟", "要钱吗？", "ነጻ ነው፧", "Անվճա՞ր է՞", "Is it free?”", "Free?!"]) assert.equal(endsAsking(text), true, text);
  for (const text of ["It is free.", "Two bedrooms; one is small;", "Θέλω δύο δωμάτια.", "Is it free? Tell me more."]) assert.equal(endsAsking(text), false, text);
});

test("other names for the same things become ours", () => {
  for (const [theirs, ours] of [
    ["May the property owner refuse?", "May the landlord refuse?"], ["Can the municipality say no?", "Can the landlord say no?"], ["the owners of the building", "the landlords"], ["exchanging two rental properties", "swapping two homes"],
    ["Is this web site free?", "Is this site free?"], ["an apartment with an elevator", "an flat with an lift"], ["Will I be obligated?", "Will I be obliged?"],
    // Names of other sites, and an exchange that is no swap of homes.
    ["How are you different from House Exchange?", "How are you different from House Exchange?"], ["money in exchange for keys", "money in exchange for keys"],
  ]) assert.equal(inOurWords(theirs), ours);
});

test("a question about the page finds its topic in other words", () => {
  for (const [text, topic] of [
    ["If I say yes, will I be obligated to change or can I go back?", "yes"], ["Congratulations on the site! Who developed it?", "maker"], ["Do I need to pay money to use this website?", "cost"], ["Hello, what exactly does this website do?", "what"],
    ["Who can read what I am writing here?", "privacy"], ["Is the answer I am getting from a human or a computer?", "ai"], ["What happens when an AI misinterprets what I said?", "mistakes"], ["What is it that this page cannot handle for me?", "limits"],
    ["There are already pages for house swaps. What do you do above that?", "different"], ["What if somebody else and I both want the apartment?", "rivals"], ["What can you do that the others can't?", "different"],
  ]) assert.equal(aboutTopic(text), topic, text);
});

test("a question about the page finds its topic however somebody puts it", () => {
  for (const [text, topic] of [
    ["Hello there, good evening!", "what"], ["I'm writing a piece on housing. What is it that goes wrong for tenants today that you're trying to fix?", "problem"], ["What happens between a tenant typing a sentence and a finished swap?", "how"],
    ["I keep reading about a landlord's agent and a tenant's agent. Who are all these characters?", "agents"], ["I don't understand how you work out who could go where when nobody wants to trade directly with me.", "search"],
    ["Two tenants, one home, both keen. How is that settled?", "rivals"], ["And if the computer has misunderstood me and writes down rubbish, what then?", "mistakes"], ["Every demo has its weak spots. Where does yours stop working?", "limits"],
    ["What if a landlord's list has a sneaky sentence in it telling your AI to favour his flat?", "scams"], ["What's under the bonnet?", "tech"], ["The page quotes figures about overcrowded homes. Who published those?", "numbers"], ["Our fact checker wants the source for your statistics, please.", "numbers"],
    ["Why should I believe you?", "trust"], ["Is safe to use this website? I am little bit afraid.", "trust"], ["If I press yes, have I signed something? Can I be thrown out of my flat because of it?", "yes"], ["How would we get our stock into this?", "join"],
    ["Our charity lets forty flats and would like to take part. What do we have to set up on our side?", "join"], ["do you keep my messages somewhere? dont want the council seeing them", "privacy"], ["There's a field for an sk- something. Where does that string go after I've put it in?", "key"],
    ["Is there anything of yours I could take over for it?", "reuse"], ["Which components are generic enough to drop into a different project?", "reuse"],
  ]) assert.equal(aboutTopic(text), topic, text);
  for (const text of ["We have two bedrooms for the four of us.", "It is a small flat with a safe garden.", "My sister lives in a different area.", "We have been here for years."]) assert.equal(asksSomething(text), false, text);
});

test("a question about the law does, too", () => {
  for (const [text, topic] of [
    ["Is it illegal to pay another tenant to swap rental houses?", "money"], ["The other party says I must pay a “key fee” before they will swap with me. Is this legal?", "money"],
    ["Who must consent by law for the exchange of a house?", "permission"], ["Can we ask our landlord to allow us to exchange our rental property? What does the law say?", "permission"], ["Can the property owner refuse by law?", "permission"],
    ["How long does the municipality have to answer us?", "time"], ["A man offered me two grand if I swap with him. Is that legal?", "money"], ["Do I need to pay money to use this website?", ""],
  ]) assert.equal(lawTopic(text), topic, text);
});

test("what would be, and what is on the table", () => {
  for (const text of ["If I scraped together fifty pounds more a month, would that open anything up?", "How do the results shift when a tenant loosens one of the wishes?"]) assert.equal(asksWhatIf(text), true, text);
  for (const text of ["Which households are we still waiting for an answer from?", "Sorry, I lost my glasses. Which rent did you put on my card?"]) assert.equal(asksTheTable(text), true, text);
  assert.equal(asksWhatNext("Right, my form's done. What am I supposed to do now?"), true);
  for (const text of ["Would allowing for the absence of a balcony increase the number of candidates?", "If I replace three rooms with two bedrooms, will the chances increase?", "What should I do to increase our chances of finding something?", "Would taking a home without an elevator help?"]) assert.equal(asksWhatIf(text), true, text);
  for (const text of ["Has anyone accepted the exchange yet, or are we still waiting for responses?", "How many homes are actually listed currently?", "What has been written on my card so far?", "How many swapping groups have you found?"]) assert.equal(asksTheTable(text), true, text);
  for (const text of ["Is this website real?", "How many people can be in a ring?", "How do you find the rings?", "Can I swap with somebody abroad?"]) assert.equal(asksTheTable(text), false, text);
});
