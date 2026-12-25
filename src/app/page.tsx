import { siteConfig, telHref, baleUrl, CTAS } from '@/data/site';
import { buildMetadata } from '@/lib/seo';
import { getLocalBusinessSchema } from '@/lib/schema';
import { JsonLd } from '@/components/JsonLd';
import { HomeHero } from '@/components/HomeHero';
import { HomeSections } from '@/components/HomeSections';
import { HomeMore } from '@/components/HomeMore';
import { CTASection } from '@/components/CTASection';

export const metadata = buildMetadata({
  title: 'تعمیر تلویزیون در تهران | دوو و اسنوا، اعزام زیر ۲ ساعت',
  description:
    'تعمیر تلویزیون در تهران، تخصصی برای دوو و اسنوا: تعمیر برد پاور از ۹۵۰ هزار تومان، فلش اندروید از ۶۰۰ هزار و تعویض بک‌لایت از ۲.۲ میلیون تومان — اعزام تکنسین کمتر از ۲ ساعت، عیب‌یابی شفاف و گارانتی کتبی ۳ ماهه.',
  path: '/',
  keywords: [
    'تعمیر تلویزیون دوو',
    'تعمیر تلویزیون اسنوا',
    'تعمیر تلویزیون دوو و اسنوا',
    'تعمیر تلویزیون دوو و اسنوا در تهران',
    'تعمیر برد پاور تلویزیون دوو',
    'فلش اندروید تلویزیون اسنوا',
    'تعویض بک لایت تلویزیون اسنوا',
    'تعمیر تلویزیون در محل',
  ],
});

export default function HomePage() {
  return (
    <>
      {/* امتیاز و نظرات فقط اینجا (و /about/) در اسکیما می‌آید چون واقعاً دیده می‌شود */}
      <JsonLd data={getLocalBusinessSchema({ reviewCount: 3 })} />
      <HomeHero />
      <HomeSections />
      <HomeMore />
      <div className="py-16">
        <CTASection />
      </div>
    </>
  );
}