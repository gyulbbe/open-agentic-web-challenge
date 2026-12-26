// "£98 a week" on a card that holds rents by the month.

import { test } from "node:test";
import assert from "node:assert/strict";
import { checkFacts } from "../src/lib/quotes.js";
import { byMonth, isLimit, isWeekly, rentAMonth, rentsIn } from "../src/lib/rents.js";

test("a rent by the week becomes one by the month, in the visitor's own language", () => {
  assert.equal(byMonth(98), 425);
  for (const [value, words, source] of [
    [98, "£98 a week", "I pay £98 a week."], [98, "£98", "I pay £98 a week."], [98, "Weekly rent: £98", "Weekly rent: £98"], [98, "98", "98 pw"], [98, "98", "rent per week is 98"],
    [98, "98 Pfund", "Ich zahle 98 Pfund in der Woche."], [98, "98 livres", "Mon loyer hebdomadaire est de 98 livres."], [98, "98", "Pago 98 libras a la semana."], [98, "98 funtów", "Płacę 98 funtów tygodniowo."],
    [98, "98", "주당 98파운드 내요"], [98, "98", "每周98英镑"], [98, "98", "أدفع 98 جنيها في الأسبوع"], [98, "98", "Плачу 98 фунтів на тиждень"],
    [98, "98 sterline", "Pago 98 sterline a settimana."], [98, "98 libras", "Pago 98 libras por semana."], [98, "98 lei", "Plătesc 98 lei pe săptămână"], [98, "98 pond", "Ik betaal 98 pond per week"], [98, "98 sterlin", "Haftada 98 sterlin ödüyorum"],
    [98, "98 liber", "Platím 98 liber týdně"], [98, "98 фунтов", "Плачу 98 фунтов в неделю"], [98, "98 punnan", "Maksan 98 punnan vuokraa viikossa"], [98, "98 kr", "Jeg betaler 98 kr om ugen"], [98, "98 bảng", "Tôi trả 98 bảng mỗi tuần"], [98, "98 λίρες", "Πληρώνω 98 λίρες την εβδομάδα"],
    [98, "£98", "£98 or so a week"], [98, "£98", "£98 total a week"], [98, "£98", "£98 including service charge per week"], [98, "£98", "£98 each and every week"], [98, "£98", "£98 is what I pay a week"], [98, "£98", "£98 approx. per week"], [98, "£98", "£98 inc. bills a week"], [98, "£98", "£98, weekly"],
    [98, "98 Euro", "98 Euro warm pro Woche"], [98, "98 euros", "98 euros charges comprises par semaine"], [98, "98 euros", "98 euros de alquiler a la semana"], [98, "98 euro", "98 euro di affitto a settimana"], [98, "98 euro", "wekelijks 98 euro"], [98, "98", "98파운드/주"], [98, "98", "98英镑一个星期"],
    [98, "٩٨ جنيها", "أدفع ٩٨ جنيها في الأسبوع"], [98, "۹۸ پوند", "هفته‌ای ۹۸ پوند می‌دهم"], [98, "९८ पाउंड", "मैं हर हफ़्ते ९८ पाउंड देता हूँ"], [98, "98 پاؤنڈ", "میں 98 پاؤنڈ فی ہفتہ دیتا ہوں"], [98, "৯৮ পাউন্ড", "আমি সপ্তাহে ৯৮ পাউন্ড দিই"],
  ]) {
    assert.equal(rentAMonth(value, words.normalize("NFC"), source.normalize("NFC")).value, 425, source);
    assert.ok(isWeekly(source), source);
  }
});

test("a dearer rent by the week is one too", () => {
  for (const [amount, month, said] of [[210, 910, "£210 or so a week"], [220, 953, "£220 total a week"], [205, 888, "£205 inc bills a week"], [210, 910, "£210 paid weekly"]]) assert.equal(rentAMonth(amount, `£${amount}`, said).value, month, said);
});

