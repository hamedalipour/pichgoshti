/**
 * ممیزی هاست ایرانی — مقایسه آنچه گوگل می‌بیند با بیلد واقعی.
 *
 * چرا: سایت روی هاست اشتراکی ایران (با WAF) سرو می‌شود و همان نسخه هم روی
 * GitHub Pages هست. اگر محتوا، هدرها، سرعت یا پاسخ به خزنده‌ها متفاوت باشد،
 * رتبه و کلیک بدون هیچ تغییر کدی می‌ریزد.
 *
 *   node scripts/audit-host.mjs            # همه URLهای سایت‌مپ
 *   node scripts/audit-host.mjs --quick    # فقط ۱۲ صفحه نمونه
 */
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://pich-goshti.ir';
const QUICK = process.argv.includes('--quick');
const BROWSER_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const GOOGLEBOT_UA = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';

const outDir = 'out';

async function get(url, ua = BROWSER_UA, timeout = 20000) {
  const t0 = performance.now();
  const res = await fetch(url, {
    headers: { 'user-agent': ua, 'accept-language': 'fa-IR,fa;q=0.9' },
    redirect: 'manual',
    signal: AbortSignal.timeout(timeout),
  });
  const ttfb = performance.now() - t0;
  const body = await res.text();
  return {
    status: res.status,
    ttfb,
    total: performance.now() - t0,
    size: body.length,
    headers: res.headers,
    body,
    location: res.headers.get('location'),
  };
}

const title = (h) => (h.match(/<title>([^<]*)<\/title>/) || [])[1]?.trim() ?? '';
const canon = (h) => (h.match(/rel="canonical" href="([^"]+)"/) || [])[1] ?? '';
const robots = (h) => (h.match(/name="robots" content="([^"]+)"/) || [])[1] ?? '';

// ── ۱) فهرست URLها ────────────────────────────────────────────────────────────
const sm = await get(`${SITE}/sitemap.xml`);
const urls = [...sm.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
console.log(`sitemap: ${sm.status}, ${urls.length} URL\n`);

const targets = QUICK
  ? [
      '/',
      '/services/backlight/',
      '/services/mainboard/',
      '/services/wall-mount/',
      '/services/android-tv/',
      '/blog/snowa-repair-cost/',
      '/blog/backlight-cost-by-size/',
      '/blog/power-board-signs/',
      '/brands/snowa/',
      '/areas/saadat-abad/',
      '/prices/',
      '/blog/',
    ].map((p) => SITE + p)
  : urls;

// ── ۲) خزش کامل: وضعیت، حجم، TTFB، و مقایسه با بیلد لوکال ─────────────────────
const problems = [];
const stats = { ok: 0, bad: 0, slow: 0, stale: 0, thin: 0 };
const results = [];

const CONCURRENCY = 6;
for (let i = 0; i < targets.length; i += CONCURRENCY) {
  const batch = targets.slice(i, i + CONCURRENCY);
  const got = await Promise.all(
    batch.map(async (u) => {
      try {
        return { u, ...(await get(u)) };
      } catch (e) {
        return { u, error: String(e?.message ?? e) };
      }
    })
  );

  for (const r of got) {
    const p = new URL(r.u).pathname;
    if (r.error) {
      problems.push(`ERROR ${p} — ${r.error}`);
      stats.bad++;
      continue;
    }
    if (r.status !== 200) {
      problems.push(`HTTP ${r.status} ${p}${r.location ? ' -> ' + r.location : ''}`);
      stats.bad++;
      continue;
    }
    stats.ok++;
    if (r.ttfb > 2000) {
      stats.slow++;
      problems.push(`SLOW ${Math.round(r.ttfb)}ms ${p}`);
    }
    if (r.size < 4000) {
      stats.thin++;
      problems.push(`THIN ${r.size}B ${p}`);
    }

    // مقایسه با بیلد لوکال: تیتر و توکن نسخه
    const localPath = path.join(outDir, p, 'index.html');
    if (fs.existsSync(localPath)) {
      const local = fs.readFileSync(localPath, 'utf8');
      const lt = title(local);
      const rt = title(r.body);
      if (lt && rt && lt !== rt) {
        stats.stale++;
        problems.push(`TITLE-MISMATCH ${p}\n        live : ${rt}\n        local: ${lt}`);
      }
    }
    results.push({ p, ttfb: r.ttfb, size: r.size, status: r.status });
  }
}

console.log('=== خلاصه ===');
console.log(stats);
console.log(`\n=== مشکلات (${problems.length}) ===`);
problems.slice(0, 60).forEach((p) => console.log('  ' + p));
if (problems.length > 60) console.log(`  ... و ${problems.length - 60} مورد دیگر`);

// ── ۳) هدرها و تفاوت خزنده ───────────────────────────────────────────────────
console.log('\n=== هدرهای صفحه اصلی ===');
const home = await get(`${SITE}/`);
for (const k of ['server', 'content-type', 'cache-control', 'etag', 'last-modified', 'x-robots-tag', 'vary', 'content-encoding']) {
  console.log(`  ${k}: ${home.headers.get(k) ?? '—'}`);
}

console.log('\n=== Googlebot vs مرورگر (cloaking) ===');
for (const p of ['/', '/blog/snowa-repair-cost/', '/services/backlight/']) {
  const a = await get(SITE + p, BROWSER_UA);
  const b = await get(SITE + p, GOOGLEBOT_UA);
  const same = title(a.body) === title(b.body) && a.size === b.size;
  console.log(
    `  ${p}: ${same ? 'OK same' : 'DIFFERENT'} | browser ${a.status}/${a.size}B | googlebot ${b.status}/${b.size}B`
  );
  if (!same) console.log(`     browser title: ${title(a.body)}\n     googlebot title: ${title(b.body)}`);
}

// ── ۴) اسکریپت‌های خارجی تزریق‌شده ───────────────────────────────────────────
console.log('\n=== اسکریپت‌های خارجی روی صفحه اصلی ===');
const ext = [...home.body.matchAll(/<script[^>]+src="([^"]+)"/g)]
  .map((m) => m[1])
  .filter((s) => s.startsWith('http') && !s.includes('pich-goshti.ir'));
console.log(ext.length ? ext.map((s) => '  ' + s).join('\n') : '  (هیچ اسکریپت خارجی‌ای نیست)');

// ── ۵) canonical و robots نمونه‌ها ───────────────────────────────────────────
console.log('\n=== canonical / robots نمونه‌ها ===');
for (const p of ['/', '/blog/snowa-repair-cost/', '/services/backlight/']) {
  const r = await get(SITE + p);
  console.log(`  ${p}\n     canonical: ${canon(r.body) || '—'}\n     robots: ${robots(r.body) || '—'}`);
}
