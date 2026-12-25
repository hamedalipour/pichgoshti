import { posts } from '@/data/posts';
import { buildMetadata } from '@/lib/seo';
import { getLocalBusinessSchema } from '@/lib/schema';
import { JsonLd } from '@/components/JsonLd';
import { PageHero } from '@/components/SectionHeading';
import { BlogCard } from '@/components/Cards';
import { CTASection } from '@/components/CTASection';

export const metadata = buildMetadata({
  title: 'وبلاگ تعمیرات تلویزیون | راهنمای هزینه، علت خرابی و نگهداری',
  description:
    'راهنماهای عملی تعمیر تلویزیون: هزینه تعویض بک‌لایت ۱۴۰۵، علت صفحه سیاه با صدای سالم، خط روی صفحه، خرابی برد پاور و نکات افزایش عمر تلویزیون — نوشته تیم فنی پیچ‌گوشتی.',
  path: '/blog/',
});

export default function BlogPage() {
  return (
    <>
      <JsonLd data={getLocalBusinessSchema()} />
      <PageHero
        breadcrumbs={[{ name: 'وبلاگ' }]}
        title="وبلاگ تعمیرات تلویزیون"
        description="راهنماهای عملی برای شناخت علائم خرابی، تصمیم درست درباره تعمیر و نگهداری بهتر تلویزیون — نوشته تکنسین‌های کارگاه پیچ‌گوشتی."
      />
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <BlogCard key={p.slug} post={p} />
          ))}
        </div>
      </section>
      <div className="pb-16">
        <CTASection title="مشکل تلویزیون‌تان را در مقاله‌ها پیدا نکردید؟" description="با یک پیام در بله، عکس یا ویدیوی مشکل را بفرستید؛ تکنسین ما همان‌جا راهنمایی می‌کند." />
      </div>
    </>
  );
}