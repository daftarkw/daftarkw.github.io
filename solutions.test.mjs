// node solutions.test.mjs : يحسب كل مساواة أو مقارنة عددية مكتوبة في الحلول ويتأكد من صحتها
import { readdirSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { math } from "./math.js";

function value(s) {
  s = s.replace(/^(هـ|.)\) /, "").replace(/^.*[\u0621-\u064A]+: /, "").replace(/(\d*)\.(\d*)~(\d+)/g, (_, a, b, c) => `${a}.${b}${c.repeat(9)}`).replace(/(-?)(\d+)\{(\d+)\/(\d+)\}/g, "$1($2+$3/$4)");
  for (let p; p !== s;) { p = s; s = s.replace(/√\{([^{}]*)\}/g, "Math.sqrt($1)").replace(/\^\{([^{}]*)\}/g, "**($1)").replace(/\{([^{}/]*)\/([^{}]*)\}/g, "(($1)/($2))"); }
  s = s.replace(/π/g, "Math.PI").replace(/\^(\d)/g, "**$1").replace(/(\d)(?=Math)/g, "$1*").replace(/×/g, "*").replace(/÷/g, "/");
  return /[\u0600-\u06FF∞∅]/.test(s) ? null : Function(`return ${s}`)();
}
const ops = { "=": (a, b) => Math.abs(a - b) < 1e-6, "≈": (a, b) => Math.abs(a - b) < 0.051, "<": (a, b) => a < b - 1e-9, ">": (a, b) => a > b + 1e-9, "≠": (a, b) => a !== b };
let checked = 0;
for (const f of readdirSync("solutions").filter((f) => f.endsWith(".json")))
  for (const l of JSON.parse(readFileSync(`solutions/${f}`)).lessons) for (const p of l.parts) for (const it of p.items) if (math(it.q)) for (const [sub, first, ...rest] of it.a) for (const row of [...(first.startsWith("=") ? [`${sub} ${first}`] : [first]), ...rest].map((t) => t.replaceAll("*", ""))) {
    assert(math(row), row);
    for (const chain of row.replace(/^(هـ|.)\) /, "").split(/ [،∴] | L[[(]/)) {
      const q = chain.split(/ ([=≈<>≤≥≠]) /);
      for (let i = 0; i + 2 < q.length; i += 2) {
        const a = value(q[i]), b = value(q[i + 2]);
        if (a === null || b === null || !ops[q[i + 1]]) continue;
        assert(ops[q[i + 1]](a, b), `${f} | ${l.title} | ${chain} (${a}, ${b})`);
        checked++;
      }
    }
  }
assert(checked > 50);
console.log("ok", checked, "checks");
