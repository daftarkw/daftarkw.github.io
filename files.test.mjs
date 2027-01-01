import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { groupFiles, hasAnswer, norm } from "./files.js";

const exam = (id, title) => ({ kind: "exam", term: 1, id, title });
const [now, old] = groupFiles([exam(1, "نموذج(٢) اختبار تجريبي 2026-2027"), exam(2, "إجابة نموذج(2) اختبار تجريبي 2026-2027"), exam(3, "نموذج(٣) اختبار تجريبي 2026-2027"), exam(4, "نموذج ( الأسئلة - الإجابة )")]);
assert.deepEqual(now.rows.map((r) => [r.file.id, r.answer?.id]), [[1, 2], [3, undefined]]);
assert.deepEqual([now.year, old.year, old.rows.length], ["2026-2027", "", 1]);

// على الفهرس الحقيقي: لا ملف يضيع ولا يتكرر، وكل إجابة مع سؤالها نفسه
const { grades } = JSON.parse(await readFile("data/catalog.json", "utf8"));
let pairs = 0, answers = 0;
for (const g of grades) for (const s of g.subjects) for (const kind of ["book", "guide", "exam", "sheet", "video"]) {
  const items = s.items.filter((i) => i.kind === kind), rows = groupFiles(items).flatMap((x) => x.rows);
  assert.deepEqual(rows.flatMap((r) => [r.file, r.answer]).filter(Boolean).map((i) => i.id).sort(), items.map((i) => i.id).sort());
  answers += items.filter(hasAnswer).length;
  for (const r of rows) if (r.answer) {
    pairs++;
    const digits = (i) => [...new Set(norm(i.title).match(/\d+/g))].sort().join();
    assert.equal(digits(r.file), digits(r.answer));
  }
  if (process.argv[2]) for (const r of rows) if (!r.answer && hasAnswer(r.file)) console.log(g.name, s.name, r.title);
}
console.log(`ok ${pairs} pairs of ${answers} answers`);
