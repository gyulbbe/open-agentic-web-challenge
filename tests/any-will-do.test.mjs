// Somebody who does not mind has answered the question, in any language.

import { test } from "node:test";
import assert from "node:assert/strict";
import { anyWillDo } from "../src/lib/any-will-do.js";

test("any of them will do", () => {
  for (const text of [
    "me da igual", "Da igual.", "Egal", "Ist mir egal!", "Das ist uns ganz egal", "ça m’est égal", "Peu importe", "n'importe où", "wszystko jedno", "Obojętnie", "tanto faz", "è uguale", "maakt niet uit", "Fark etmez", "Ihan sama", "ei väliä", "je mi to jedno", "svejedno", "mindegy",
    "все одно", "Мне всё равно", "без разницы", "все едно", "δεν με νοιάζει", "لا يهم", "فرقی نمی‌کند", "कोई फर्क नहीं पड़ता", "상관없어요", "어디든 괜찮아요", "どこでもいいです", "都可以", "无所谓", "đâu cũng được", "I don't mind", "Anywhere, really.", "spelar ingen roll",
  ]) assert.ok(anyWillDo(text), text);
  for (const text of ["egal wo, nur nicht Harbour", "Harbour", "me da igual Harbour o Hill", "Anywhere but the Hill", "all", "sameness", "I don't mind stairs", "", "no", "¿Da igual?..., no sé"]) assert.ok(!anyWillDo(text), text);
});
