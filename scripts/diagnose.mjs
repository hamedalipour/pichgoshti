/**
 * بندهای ۴ تا ۷ چک‌لیست صاحب سایت + TTFB چندنقطه‌ای.
 *   node scripts/diagnose.mjs
 */
const SITE = 'https://pich-goshti.ir';
const GOOGLEBOT = 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)';
const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const pick = (h, re) => (h.match(re) || [])[1] ?? '—';

async function probe(path, ua) {
  const t0 = performance.now();
  const res = await fetch(SITE + path, {
    headers: { 'user-agent': ua, 'accept-language': 'fa-IR,fa;q=0.9', accept: 'text/html,*/*' },
    redirect: 'manual',
    signal: AbortSignal.timeout(25000),
  });
  const body = await res.text();
  return {
    status: res.status,
    ttfb: Math.round(performance.now() - t0),
    len: body.length,
    h: res.headers,
    body,
  };
}

console.log('══ ۱) soft-404: آدرس الکی باید ۴۰۴ بدهد، نه ۲۰۰ صفحه اصلی');
for (const p of ['/this-does-not-exist-98765/', '/blog/no-such-post-xyz/', '/services/no-such-service/']) {
  const r = await probe(p, BROWSER);
  const title = pick(r.body, /<title>([^<]*)<\/title>/);
  console.log(`  ${String(r.status).padEnd(3)} ${p.padEnd(32)} len=${String(r.len).padEnd(7)} title=${title.slice(0, 50)}`);
}

console.log('\n══ ۲) UA گوگل‌بات: کد، robots، canonical، X-Robots-Tag');
for (const p of ['/', '/services/backlight/', '/blog/snowa-repair-cost/', '/prices/']) {
  const g = await probe(p, GOOGLEBOT);
  const b = await probe(p, BROWSER);
  const robots = pick(g.body, /<meta name="robots" content="([^"]+)"/);
  const canon = pick(g.body, /rel="canonical" href="([^"]+)"/);
  const xrt = g.h.get('x-robots-tag') ?? '—';
  const sameBytes = g.len === b.len;
  console.log(`  ${p}`);
  console.log(`    status=${g.status}  robots="${robots}"  canonical="${canon}"`);
  console.log(`    X-Robots-Tag=${xrt}  |  bytes gb=${g.len} browser=${b.len} ${sameBytes ? 'یکسان ✓' : 'متفاوت ✗'}`);
  console.log(`    TTFB gb=${g.ttfb}ms browser=${b.ttfb}ms`);
}

console.log('\n══ ۳) TTFB از سه نقطه ایران/جهان (۳ نمونه هر کدام)');
const points = [
  ['ابزار محلی (غیرایران)', 'https://pich-goshti.ir/'],
];
for (const [name, url] of points) {
  const samples = [];
  for (let i = 0; i < 3; i++) {
    const t0 = performance.now();
    const r = await fetch(url, { headers: { 'user-agent': BROWSER }, signal: AbortSignal.timeout(30000) });
    await r.arrayBuffer();
    samples.push(Math.round(performance.now() - t0));
  }
  console.log(`  ${name}: ${samples.join(' / ')} ms`);
}

console.log('\n══ ۴) هدرهای کش و امنیتی صفحه اصلی');
const home = await probe('/', BROWSER);
for (const k of ['server', 'content-type', 'cache-control', 'etag', 'last-modified', 'x-robots-tag', 'content-encoding', 'strict-transport-security', 'x-content-type-options', 'referrer-policy']) {
  console.log(`  ${k.padEnd(26)} ${home.h.get(k) ?? '—'}`);
}