test("a week further on in the sentence is not the week of the rent", () => {
  for (const [rent, said] of [
    [428, "My rent is £428 and I can show the flat at the weekend."], [430, "£430 and I am home most of the week"], [430, "£430 and I can view any week"], [460, "£460 with a weekly cleaner"],
    [428, "428 Euro und am Wochenende bin ich da"], [500, "500 € y trabajo toda la semana"], [480, "家賃480、週末に見学可"], [428, "428 puntaa ja viikonloppuna olen kotona"], [428, "اجاره‌ام 428 پوند است و آخر هفته خانه‌ام"],
    [428, "मेरा किराया 428 है और सप्ताहांत में घर पर हूँ"], [428, "Haftada üç gün çalışıyorum ve 428 ödüyorum"], [428, "428 pounds, weekly bin day"], [450, "Rent £450. Weekly rubbish collection."], [98, "£98 and the weekly bin"], [150, "£150 for me, my mum pays the rest every week"],
  ]) assert.equal(rentAMonth(rent, String(rent), said.normalize("NFC")).value, rent, said);
});

test("a wage or a pension by the week says nothing about the rent", () => {
  for (const [rent, said] of [[500, "I earn £400 a week and my rent is £500"], [428, "My pension is £220 a week and my rent is £428"], [428, "Ich verdiene 400 Euro die Woche, meine Miete ist 428"], [428, "Je gagne 400 euros par semaine et mon loyer est de 428"], [428, "£428 (I'm paid £310 weekly)"], [428, "We take home £380 a week between us, rent £428"]]) {
    assert.equal(rentAMonth(rent, String(rent), said).value, rent, said);
  }
  for (const said of ["I'm on benefits and pay £98 a week, up to £130", "£98 a week including heating, up to £130"]) assert.equal(rentAMonth(130, "£130", said).value, 563, said);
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

test("a rent in English words", () => {
  assert.deepEqual(rentAMonth(611, "six hundred and eleven a month", "Rent's six hundred and eleven a month."), { value: 611, quote: "six hundred and eleven a month" });
  assert.equal(rentAMonth(93, "ninety-three pound a week", "Rent's ninety-three pound a week").value, 403);
  for (const said of ["I pay weekly, a hundred and ten quid", "I pay weekly, £110"]) assert.equal(rentAMonth(110, said.split(", ")[1], said).value, 477, said);
  assert.equal(rentAMonth(500, "five hundred", "five hundred").value, 500);
});

test("a reader who files the £98, or does the sum, gets the same rent on the card", () => {
  const source = "One bed in Harbour, £98 a week. We could go up to £129.50 a week.";
  for (const [now, most] of [["98", "129.5"], ["98", "130"], ["425", "561"], ["425", "98"]]) {
    const { kept } = checkFacts([{ field: "home_rent", value: now, quote: "£98 a week" }, { field: "want_rent_max", value: most, quote: "up to £129.50 a week" }], source);
    assert.deepEqual(kept.map(({ value, quote }) => [value, quote]), [[425, "£98 a week"], [561, "up to £129.50 a week"]], `${now} ${most}`);
  }
  assert.deepEqual(checkFacts([{ field: "home_rent", value: "428.50", quote: "£428.50" }], "£428.50 a month").kept.map(({ value }) => value), [429]);
});

test("the most that somebody can pay is about the next home", () => {
  for (const text of ["bis zu 600 Pfund", "nicht mehr als 600 im Monat", "Hasta 620 libras", "do 600 funtów", "en fazla 600 sterlin", "600 파운드까지", "hyd at £600", "максимум 600", "600 पाउंड तक", "no more than £600"]) assert.equal(isLimit(text), true, text);
  for (const text of ["Wir zahlen 480 Pfund", "Płacę 480 funtów", "£480 a month", "Üçüncü kat", ""]) assert.equal(isLimit(text), false, text);
});

test("all rents of a text come by the month, each with its place", () => {
  const rents = (text) => rentsIn(text).map(({ rent, start, end }) => [rent, text.slice(start, end)]);
  assert.deepEqual(rents("£98 a week and up to £600 a month"), [[425, "98 a week"], [600, "600 a month"]]);
  assert.deepEqual(rents("Haftada 114 sterlin, en fazla 700"), [[494, "114"], [700, "700"]]);
  assert.deepEqual(rents("Pago 1.050 libras al mes"), [[1050, "1.050 libras al mes"]]);
  assert.deepEqual(rents("3 beds, 2 floors"), []);
});
