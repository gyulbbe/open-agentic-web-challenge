// Pets in many languages, for the half sentences that a small model quotes and cannot turn into a yes or a no.

import { test } from "node:test";
import assert from "node:assert/strict";
import { petsIn } from "../src/lib/pets.js";

test("whether somebody has a pet", () => {
  for (const text of [
    "We have no pets", "Nie mamy psa.", "Nu avem animale.", "Nous n’avons pas d’animaux.", "Wir haben keine Haustiere.", "No tenemos mascotas.", "Não temos animais.", "Non abbiamo animali.", "У нас нет животных.", "У нас немає тварин.",
    "ما حیوان خانگی نداریم.", "हमारे पास कोई पालतू जानवर नहीं है।", "반려동물은 없어요.", "不养宠物", "Meillä ei ole lemmikkejä.", "Evcil hayvanımız yok.", "Nemáme psa.", "ليس لدينا حيوانات",
  ]) assert.equal(petsIn(text), "no", text);
  for (const text of [
    "Wir haben einen Hund", "Tenemos un gato", "On a un chat", "Mamy kota", "Meillä on kissa", "У нас є кіт", "У нас собака", "고양이가 있어요", "我们有一只猫", "Bir köpeğimiz var", "Έχουμε μια γάτα", "لدينا قطة", "یک گربه داریم", "Temos um cão", "Van egy kutyánk", "Vi har en hund",
  ]) assert.equal(petsIn(text), "yes", text);
  // "Hundert" is no dog, and "pas" is no dog in French.
  for (const text of ["fünfhundert Pfund", "pas de balcon", "Keine Treppen", "Kategorie", "ein Balkon", ""]) assert.equal(petsIn(text), undefined, text);
});
