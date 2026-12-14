/**
 * یکپارچگی دیپلوی — بعد از آپلود FTP اجرا می‌شود.
 *
 * چرا: قطع‌شدن آپلود وسط کار، سایت را با دو بیلد مختلف (HTML جدید + چانک قدیم)
 * می‌گذارد و هیچ خطایی هم نمی‌دهد. این اسکریپت همان چیزی را که کاربر می‌بیند
 * با خروجی بیلد محلی مقایسه می‌کند و اگر یکی نبود، دیپلوی را fail می‌کند.
 *
 *   node scripts/verify-deploy.mjs
 *   node scripts/verify-deploy.mjs --base https://pich-goshti.ir --pages 16 --retries 8
 */
import fs from 'node:fs';
import path from 'node:path';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};

const BASE = arg('base', 'https://pich-goshti.ir').replace(/\/$/, '');
const DIR = arg('dir', 'out');
const PAGE_COUNT = Number(arg('pages', '16'));
const RETRIES = Number(arg('retries', '8'));
const RETRY_DELAY = Number(arg('delay', '15000'));

const failures = [];
const fail = (msg) => {
  failures.push(msg);
  console.log(`  ✗ ${msg}`);
};
const ok = (msg) => console.log(`  ✓ ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const BUILD_ID_RE = /<!--([A-Za-z0-9_-]{12,40})-->/;
const title = (h) => (h.match(/<title>([^<]*)<\/title>/) || [])[1]?.trim() ?? '';
const buildId = (h) => (h.match(BUILD_ID_RE) || [])[1] ?? '';

function localFile(pathname) {
  const clean = pathname.replace(/^\/|\/$/g, '');
  return path.join(DIR, clean, 'index.html');
}

async function get(pathname, { ua } = {}) {
  const sep = pathname.includes('?') ? '&' : '?';
  const url = `${BASE}${pathname}${sep}__verify=${Date.now()}`;
  const res = await fetch(url, {
    redirect: 'manual',
    headers: {
      'user-agent': ua ?? 'Mozilla/5.0 (compatible; DeployVerifier/1.0)',
      'cache-control': 'no-cache',
    },
    signal: AbortSignal.timeout(30000),
  });
  const body = res.status === 200 ? await res.text() : '';
  return { status: res.status, headers: res.headers, body, location: res.headers.get('location') };
}

// ── ۰) ورودی‌ها ──────────────────────────────────────────────────────────────
const localSitemap = path.join(DIR, 'sitemap.xml');
if (!fs.existsSync(localSitemap)) {
  console.error(`✗ ${localSitemap} پیدا نشد — artifact ناقص است`);
  process.exit(1);
}
const sitemapUrls = [...fs.readFileSync(localSitemap, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
const localHome = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
const localBuildId = buildId(localHome);

console.log(`verify: ${BASE} | build ${localBuildId || '?'} | ${sitemapUrls.length} URL`);

// ── ۱) بیلد ID زنده = بیلد ID محلی (با چند تلاش، چون mirror تازه تمام شده) ────
let liveBuildId = '';
for (let attempt = 1; attempt <= RETRIES; attempt++) {
  try {
    const home = await get('/');
    liveBuildId = buildId(home.body);
    if (home.status === 200 && liveBuildId === localBuildId) break;
  } catch {
    /* تلاش بعدی */
  }
  if (attempt < RETRIES) {
    console.log(`  … بیلد زنده هنوز ${liveBuildId || 'نامشخص'} است؛ تلاش ${attempt}/${RETRIES}`);
    await sleep(RETRY_DELAY);
  }
}
console.log('\n== ۱) بیلد ID ==');
console.log(`  local: ${localBuildId}\n  live : ${liveBuildId || '—'}`);
if (!localBuildId) fail('بیلد ID در out/index.html پیدا نشد');
else if (liveBuildId !== localBuildId) fail(`بیلد زنده با بیلد آپلودشده یکی نیست (${liveBuildId || 'خالی'})`);
else ok('بیلد زنده با بیلد آپلودشده یکسان است');

// ── ۲) نمونه صفحات: بیلد ID و تیتر باید با فایل محلی یکی باشد ─────────────────
console.log(`\n== ۲) ${PAGE_COUNT} صفحه نمونه ==`);
const step = Math.max(1, Math.floor(sitemapUrls.length / PAGE_COUNT));
const sample = [...new Set(Array.from({ length: PAGE_COUNT }, (_, i) => sitemapUrls[i * step]).filter(Boolean))];
for (const p of sample) {
  const file = localFile(p);
  if (!fs.existsSync(file)) {
    fail(`${p} فایل محلی ندارد`);
    continue;
  }
  const local = fs.readFileSync(file, 'utf8');
  const live = await get(p);
  if (live.status !== 200) {
    fail(`${p} → HTTP ${live.status}${live.location ? ' -> ' + live.location : ''}`);
  } else if (buildId(live.body) !== localBuildId) {
    fail(`${p} بیلد ID متفاوت`);
  } else if (title(live.body) !== title(local)) {
    fail(`${p} تیتر متفاوت`);
  } else {
    ok(`${p} (${title(local).slice(0, 42)})`);
  }
}

// ── ۳) تعداد URL نقشه سایت ───────────────────────────────────────────────────
console.log('\n== ۳) sitemap ==');
const liveSitemap = await get('/sitemap.xml');
const liveCount = [...liveSitemap.body.matchAll(/<loc>/g)].length;
console.log(`  local=${sitemapUrls.length} live=${liveCount}`);
if (liveSitemap.status !== 200) fail(`sitemap.xml → HTTP ${liveSitemap.status}`);
else if (liveCount !== sitemapUrls.length) fail(`تعداد URL نقشه سایت یکی نیست (${liveCount} ≠ ${sitemapUrls.length})`);
else ok('تعداد URL نقشه سایت مطابق بیلد است');

// ── ۴) هدرها و .htaccess ─────────────────────────────────────────────────────
console.log('\n== ۴) هدرها و .htaccess ==');
const home = await get('/');
const ct = home.headers.get('content-type') ?? '';
const cc = home.headers.get('cache-control') ?? '';
const xrt = home.headers.get('x-robots-tag');
console.log(`  content-type: ${ct}\n  cache-control: ${cc}\n  x-robots-tag: ${xrt ?? '—'}`);
if (!/charset=utf-8/i.test(ct)) fail('Content-Type بدون charset=UTF-8');
else ok('charset=UTF-8');
if (!cc) fail('هدر Cache-Control خالی است');
else ok(`Cache-Control: ${cc}`);
if (xrt) fail(`X-Robots-Tag نباید باشد: ${xrt}`);
else ok('بدون X-Robots-Tag');

const dup = await get('/about/index.html');
if (dup.status === 301) ok('/about/index.html → 301 (بدون محتوای تکراری)');
else fail(`/about/index.html باید 301 بدهد، داد ${dup.status}`);

const ghost = await get('/this-page-does-not-exist-verify/');
if (ghost.status === 404) ok('soft-404 نداریم (۴۰۴ واقعی)');
else fail(`آدرس ناموجود باید ۴۰۴ بدهد، داد ${ghost.status}`);

// ── ۵) ادغام محله‌ها: اسلاگ‌های قدیمی باید ۳۰۱ بدهند و نقشه سایت ۱۶ صفحه محله داشته باشد ──
console.log('\n== ۵) ادغام محله‌ها ==');
const MERGED = {
  majidieh: '/areas/narmak/',
  azadi: '/areas/sadeghieh/',
  pirouzi: '/areas/ray/',
};
for (const [old, target] of Object.entries(MERGED)) {
  for (const suffix of ['/', '']) {
    const r = await get(`/areas/${old}${suffix}`);
    const loc = r.location ? new URL(r.location, 'https://pich-goshti.ir').pathname : '';
    if (r.status === 301 && loc === target) ok(`/areas/${old}${suffix || '(بدون اسلش)'} → 301 ${target}`);
    else fail(`/areas/${old}${suffix} باید 301 به ${target} بدهد، داد ${r.status} ${loc}`);
  }
}
const areaCount = sitemapUrls.filter((p) => p.startsWith('/areas/') && p !== '/areas/').length;
console.log(`  تعداد صفحه محله در نقشه سایت: ${areaCount}`);
if (areaCount !== 16) fail(`نقشه سایت باید ۱۶ صفحه محله داشته باشد، دارد ${areaCount}`);
else ok('۱۶ صفحه محله در نقشه سایت');

// ── نتیجه ───────────────────────────────────────────────────────────────────
console.log('\n════ نتیجه ════');
if (failures.length) {
  console.error(`✗ دیپلوی ناسازگار — ${failures.length} مشکل:`);
  failures.forEach((f) => console.error('  - ' + f));
  process.exit(1);
}
console.log('✓ دیپلوی سالم است: بیلد ID، صفحات، نقشه سایت و هدرها همه مطابق‌اند');
