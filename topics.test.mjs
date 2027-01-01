// node topics.test.mjs : يحسب إجابة كل سؤال من نصه بطريقة مستقلة ويقارنها بالإجابة المكتوبة
import assert from "node:assert/strict";
import { topics, rng } from "./topics.js";

const nums = (s) => (s.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
const js = (s) => s.replace(/\|([^|]+)\|/g, "Math.abs($1)").replace(/log_(\d)\(([^)]+)\)/, "Math.log($2)/Math.log($1)")
  .replace(/x\^/g, "x**").replace(/(\d)\^/g, "$1**").replace(/²/g, "**2").replace(/³/g, "**3").replace(/×/g, "*").replace(/÷/g, "/")
  .replace(/(\d)x/g, "$1*x").replace(/\)(?=[(x])/g, ")*").replace(/(^|[\s(])-(\d+)(?=\*?x|\s|\))/g, "$1-$2").replace(/-x\*\*/g, "-1*x**").replace(/(\d)\(/g, "$1*(");
const ev = (s, x) => Function("x", `return ${js(s)}`)(x);
const near = (a, b, m) => assert(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a)), `${m}: ${a} != ${b}`);

const counts = {};
for (const t of topics) for (let seed = 0; seed < 400; seed++) {
  const { q, steps } = t.make(rng(seed)), a = steps.at(-1), m = `${t.name}: ${q} => ${a}`;
  assert(!/NaN|undefined|Infinity|--|\+ -/.test([q, ...steps].join(" | ")), m + steps);
  if (/^GCF/.test(q)) {
    const [x, y] = nums(q), [g, l] = nums(a);
    let d = x; while (x % d || y % d) d--;
    let k = x; while (k % y) k += x;
    assert.deepEqual([g, l], [d, k], m);
  } else if (/\(R/.test(a)) { const [x, y] = nums(q.replace("÷", " ")), [c, r] = nums(a); assert(c * y + r === x && r < y, m); }
  else if (/^c²/.test(q)) { const s = q.match(/(\d+)² \+ (\d+)²/); near(Math.hypot(+s[1], +s[2]), nums(a)[0], m); }
  else if (/^A\(/.test(q)) { const [x, y, z, w] = nums(q); near((w - y) / (z - x), ev(a.slice(4)), m); }
  else if (/a\(\d+\)/.test(q)) { const [x, y, , n] = nums(q); let v = x; for (let i = 1; i < n; i++) v += y - x; near(v, nums(a)[1], m); }
  else if (/^</.test(q)) { const [x, y, z, w] = nums(q); near(x * z + y * w, +a, m); }
  else if (/^f\(x\)/.test(q)) {
    const f = q.slice(7).split(" , ")[0], d = (x) => (ev(f, x + 1e-4) - ev(f, x - 1e-4)) / 2e-4;
    if (/max/.test(q)) { const [M, N] = nums(a); assert(d(M - .1) > 0 && d(M + .1) < 0 && d(N - .1) < 0 && d(N + .1) > 0, m); }
    else for (const x of [-2, .5, 3]) assert(Math.abs(d(x) - ev(a.slice(8), x)) < 1e-4, m);
  } else if (/x/.test(a) && !/x =/.test(a)) for (const x of [1.3, 2, -1.7]) near(ev(q.split(" = ")[0], x), ev(a, x), m);
  else if (/x =/.test(a)) for (const x of nums(a)) near(...q.split(" = ").map((s) => ev(s, x)), m);
  else near(ev(q.replace("%", "/100").replace(" = ?", "")), ev(a.split("=").at(-1)), m);
  counts[t.grade] = (counts[t.grade] ?? 0) + 1;
}
assert.equal(Object.keys(counts).length, 12);
console.log("ok", topics.length, "topics x 400");
