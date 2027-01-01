import { groupFiles, hasAnswer, norm } from "./files.js";

const ELIB = "https://elibrary.moe.edu.kw/api/File/";
const KINDS = { book: "الكتاب", guide: "دليل المعلم", exam: "نماذج الاختبارات", sheet: "أوراق العمل وبنوك الأسئلة", video: "فيديوهات الشرح" };
const TERMS = { 1: "الفصل الأول", 2: "الفصل الثاني" };
const NUMBER = { 55: 1, 56: 2, 57: 3, 58: 4, 59: 5, 20: 6, 21: 7, 22: 8, 23: 9, 27: 10, 28: 11, 29: 12 };
// كتب لها حلول مرتبة للطباعة: الصف/المادة ثم اسم ملفها في solutions
const SOLVED = { "23/الرياضيات": "math-9" };
// مواد يحتوي دليل معلمها على حل تمارين كتاب الطالب (راجعنا عينة من كل مادة)
const GUIDE_SOLVES = /رياضيات|إحصاء|فيزياء|كيمياء|[أا]حياء|جيولوجيا|التربية الإسلامية|تقنية المعلومات/;
const view = document.getElementById("view"), q = document.getElementById("q"), hero = document.getElementById("hero");

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const gradeName = (g) => `الصف ${g.name}`;
const link = (...parts) => "#" + parts.map(encodeURIComponent).join("/");
const act = (href, label, cls = "") => `<a class="act ${cls}" href="${esc(href)}" target="_blank" rel="noopener">${label}</a>`;
const exam = (i) => `${ELIB}download/examfile/${encodeURIComponent(i.id)}`;

const buttons = ({ file, answer }) => file.kind === "video" ? act("https://www.youtube.com/watch?v=" + encodeURIComponent(file.id), "مشاهدة")
  : file.kind === "book" || file.kind === "guide" ? act(`${ELIB}preview/book/${encodeURIComponent(file.id)}`, "فتح") + act(`${ELIB}download/book/${encodeURIComponent(file.id)}`, "تحميل PDF")
  : answer ? act(exam(file), "الأسئلة") + act(exam(answer), "الإجابة", "ans") : hasAnswer(file) ? act(exam(file), /[اأ]سئل/.test(file.title.replace(/بنك \S+/, "")) ? "مع الإجابة" : "الإجابة", "ans") : act(exam(file), "تحميل PDF");
const list = (rows, note = () => "") => `<ul class="files">${rows.map((r) => `<li><span class="name">${esc(r.title)}${note(r)}</span>${buttons(r)}</li>`).join("")}</ul>`;
const termNote = (r) => `<small>${TERMS[r.file.term]}</small>`;
const tiles = (items) => `<div class="grades">${items.map(([href, title, sub, big]) => `<a href="${href}">${big ? `<b>${big}</b>` : ""}${esc(title)}<br><small>${esc(sub)}</small></a>`).join("")}</div>`;

// كل صفحة ترجع إلى التي قبلها: كل الصفوف ‹ الصف ‹ المادة ‹ القسم
function page(path, body) {
  document.title = [...path.map(([name]) => name).reverse(), "دفتر كو"].join(" - ");
  view.innerHTML = (path.length ? `<nav class="path" aria-label="مكانك في الموقع"><a href="#">كل الصفوف</a>${path.slice(0, -1).map(([name, href]) => `<a href="${href}">${esc(name)}</a>`).join("")}</nav><h2>${esc(path.map(([name]) => name).reverse().join("، "))}</h2>` : "") + body;
}

const home = (grades) => page([], [...Map.groupBy(grades, (g) => g.stage)].map(([stage, gs]) =>
  `<h2>${esc(stage)}</h2>${tiles(gs.map((g) => [link(g.id), gradeName(g), `${g.subjects.length} مادة`, NUMBER[g.id]]))}`).join(""));

const grade = (g) => page([[gradeName(g)]], tiles(g.subjects.map((s) => [link(g.id, s.name), s.name, `${s.items.length} ملف`])));

