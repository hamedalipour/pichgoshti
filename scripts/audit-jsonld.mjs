/** اعتبار JSON-LD همه صفحات + نبود فیلد خالی در PostalAddress */
import fs from 'node:fs';
import path from 'node:path';

const xml = fs.readFileSync('out/sitemap.xml', 'utf8');
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
let blocks = 0;
const bad = [];
const empty = [];
const dupUrl = [];

for (const p of urls) {
  const file = path.join('out', p.replace(/^\/|\/$/g, ''), 'index.html');
  const h = fs.readFileSync(file, 'utf8');
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    blocks++;
    let data;
    try {
      data = JSON.parse(m[1]);
    } catch (e) {
      bad.push(`${p}: ${e.message}`);
      continue;
    }
    const walk = (o) => {
      if (typeof o === 'string') {
        // URL دوباره پیشوند شده: https://domain/https://domain/...
        if (/https?:\/\/[^\s"']*https?:\/\//i.test(o)) dupUrl.push(`${p}: ${o.slice(0, 90)}`);
        return;
      }
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) return o.forEach(walk);
      if (o['@type'] === 'PostalAddress') {
        for (const k of ['streetAddress', 'addressLocality', 'addressCountry', 'postalCode']) {
          if (k in o && (o[k] === '' || o[k] == null)) empty.push(`${p}: ${k}`);
        }
      }
      Object.values(o).forEach(walk);
    };
    walk(data);
  }
}
console.log(`JSON-LD blocks: ${blocks}`);
console.log(`parse errors: ${bad.length}`);
bad.slice(0, 5).forEach((b) => console.log('  ' + b));
console.log(`empty address fields: ${empty.length}`);
empty.slice(0, 5).forEach((b) => console.log('  ' + b));
console.log(`double-prefixed URLs: ${dupUrl.length}`);
dupUrl.slice(0, 10).forEach((b) => console.log('  ' + b));

if (bad.length || empty.length || dupUrl.length) {
  process.exitCode = 1;
}
