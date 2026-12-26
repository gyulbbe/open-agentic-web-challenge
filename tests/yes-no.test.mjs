// A yes agrees to the one step on offer, so the page must not see one where there is none.

import { test } from "node:test";
import assert from "node:assert/strict";
import { bareAnswer, plainAnswer, saysMore, undoes, wantsAnother, wantsBack } from "../src/lib/yes-no.js";

const all = (answer, texts) => { for (const text of texts) assert.equal(plainAnswer(text), answer, text); };

test("a plain yes, in many languages", () => {
  all("yes", [
    "No problem", "No worries!", "No objections.", "I don't mind", "We don’t mind.", "I don't mind at all", "I wouldn't mind that", "I don't mind if you ask them", "No, we don't mind you knocking.", "Can't wait!", "yesss", "omg yes!!", "yeh ok", "aye", "Crack on", "off you go", "I should like that very much.", "I'd love to",
    "Yes", "yes please!", "Yes, read them.", "Yes, go ahead and ask them.", "Yes please, hand it in.", "ok", "Sure, go on", "Please do.", "Go on then.", "Yeah do that", "Alright then, let’s do it", "Sounds good to me", "Why not", "Why not?", "Warum nicht?", "¿Por qué no?", "Почему нет?",
    "Ja, bitte.", "Ja gerne, mach das", "Oui, vas-y", "D’accord", "Sí, adelante", "si", "Si, claro", "Sim, pode ser", "Va bene", "Sì, grazie", "Ja, doe maar", "Tak, proszę", "Da, vă rog", "Evet, lütfen", "Ja tack", "Kyllä kiitos", "Ano, prosím", "Igen, kérem",
    "Так, будь ласка", "Да, пожалуйста", "Да, моля", "Ναι, παρακαλώ", "כן, בבקשה", "نعم، من فضلك", "بله لطفا", "ہاں جی", "हाँ, ज़रूर", "হ্যাঁ, দয়া করে", "네, 해주세요", "네!", "응", "좋아요", "はい、お願いします", "好的", "可以", "ใช่ค่ะ", "Vâng, làm đi",
  ]);
});

test("a yes in the shape of a question", () => {
  all("yes", ["Actually yes please", "yes, not a problem", "Can you do that, please?", "Could you do that for me?", "Could you, please?", "can you go ahead", "Would you mind doing that?", "Yes, could you do that please?"]);
  all("", ["Can you do that again?", "Can you do this in Polish?", "Would you do it for £300?", "Can you tell me more?", "Will you do that if I say no?"]);
});

test("a plain no, and not yet", () => {
  all("no", [
    "Actually no, let's not bother anyone else", "No, I'd sooner stay put after all", "I'll stay where I am, thanks", "I'd rather keep my flat", "Hold off telling the others for now, ok?", "Don't send anything until I've spoken to my housing officer on Monday", "dont ask them yet", "please don't", "please do not send it", "I've gone off the idea, take back my yes", "yes, later",
    "nooo", "not really", "No way", "call it off", "Well, no", "Let me sleep on it", "stop. I want to think", "hold on, I need to ask my partner first", "not before I've talked to my sister", "Not this week please", "I'm having second thoughts", "give me a minute", "I need some time to think", "I don't trust them, leave it", "Undo that", "I changed my mind", "I didn't mean to send that!", "I don't want to move any more, what now?",
    "No", "No thanks.", "Not yet", "not now, maybe tomorrow", "Later", "wait", "Nein danke", "Noch nicht", "Non merci", "Pas encore", "Todavía no", "Não, obrigado", "Ainda não", "Più tardi", "Nee, dank je", "Nie, dziękuję", "Jeszcze nie", "Nu, mulțumesc", "Hayır", "Nej tack", "Ei kiitos",
    "Ні, дякую", "Нет, спасибо", "Не сейчас", "Όχι", "לא תודה", "لا شكرا", "जी नहीं", "না, ধন্যবাদ", "아니요", "아직", "나중에 할게요", "いいえ", "まだです", "不用了", "ไม่ค่ะ", "Dạ không",
  ]);
});

test("a plain question for the next step", () => {
  all("next", ["What's next?", "What happens next?", "So what now?", "And now?", "Und jetzt?", "Wie geht’s weiter?", "Et maintenant ?", "¿Y ahora qué?", "E agora?", "E adesso?", "Co dalej?", "Şimdi ne olacak?", "Що далі?", "Что дальше?", "ماذا بعد؟", "अब क्या?", "다음은 뭐예요?", "이제 뭐 하면 돼요?", "次は何ですか？", "接下来呢？"]);
});

