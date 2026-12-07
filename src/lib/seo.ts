import type { Metadata } from 'next';
import { siteConfig, absoluteUrl } from '@/data/site';

type MetaInput = {
  title: string;
  description: string;
  /** مسیر داخلی مثل /services/lcd/ */
  path: string;
  keywords?: string[];
  ogType?: 'website' | 'article';
  publishedTime?: string;
  noIndex?: boolean;
};

const baseRobots = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    'max-image-preview': 'large' as const,
    'max-snippet': -1,
    'max-video-preview': -1,
  },
};

/**
 * حذف نام برند از انتهای عنوان.
 * قالب ریشه (`%s | نام برند`) خودش پسوند را اضافه می‌کند؛ اگر عنوان هم برند را در انتها
 * داشته باشد، <title> دو بار برند می‌گیرد و فضای SERP بی‌دلیل هدر می‌رود.
 * (در openGraph/twitter همان عنوان خام می‌ماند، چون آنجا قالبی اعمال نمی‌شود.)
 */
function withoutBrandSuffix(title: string): string {
  const brand = siteConfig.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return title.replace(new RegExp(`\\s*(?:[|–—-]\\s*)?${brand}\\s*$`), '').trim();
}

/**
 * ساخت عنوان نهایی SERP.
 *
 * قالب ریشه `%s | پیچ‌گوشتی` است، ولی وقتی عنوان خودش بلند است پسوند برند
 * عنوان را از ۶۰ کاراکتر رد می‌کند و گوگل انتهای آن را می‌برد. پس پسوند
 * فقط وقتی اضافه می‌شود که جا داشته باشد؛ در غیر این صورت عنوان خام می‌رود.
 */
export function serpTitle(title: string, max = 60): string {
  const base = withoutBrandSuffix(title);
  const branded = `${base} | ${siteConfig.name}`;
  return branded.length <= max ? branded : base;
}

/**
 * کوتاه‌کردن توضیح متا به ۱۶۰ کاراکتر در نزدیک‌ترین مرز جمله/کلمه.
 * توضیح بلندتر از این در SERP بریده می‌شود؛ بریدن کنترل‌شده بهتر از بریدن
 * وسط کلمه توسط گوگل است.
 */
export function clampDescription(description: string, max = 160): string {
  const d = description.trim().replace(/\s+/g, ' ');
  if (d.length <= max) return d;
  const cut = d.slice(0, max);
  const boundary = Math.max(
    cut.lastIndexOf('،'),
    cut.lastIndexOf('؛'),
    cut.lastIndexOf('.'),
    cut.lastIndexOf(' '),
  );
  const body = (boundary >= max * 0.6 ? cut.slice(0, boundary) : cut).trim();
  return `${body.replace(/[،؛.,]$/, '')}…`;
}

/** سازنده متادیتای استاندارد سئو برای همه صفحات */
export function buildMetadata({
  title,
  description,
  path,
  keywords,
  ogType = 'website',
  publishedTime,
  noIndex = false,
}: MetaInput): Metadata {
  const url = absoluteUrl(pathof(path));
  const desc = clampDescription(description);
  return {
    // absolute یعنی قالب ریشه دوباره پسوند اضافه نکند (serpTitle خودش تصمیم می‌گیرد)
    title: { absolute: serpTitle(title) },
    description: desc,
    keywords: keywords?.length ? keywords : undefined,
    alternates: {
      canonical: url,
      // کشف خودکار فید RSS توسط موتورها — بینگ از فید برای کشف/خزش مجدد استفاده می‌کند
      types: { 'application/rss+xml': '/rss.xml' },
    },
    robots: noIndex ? { index: false, follow: false } : baseRobots,
    openGraph: {
      title,
      description: desc,
      url,
      siteName: siteConfig.name,
      locale: 'fa_IR',
      type: ogType,
      publishedTime,
      // og:image از فایل‌های opengraph-image.tsx (تداخل با تصویر داینامیک نداشته باشد)
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: desc,
    },
  };
}

/** مسیر با اسلش پایانی را نرمال می‌کند */
function pathof(p: string): string {
  return p.endsWith('/') ? p : `${p}/`;
}