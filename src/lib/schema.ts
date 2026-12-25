import { siteConfig, absoluteUrl } from '@/data/site';
import { services } from '@/data/services';
import { areaGroups } from '@/data/areas';
import { averageRating, totalReviews, testimonials } from '@/data/testimonials';

/** همهٔ پروفایل‌های خارجی کسب‌وکار (شبکه‌های اجتماعی + دفترهای محلی مثل بلد) برای sameAs */
const sameAsUrls = [
  ...Object.values(siteConfig.social).filter(Boolean),
  ...(siteConfig.profiles ?? []).filter(Boolean),
];

/** اسکیمای LocalBusiness (ریشه سئوی محلی) */
export function getLocalBusinessSchema(opts: { reviewCount?: number } = {}) {
  const { reviewCount = 0 } = opts;
  // فقط نظراتی که واقعاً در همان صفحه نمایش داده می‌شوند (۳ در خانه، همه در درباره ما)
  const visibleReviews = reviewCount > 0 ? testimonials.slice(0, reviewCount) : [];
  return {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    '@id': `${siteConfig.url}/#business`,
    name: siteConfig.legalName,
    alternateName: siteConfig.name,
    description: siteConfig.description,
    url: siteConfig.url,
    telephone: `+98${siteConfig.phone.replace(/^0/, '')}`,
    email: siteConfig.email,
    image: absoluteUrl('/og-default.png'),
    logo: absoluteUrl('/icon.svg'),
    priceRange: siteConfig.priceRange,
    currenciesAccepted: 'IRR',
    paymentAccepted: 'نقدی، کارت بانکی',
    address: {
      '@type': 'PostalAddress',
      streetAddress: siteConfig.address.street,
      addressLocality: siteConfig.address.city,
      addressRegion: siteConfig.address.province,
      // فقط اگر واقعاً ثبت شده باشد؛ فیلد خالی در اسکیما یعنی داده ناقص
      ...(siteConfig.address.postalCode ? { postalCode: siteConfig.address.postalCode } : {}),
      addressCountry: 'IR',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: siteConfig.geo.lat,
      longitude: siteConfig.geo.lng,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'],
        opens: '09:00',
        closes: '20:00',
      },
    ],
    areaServed: [
      { '@type': 'City', name: 'تهران' },
      ...areaGroups.flatMap((g) =>
        g.areas.map((a) => ({ '@type': 'Place', name: `${a.name}، تهران` })),
      ),
    ],
    sameAs: sameAsUrls,
    // نقشهٔ ثبت‌شده روی نشان (هم‌راستا با NAP)
    hasMap: siteConfig.profiles?.[0],
    // ⚠️ aggregateRating/review فقط در صفحه‌هایی تزریق می‌شود که نظرات و امتیاز
    // واقعاً برای کاربر دیده می‌شوند (صفحه اصلی و درباره ما)؛ نه در همه صفحات.
    ...(visibleReviews.length > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            // همان اعداد قابل‌مشاهده در بخش نظرات: «امتیاز X از ۵ بر اساس Y نظر»
            ratingValue: averageRating,
            reviewCount: totalReviews,
            bestRating: '5',
            worstRating: '1',
          },
          review: visibleReviews.map((t) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: t.name },
            reviewRating: { '@type': 'Rating', ratingValue: String(t.rating), bestRating: '5' },
            reviewBody: t.text,
            datePublished: t.date,
          })),
        }
      : {}),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'خدمات تعمیرات تلویزیون',
      itemListElement: services.map((s) => ({
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: s.navLabel,
          url: absoluteUrl(`/services/${s.slug}/`),
          description: s.excerpt,
          areaServed: 'تهران',
        },
      })),
    },
    foundingDate: siteConfig.foundedYear,
    slogan: siteConfig.tagline,
    knowsAbout: [
      'تعمیر تلویزیون دوو',
      'تعمیر تلویزیون اسنوا',
      'تعمیر برد پاور تلویزیون',
      'تعویض بک‌لایت تلویزیون',
      'فلش اندروید تلویزیون',
      'تعمیر پنل تلویزیون',
    ],
  };
}

