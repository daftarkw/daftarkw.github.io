# دفتر كو

موقع ثابت لطلاب المدارس الحكومية في الكويت من الصف الأول إلى الثاني عشر: تحميل الكتب، حلول التمارين، أوراق العمل والاختبارات، وتدريبات رياضيات مع الحل.

الكتب والاختبارات تُحمَّل مباشرة من [المكتبة الإلكترونية لوزارة التربية](https://elibrary.moe.edu.kw/). حلول الكتاب في `solutions/` من إعداد الموقع.

- تحديث الفهرس (عند نزول كتب جديدة): `node scripts/update-catalog.mjs`
- إضافة حل كتاب: ملف JSON في `solutions/`، ثم سطر في `SOLVED` داخل `app.js`، ثم `bash scripts/make-pdf.sh math-9`
- الفحص: `node topics.test.mjs` و `node solutions.test.mjs`
- تشغيل محلي: `python -m http.server 8123`
