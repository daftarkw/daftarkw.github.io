// يحدّث data/catalog.json من المكتبة الإلكترونية لوزارة التربية: node scripts/update-catalog.mjs
import { writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const BASE = "https://elibrary.moe.edu.kw";

async function call(path, body) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(BASE + path, {
        signal: AbortSignal.timeout(60_000),
        ...(body && { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      });
      if (!res.ok) throw new Error(`${res.status} ${path}`);
      return await res.json();
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}
const lookup = async (path) => (await call(`/api/LibraryLookups/${path}`)).data;
const clean = (s) => (s ?? "").replace(/\s+/g, " ").trim();

// التعليم العام (الحكومي) من الصف الأول إلى الثاني عشر: أرقام الصفوف بالترتيب في مكتبة الوزارة
const TYPE = 8;
const GRADES = [55, 56, 57, 58, 59, 20, 21, 22, 23, 27, 28, 29];
// من مكتبة المعلم نأخذ الأدلة فقط، لا خطط التوزيع
const GUIDE = /(كتاب|دليل)\s+المعلم|teacher.?s guide/i;
const jobs = [];
for (const stage of await lookup(`EducationStages/${TYPE}`))
  for (const grade of await lookup(`EducationGrades/${stage.value}`))
    if (GRADES.includes(+grade.value)) jobs.push({ stage, grade });

async function loadGrade({ stage, grade }) {
  const subjects = [];
  for (const subject of await lookup(`EducationSubjects/${grade.value}`)) {
    const items = [];
    for (const term of [1, 2]) {
      const query = {
        MoeYear: 2023, Term: term,
        EducationTypeID: TYPE, EducationStageID: +stage.value,
        EducationGradeID: +grade.value, EducationSubjectID: +subject.value,
      };
      // 1 مكتبة الطالب، 2 مكتبة المعلم (كتبها فقط، فالاختبارات نفسها في المكتبتين)
      const r = await call("/api/librarysearch", { ...query, BooksFor: 1 });
      const t = await call("/api/librarysearch", { ...query, BooksFor: 2 });
      for (const b of t.books) if (GUIDE.test(b.fileDescription) && !/خط[ةه]/.test(b.fileDescription)) items.push({ kind: "guide", term, id: b.bookFileID, title: clean(b.fileDescription) });
      for (const b of r.books) items.push({ kind: "book", term, id: b.bookFileID, title: clean(b.fileDescription) });
      for (const e of r.examFiles) items.push({ kind: e.examFileType === 2 ? "sheet" : "exam", term, id: e.educationExamFileID, title: clean(e.fileDescription) });
      for (const v of r.videos) items.push({ kind: "video", term, id: v.videoUrl, title: clean(v.description) });
    }
    if (items.some((i) => i.kind !== "guide")) subjects.push({ name: clean(subject.text), items });
  }
  return { id: +grade.value, stage: clean(stage.text), name: clean(grade.text), subjects };
}

// 4 طلبات متزامنة فقط حتى لا نضغط على خادم الوزارة
async function pool(list, run) {
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (next < list.length) await run(list[next], next++); }));
}
const loaded = [];
await pool(jobs, async (job, i) => { loaded[i] = await loadGrade(job); });
const grades = loaded.sort((a, b) => GRADES.indexOf(a.id) - GRADES.indexOf(b.id));
assert.equal(grades.filter((g) => g.subjects.length).length, 12, "صف ناقص");

// نحذف الكتاب المحذوف عند الوزارة (404) فقط، فخطأ 500 مؤقت عندهم في الملفات الكبيرة. ونحذف الدليل المكرر (نفس الحجم)
const size = {}, gone = new Set();
await pool(grades.flatMap((g) => g.subjects.flatMap((s) => s.items)).filter((i) => i.kind === "book" || i.kind === "guide"), async ({ id }) => {
  const r = await fetch(`${BASE}/api/File/download/book/${id}`, { headers: { Range: "bytes=0-3" }, signal: AbortSignal.timeout(20_000) }).catch(() => null);
  if (r?.status === 404) gone.add(id);
  size[id] = r?.status === 206 ? r.headers.get("content-range") : id;
  await r?.body?.cancel();
});
for (const g of grades) for (const s of g.subjects) {
  const seen = new Set();
  s.items = s.items.filter((i) => {
    if (gone.has(i.id) && (i.kind === "book" || i.kind === "guide")) return console.log("محذوف عند الوزارة:", i.id, g.name, s.name, i.title), false;
    const k = `${i.term}/${size[i.id]}`;
    return i.kind !== "guide" || (!seen.has(k) && seen.add(k));
  });
}

const all = grades.flatMap((g) => g.subjects.flatMap((s) => s.items));
// لا نستبدل الفهرس السليم بفهرس ناقص إذا تغيّر موقع الوزارة
assert(all.filter((i) => i.kind === "book").length > 100, "عدد الكتب أقل من المتوقع");
assert(all.every((i) => i.id && i.title), "ملف بدون رقم أو عنوان");
await writeFile("data/catalog.json", JSON.stringify({ updated: new Date().toISOString().slice(0, 10), grades }));
console.log("book/guide/exam/sheet/video:", ...["book", "guide", "exam", "sheet", "video"].map((k) => all.filter((i) => i.kind === k).length));
