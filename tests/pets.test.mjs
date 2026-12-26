// Pets in many languages, for the half sentences that a small model quotes and cannot turn into a yes or a no.

import { test } from "node:test";
import assert from "node:assert/strict";
import { aboutPermission, forbids, petsIn, reasonsIn } from "../src/lib/pets.js";

test("whether somebody has a pet", () => {
  for (const text of [
    "We have no pets", "Nie mamy psa.", "Nu avem animale.", "Nous n’avons pas d’animaux.", "Wir haben keine Haustiere.", "No tenemos mascotas.", "Não temos animais.", "Non abbiamo animali.", "У нас нет животных.", "У нас немає тварин.",
    "ما حیوان خانگی نداریم.", "हमारे पास कोई पालतू जानवर नहीं है।", "반려동물은 없어요.", "不养宠物", "Meillä ei ole lemmikkejä.", "Evcil hayvanımız yok.", "Nemáme psa.", "ليس لدينا حيوانات",
  ]) assert.equal(petsIn(text), "no", text);
  for (const text of [
    "Wir haben einen Hund", "Tenemos un gato", "On a un chat", "Mamy kota", "Meillä on kissa", "У нас є кіт", "У нас собака", "고양이가 있어요", "我们有一只猫", "Bir köpeğimiz var", "Έχουμε μια γάτα", "لدينا قطة", "یک گربه داریم", "Temos um cão", "Van egy kutyánk", "Vi har en hund",
  ]) assert.equal(petsIn(text), "yes", text);
  // Hindi in Latin letters, Tagalog, Swahili, Welsh, Latvian, Estonian and a Dutch cat.
  for (const text of ["Hamare paas ek kutta hai", "May aso kami", "Tuna mbwa mmoja", "Mae gennym ni gi", "Mums ir kaķis", "Meil on kass", "Wij hebben een kat"]) assert.equal(petsIn(text), "yes", text);
  for (const text of ["Koi janwar nahi hai", "Wala kaming aso", "Hatuna mbwa", "Mums nav suņa"]) assert.equal(petsIn(text), "no", text);
  // "Kat" is a floor in Turkish and Croatian, "ci" is "us" in Italian, and "pies" are feet in Spanish.
  for (const text of ["Üçüncü kat", "treći kat bez lifta", "Ci serve un giardino", "Me duelen los pies", "Der Mieter kassiert"]) assert.equal(petsIn(text), undefined, text);
  // "Hundert" is no dog, and "pas" is no dog in French.
  for (const text of ["fünfhundert Pfund", "pas de balcon", "Keine Treppen", "Kategorie", "ein Balkon", ""]) assert.equal(petsIn(text), undefined, text);
});

test("what a landlord allows is another matter than what somebody has", () => {
  for (const text of ["Pets are allowed here", "Haustiere sind erlaubt", "Şimdiki evimde evcil hayvana izin yok", "Les animaux y sont interdits", "Se admiten mascotas"]) assert.equal(aboutPermission(text), true, text);
  for (const text of ["We have a dog", "Mamy starego kota", "Nous avons deux chats"]) assert.equal(aboutPermission(text), false, text);
  for (const text of ["Les animaux y sont interdits", "Husdyr er forbudt", "禁止养宠物", "Zwierzęta są zakazane"]) assert.equal(forbids(text), true, text);
  for (const text of ["Haustiere sind erlaubt", "Wir haben keine Haustiere", "Pets are allowed"]) assert.equal(forbids(text), false, text);
});

test("what follows a because is told of something else", () => {
  // "Our dog lives with my parents because we may not have animals here": a dog, and a rule.
  assert.deepEqual(reasonsIn("Vår hund bor hos mina föräldrar eftersom vi inte får ha djur här").map(({ said }) => said.trim()), ["Vår hund bor hos mina föräldrar", "eftersom vi inte får ha djur här"]);
  assert.equal(reasonsIn("Wir haben einen Hund").length, 1);
});
