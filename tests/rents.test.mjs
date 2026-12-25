// "£98 a week" on a card that holds rents by the month.

import { test } from "node:test";
import assert from "node:assert/strict";
import { checkFacts } from "../src/lib/quotes.js";
import { byMonth, isWeekly, rentAMonth } from "../src/lib/rents.js";

test("a rent by the week becomes one by the month, in the visitor's own language", () => {
  assert.equal(byMonth(98), 425);
  for (const [value, words, source] of [
    [98, "£98 a week", "I pay £98 a week."], [98, "£98", "I pay £98 a week."], [98, "Weekly rent: £98", "Weekly rent: £98"], [98, "98", "98 pw"], [98, "98", "rent per week is 98"],
    [98, "98 Pfund", "Ich zahle 98 Pfund in der Woche."], [98, "98 livres", "Mon loyer hebdomadaire est de 98 livres."], [98, "98", "Pago 98 libras a la semana."], [98, "98 funtów", "Płacę 98 funtów tygodniowo."],
    [98, "98", "주당 98파운드 내요"], [98, "98", "每周98英镑"], [98, "98", "أدفع 98 جنيها في الأسبوع"], [98, "98", "Плачу 98 фунтів на тиждень"],
    [98, "98 sterline", "Pago 98 sterline a settimana."], [98, "98 libras", "Pago 98 libras por semana."], [98, "98 lei", "Plătesc 98 lei pe săptămână"], [98, "98 pond", "Ik betaal 98 pond per week"], [98, "98 sterlin", "Haftada 98 sterlin ödüyorum"],
    [98, "98 liber", "Platím 98 liber týdně"], [98, "98 фунтов", "Плачу 98 фунтов в неделю"], [98, "98 punnan", "Maksan 98 punnan vuokraa viikossa"], [98, "98 kr", "Jeg betaler 98 kr om ugen"], [98, "98 bảng", "Tôi trả 98 bảng mỗi tuần"], [98, "98 λίρες", "Πληρώνω 98 λίρες την εβδομάδα"],
    [98, "٩٨ جنيها", "أدفع ٩٨ جنيها في الأسبوع"], [98, "۹۸ پوند", "هفته‌ای ۹۸ پوند می‌دهم"], [98, "९८ पाउंड", "मैं हर हफ़्ते ९८ पाउंड देता हूँ"], [98, "98 پاؤنڈ", "میں 98 پاؤنڈ فی ہفتہ دیتا ہوں"], [98, "৯৮ পাউন্ড", "আমি সপ্তাহে ৯৮ পাউন্ড দিই"],
  ]) {
    assert.equal(rentAMonth(value, words.normalize("NFC"), source.normalize("NFC")).value, 425, source);
    assert.ok(isWeekly(source), source);
  }
});

test("the unit comes along with the words, and may be left out the second time", () => {
  const said = "My rent is £98.50 a week, and I could go up to £130.";
  assert.deepEqual(rentAMonth(99, "£98.50", said), { value: 427, quote: "£98.50 a week" });
  assert.deepEqual(rentAMonth(130, "up to £130", said), { value: 563, quote: "up to £130" });
  assert.equal(rentAMonth(500, "up to £500", "£98 a week now, up to £500").value, 500, "nobody goes from £98 to £500 a week");
  assert.equal(rentAMonth(425, "£98 a week, so £425 a month", "£98 a week, so £425 a month").value, 425);
});

test("other weeks leave a rent alone", () => {
  for (const said of ["£428 a month", "£428", "My rent is £428, and I could move in a week.", "I work 3 days a week and pay £428.", "Ich arbeite 30 Stunden pro Woche und zahle 428 Pfund.", "£428.00 pcm", "428,00 im Monat"]) {
    assert.equal(rentAMonth(428, "428", said).value, 428, said);
  }
  assert.equal(rentAMonth(1250, "£1,250.00", "£1,250.00 a month").value, 1250);
  assert.equal(rentAMonth(482, "£428 or £438", "£428 or £438"), null, "none of the amounts");
  assert.equal(rentAMonth(428, "four hundred and something", "four hundred and something"), undefined, "no amount at all");
});

test("a reader who files the £98, or does the sum, gets the same rent on the card", () => {
  const source = "One bed in Harbour, £98 a week. We could go up to £129.50 a week.";
  for (const [now, most] of [["98", "129.5"], ["98", "130"], ["425", "561"], ["425", "98"]]) {
    const { kept } = checkFacts([{ field: "home_rent", value: now, quote: "£98 a week" }, { field: "want_rent_max", value: most, quote: "up to £129.50 a week" }], source);
    assert.deepEqual(kept.map(({ value, quote }) => [value, quote]), [[425, "£98 a week"], [561, "up to £129.50 a week"]], `${now} ${most}`);
  }
  assert.deepEqual(checkFacts([{ field: "home_rent", value: "428.50", quote: "£428.50" }], "£428.50 a month").kept.map(({ value }) => value), [429]);
});
