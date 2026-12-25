// "Not" in many languages: whether a text has one, and what it does to the place that the text names.

import { test } from "node:test";
import assert from "node:assert/strict";
import { isForIt, isOnlyNot, saysNot, turnsDown } from "../src/lib/not.js";

test("a not, a never and a without are seen in every language of the site", () => {
  for (const text of [
    "No tenemos mascotas.", "Nie mamy psa.", "Non abbiamo animali.", "Não temos animais.", "У нас нет животных.", "ما حیوان خانگی نداریم.", "हमारे पास कोई पालतू जानवर नहीं है।", "Meillä ei ole lemmikkejä.", "Wir haben keine Haustiere.",
    "Nous n’avons pas d’animaux.", "不养宠物", "반려동물은 없어요.", "Nu avem animale.", "Evcil hayvanımız yok.", "Нямаме домашни любимци.", "אין לנו חיות מחמד", "ليس لدينا حيوانات", "Chúng tôi không nuôi thú cưng", "ペットはいません", "Ohne Aufzug, bitte.",
  ]) assert.ok(saysNot(text), text);
  for (const text of ["Wir haben einen Hund.", "Tenemos un perro.", "On a un chat.", "Mamy kota.", "Meillä on kissa.", "У нас є кіт.", "고양이를 키워요.", "Noi avem un câine.", "Nos encanta Harbour.", "Northgate, bitte.", "我们有一只猫"]) assert.ok(!saysNot(text), text);
});

test("a not alone does not tell what it denies", () => {
  for (const text of ["keine", "Nein.", "no", "pas", "нет", "不"]) assert.ok(isOnlyNot(text), text);
  for (const text of ["keine Haustiere", "no pets", "pas d'animaux", "нет животных", "不养宠物", "Balkon", ""]) assert.ok(!isOnlyNot(text), text);
});

test("a place that somebody turns down, and one that they speak for with a not", () => {
  for (const text of [
    "Emme halua asua Harbourissa.", "No queremos vivir en Ropewalks.", "Nie chcemy mieszkać w Harbour.", "Harbour kommt für uns nicht mehr in Frage.", "Harbour, trop bruyant pour nous.", "Hill on meille liian jyrkkä.", "Harbour ist uns zu laut.",
    "नमस्ते, हमें Harbour पसंद नहीं है।", "我们不想住在Harbour。", "Harbour'da yaşamak istemiyoruz.", "نمی‌خواهیم در Harbour زندگی کنیم.", "We willen niet in Harbour wonen.",
  ]) { assert.ok(turnsDown(text), text); assert.ok(!isForIt(text), text); }
  for (const text of ["No queremos irnos de Harbour.", "Emme halua muuttaa pois Harbourista.", "Wir möchten Harbour nicht verlassen.", "Harbour ne serait pas mal.", "Nie mamy nic przeciwko Harbour.", "Nicht nur Harbour, auch Hill.", "Warum nicht Hill."]) { assert.ok(isForIt(text), text); assert.ok(!turnsDown(text), text); }
  // Nothing is turned down here, and a not about something else decides nothing.
  for (const text of ["Millrace ginge auch.", "Preferiríamos Millrace.", "Harbour ohne Aufzug wäre in Ordnung.", "Harbour ist nicht zu teuer."]) { assert.ok(!turnsDown(text), text); assert.ok(!isForIt(text), text); }
});
