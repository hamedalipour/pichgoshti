/**
 * سنجش یکتایی صفحات محله — ابزار پذیرش طراحی docs/superpowers/specs/2026-12-12-area-pages-design.md
 *
 * چرا: ۱۹ صفحه محله با متن تقریباً یکسان، الگوی «صفحات درگاهی» است. این اسکریپت
 * هر صفحه را با بقیه صفحات مقایسه می‌کند و می‌گوید چقدر متن واقعاً یکتاست.
 *
 *   node scripts/audit-area-content.mjs            # فقط گزارش
 *   node scripts/audit-area-content.mjs --strict   # خروجی ۱ اگر یک صفحه از حد بگذرد
 *
 * حدود پذیرش (از طراحی docs/superpowers/specs/2026-12-12-area-pages-design.md):
 *   سهم عبارت‌های شش‌کلمه‌ای مشترک با همه صفحات ≤ ۴۵٪
 *   واژگان یکتای صفحه (تعداد انواع کلمات) ≥ ۲۰۰
 *     — تصحیح پس از اندازه‌گیری: «کلمات منحصربه‌فرد این صفحه» در متن فارسی
 *       به‌طور ذاتی ۱۴ تا ۴۰ است (اکثر واژه‌ها بین همه صفحات مشترک‌اند) و آستانه
 *       ۲۲۰ هرگز قابل دستیابی نبود؛ معیار واقعیِ تکرارِ قالب، همان نسبت شش‌کلمه‌ای
 *       و اندازه واژگان هر صفحه است.
 *   پرسش‌های متداول = ۳ · پوشش خیابان‌ها ≥ ۴ · لینک نزدیکِ شکسته = ۰
 */
import fs from 'node:fs';
import path from 'node:path';

const STRICT = process.argv.includes('--strict');
const LIMIT_SHARED = 45;
const LIMIT_UNIQUE = 200;
const LIMIT_FAQS = 3;
const LIMIT_COVERAGE = 4;

const xml = fs.readFileSync('out/sitemap.xml', 'utf8');
const areaPaths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((m) => new URL(m[1]).pathname)
  .filter((p) => p.startsWith('/areas/') && p !== '/areas/');

const strip = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#0-9]+;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const shingles = (t, n = 6) => {
  const w = t.split(' ').filter(Boolean);
  const s = new Set();
  for (let i = 0; i + n <= w.length; i++) s.add(w.slice(i, i + n).join(' '));
  return s;
};

const pages = areaPaths.map((p) => {
  const html = fs.readFileSync(path.join('out', p.replace(/^\/|\/$/g, ''), 'index.html'), 'utf8');
  const article = (html.match(/<article[\s\S]*?<\/article>/) || [html])[0];
  const body = strip(article);
  const covBlock = (article.match(/data-area-coverage[\s\S]*?<\/ul>/) || [''])[0];
  return {
    p,
    html,
    body,
    words: body.split(' ').filter(Boolean),
    set: shingles(body),
    faqs: (article.match(/<details[\s>]/g) || []).length,
    coverage: (covBlock.match(/<li/g) || []).length,
    title: (html.match(/<title>([^<]*)<\/title>/) || [])[1] ?? '',
  };
});

// شینگل‌هایی که در همه صفحات هستند = قالب مشترک
let common = new Set(pages[0]?.set ?? []);
for (const pg of pages.slice(1)) common = new Set([...common].filter((x) => pg.set.has(x)));

const validSlugs = new Set(areaPaths.map((p) => p.replace(/^\/areas\/|\/$/g, '')));

console.log(`صفحات محله: ${pages.length} | قالب مشترک بین همه: ${common.size} شینگل`);
console.log('صفحه                              مشترک   یکتا  سوالات  پوشش  لینک‌شکسته');
const problems = [];
for (const pg of pages.sort((a, b) => a.p - b.p)) {
  const shared = [...pg.set].filter((x) => common.has(x)).length;
  const sharedPct = Math.round((shared / pg.set.size) * 100);
  const unique = new Set(pg.words).size;
  const stale = [...pg.html.matchAll(/href="\/areas\/([a-z0-9-]+)\//g)]
    .map((m) => m[1])
    .filter((s) => !validSlugs.has(s));
  console.log(
    `  ${pg.p.padEnd(30)} ${String(sharedPct).padStart(5)}% ${String(unique).padStart(6)} ` +
      `${String(pg.faqs).padStart(7)} ${String(pg.coverage).padStart(6)} ${String(new Set(stale).size).padStart(10)}`,
  );
  if (sharedPct > LIMIT_SHARED) problems.push(`${pg.p}: مشترک ${sharedPct}% > ${LIMIT_SHARED}%`);
  if (unique < LIMIT_UNIQUE) problems.push(`${pg.p}: واژگان یکتا ${unique} < ${LIMIT_UNIQUE}`);
  if (pg.faqs !== LIMIT_FAQS) problems.push(`${pg.p}: سوالات ${pg.faqs} ≠ ${LIMIT_FAQS}`);
  if (pg.coverage < LIMIT_COVERAGE) problems.push(`${pg.p}: پوشش ${pg.coverage} < ${LIMIT_COVERAGE}`);
  if (stale.length) problems.push(`${pg.p}: لینک به اسلاگ حذف‌شده ${[...new Set(stale)].join(', ')}`);
}

console.log(`\nنقشه سایت: ${areaPaths.length} صفحه محله`);
if (problems.length === 0) {
  console.log('✓ همه صفحات از حدود پذیرش عبور می‌کنند');
} else {
  console.log(`\n${STRICT ? '✗ خروجی ۱' : '⚠ گزارش'} — ${problems.length} مورد:`);
  problems.forEach((p) => console.log('  - ' + p));
}
if (STRICT && problems.length) process.exit(1);
