import { ANSWERS } from '@/lib/faq';
import type { FaqItem } from '@/lib/seo';

export interface GuidePick {
  href: string;
  label: string;
  note: string;
}

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  /** A short link under the paragraphs, for a related catalog page */
  links?: Array<{ href: string; label: string }>;
}

export interface GuideComparisonRow {
  href: string;
  model: string;
  dimensions: string;
  features: string;
  price: string;
}

export interface GuideComparisonTable {
  heading: string;
  rows: GuideComparisonRow[];
}

export interface BuyingGuide {
  slug: string;
  path: string;
  /** Short name for links and breadcrumbs */
  name: string;
  /** Absolute document title */
  title: string;
  description: string;
  /** H1 */
  heading: string;
  eyebrow: string;
  intro: string[];
  comparison?: GuideComparisonTable;
  sections: GuideSection[];
  picks: GuidePick[];
  faq: FaqItem[];
  /** ISO date, stable so the article schema does not change on every request */
  datePublished: string;
}

const PUBLISHED = '2026-12-12T09:00:00+02:00';

/**
 * Hebrew buying guides for queries that already get impressions.
 * Category pages stay the catalogs; these pages explain the choice and link into them.
 */
export const BUYING_GUIDES: BuyingGuide[] = [
  {
    slug: 'mens-leather-wallets',
    path: '/guides/mens-leather-wallets',
    name: 'ארנקי עור לגבר',
    title: 'ארנקי עור לגבר: קטן, מינימליסטי ועם רוכסן | קלומית',
    description:
      'איך בוחרים ארנק עור לגבר: ארנק קטן לגברים לכיס, ארנק מינימליסטי, ארנק לכרטיסי אשראי וארנק עם רוכסן. השוואת מידות ומחירים של Renato Angi ו־Mario Valentino.',
    heading: 'ארנקי עור לגבר: איך בוחרים',
    eyebrow: 'מדריך קנייה',
    intro: [
      'ארנק לגבר נבחר לפי מה שהוא צריך להחזיק ואיפה הוא יושב: בכיס המכנסיים, בכיס הז׳קט או בתוך תיק צד. ארנק קטן לגבר, ארנק מינימליסטי וארנק לכרטיסי אשראי הם שלוש תשובות שונות לאותה שאלה.',
      'בקלומית ארנקי העור לגבר הם של Renato Angi, ולצידם ארנק של Mario Valentino בכחול נייבי. המידות והתאים מפורטים בעמוד של כל דגם, ואפשר לראות אותם גם בחנות בתל אביב.',
    ],
    comparison: {
      heading: 'השוואת חמשת ארנקי העור לגבר',
      rows: [
        {
          href: '/products/ארנק-גבר-קטן-מעור-עם-חלון-תעודה-ותא-מטבעות',
          model: 'ארנק קטן לגברים מעור',
          dimensions: '8×9 ס״מ',
          features: 'חלון לתעודה, חריצי כרטיסים, תא מטבעות וכיס רוכסן פנימי',
          price: '₪380',
        },
        {
          href: '/products/ארנק-גבר-מעור-מבריק-עם-כיס-רוכסן',
          model: 'ארנק לגבר עם רוכסן',
          dimensions: '8×9 ס״מ',
          features: 'עור מבריק, חריצי כרטיסים, סגירת לחצן וכיס רוכסן אחורי',
          price: '₪380',
        },
        {
          href: '/products/ארנק-גבר-בינוני-מעור-מגורען-עם-תא-מטבעות',
          model: 'ארנק עור בינוני לגבר',
          dimensions: '9×10 ס״מ',
          features: 'עור מגורען, חריצי כרטיסים, תא מטבעות עם דש, תא שטרות וכיס רוכסן',
          price: '₪390',
        },
        {
          href: '/products/ארנק-גבר-גדול-מעור-עם-תפרים-לבנים-וכיס-רוכסן',
          model: 'ארנק גדול לגבר עם כיס רוכסן',
          dimensions: '9.5×12 ס״מ',
          features: 'תפרים לבנים, מקום לשטרות, לכרטיסים ולקבלות, וכיס רוכסן אחורי',
          price: '₪420',
        },
        {
          href: '/products/navy-saffiano-leather-wallet',
          model: 'ארנק עור לגבר בכחול נייבי',
          dimensions: '10×8 ס״מ',
          features: 'Mario Valentino, 3 חריצי כרטיסים, תא מטבעות, חלון לתעודה והגנת RFID',
          price: '₪380',
        },
      ],
    },
    sections: [
      {
        heading: 'ארנק קטן לגבר',
        paragraphs: [
          'ארנק קטן לגבר נועד לכיס הקדמי. הוא מחזיק תעודה, כמה כרטיסים ומטבעות, בלי הנפח של ארנק ארוך שיושב בכיס האחורי. דגם עם חלון תעודה, חריצי כרטיסים ותא מטבעות מכסה את מה שרוב הגברים סוחבים ביום-יום.',
          'לפני שמזמינים, משווים את המידות שבעמוד המוצר לכיס. ארנק שנכנס בתיאור לכיס חולצה דק יותר מארנק שנכנס רק לכיס מכנסיים.',
        ],
        links: [
          {
            href: '/products/ארנק-גבר-קטן-מעור-עם-חלון-תעודה-ותא-מטבעות',
            label: 'ארנק קטן לגברים מעור',
          },
        ],
      },
      {
        heading: 'ארנק מינימליסטי וארנק לכרטיסי אשראי',
        paragraphs: [
          'ארנק מינימליסטי מתאים למי שמשלם בכרטיס או בטלפון ולא סוחב מזומן. ארנק לכרטיסי אשראי עם כמה חריצים נכנס לכיס פנימי של ז׳קט או לכיס החולצה, ומשאיר את השטרות בנפרד אם בכלל צריך אותם.',
          'מחזיק כרטיסים דק עוד יותר. הוא לא מחליף ארנק עם תא מטבעות, אבל הוא מספיק למי שהארנק הישן שלו כמעט ריק.',
        ],
        links: [
          {
            href: '/products/ארנק-גבר-בינוני-מעור-מגורען-עם-תא-מטבעות',
            label: 'ארנק עור בינוני לגבר',
          },
          {
            href: '/products/navy-saffiano-leather-wallet',
            label: 'ארנק עור לגבר בכחול נייבי',
          },
        ],
      },
      {
        heading: 'ארנק לגבר עם רוכסן',
        paragraphs: [
          'ארנק לגבר עם רוכסן סוגר שטרות ומטבעות, ולכן הוא נוח בתוך תיק צד: שום דבר לא נפתח כשמכניסים או מוציאים אותו. בכיס המכנסיים רוכסן מוסיף עובי, אז לכיס עדיף בדרך כלל ארנק קטן בלי רוכסן.',
          'אם הארנק עובר בין כיס לתיק צד לגבר מעור, רוכסן הוא הפשרה הנכונה. תיק הצד עצמו נמצא בעמוד התיקים והארנקים לגבר.',
        ],
        links: [
          {
            href: '/products/ארנק-גבר-מעור-מבריק-עם-כיס-רוכסן',
            label: 'ארנק לגבר עם רוכסן',
          },
          {
            href: '/products/ארנק-גבר-גדול-מעור-עם-תפרים-לבנים-וכיס-רוכסן',
            label: 'ארנק גדול לגבר עם כיס רוכסן',
          },
        ],
      },
      {
        heading: 'ארנק כמתנה',
        paragraphs: [
          'ארנק הוא מתנה לגבר בלי מידת בגדים. אם הצבע או הגודל לא מתאימים, אפשר להחליף או לקבל זיכוי לפי מדיניות ההחלפות. מתנה גדולה יותר מאותו עולם היא תיק צד מעור.',
        ],
      },
    ],
    picks: [
      {
        href: '/products/ארנק-גבר-קטן-מעור-עם-חלון-תעודה-ותא-מטבעות',
        label: 'ארנק קטן לגברים מעור',
        note: 'חלון תעודה, כרטיסי אשראי ותא מטבעות',
      },
      {
        href: '/products/ארנק-גבר-מעור-מבריק-עם-כיס-רוכסן',
        label: 'ארנק לגבר עם רוכסן',
        note: 'עור מבריק, 8×9 ס״מ, כיס רוכסן אחורי',
      },
      {
        href: '/products/ארנק-גבר-גדול-מעור-עם-תפרים-לבנים-וכיס-רוכסן',
        label: 'ארנק גדול לגבר עם כיס רוכסן',
        note: '9.5×12 ס״מ, שטרות, כרטיסים וקבלות',
      },
      {
        href: '/products/ארנק-גבר-בינוני-מעור-מגורען-עם-תא-מטבעות',
        label: 'ארנק עור בינוני לגבר',
        note: 'עור מגורען, תא מטבעות עם דש',
      },
      {
        href: '/products/navy-saffiano-leather-wallet',
        label: 'ארנק עור לגבר בכחול נייבי',
        note: 'Mario Valentino, חלון לתעודה והגנת RFID',
      },
      {
        href: '/men',
        label: 'תיקים וארנקים לגבר',
        note: 'כל הארנקים ותיקי הצד מעור',
      },
      {
        href: '/wallets',
        label: 'לקניית ארנק עור לגבר',
        note: 'לגבר ולאישה',
      },
      {
        href: '/products/תיק-צד-לגבר-מעור-שחור',
        label: 'תיק צד לגבר מעור שחור',
        note: 'Renato Angi, נישא על הכתף או באלכסון',
      },
      {
        href: '/brands/renato-angi',
        label: 'Renato Angi',
        note: 'עור איטלקי, יבוא בלעדי לישראל',
      },
    ],
    faq: [
      {
        question: 'מה ההבדל בין ארנק קטן לגבר לארנק עם רוכסן?',
        answer:
          'ארנק קטן לגבר דק יותר ונועד לכיס. ארנק לגבר עם רוכסן שומר על שטרות ומטבעות סגורים, ומתאים יותר לתיק צד מאשר לכיס צמוד.',
      },
      {
        question: 'יש ארנק מינימליסטי או ארנק לכרטיסי אשראי?',
        answer:
          'כן. ארנק מינימליסטי וארנק לכרטיסי אשראי מחזיקים כרטיסים בלי תא שטרות עבה. מחזיק כרטיסים דק עוד יותר, למי שכמעט לא סוחב מזומן.',
      },
      {
        question: 'האם ארנקי העור לגבר עשויים מעור אמיתי?',
        answer: ANSWERS.material,
      },
      {
        question: 'קונים ארנק במתנה. אפשר להחליף אם הוא לא מתאים?',
        answer: ANSWERS.exchange,
      },
      { question: 'כמה זמן לוקח המשלוח?', answer: ANSWERS.shipping },
    ],
    datePublished: PUBLISHED,
  },
  {
    slug: 'womens-work-bags',
    path: '/guides/womens-work-bags',
    name: 'תיק לעבודה לנשים',
    title: 'תיק לעבודה לנשים מעור איטלקי | קלומית',
    description:
      'איך בוחרים תיק לעבודה לנשים: טוט, כתף או גב מעור איטלקי של Renato Angi ו-Mario Valentino. מה לבדוק במידות למחשב. משלוח מהיום למחר.',
    heading: 'תיק לעבודה לנשים מעור איטלקי',
    eyebrow: 'מדריך קנייה',
    intro: [
      'תיק לעבודה לנשים צריך להחזיק את מה שנכנס איתן למשרד, ולהיראות מסודר בפגישה. אצלנו אלה תיקי טוט, תיקי כתף ותיקי גב של מותגי תיקים איטלקיים: Renato Angi ו-Mario Valentino.',
      'אין בקטלוג קטגוריה נפרדת בשם תיק עבודה. בוחרים לפי הגודל, לפי צורת הנשיאה ולפי העור, ואז בודקים בעמוד המוצר שהמידות מתאימות למחשב או לטאבלט.',
    ],
    sections: [
      {
        heading: 'מה התיק צריך להחזיק',
        paragraphs: [
          'יום עבודה רגיל: טלפון, ארנק, מפתחות, ובדרך כלל גם מחשב או טאבלט. המידות שבעמוד המוצר הן של התיק עצמו. משווים אותן למידות המחשב, לא רק לגודל המסך באינצ׳ים, ומשאירים מרווח קטן כדי שהרוכסן ייסגר.',
          'אם חסר מידה או שהמחשב בגבול, אפשר לשלוח לנו את מידות המכשיר בוואטסאפ לפני שמזמינים.',
        ],
      },
      {
        heading: 'טוט, כתף או גב',
        paragraphs: [
          'תיק טוט עם ידיות נראה מסודר על השולחן ונוח להניח ליד הכיסא. תיק כתף משאיר יד אחת פנויה בדרך למשרד. תיק גב מחלק את המשקל ומשאיר את שתי הידיים פנויות, ומתאים להליכה ולתחבורה.',
          'תיק צד קטן מתאים ליום בלי מחשב. לעבודה עם לפטופ עדיף טוט, כתף גדול או גב, מתוך העמודים של תיקי היד, תיקי הכתף ותיקי הגב.',
        ],
        links: [{ href: '/bags/backpacks', label: 'תיקי גב לנשים מעור איטלקי' }],
      },
      {
        heading: 'מותגי תיקים איטלקיים',
        paragraphs: [
          'Renato Angi Venezia הוא מותג תיקים מוונציה. רוב הדגמים עשויים מעור איטלקי אמיתי, וקלומית היא היבואנית הבלעדית שלו בישראל. בעמוד של כל תיק מצוין סוג העור, למשל עור מגורען או עור נאפה.',
          'Mario Valentino הוא בית אופנה איטלקי מנאפולי, נפרד מ-Valentino Garavani. בקולקציה יש תיקי טוט ותיקי כתף שמתאימים לעבודה וליום-יום. החומר משתנה מדגם לדגם ומצוין בעמוד המוצר.',
        ],
      },
      {
        heading: 'איזה עור לעבודה יומיומית',
        paragraphs: [
          'עור מגורען סופג שפשוף של יום-יום בלי להראות כל סימן. עור נאפה רך וחלק יותר, ומתאים למי שהמראה חשוב לה כמו הקיבולת. בחנות בגאולה 45 אפשר למשש את ההבדל לפני שקונים.',
        ],
      },
    ],
    picks: [
      {
        href: '/bags/handbags',
        label: 'תיקי יד וטוט',
        note: 'ידיות, נוח למשרד',
      },
      {
        href: '/bags/shoulder-bags',
        label: 'תיקי כתף',
        note: 'ליום עבודה עם יד פנויה',
      },
      {
        href: '/bags/backpacks',
        label: 'תיקי גב',
        note: 'למחשב ולהליכה',
      },
      {
        href: '/bags/leather-bags-for-women',
        label: 'תיקי עור לנשים',
        note: 'רק דגמים מעור אמיתי',
      },
      {
        href: '/products/valentino-tote-bag-עם-הדפס',
        label: 'תיק טוט של Mario Valentino',
        note: 'ידיות ורוכסן, ליום עבודה',
      },
      {
        href: '/brands/renato-angi',
        label: 'Renato Angi',
        note: 'עור איטלקי מוונציה',
      },
      {
        href: '/brands/mario-valentino',
        label: 'Mario Valentino',
        note: 'תיקי ולנטינו, מותג נפרד מגאראווני',
      },
    ],
    faq: [
      {
        question: 'איך יודעים אם תיק לעבודה מתאים ללפטופ?',
        answer:
          'משווים את מידות התיק שבעמוד המוצר למידות המחשב עצמו, לא רק לגודל המסך. אם המידה על הגבול, שלחו לנו את מידות המכשיר ונבדוק.',
      },
      {
        question: 'מה ההבדל בין Renato Angi ל-Mario Valentino?',
        answer:
          'שניהם מותגי תיקים איטלקיים, ובתי אופנה נפרדים. Renato Angi מגיע מוונציה ורוב הדגמים שלו מעור איטלקי אמיתי. Mario Valentino מגיע מנאפולי, והחומר שלו משתנה מדגם לדגם. אין קשר ל-Valentino Garavani.',
      },
      {
        question: 'האם תיק העבודה עשוי מעור אמיתי?',
        answer: ANSWERS.material,
      },
      { question: 'אפשר לראות את התיקים לפני שקונים?', answer: ANSWERS.showroom },
      { question: 'כמה זמן לוקח המשלוח?', answer: ANSWERS.shipping },
    ],
    datePublished: PUBLISHED,
  },
];

export function getBuyingGuide(slug: string) {
  return BUYING_GUIDES.find((guide) => guide.slug === slug);
}

/** Guide links for a product page. Only when the guide matches what the product is. */
export function guideLinksForProduct(product: {
  title: string;
  productType?: string;
  tags?: string[];
}): Array<{ href: string; label: string }> {
  const tags = product.tags ?? [];
  const blob = `${product.title}\n${product.productType ?? ''}`;
  const isMen = tags.includes('gender:men') || /לגבר|לגברים/.test(product.title);
  const isWallet = /wallet|ארנק|מחזיק כרטיס/i.test(`${blob}\n${tags.join(' ')}`);
  const isEvening = tags.includes('occasion:evening') || /ערב/.test(product.title);
  const isBag = /bag|תיק/i.test(blob) && !isWallet;

  const links: Array<{ href: string; label: string }> = [];
  const wallets = BUYING_GUIDES[0];
  const workBags = BUYING_GUIDES[1];
  if (isWallet && isMen) links.push({ href: wallets.path, label: wallets.name });
  if (isBag && !isMen && !isEvening) links.push({ href: workBags.path, label: workBags.name });
  return links;
}
