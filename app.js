const ELIB = "https://elibrary.moe.edu.kw/api/File/";
const KINDS = { book: "الكتب", answer: "الحلول والإجابات", sheet: "أوراق العمل", exam: "الاختبارات والمراجعات", video: "فيديوهات الشرح" };
const GENERAL = "التعليم العام";
const NUMBER = { 55: 1, 56: 2, 57: 3, 58: 4, 59: 5, 20: 6, 21: 7, 22: 8, 23: 9, 27: 10, 28: 11, 29: 12 };
const view = document.getElementById("view"), q = document.getElementById("q"), hero = document.getElementById("hero");

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const norm = (s) => s.replace(/[\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").toLowerCase();
const isAnswer = (i) => (i.kind === "exam" || i.kind === "sheet") && /[إا]جاب|(^|[\s(])(ال)?حل(ول)?(?=[\s)]|$)/.test(i.title);
const url = (i) => i.kind === "video" ? "https://www.youtube.com/watch?v=" + encodeURIComponent(i.id)
  : ELIB + (i.kind === "book" ? "preview/book/" : "download/examfile/") + encodeURIComponent(i.id);
const gradeName = (g) => NUMBER[g.id] ? `الصف ${g.name}` : g.name;

const list = (items, where) => `<ul class="files">${items.map((i) => `<li><a href="${esc(url(i))}" target="_blank" rel="noopener"><span>${esc(i.title)}</span>${
  isAnswer(i) ? '<small class="ok">مع الإجابة</small>' : ""}<small>${where ? esc(where(i)) : i.term === 1 ? "الفصل الأول" : "الفصل الثاني"}</small></a></li>`).join("")}</ul>`;

function home(grades) {
  const stages = Map.groupBy(grades, (g) => g.type === GENERAL ? g.stage : `${g.type} - ${g.stage}`);
  const count = (g) => g.subjects.flatMap((s) => s.items).length;
  let html = "", more = "";
  for (const [stage, gs] of stages) {
    const big = gs.filter((g) => NUMBER[g.id]), small = gs.filter((g) => !NUMBER[g.id]);
    if (big.length) html += `<h2>${esc(stage)}</h2><div class="grades">${big.map((g) => `<a href="#${g.id}"><b>${NUMBER[g.id]}</b>${esc(gradeName(g))}<br><small>${g.subjects.length} مادة، ${count(g)} ملف</small></a>`).join("")}</div>`;
    if (small.length) more += `<h3>${esc(stage)}</h3><div class="chips">${small.map((g) => `<a href="#${g.id}">${esc(g.name)}</a>`).join("")}</div>`;
  }
  view.innerHTML = html + `<h2>مراحل وأنواع تعليم أخرى</h2>${more}`;
}

function grade(g, subjectName) {
  const s = g.subjects.find((x) => x.name === subjectName) ?? g.subjects[0];
  const groups = Map.groupBy(s.items, (i) => isAnswer(i) ? "answer" : i.kind);
  const practice = NUMBER[g.id] && /رياضيات/.test(s.name) ? `<h3>تدريبات تفاعلية</h3><p><a href="practice.html?grade=${NUMBER[g.id]}">تدريبات رياضيات مع الحل خطوة بخطوة، جاهزة للطباعة</a></p>` : "";
  view.innerHTML = `<a class="back" href="#">كل الصفوف</a><h2>${esc(gradeName(g))} <small>(${esc(g.type)})</small></h2>
    <nav class="chips" aria-label="المواد">${g.subjects.map((x) => `<a href="#${g.id}/${encodeURIComponent(x.name)}"${x === s ? ' aria-current="page"' : ""}>${esc(x.name)}</a>`).join("")}</nav>
    <h2>${esc(s.name)}</h2>${practice}${Object.entries(KINDS).map(([k, label]) => groups.has(k) ? `<h3>${label} (${groups.get(k).length})</h3>${list(groups.get(k))}` : "").join("")}`;
}

function search(rows, text) {
  const words = norm(text).split(/\s+/).filter(Boolean);
  const hits = rows.filter((r) => words.every((w) => r.key.includes(w)));
  const where = new Map(hits.map((r) => [r.item, r.where]));
  view.innerHTML = hits.length
    ? `<h2>${hits.length} نتيجة</h2>${list(hits.slice(0, 100).map((r) => r.item), (i) => where.get(i))}${hits.length > 100 ? "<p>هذه أول 100 نتيجة. أضف اسم الصف أو المادة لتضييق البحث.</p>" : ""}`
    : "<h2>لا توجد نتائج</h2><p>جرّب كلمة أقصر، مثل اسم المادة فقط.</p>";
}

fetch("data/catalog.json").then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(({ grades, updated }) => {
  document.getElementById("updated").textContent = `آخر تحديث للفهرس: ${updated}.`;
  const rows = grades.flatMap((g) => g.subjects.flatMap((s) => s.items.map((item) => {
    const where = `${s.name}، ${gradeName(g)}${g.type === GENERAL ? "" : `، ${g.type}`}`;
    return { item, where, key: norm(`${item.title} ${where} ${KINDS[item.kind]} ${isAnswer(item) ? "حل حلول اجابه" : ""}`) };
  }))).sort((a, b) => (b.item.kind === "book") - (a.item.kind === "book"));
  const render = () => {
    const [id, subject] = location.hash.slice(1).split("/");
    const g = grades.find((x) => x.id === +id);
    hero.hidden = Boolean(g || q.value.trim());
    if (q.value.trim()) search(rows, q.value);
    else if (g) grade(g, subject && decodeURIComponent(subject));
    else home(grades);
  };
  q.addEventListener("input", render);
  addEventListener("hashchange", () => { q.value = ""; render(); if (!location.hash.includes("/")) scrollTo(0, 0); });
  render();
}).catch((err) => {
  console.error(err);
  view.innerHTML = '<h2>تعذّر تحميل الفهرس</h2><p>حدّث الصفحة، أو افتح <a href="https://elibrary.moe.edu.kw/StudentsLibrary">مكتبة الطالب في موقع الوزارة</a>.</p>';
});
