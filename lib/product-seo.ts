/**
 * Per-handle SEO overrides for product pages.
 * Meta title/description can differ from the on-page H1 when needed for SERP clarity.
 */
import type { FaqItem } from '@/lib/seo';

export interface ProductSeoOverride {
  /** Absolute document title (include | קלומית when useful) */
  title: string;
  description: string;
}

export const MENS_LEATHER_WALLET_HANDLES = {
  small: 'ארנק-גבר-קטן-מעור-עם-חלון-תעודה-ותא-מטבעות',
  large: 'ארנק-גבר-גדול-מעור-עם-תפרים-לבנים-וכיס-רוכסן',
  medium: 'ארנק-גבר-בינוני-מעור-מגורען-עם-תא-מטבעות',
  glossy: 'ארנק-גבר-מעור-מבריק-עם-כיס-רוכסן',
  navy: 'navy-saffiano-leather-wallet',
} as const;

export const MENS_LEATHER_WALLET_HANDLE_SET = new Set<string>(Object.values(MENS_LEATHER_WALLET_HANDLES));

export const PRODUCT_SEO_OVERRIDES: Record<string, ProductSeoOverride> = {
  'valentino-tote-bag-עם-הדפס': {
    title: 'תיק ולנטינו טוט עם הדפס | קלומית',
    description:
      'תיק טוט של Mario Valentino עם הדפס מונוגרמה, ידיות קאמל וסגירת רוכסן. מתאים לעבודה וליום-יום. משלוח מהיום למחר, חינם מעל ₪500.',
  },
  [MENS_LEATHER_WALLET_HANDLES.small]: {
    title: 'ארנק קטן לגברים מעור עם חלון תעודה ותא מטבעות | קלומית',
    description:
      'ארנק קטן לגברים מעור איטלקי של Renato Angi, 8×9 ס״מ: חלון לתעודה, חריצים לכרטיסי אשראי, תא מטבעות וכיס רוכסן פנימי. נכנס לכיס. משלוח מהיום למחר.',
  },
  [MENS_LEATHER_WALLET_HANDLES.medium]: {
    title: 'ארנק עור בינוני לגבר עם תא מטבעות | Renato Angi – קלומית',
    description:
      'ארנק עור בינוני לגבר של Renato Angi, עור שחור מגורען, 9×10 ס״מ: חריצי כרטיסים, תא מטבעות עם דש, תא שטרות וכיס רוכסן. משלוח מהיום למחר.',
  },
  [MENS_LEATHER_WALLET_HANDLES.large]: {
    title: 'ארנק עור גדול לגבר עם כיס רוכסן | Renato Angi – קלומית',
    description:
      'ארנק גדול לגבר מעור שחור של Renato Angi, 9.5×12 ס״מ, עם תפרים לבנים וכיס רוכסן אחורי. מקום לשטרות, לכרטיסים ולקבלות. משלוח מהיום למחר.',
  },
  [MENS_LEATHER_WALLET_HANDLES.glossy]: {
    title: 'ארנק לגבר עם רוכסן מעור מבריק | Renato Angi – קלומית',
    description:
      'ארנק לגבר עם רוכסן של Renato Angi: עור שחור מבריק, 8×9 ס״מ, חריצי כרטיסים בחזית, סגירת לחצן וכיס רוכסן אחורי למטבעות. משלוח מהיום למחר.',
  },
  [MENS_LEATHER_WALLET_HANDLES.navy]: {
    title: 'ארנק עור לגבר Mario Valentino עם RFID – כחול נייבי | קלומית',
    description:
      'ארנק עור לגבר של Mario Valentino בכחול נייבי, 10×8 ס״מ, עם 3 חריצי כרטיסים, תא מטבעות, חלון לתעודה והגנת RFID. משלוח מהיום למחר.',
  },
  'the-ultra-compact-grained-wallet': {
    title: 'ארנק עור קטן לאישה Biasia – ארנק קומפקטי מגורען | קלומית',
    description:
      'ארנק עור קטן לאישה של Biasia, 11×9 ס״מ, מעור מגורען: חריצי כרטיסים, לחצן פנימי ותא מטבעות עם רוכסן. משלוח מהיום למחר.',
  },
  'the-mini-grained-zip-around-wallet': {
    title: 'ארנק עור מיני לאישה Biasia עם רוכסן | קלומית',
    description:
      'ארנק עור מיני לאישה של Biasia, 13×8 ס״מ, מעור מגורען עם רוכסן: פתיחת ספר לכרטיסים ותא מטבעות. משלוח מהיום למחר.',
  },
  'the-signature-grained-leather-wallet': {
    title: 'ארנק עור ארוך לאישה Biasia עם דש | קלומית',
    description:
      'ארנק עור ארוך לאישה של Biasia עם דש, 20×10 ס״מ: 12 חריצי כרטיסים, תאי שטרות ותא מטבעות עם רוכסן. משלוח מהיום למחר.',
  },
  'תיק-צד-לגבר-מעור-שחור': {
    title: 'תיק צד לגבר מעור שחור | Renato Angi – קלומית',
    description:
      'תיק צד לגבר מעור שחור מגורען של Renato Angi – נישא באלכסון או על הכתף, עם כיסים קדמיים ורצועה רחבה. משלוח מהיום למחר.',
  },
};

