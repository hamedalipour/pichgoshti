import type { MetadataRoute } from 'next';
import { siteConfig } from '@/data/site';

/** برای سازگاری با output: 'export' */
export const dynamic = 'force-static';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // مسیرهای کمکی که ارزش ایندکس ندارند (تصاویر OG، فید، محموله‌های RSC)
      // بدون بلاک کردن صفحات واقعی، فونت‌ها یا _next/static.
      disallow: [
        '/opengraph-image',
        '/*/opengraph-image',
        '/*/*/opengraph-image',
        '/rss.xml',
        '/index.txt',
        '/*/index.txt',
        '/*/*/index.txt',
      ],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
    // فرمت رسمی بینگ برای Host: میزبان بدون scheme (مثلاً pich-goshti.ir)
    host: siteConfig.url.replace(/^https?:\/\//, ''),
  };
}