test("whatever says more than yes or no is left to the model", () => {
  all("", [
    "Yes, but is a ring even legal in Scotland?", "OK, and what does this cost?", "Yes, and my rent is £431 now.", "Yes, but ask Noor first", "Yes, and we have a cat.", "Ja, und wir haben einen Hund", "네, 그리고 고양이가 있어요", "Ja, aber nicht heute", "Sí, pero primero la otra", "네, 하지만 먼저 물어봐 주세요", "Who is in CQ-05?", "Why not CQ-05?", "What happens next to CQ-05?", "What is the next home like?", "What now costs £500?", "Я не знаю, почему нет?", "One", "zwei", "dwie", "parter", "네 명이에요", "Harbour", "hello", "Dzień dobry", "Jó napot", "Si subo un poco la renta",
    "let's do it tomorrow", "do it after Easter", "dont ask them yet!! whats the bathroom like", "I'll stay in Harbour", "I'd rather have two bedrooms", "I'm staying put until April", "I've gone off Harbour",
    "I can't wait months for this", "I can't wait that long", "not before March", "not until 1 April", "Oh no", "wait, do they get my name?", "I need a day off", "I need a minute's walk to the shops", "leave it to me, what do I do?",
    "I don't mind Northgate either", "We don't mind stairs", "I don't mind if it has no lift",
    "", "👍", "Yesterday I moved", "Noor would like that", "Nobody lives there", "Nice", "Okra", "Janet", "I would say yes to a home with a garden, and to one by the canal as well",
  ]);
});

test("a yes or a no with a fact behind it is not taken for the word alone", () => {
  for (const text of ["Ja, wir haben einen Hund.", "Sí, tenemos un gato.", "No tenemos mascotas.", "Nie mamy psa.", "No puedo subir escaleras.", "不养宠物", "네, 고양이가 있어요."]) { assert.ok(saysMore(text), text); assert.ok(!bareAnswer(text), text); }
  for (const text of ["Ja, gerne.", "Nein danke", "Sí, claro", "Oui, volontiers", "不用了", "네, 좋아요.", "Wir haben einen Hund.", ""]) assert.ok(!saysMore(text), text);
  for (const text of ["Nein!", "Ja.", "no", "Да", "好"]) assert.ok(bareAnswer(text), text);
  for (const text of ["no pets", "Harbour", "keine Haustiere", ""]) assert.ok(!bareAnswer(text), text);
});

test("a question that begins with “wait” is no no", () => {
  for (const text of ["wait does harbour row let me bring the cat", "hang on, is that the one with the lift?", "hold on, can they see my name"]) assert.equal(plainAnswer(text), "", text);
  for (const text of ["wait", "hold on a second", "hang on please", "wait, not yet"]) assert.equal(plainAnswer(text), "no", text);
});

test("who goes back to an earlier ring, and who takes back what they have said", () => {
  for (const text of ["nah go back to the first one, harbour is better for me. ask them all", "i want that one back", "I want the first one back", "the first one was better", "can we take the previous one", "bring back that ring", "ok back to the first ring", "the one before was nicer"]) assert.ok(wantsBack(text), text);
  for (const text of ["I want my old flat back", "what was the first one?", "go back to the start", "I have been back to the doctor", "the first bedroom is small", "show me the first note"]) assert.ok(!wantsBack(text), text);
  for (const text of ["undo that", "take that back", "Undo", "put it back to how it was", "undo my last change please", "leave it as it was"]) assert.ok(undoes(text), text);
  for (const text of ["can I undo a swap later?", "I take the back room", "I want to go back to work", "undo the signature of Walter", "take the lift back up"]) assert.ok(!undoes(text), text);
});

test("who wants another offer turns this one down, and who asks about it does not", () => {
  for (const text of [
    "Show me another ring", "another one please", "I don't like this one", "I don't like this ring, we need three bedrooms", "Something else.", "someone else", "ask someone else", "I'd like a different home, with a garden",
    "It's too expensive, show me another", "Too expensive, another please", "Can I have another ring?", "Could we have another option?", "I don't like the flat", "We don't want the house", "Not the flat for me", "Can we try someone else?", "Something else in Canalside", "I don't want the flat in Canalside, it's too expensive",
    "Show me the other ring", "somewhere else please", "not the ring I want", "Zeig mir einen anderen Ring", "Otra opción, por favor",
  ]) assert.ok(wantsAnother(text), text);
  for (const text of [
    "Tell me something else about CQ-05", "No, but someone else in my house has a dog", "Has anyone else asked for this ring? someone else may take it", "Do the other homes have a lift?", "Tell me about the other homes",
    "What about the other rings?", "Is there another ring?", "Do the landlords have other homes?", "The other home has a garden, right?", "We don't want the flat to be noisy", "Something else in my card is wrong", "HR-12 is not the flat I live in any more", "I'm not the one who signs", "Can the other people see my name?", "I need something else: a garden",
  ]) assert.ok(!wantsAnother(text), text);
});