function subject(g, s) {
  const of = (kind) => s.items.filter((i) => i.kind === kind), rows = (kind) => groupFiles(of(kind)).flatMap((x) => x.rows);
  const solved = SOLVED[`${g.id}/${s.name}`], guide = of("guide").length, books = of("book").length;
  const more = ["exam", "sheet", "video"].filter((k) => of(k).length);
  page([[gradeName(g), link(g.id)], [s.name]], `${books ? `<h3>${KINDS.book}</h3>${list(rows("book"), termNote)}` : ""}${
    solved || guide ? `<h3>${GUIDE_SOLVES.test(s.name) ? "حل الكتاب" : KINDS.guide}</h3>` : ""}${
    solved ? `<ul class="files"><li><a class="name" href="solutions.html?b=${solved}">حل مرتب للطباعة، السؤال مع جوابه<small>الدروس الجاهزة حتى الآن</small></a><a class="act" href="solutions.html?b=${solved}">الدروس</a></li></ul>` : ""}${
    guide ? list(rows("guide"), (r) => `<small>${TERMS[r.file.term]}${GUIDE_SOLVES.test(s.name) ? '، <span class="ok">فيه حل تمارين الكتاب من الوزارة</span>' : ""}</small>`) : ""}${
    more.length ? `<h3>التدريبات والشرح</h3>${tiles(more.map((k) => [link(g.id, s.name, k), KINDS[k], `${of(k).length} ملف`]))}` : ""}`);
}

const section = (g, s, kind) => page([[gradeName(g), link(g.id)], [s.name, link(g.id, s.name)], [KINDS[kind]]],
  groupFiles(s.items.filter((i) => i.kind === kind)).map((x) => `<h3>${TERMS[x.term]}${x.year ? `، ${x.year}` : ""}</h3>${list(x.rows)}`).join(""));

function search(index, text) {
  const words = norm(text).split(/\s+/).filter(Boolean), hits = index.filter((r) => words.every((w) => r.key.includes(w)));
  page([], hits.length
    ? `<h2>${hits.length} نتيجة</h2>${list(hits.slice(0, 100), (r) => `<small>${esc(r.where)}، ${TERMS[r.file.term]}</small>`)}${hits.length > 100 ? "<p>هذه أول 100 نتيجة. أضف اسم الصف أو المادة لتضييق البحث.</p>" : ""}`
    : "<h2>لا توجد نتائج</h2><p>جرّب كلمة أقصر، مثل اسم المادة فقط.</p>");
}

fetch("data/catalog.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(({ grades, updated }) => {
  document.getElementById("updated").textContent = `آخر تحديث للفهرس: ${updated}.`;
  const index = Object.keys(KINDS).flatMap((kind) => grades.flatMap((g) => g.subjects.flatMap((s) => groupFiles(s.items.filter((i) => i.kind === kind)).flatMap((x) => x.rows).map((r) => {
    const where = `${s.name}، ${gradeName(g)}`;
    return { ...r, where, key: norm(`${r.title} ${where} ${KINDS[kind]} ${r.answer || hasAnswer(r.file) || (kind === "guide" && GUIDE_SOLVES.test(s.name)) ? "حل حلول اجابه" : ""}`) };
  }))));
  const render = () => {
    const [id, name, kind] = location.hash.slice(1).split("/").map(decodeURIComponent);
    const g = grades.find((x) => x.id === +id), s = g?.subjects.find((x) => x.name === name);
    hero.hidden = Boolean(g || q.value.trim());
    if (q.value.trim()) search(index, q.value);
    else if (s && ["exam", "sheet", "video"].includes(kind)) section(g, s, kind);
    else if (s) subject(g, s);
    else if (g) grade(g);
    else home(grades);
  };
  q.addEventListener("input", render);
  addEventListener("hashchange", () => { q.value = ""; render(); scrollTo(0, 0); });
  render();
}).catch((err) => {
  console.error(err);
  view.innerHTML = '<h2>تعذّر تحميل الفهرس</h2><p>حدّث الصفحة، أو افتح <a href="https://elibrary.moe.edu.kw/StudentsLibrary">مكتبة الطالب في موقع الوزارة</a>.</p>';
});
