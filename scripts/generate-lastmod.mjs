/**
 * تولید نقشه lastmod واقعی برای sitemap.
 *
 * چرا: اگر همه URLها یک lastmod مشترک داشته باشند، گوگل آن را جدی نمی‌گیرد.
 * این اسکریپت تاریخ آخرین کامیت فایل منبع هر صفحه را از گیت می‌خواند و در
 * content/lastmod.json می‌نویسد تا sitemap.ts از آن استفاده کند.
 *
 * پیش‌نیاز: fetch-depth: 0 در ورک‌فلو (وگرنه تاریخ‌ها بی‌معنی می‌شوند).
 * اجرا: npm run lastmod  (به‌صورت خودکار قبل از build اجرا می‌شود)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const OUT = path.join(ROOT, 'content', 'lastmod.json');
const BASELINE = '2026-09-26';

/** آخرین تاریخ کامیت یک فایل (ISO با ساعت) یا null */
function gitDate(file) {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', file], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return out && !Number.isNaN(Date.parse(out)) ? out : null;
  } catch {
    return null;
  }
}

const latest = (...dates) =>
  dates.filter(Boolean).sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1) ?? BASELINE;

/** slugهای داخل یک فایل data را پیدا می‌کند (برای areas که چند slug در یک فایل است) */
function slugsIn(file) {
  try {
    const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    return [...src.matchAll(/slug:\s*['"]([a-z0-9-]+)['"]/g)].map((m) => m[1]);
  } catch {
    return [];
  }
}

const map = {};

// ── صفحات ثابت ────────────────────────────────────────────────────────────────
const staticPages = {
  '': ['src/app/page.tsx', 'content/site.json'],
  'services/': ['src/app/services/page.tsx'],
  'brands/': ['src/app/brands/page.tsx'],
  'areas/': ['src/app/areas/page.tsx'],
  'prices/': ['src/app/prices/page.tsx', 'content/prices.json'],
  'blog/': ['src/app/blog/page.tsx'],
  'faq/': ['src/app/faq/page.tsx', 'content/faqs.json'],
  'about/': ['src/app/about/page.tsx'],
  'contact/': ['src/app/contact/page.tsx', 'content/site.json'],
  'terms/': ['src/app/terms/page.tsx'],
};
for (const [p, files] of Object.entries(staticPages)) {
  map['/' + p] = latest(...files.map(gitDate));
}

// ── خدمات ────────────────────────────────────────────────────────────────────
const servicesIndex = path.join(ROOT, 'src/data/services/index.ts');
const services = fs
  .readdirSync(path.dirname(servicesIndex))
  .filter((f) => f.endsWith('.ts') && !['index.ts', 'types.ts'].includes(f))
  .map((f) => f.replace(/\.ts$/, ''));
for (const slug of services) {
  map[`/services/${slug}/`] = latest(
    gitDate(`src/data/services/${slug}.ts`),
    gitDate('src/app/services/[slug]/page.tsx'),
  );
}

// ── برندها ───────────────────────────────────────────────────────────────────
const brandsDir = path.join(ROOT, 'src/data/brands');
const brands = fs
  .readdirSync(brandsDir)
  .filter((f) => f.endsWith('.ts') && !['index.ts', 'types.ts'].includes(f))
  .map((f) => f.replace(/\.ts$/, ''));
for (const slug of brands) {
  map[`/brands/${slug}/`] = latest(gitDate(`src/data/brands/${slug}.ts`));
}

// ── مناطق: چند slug در سه فایل ────────────────────────────────────────────────
const areasDir = path.join(ROOT, 'src/data/areas');
for (const f of fs.readdirSync(areasDir).filter((x) => x.endsWith('.ts'))) {
  const file = `src/data/areas/${f}`;
  const date = latest(gitDate(file), gitDate('src/app/areas/[slug]/page.tsx'));
  for (const slug of slugsIn(file)) map[`/areas/${slug}/`] = date;
}

// ── مقالات: تاریخ به‌روزرسانی تحریریه (روزانه‌تر و دقیق‌تر از کامیت فایل مشترک) ──
const posts = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/posts.json'), 'utf8'));
for (const p of posts) {
  map[`/blog/${p.slug}/`] = p.dateUpdated ?? p.isoDate ?? BASELINE;
}

// ── نوشتن ────────────────────────────────────────────────────────────────────
const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(OUT, JSON.stringify(sorted, null, 2) + '\n', 'utf8');

const values = Object.values(sorted);
const unique = new Set(values).size;
console.log(`✓ lastmod: ${values.length} URL، ${unique} تاریخ یکتا → ${path.relative(ROOT, OUT)}`);
const stale = values.filter((v) => v === BASELINE).length;
if (stale) console.log(`  ⚠ ${stale} URL بدون تاریخ کامیت (مبنا: ${BASELINE})`);
