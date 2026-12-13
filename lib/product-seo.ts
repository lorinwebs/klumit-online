/**
 * Per-handle SEO overrides for product pages.
 * Meta title/description can differ from the on-page H1 when needed for SERP clarity.
 */
export interface ProductSeoOverride {
  /** Absolute document title (include | קלומית when useful) */
  title: string;
  description: string;
}

export const PRODUCT_SEO_OVERRIDES: Record<string, ProductSeoOverride> = {
  'valentino-tote-bag-עם-הדפס': {
    title: 'תיק ולנטינו טוט עם הדפס | קלומית',
    description:
      'תיק טוט של Mario Valentino עם הדפס מונוגרמה, ידיות קאמל וסגירת רוכסן. מתאים לעבודה וליום-יום. משלוח מהיום למחר, חינם מעל ₪500.',
  },
  'ארנק-גבר-קטן-מעור-עם-חלון-תעודה-ותא-מטבעות': {
    title: 'ארנק עור קטן לגבר עם תא מטבעות וכרטיסי אשראי | קלומית',
    description:
      'ארנק עור קטן לגבר של Renato Angi – מינימליסטי, עם חלון תעודה, חריצי כרטיסי אשראי ותא מטבעות. נכנס לכיס. משלוח מהיום למחר.',
  },
  'ארנק-גבר-בינוני-מעור-מגורען-עם-תא-מטבעות': {
    title: 'ארנק עור בינוני לגבר עם תא מטבעות | Renato Angi – קלומית',
    description:
      'ארנק עור בינוני לגבר של Renato Angi מעור מגורען, עם תא מטבעות, חריצי כרטיסים ותא שטרות. משלוח מהיום למחר.',
  },
  'ארנק-גבר-גדול-מעור-עם-תפרים-לבנים-וכיס-רוכסן': {
    title: 'ארנק עור גדול לגבר עם כיס רוכסן | Renato Angi – קלומית',
    description:
      'ארנק עור גדול לגבר של Renato Angi, עם כיס רוכסן ומקום לשטרות, לכרטיסים ולקבלות. משלוח מהיום למחר.',
  },
  'ארנק-גבר-מעור-מבריק-עם-כיס-רוכסן': {
    title: 'ארנק עור לגבר עם כיס רוכסן | Renato Angi – קלומית',
    description:
      'ארנק עור לגבר של Renato Angi בגימור מבריק, עם כיס רוכסן וחריצי כרטיסים. משלוח מהיום למחר.',
  },
  'תיק-צד-לגבר-מעור-שחור': {
    title: 'תיק צד לגבר מעור שחור | Renato Angi – קלומית',
    description:
      'תיק צד לגבר מעור שחור מגורען של Renato Angi – נישא באלכסון או על הכתף, עם כיסים קדמיים ורצועה רחבה. משלוח מהיום למחר.',
  },
};

export function productSeoOverride(handle: string): ProductSeoOverride | undefined {
  return PRODUCT_SEO_OVERRIDES[handle] ?? PRODUCT_SEO_OVERRIDES[decodeURIComponent(handle)];
}