/** اسکیمای WebSite با جست‌وجوی داخلی */
export function getWebsiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteConfig.url}/#website`,
    name: siteConfig.legalName,
    url: siteConfig.url,
    inLanguage: 'fa-IR',
    publisher: { '@id': `${siteConfig.url}/#organization` },
  };
}

/** اسکیمای Organization */
export function getOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteConfig.url}/#organization`,
    name: siteConfig.legalName,
    url: siteConfig.url,
    logo: absoluteUrl('/icon.svg'),
    telephone: `+98${siteConfig.phone.replace(/^0/, '')}`,
    email: siteConfig.email,
    address: {
      '@type': 'PostalAddress',
      streetAddress: siteConfig.address.street,
      addressLocality: siteConfig.address.city,
      addressRegion: siteConfig.address.province,
      ...(siteConfig.address.postalCode ? { postalCode: siteConfig.address.postalCode } : {}),
      addressCountry: 'IR',
    },
    sameAs: sameAsUrls,
  };
}

/** اسکیمای Service برای صفحات خدمت */
export function getServiceSchema(opts: {
  name: string;
  description: string;
  path: string;
  faqs?: { q: string; a: string }[];
}) {
  const { name, description, path, faqs } = opts;
  const schema: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Service',
      name,
      description,
      url: absoluteUrl(path),
      serviceType: name,
      provider: { '@id': `${siteConfig.url}/#business` },
      areaServed: { '@type': 'City', name: 'تهران' },
      availableChannel: {
        '@type': 'ServiceChannel',
        servicePhone: `+98${siteConfig.phone.replace(/^0/, '')}`,
        serviceUrl: absoluteUrl('/contact/'),
      },
    },
  ];
  if (faqs?.length) {
    schema.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }
  return schema;
}

/** اسکیمای HowTo برای راهنماهای مرحله‌به‌مرحله */
export function getHowToSchema(opts: {
  name: string;
  description?: string;
  totalTime?: string;
  path: string;
  image?: string;
  steps: { name: string; text: string }[];
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: opts.name,
    description: opts.description ?? opts.name,
    url: absoluteUrl(opts.path),
    inLanguage: 'fa-IR',
    ...(opts.totalTime ? { totalTime: opts.totalTime } : {}),
    ...(opts.image ? { image: absoluteUrl(opts.image) } : {}),
    step: opts.steps.map((s, i) => ({
      '@type': 'HowToStep',
      position: i + 1,
      name: s.name,
      text: s.text,
    })),
  };
}

/** اسکیمای BlogPosting برای مقالات */
export function getBlogPostSchema(opts: {
  title: string;
  description: string;
  path: string;
  isoDate: string;
  /** تاریخ بازنگری — اگر مقاله‌ای بازنگری شده، dateModified همین است */
  updated?: string;
  keywords: string[];
  /** تصویر اصلی مقاله — مسیر نسبی از ریشه سایت */
  image?: string;
}) {
  const url = absoluteUrl(opts.path);
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: opts.title,
    description: opts.description,
    url,
    datePublished: opts.isoDate,
    dateModified: opts.updated ?? opts.isoDate,
    inLanguage: 'fa-IR',
    keywords: opts.keywords.join(', '),
    // نویسنده = تیم فنی واقعی سایت (Organisation قابل مشاهده در /about/)
    author: {
      '@type': 'Organization',
      '@id': `${siteConfig.url}/#organization`,
      name: `تیم فنی ${siteConfig.name}`,
      url: absoluteUrl('/about/'),
    },
    publisher: { '@id': `${siteConfig.url}/#organization` },
    mainEntityOfPage: { '@type': 'WebPage', '@id': url },
    image: absoluteUrl(opts.image ?? '/og-default.png'),
  };
}

/** اسکیمای AboutPage برای صفحه درباره ما */
export function getAboutPageSchema(opts: { path: string; description: string; dateModified: string }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    url: absoluteUrl(opts.path),
    description: opts.description,
    inLanguage: 'fa-IR',
    dateModified: opts.dateModified,
    mainEntity: { '@id': `${siteConfig.url}/#organization` },
    author: { '@type': 'Organization', '@id': `${siteConfig.url}/#organization` },
  };
}