// يحوّل نصاً بسيطاً إلى رياضيات عربية من اليمين لليسار كما في كتب الوزارة:
// {1/2} كسر، √{20} جذر، 0.~6 دوري، س^2 أس، L[-4;0) فترة على خط الأعداد
const AR = "٠١٢٣٤٥٦٧٨٩";
const digits = (s) => s.replace(/\d/g, (d) => AR[d]).replace(/\./g, ",");
const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const tok = (s, c = "") => `<span class="t ${c}">${s}</span>`;

function line(open, a, b, close) {
  const inf = (v) => v.includes("∞"), xa = inf(a) ? 4 : 28, xb = inf(b) ? 96 : 72;
  const dot = (v, x, full) => inf(v) ? "" : `<circle cx="${x}" cy="8" r="3" fill="${full ? "currentColor" : "#fff"}" stroke="currentColor"/><text x="${x}" y="22" text-anchor="middle">${v.startsWith("-") ? digits(v.slice(1)) + "-" : digits(v)}</text>`;
  return `<svg class="nl" viewBox="0 0 100 24" direction="ltr" role="img" aria-label="تمثيل الفترة على خط الأعداد"><path d="M2 8h96M6 5L2 8l4 3M94 5l4 3-4 3" fill="none" stroke="currentColor"/><path d="M${xa} 8H${xb}" stroke="currentColor" stroke-width="3"/>${dot(a, xa, open === "[")}${dot(b, xb, close === "]")}</svg>`;
}
const close = (s, i) => { let n = 0; for (; i < s.length; i++) { if (s[i] === "{") n++; if (s[i] === "}" && !--n) return i; } throw new Error("قوس ناقص: " + s); };

function expr(s) {
  let out = "", i = 0;
  while (i < s.length) {
    const rest = s.slice(i), group = /^(√|\^)?\{/.exec(rest);
    let m;
    if (group) {
      const a = i + group[0].length - 1, b = close(s, a), body = s.slice(a + 1, b);
      if (group[1] === "√") out += `<span class="rt"><svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-label="جذر"><path d="M0 .5L5 19L8 11L10 12.5" vector-effect="non-scaling-stroke"/></svg><span>${expr(body)}</span></span>`;
      else if (group[1] === "^") out += `<sup>${expr(body)}</sup>`;
      else { let n = 0, k = [...body].findIndex((c) => { if (c === "{") n++; if (c === "}") n--; return c === "/" && !n; }); out += `<span class="fr"><span>${expr(body.slice(0, k))}</span><span>${expr(body.slice(k + 1))}</span></span>`; }
      i = b + 1;
    } else if ((m = /^\^([\d\u0621-\u064A])/.exec(rest))) { out += `<sup>${digits(m[1])}</sup>`; i += m[0].length; }
    else if ((m = /^(\d+(?:\.\d*)?)(?:~(\d+))?(\.\.\.)?/.exec(rest))) { out += tok(digits(m[1]) + (m[2] ? `<span class="bar">${digits(m[2])}</span>` : "") + (m[3] ?? ""), "n"); i += m[0].length; }
    else if ((m = /^[\u0600-\u06FF]+/.exec(rest))) { out += tok(m[0]); i += m[0].length; }
    else { out += tok(esc(s[i]), s[i] === "π" ? "pi" : ""); i++; }
  }
  return `<span class="x">${out}</span>`;
}
export const math = (s) => s.split(/(L[[(][^\])]*[\])])|(\s+)/).filter(Boolean).map((w) => {
  const l = /^L([[(])(.*);(.*)([\])])$/.exec(w);
  return l ? line(l[1], l[2], l[3], l[4]) : /^\s+$/.test(w) ? " " : /^[\u0600-\u06FF:.]+$/.test(w) ? w : expr(w);
}).join("");