/** Visible FAQ + FAQPage schema for the Renato Angi men's wallets. */
export const PRODUCT_FAQS: Record<string, FaqItem[]> = {
  [MENS_LEATHER_WALLET_HANDLES.small]: [
    { question: 'האם הארנק נכנס לכיס?', answer: 'כן. המידה היא 8×9 ס״מ, והוא נכנס לכיס קדמי של מכנסיים.' },
    { question: 'יש בו מקום לתעודת זהות?', answer: 'כן. יש דש פנימי עם חלון שקוף לתעודה או לרישיון נהיגה.' },
    { question: 'איפה שמים מטבעות?', answer: 'בתא מטבעות עם דש סגירה. יש גם כיס רוכסן פנימי.' },
    {
      question: 'האם זה עור אמיתי?',
      answer: 'כן. הארנק עשוי עור איטלקי, ובפנים מוטבע VERA PELLE – Genuine Leather.',
    },
    {
      question: 'אפשר לקנות אותו כמתנה?',
      answer: 'כן. ארנק לא דורש מידה. פריט במחיר מלא אפשר להחליף או לקבל עליו זיכוי תוך 14 יום.',
    },
    {
      question: 'כמה זמן לוקח המשלוח?',
      answer: 'משלוח עד הבית מהיום למחר. חינם בהזמנה מעל ₪500, ו־₪19 מתחת לסכום הזה.',
    },
  ],
  [MENS_LEATHER_WALLET_HANDLES.large]: [
    {
      question: 'מה נכנס בארנק הגדול?',
      answer: 'שטרות, כרטיסים וקבלות, ובכיס הרוכסן האחורי מטבעות או שטרות מקופלים.',
    },
    {
      question: 'הוא נכנס לכיס?',
      answer: 'הוא ארנק כיס, אבל גדול יותר מהדגמים של 8×9 ס״מ. לכיס קדמי צמוד עדיף אחד הארנקים הקטנים.',
    },
    { question: 'זה ארנק לגבר עם רוכסן?', answer: 'כן, יש בו כיס רוכסן אחורי.' },
  ],
  [MENS_LEATHER_WALLET_HANDLES.medium]: [
    {
      question: 'מה ההבדל בין הבינוני לקטן?',
      answer: 'הבינוני גדול בסנטימטר בערך לכל כיוון (9×10 לעומת 8×9), עשוי עור מגורען, ואין בו חלון לתעודה.',
    },
    { question: 'יש תא נפרד למטבעות?', answer: 'כן, תא מטבעות עם דש סגירה.' },
  ],
  [MENS_LEATHER_WALLET_HANDLES.glossy]: [
    { question: 'מה שמים בכיס הרוכסן?', answer: 'מטבעות או שטרות מקופלים.' },
    { question: 'יש בו חלון לתעודה?', answer: 'לא. חלון לתעודה יש בארנק הקטן עם חלון התעודה.' },
  ],
};

function decodeHandle(handle: string) {
  try {
    return decodeURIComponent(handle);
  } catch {
    return handle;
  }
}

export function productSeoOverride(handle: string): ProductSeoOverride | undefined {
  return PRODUCT_SEO_OVERRIDES[handle] ?? PRODUCT_SEO_OVERRIDES[decodeHandle(handle)];
}

export function productFaqs(handle: string): FaqItem[] | undefined {
  const faqs = PRODUCT_FAQS[handle] ?? PRODUCT_FAQS[decodeHandle(handle)];
  return faqs?.length ? faqs : undefined;
}

export function isMensLeatherWalletHandle(handle: string): boolean {
  return MENS_LEATHER_WALLET_HANDLE_SET.has(handle) || MENS_LEATHER_WALLET_HANDLE_SET.has(decodeHandle(handle));
}
