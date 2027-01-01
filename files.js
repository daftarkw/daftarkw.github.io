// ترتيب ملفات الوزارة: كل نموذج مع إجابته، والأحدث أولاً
export const norm = (s) => s.replace(/[\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
  .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).toLowerCase();
export const hasAnswer = (i) => (i.kind === "exam" || i.kind === "sheet") && /اجاب|(^|[\s(])(ال)?حل(ول)?(?=[\s)]|$)/.test(norm(i.title));

const LABELS = /^(اجاب.*|اسئله|حل|حلول|مع|و)$/;
const key = (i, loose) => i.term + i.kind + [...new Set(norm(i.title).split(/[^\p{L}\d]+/u).map((w) => w.replace(/^(لل|ال)(?=..)/, "")).filter((w) => w && !LABELS.test(w) && !(loose && w === "نموذج")))].sort().join(" ");
const year = (i) => [...new Set(norm(i.title).match(/20\d\d/g) ?? [])].sort().join("-");

// [{ term, year, rows: [{ title, file, answer }] }]
export function groupFiles(items) {
  const rows = [];
  let left = items;
  const pair = (file, answer) => { rows.push({ title: file.title, file, answer }); left = left.filter((i) => i !== file && i !== answer); };
  // الوزارة ترفع الإجابة بعد نموذجها مباشرة، وهذا يفرّق بين العناوين المتكررة
  items.forEach((i, n) => { const next = items[n + 1]; if (next && !hasAnswer(i) && hasAnswer(next) && key(i, true) === key(next, true)) pair(i, next); });
  // ثم التطابق الوحيد بالاسم. المرة الثانية تتجاهل كلمة "نموذج" لأنها تُكتب أحياناً مع الإجابة فقط
  for (const loose of [false, true]) for (const same of Map.groupBy(left, (i) => key(i, loose)).values()) {
    const answers = same.filter(hasAnswer), questions = same.filter((i) => !hasAnswer(i));
    if (answers.length === 1 && questions.length === 1) pair(questions[0], answers[0]);
  }
  rows.push(...left.map((i) => ({ title: i.title, file: i })));
  return [...Map.groupBy(rows, (r) => `${r.file.term}/${year(r.file)}`)]
    .map(([k, rs]) => ({ term: +k[0], year: k.slice(2), rows: rs.sort((a, b) => norm(a.title).localeCompare(norm(b.title), "ar", { numeric: true })) }))
    .sort((a, b) => a.term - b.term || b.year.localeCompare(a.year));
}
