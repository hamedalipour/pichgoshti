/**
 * افزودن/به‌روزرسانی نشانگر تازگی (dateUpdated) روی مقالات مشخص.
 * سیگنال freshness برای صفحاتی که در GSC ایمپرشن دارند اما کلیک نمی‌گیرند
 * (موقعیت ۶ تا ۱۱ با CTR نزدیک صفر) حیاتی است؛ و lastmod سایت‌مپ از همین می‌خواند.
 *
 *   node scripts/touch-posts.mjs            # اعمال
 *   node scripts/touch-posts.mjs --dry      # فقط گزارش
 */
import fs from 'node:fs';

const FILE = 'content/posts.json';
const DRY = process.argv.includes('--dry');
const TODAY = '2026-11-28';
const TODAY_FA = '۷ آذر ۱۴۰۵';

// مقالاتی که در موج «بازیابی CTR و رفع هم‌نوع‌خواری» تیتر/متای تازه گرفتند
const TARGETS = [
  'snowa-repair-cost',
  'snowa-tv-repair',
  'snowa-backlight-replacement',
  'daewoo-repair-cost',
  'daewoo-tv-repair',
  'daewoo-backlight-replacement',
  'lg-backlight-replacement',
  'samsung-backlight-replacement',
  'backlight-cost-by-size',
  'backlight-repair-vs-replace',
  'backlight-signs',
  'power-board-signs',
  'black-screen-with-sound',
  'wall-mount-guide',
  'wall-mount-duo-snowa',
  'tv-repair-cost',
  'standby-light-blinking',
  'tv-wont-turn-on',
  'snowa-stuck-on-logo',
  'snowa-android-slow',
  'broken-panel-duo-snowa',
  'panel-vs-new-tv',
  'extend-tv-lifespan',
  'daewoo-vs-snowa',
];

const posts = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const touched = [];

for (const p of posts) {
  if (!TARGETS.includes(p.slug)) continue;
  const changed = p.dateUpdated !== TODAY || p.dateUpdatedFa !== TODAY_FA;
  p.dateUpdated = TODAY;
  p.dateUpdatedFa = TODAY_FA;
  touched.push(`${changed ? '~' : '='} ${p.slug}${changed ? '' : ' (already current)'}`);
}

console.log(`تازگی روی ${touched.length} مقاله:`);
touched.forEach((t) => console.log('  ' + t));

const missing = posts.filter((p) => !p.dateUpdated).map((p) => p.slug);
if (missing.length) console.log('\nمقالات بدون dateUpdated:', missing.join(', '));

if (!DRY) {
  fs.writeFileSync(FILE, JSON.stringify(posts, null, 2) + '\n', 'utf8');
  console.log('\n✓ نوشته شد در', FILE);
} else {
  console.log('\n(dry run — چیزی نوشته نشد)');
}
