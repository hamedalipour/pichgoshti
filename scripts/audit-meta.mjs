/** چک متادیتای ۸۰ صفحه آفلاین: عنوان/توضیح یکتا و طول، H1، canonical، robots */
import fs from 'node:fs';
import path from 'node:path';

const xml = fs.readFileSync('out/sitemap.xml', 'utf8');
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);

const rows = [];
const titles = new Map();
const descs = new Map();

for (const p of urls) {
  const clean = p.replace(/^\/|\/$/g, '');
  const file = path.join('out', clean, 'index.html');
  const h = fs.readFileSync(file, 'utf8');
  const title = (h.match(/<title>([^<]*)<\/title>/) || [])[1] ?? '';
  const desc = (h.match(/<meta name="description" content="([^"]*)"/) || [])[1] ?? '';
  const canon = (h.match(/rel="canonical" href="([^"]+)"/) || [])[1] ?? '';
  const robots = (h.match(/<meta name="robots" content="([^"]+)"/) || [])[1] ?? '';
  const h1s = (h.match(/<h1[\s>]/g) || []).length;
  titles.set(title, (titles.get(title) ?? 0) + 1);
  descs.set(desc, (descs.get(desc) ?? 0) + 1);
  rows.push({ p, title, desc, canon, robots, h1s });
}

const expected = (p) => `https://pich-goshti.ir${p}`;
const issues = [];
for (const r of rows) {
  if (r.title.length > 60) issues.push(`TITLE>60 (${r.title.length}) ${r.p}`);
  if (r.desc.length > 160) issues.push(`DESC>160 (${r.desc.length}) ${r.p}`);
  if (r.h1s !== 1) issues.push(`H1=${r.h1s} ${r.p}`);
  if (r.canon !== expected(r.p)) issues.push(`CANON ${r.p} → ${r.canon}`);
  if (!/index/.test(r.robots) || /noindex/.test(r.robots)) issues.push(`ROBOTS "${r.robots}" ${r.p}`);
}
for (const [t, n] of titles) if (n > 1) issues.push(`DUPLICATE TITLE x${n}: ${t}`);
for (const [d, n] of descs) if (n > 1) issues.push(`DUPLICATE DESC x${n}: ${d}`);

const len = (a) => `${Math.min(...a)}–${Math.max(...a)}`;
console.log(`صفحات: ${rows.length}`);
console.log(`طول عنوان: ${len(rows.map((r) => r.title.length))} | طول توضیح: ${len(rows.map((r) => r.desc.length))}`);
console.log(`عنوان یکتا: ${titles.size}/${rows.length} | توضیح یکتا: ${descs.size}/${rows.length} | H1=1: ${rows.filter((r) => r.h1s === 1).length}/${rows.length}`);
console.log(`\nمشکلات (${issues.length}):`);
issues.forEach((i) => console.log('  ' + i));
