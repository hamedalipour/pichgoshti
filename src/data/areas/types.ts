/**
 * مناطق تحت پوشش تهران — هر منطقه یک صفحه اختصاصی برای سئوی محلی
 * مسیر خروجی: /areas/[slug]/
 */

export type Area = {
  slug: string;
  name: string;
  /** منطقه شهرداری */
  district: string;
  /** زمان تقریبی اعزام تکنسین */
  arrival: string;
  /** سه تا چهار پاراگراف یکتا برای هر منطقه */
  intro: string[];
  /** خیابان‌ها و نشانه‌های واقعی همان محدوده (۴ تا ۷ مورد) */
  coverage?: string[];
  /** سه پرسش مخصوص همان محله — اگر نبود، پرسش‌های عمومی جایگزین می‌شوند */
  faqs?: { q: string; a: string }[];
  /** مناطق نزدیک برای لینک‌سازی داخلی */
  nearby: string[];
  seoTitle: string;
  seoDescription: string;
};

export type AreaGroup = {
  title: string;
  areas: Area[];
};