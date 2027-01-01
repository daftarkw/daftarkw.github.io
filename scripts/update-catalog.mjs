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
const jobs = [];
for (const stage of await lookup(`EducationStages/${TYPE}`))
  for (const grade of await lookup(`EducationGrades/${stage.value}`))
    if (GRADES.includes(+grade.value)) jobs.push({ stage, grade });

async function loadGrade({ stage, grade }) {
  const subjects = [];
  for (const subject of await lookup(`EducationSubjects/${grade.value}`)) {
    const items = [];
    for (const term of [1, 2]) {
      const r = await call("/api/librarysearch", {
        BooksFor: 1, MoeYear: 2023, Term: term,
        EducationTypeID: TYPE, EducationStageID: +stage.value,
        EducationGradeID: +grade.value, EducationSubjectID: +subject.value,
      });
      for (const b of r.books) items.push({ kind: "book", term, id: b.bookFileID, title: clean(b.fileDescription) });
      for (const e of r.examFiles) items.push({ kind: e.examFileType === 2 ? "sheet" : "exam", term, id: e.educationExamFileID, title: clean(e.fileDescription) });
      for (const v of r.videos) items.push({ kind: "video", term, id: v.videoUrl, title: clean(v.description) });
    }
    if (items.length) subjects.push({ name: clean(subject.text), items });
  }
  return { id: +grade.value, stage: clean(stage.text), name: clean(grade.text), subjects };
}

// 4 طلبات متزامنة فقط حتى لا نضغط على خادم الوزارة
const loaded = [];
let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (next < jobs.length) {
    const i = next++;
    loaded[i] = await loadGrade(jobs[i]);
  }
}));
const grades = loaded.sort((a, b) => GRADES.indexOf(a.id) - GRADES.indexOf(b.id));
assert.equal(grades.filter((g) => g.subjects.length).length, 12, "صف ناقص");

const all = grades.flatMap((g) => g.subjects.flatMap((s) => s.items));
// لا نستبدل الفهرس السليم بفهرس ناقص إذا تغيّر موقع الوزارة
assert(all.filter((i) => i.kind === "book").length > 100, "عدد الكتب أقل من المتوقع");
assert(all.every((i) => i.id && i.title), "ملف بدون رقم أو عنوان");
await writeFile("data/catalog.json", JSON.stringify({ updated: new Date().toISOString().slice(0, 10), grades }));
console.log("book/exam/sheet/video:", ...["book", "exam", "sheet", "video"].map((k) => all.filter((i) => i.kind === k).length));
