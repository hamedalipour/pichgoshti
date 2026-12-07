import fs from 'node:fs';
import path from 'node:path';
import type { MetadataRoute } from 'next';
import { siteConfig } from '@/data/site';
import { services, servicePriority } from '@/data/services';
import { brands, featuredBrandSlugs } from '@/data/brands';
import { areas } from '@/data/areas';
import { posts } from '@/data/posts';

/** برای سازگاری با output: 'export' */
export const dynamic = 'force-static';

/**
 * lastmod واقعی هر URL.
 *
 * منبع: content/lastmod.json که اسکریپت scripts/generate-lastmod.mjs قبل از build
 * از `git log -1 --format=%cs <فایل منبع>` می‌سازد (به‌صورت prebuild اجرا می‌شود).
 * اگر فایل نبود (مثلاً build بدون prebuild)، به تاریخ مقالات برمی‌گردیم تا
 * هیچ‌وقت lastmod خالی یا دروغ نباشد.
 */
const STATIC_BASELINE = new Date('2026-09-26T12:00:00.000Z');

function readLastmod(): Record<string, string> {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content/lastmod.json'), 'utf8'));
  } catch {
    return {};
  }
}

const LASTMOD = readLastmod();

function lastmodFor(pathname: string, fallback: Date): Date {
  const raw = LASTMOD[pathname];
  if (!raw) return fallback;
  // تاریخ‌های فقط-روز (مثل dateUpdated مقالات) ساعت ندارند → ظهر UTC
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T12:00:00.000Z` : raw);
  if (Number.isNaN(d.getTime())) return fallback;
  // lastmod آینده اعتماد گوگل را از بین می‌برد (اختلاف ساعت کامیت/سرور)
  return d.getTime() > Date.now() ? new Date() : d;
}

/** جدیدترین تاریخ به‌روزرسانی بین همه مقالات — fallback صفحات ایستا */
const latestPostUpdate = posts
  .map((p) => p.dateUpdated ?? p.isoDate)
  .sort()
  .at(-1);

const CONTENT_LAST_MODIFIED = new Date(
  Math.max(STATIC_BASELINE.getTime(), new Date(latestPostUpdate ?? STATIC_BASELINE).getTime()),
);

/**
 * حالت تمرکز موقت (FOCUS_MODE) — وقتی بودجه خزش کم است.
 *
 *   FOCUS_MODE=money npm run build
 *     فقط صفحات پول‌ساز + خانه + فهرست خدمات/بلاگ/قیمت
 *   FOCUS_MODE=/services/backlight/,/prices/ npm run build
 *     فقط همان URLها (تطبیق دقیق)
 *   FOCUS_MODE=/blog/* npm run build
 *     ستاره یعنی همه URLهای زیر آن مسیر
 *
 * صفحات حذف‌شده همچنان ۲۰۰ می‌مانند؛ فقط از نقشه سایت کنار می‌روند.
 */
const MONEY_PREFIXES = [
  '/',
  '/services/',
  '/prices/',
  '/blog/',
  '/services/backlight/',
  '/services/wall-mount/',
  '/services/android-tv/',
  '/services/mainboard/',
];

function focusPrefixes(): string[] | null {
  const raw = process.env.FOCUS_MODE?.trim();
  if (!raw) return null;
  if (raw === 'money') return MONEY_PREFIXES;
  return raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => (p.startsWith('/') ? p : `/${p}`));
}

const FOCUS = focusPrefixes();

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: {
    path: string;
    priority: number;
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'];
  }[] = [
    { path: '', priority: 1, changeFrequency: 'weekly' },
    { path: 'services/', priority: 0.9, changeFrequency: 'monthly' },
    { path: 'brands/', priority: 0.8, changeFrequency: 'monthly' },
    { path: 'areas/', priority: 0.8, changeFrequency: 'monthly' },
    { path: 'prices/', priority: 0.9, changeFrequency: 'monthly' },
    { path: 'blog/', priority: 0.8, changeFrequency: 'weekly' },
    { path: 'faq/', priority: 0.6, changeFrequency: 'monthly' },
    { path: 'about/', priority: 0.5, changeFrequency: 'yearly' },
    { path: 'contact/', priority: 0.7, changeFrequency: 'yearly' },
    { path: 'terms/', priority: 0.3, changeFrequency: 'yearly' },
  ];

  const all: MetadataRoute.Sitemap = [
    ...staticEntries(),
    ...services.map((s) =>
      entry(`/services/${s.slug}/`, servicePriority[s.slug] ?? 0.7),
    ),
    // برندهای تخصصی سایت (دوو و اسنوا) اولویت بالاتری در نقشه سایت دارند
    ...brands.map((b) =>
      entry(`/brands/${b.slug}/`, featuredBrandSlugs.includes(b.slug) ? 0.9 : 0.7),
    ),
    ...areas.map((a) => entry(`/areas/${a.slug}/`, 0.8)),
    ...posts.map((p) => entry(`/blog/${p.slug}/`, 0.6)),
  ];

  return FOCUS ? all.filter((e) => matchesFocus(new URL(e.url).pathname)) : all;

  function entry(pathname: string, priority: number) {
    return {
      url: `${siteConfig.url}${pathname}`,
      lastModified: lastmodFor(pathname, CONTENT_LAST_MODIFIED),
      changeFrequency: 'monthly' as const,
      priority,
    };
  }

  function staticEntries() {
    return staticPages.map((p) => {
      const pathname = `/${p.path}`;
      return {
        url: `${siteConfig.url}${pathname}`,
        lastModified: lastmodFor(pathname, CONTENT_LAST_MODIFIED),
        changeFrequency: p.changeFrequency,
        priority: p.priority,
      };
    });
  }
}

function matchesFocus(pathname: string, patterns = FOCUS ?? []): boolean {
  return patterns.some((pattern) =>
    pattern.endsWith('*')
      ? pathname.startsWith(pattern.slice(0, -1))
      : pathname === pattern || pathname === `${pattern}/` || pathname === pattern.replace(/\/$/, ''),
  );
}
