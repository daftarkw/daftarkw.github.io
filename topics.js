// كل موضوع: الصف، الاسم، ودالة تعطي سؤالاً مع خطوات حله. r(a,b) عدد صحيح عشوائي من a إلى b.
export const rng = (seed) => (a, b) => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return a + Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a + 1));
};
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
const frac = (n, d) => { const g = gcd(n, d); return d === g ? `${n / g}` : `${n / g}/${d / g}`; };
const nz = (r, a, b) => r(a, b) || b;
const sg = (n) => (n < 0 ? `- ${-n}` : `+ ${n}`);
const par = (n) => (n < 0 ? `(${n})` : `${n}`);
const term = (c, x) => (c === 0 ? "" : ` ${c < 0 ? "-" : "+"} ${x && Math.abs(c) === 1 ? "" : Math.abs(c)}${x}`);
const poly = (cs) => { const s = cs.map(([c, x]) => term(c, x)).join("").trim(); return s.startsWith("+ ") ? s.slice(2) : s.replace(/^- /, "-"); };
const q = (text, ...steps) => ({ q: text, steps });

export const topics = [
  { grade: 1, name: "الجمع ضمن 20", make: (r) => { const a = r(2, 10), b = r(1, 10); return q(`${a} + ${b} = ?`, `${a + b}`); } },
  { grade: 1, name: "الطرح ضمن 20", make: (r) => { const b = r(1, 10), c = r(0, 10); return q(`${b + c} - ${b} = ?`, `${c}`); } },

  { grade: 2, name: "جمع عددين من رقمين", make: (r) => { const a = r(11, 79), b = r(11, 99 - a > 11 ? 99 - a : 20); return q(`${a} + ${b} = ?`, `${a % 10} + ${b % 10} = ${a % 10 + b % 10}`, `${a - a % 10} + ${b - b % 10} = ${a - a % 10 + b - b % 10}`, `${a + b}`); } },
  { grade: 2, name: "طرح عددين من رقمين", make: (r) => { const b = r(11, 60), c = r(5, 39); const a = b + c, t = b - b % 10; return q(`${a} - ${b} = ?`, `${a} - ${t} = ${a - t}`, `${a - t} - ${b % 10} = ${c}`, `${c}`); } },

  { grade: 3, name: "جدول الضرب", make: (r) => { const a = r(2, 10), b = r(2, 10); return q(`${a} × ${b} = ?`, `${a * b}`); } },
  { grade: 3, name: "القسمة", make: (r) => { const a = r(2, 10), b = r(2, 10); return q(`${a * b} ÷ ${a} = ?`, `${a} × ${b} = ${a * b}`, `${b}`); } },

  { grade: 4, name: "الضرب في عدد من رقم واحد", make: (r) => { const a = r(112, 989), b = r(3, 9), h = a - a % 100, t = a % 100 - a % 10, o = a % 10; return q(`${a} × ${b} = ?`, `${h} × ${b} = ${h * b}`, `${t} × ${b} = ${t * b}`, `${o} × ${b} = ${o * b}`, `${h * b} + ${t * b} + ${o * b} = ${a * b}`); } },
  { grade: 4, name: "القسمة مع باقٍ (الباقي R)", make: (r) => { const b = r(3, 9), c = r(12, 99), m = r(1, b - 1), a = b * c + m; return q(`${a} ÷ ${b} = ?`, `${b} × ${c} = ${b * c}`, `${a} - ${b * c} = ${m}`, `${c} (R ${m})`); } },

  { grade: 5, name: "الضرب في عدد من رقمين", make: (r) => { const a = r(23, 98), b = r(12, 89), o = b % 10, t = b - o; return q(`${a} × ${b} = ?`, `${a} × ${o} = ${a * o}`, `${a} × ${t} = ${a * t}`, `${a * o} + ${a * t} = ${a * b}`); } },
  { grade: 5, name: "جمع الكسور العشرية", make: (r) => { const a = r(105, 999), b = r(11, 99); return q(`${(a / 100).toFixed(2)} + ${(b / 10).toFixed(1)} = ?`, `${(a / 100).toFixed(2)} + ${(b / 10).toFixed(2)}`, `${((a + b * 10) / 100).toFixed(2)}`); } },

  { grade: 6, name: "جمع الكسور وطرحها", make: (r) => { let b = r(2, 9), d = r(2, 9); if (b === d) d++; const a = r(1, b - 1), c = r(1, d - 1), l = b * d / gcd(b, d), x = a * l / b, y = c * l / d, plus = x < y || r(0, 1); const n = plus ? x + y : x - y, s = plus ? "+" : "-"; return q(`${a}/${b} ${s} ${c}/${d} = ?`, `${x}/${l} ${s} ${y}/${l} = ${n}/${l}`, frac(n, l)); } },
  { grade: 6, name: "العامل المشترك الأكبر (GCF) والمضاعف المشترك الأصغر (LCM)", make: (r) => { const g = r(2, 9), a = g * r(2, 6), b = a + g * r(1, 5), k = gcd(a, b); return q(`GCF(${a}, ${b}) = ?   LCM(${a}, ${b}) = ?`, `GCF = ${k}`, `LCM = ${a} × ${b} ÷ ${k}`, `${k} , ${a * b / k}`); } },

  { grade: 7, name: "العمليات على الأعداد الصحيحة", make: (r) => { const a = nz(r, -12, 12), b = nz(r, -9, 9), c = nz(r, -9, 9); return q(`${a} + ${par(b)} × ${par(c)} = ?`, `${par(b)} × ${par(c)} = ${b * c}`, `${a} + ${par(b * c)} = ${a + b * c}`); } },
  { grade: 7, name: "حل معادلة من خطوتين", make: (r) => { const a = r(2, 9), x = nz(r, -9, 9), b = nz(r, -15, 15), c = a * x + b; return q(`${a}x ${sg(b)} = ${c}`, `${a}x = ${c} ${sg(-b)}`, `${a}x = ${a * x}`, `x = ${x}`); } },
  { grade: 7, name: "النسبة المئوية من عدد", make: (r) => { const p = 5 * r(1, 19), n = 20 * r(2, 30); return q(`${p}% × ${n} = ?`, `${p}/100 × ${n}`, `${p * n / 100}`); } },

  { grade: 8, name: "نظرية فيثاغورث", make: (r) => { const t = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]][r(0, 3)], k = r(1, 4), [a, b, c] = t.map((x) => x * k); return q(`c² = ${a}² + ${b}² , c = ?`, `c² = ${a * a} + ${b * b} = ${c * c}`, `c = √${c * c}`, `c = ${c}`); } },
  { grade: 8, name: "ضرب الأعداد النسبية", make: (r) => { const b = r(2, 9), d = r(2, 9), a = nz(r, -9, 9), c = -r(1, 9); return q(`(${a}/${b}) × (${c}/${d}) = ?`, `(${par(a)} × ${par(c)}) / (${b} × ${d})`, `${a * c}/${b * d}`, frac(a * c, b * d)); } },
  { grade: 8, name: "ضرب حدّيتين", make: (r) => { const a = nz(r, -9, 9), b = nz(r, -9, 9); return q(`(x ${sg(a)})(x ${sg(b)}) = ?`, `x² ${sg(b)}x ${sg(a)}x ${sg(a * b)}`.replace(/ 1x/g, " x"), poly([[1, "x²"], [a + b, "x"], [a * b, ""]])); } },

  { grade: 9, name: "تحليل ثلاثية الحدود", make: (r) => { const a = nz(r, -9, 9), b = nz(r, -9, 9); return q(`${poly([[1, "x²"], [a + b, "x"], [a * b, ""]])} = (    )(    )`, `${par(a)} × ${par(b)} = ${a * b}`, `${par(a)} + ${par(b)} = ${a + b}`, `(x ${sg(a)})(x ${sg(b)})`); } },
  { grade: 9, name: "ميل المستقيم المار بنقطتين", make: (r) => { const a = r(-6, 6), b = r(-6, 6), c = a + r(1, 6), d = r(-9, 9); return q(`A(${a}, ${b}) , B(${c}, ${d}) , m = ?`, `m = (${d} - ${par(b)}) / (${c} - ${par(a)})`, `m = ${d - b}/${c - a}`, `m = ${frac(d - b, c - a)}`); } },

  { grade: 10, name: "معادلة القيمة المطلقة", make: (r) => { const a = nz(r, -9, 9), b = r(1, 12); return q(`|x ${sg(a)}| = ${b}`, `x ${sg(a)} = ${b}   ,   x ${sg(a)} = ${-b}`, `x = ${b - a}   ,   x = ${-b - a}`); } },
  { grade: 10, name: "حل المعادلة التربيعية بالقانون", make: (r) => { const a = r(1, 3), m = r(-7, 5), n = m + r(1, 6), b = -a * (m + n), c = a * m * n, D = b * b - 4 * a * c; return q(`${poly([[a, "x²"], [b, "x"], [c, ""]])} = 0`, `Δ = b² - 4ac = ${par(b)}² - 4 × ${a} × ${par(c)} = ${D}`, `x = (${-b} ± √${D}) / ${2 * a} = (${-b} ± ${Math.sqrt(D)}) / ${2 * a}`, `x = ${n}   ,   x = ${m}`); } },
  { grade: 10, name: "الحد النوني في المتتالية الحسابية", make: (r) => { const a = r(-9, 12), d = nz(r, -6, 9), n = r(10, 30); return q(`${a} , ${a + d} , ${a + 2 * d} , ...   a(${n}) = ?`, `d = ${a + d} - ${par(a)} = ${d}`, `a(n) = a₁ + (n - 1)d = ${a} + ${n - 1} × ${par(d)}`, `a(${n}) = ${a + (n - 1) * d}`); } },

  { grade: 11, name: "المعادلات اللوغاريتمية", make: (r) => { const b = r(2, 5), k = r(1, 3), a = nz(r, -9, 9); return q(`log_${b}(x ${sg(a)}) = ${k}`, `x ${sg(a)} = ${b}^${k} = ${b ** k}`, `x = ${b ** k - a}`); } },
  { grade: 11, name: "المعادلات الأسية", make: (r) => { const b = r(2, 5), k = r(2, 4), a = nz(r, -6, 6); return q(`${b}^(x ${sg(a)}) = ${b ** k}`, `${b}^(x ${sg(a)}) = ${b}^${k}`, `x ${sg(a)} = ${k}`, `x = ${k - a}`); } },
  { grade: 11, name: "الضرب الداخلي لمتجهين", make: (r) => { const [a, b, c, d] = [0, 0, 0, 0].map(() => r(-9, 9)); return q(`<${a}, ${b}> · <${c}, ${d}> = ?`, `${par(a)} × ${par(c)} + ${par(b)} × ${par(d)}`, `${a * c} + ${par(b * d)}`, `${a * c + b * d}`); } },

  { grade: 12, name: "مشتقة كثيرة حدود", make: (r) => { const a = nz(r, -6, 6), b = nz(r, -9, 9), c = nz(r, -9, 9); return q(`f(x) = ${poly([[a, "x³"], [b, "x²"], [c, "x"]])} , f'(x) = ?`, `f'(x) = 3 × ${par(a)}x² + 2 × ${par(b)}x ${sg(c)}`, `f'(x) = ${poly([[3 * a, "x²"], [2 * b, "x"], [c, ""]])}`); } },
  { grade: 12, name: "القيم القصوى المحلية", make: (r) => { const m = r(-4, 3), n = m + 2 * r(1, 3), b = -3 * (m + n) / 2, c = 3 * m * n; return q(`f(x) = ${poly([[1, "x³"], [b, "x²"], [c, "x"]])} , max = ? , min = ?`, `f'(x) = ${poly([[3, "x²"], [2 * b, "x"], [c, ""]])} = 0`, `3(x ${sg(-m)})(x ${sg(-n)}) = 0`.replace(/\(x \+ 0\)/, "x"), `max: x = ${m}   ,   min: x = ${n}`); } },
];
