import Link from 'next/link';
import { siteConfig, telHref, baleUrl } from '@/data/site';
import { Logo } from './Logo';
import { SocialLinks } from './FooterIcons';

export function Footer() {
  const year = new Date().getFullYear().toLocaleString('fa-IR', { useGrouping: false });

  return (
    <footer className="border-t border-brand-900/20 bg-brand-950 text-slate-300">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-4">
          <Link href="/" className="flex items-center gap-2.5" aria-label={`${siteConfig.name}؛ صفحه اصلی`}>
            <Logo className="size-9" />
            <span className="text-lg font-extrabold text-white">{siteConfig.name}</span>
          </Link>
          <p className="text-sm leading-7 text-slate-400">
            {siteConfig.legalName}؛ تعمیر تخصصی تلویزیون‌های دوو و اسنوا به‌همراه LCD، LED و QLED سایر برندها
            در تهران، با گارانتی کتبی {siteConfig.stats.warrantyMonths} ماهه و قطعات اورجینال.
          </p>
          <SocialLinks />
          <ul className="flex flex-col gap-1 text-sm">
            <li><a href="https://rubika.ir/pichgoshtii" target="_blank" rel="noopener noreferrer" className="inline-flex items-center py-1.5 text-slate-400 transition hover:text-accent-400">کانال روبیکای پیچ‌گوشتی</a></li>
            <li><a href="https://www.aparat.com/pichgoshti" target="_blank" rel="noopener noreferrer" className="inline-flex items-center py-1.5 text-slate-400 transition hover:text-accent-400">کانال آپارات پیچ‌گوشتی</a></li>
          </ul>
        </div>

        {/* فقط لینک‌های هاب و چند صفحه کلیدی — لینک‌های تخصصی در خود محتوا و صفحات هاب می‌آیند
            تا هر صفحه ~۷۹ لینک تکراری فوتر نداشته باشد */}
        <nav aria-label="دسترسی سریع" className="grid grid-cols-2 gap-x-6 gap-y-6 text-sm">
          <div>
            <h2 className="mb-3 text-sm font-extrabold text-white">صفحات اصلی</h2>
            <ul className="flex flex-col gap-1">
              {[
                { href: '/prices/', label: 'تعرفه‌ها و قیمت‌ها' },
                { href: '/services/', label: 'همه خدمات تعمیرات' },
                { href: '/brands/', label: 'همه برندها' },
                { href: '/areas/', label: 'مناطق تحت پوشش تهران' },
                { href: '/blog/', label: 'وبلاگ و راهنماها' },
                { href: '/faq/', label: 'سوالات متداول' },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="inline-flex items-center py-1.5 text-slate-400 transition hover:text-accent-400">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-extrabold text-white">پرتجستجو</h2>
            <ul className="flex flex-col gap-1">
              {[
                { href: '/services/backlight/', label: 'تعویض بک‌لایت تلویزیون' },
                { href: '/brands/snowa/', label: 'تعمیر تلویزیون اسنوا' },
                { href: '/brands/daewoo/', label: 'تعمیر تلویزیون دوو' },
                { href: '/blog/backlight-cost-by-size/', label: 'هزینه تعویض بک‌لایت' },
                { href: '/blog/tv-repair-cost/', label: 'هزینه تعمیر تلویزیون ۱۴۰۵' },
                { href: 'https://electrotechco.ir/services/refrigerator/', label: 'تعمیر یخچال در تهران' },
              ].map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="inline-flex items-center py-1.5 text-slate-400 transition hover:text-accent-400">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div>
          <h2 className="mb-4 text-sm font-extrabold text-white">تماس با ما</h2>
          <ul className="flex flex-col gap-3 text-sm">
            <li>
              <a href={telHref(siteConfig.phone)} className="flex items-center gap-2 transition hover:text-accent-400">
                <span aria-hidden="true">☎️</span>
                <span dir="ltr">{siteConfig.phoneDisplay}</span>
              </a>
            </li>
            <li>
              <a href={baleUrl()} target="_blank" rel="noopener" className="flex items-center gap-2 transition hover:text-accent-400">
                <span aria-hidden="true">💬</span>
                <span dir="ltr">{siteConfig.mobileDisplay}</span>
                <span className="text-xs text-slate-500">(بله)</span>
              </a>
            </li>
            <li className="flex items-start gap-2 text-slate-400">
              <span aria-hidden="true">📍</span>
              <address className="not-italic leading-7">{siteConfig.address.street}</address>
            </li>
            <li className="flex items-start gap-2 text-slate-400">
              <span aria-hidden="true">🕒</span>
              <span className="leading-7">{siteConfig.workingHours}</span>
            </li>
            <li>
              <Link href="/contact/" className="mt-1 inline-flex rounded-xl bg-accent-500 px-5 py-2.5 text-sm font-extrabold text-brand-950 transition hover:bg-accent-400">
                ثبت درخواست تعمیر
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        {/* فاصله پایین در موبایل = نوار تماس ثابت روی فوتر نیفتد */}
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 pb-[calc(5rem+env(safe-area-inset-bottom))] pt-5 text-center text-xs text-slate-500 sm:flex-row lg:pb-5">
          <p>© {year} تمامی حقوق برای {siteConfig.legalName} محفوظ است.</p>
          <ul className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <li><Link href="/about/" className="inline-flex px-1 py-1.5 transition hover:text-slate-300">درباره ما</Link></li>
            <li><Link href="/terms/" className="inline-flex px-1 py-1.5 transition hover:text-slate-300">شرایط استفاده</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}