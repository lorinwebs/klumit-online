import { CONTACT } from '@/lib/contact';
import { ANSWERS } from '@/lib/faq';
import type { ProductCategory } from '@/lib/product-search';
import type { FaqItem } from '@/lib/seo';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  /** A short link under the paragraphs, for a related buying guide */
  links?: Array<{ href: string; label: string }>;
}

export interface CategoryPage {
  category: ProductCategory;
  path: string;
  /** Short name for breadcrumbs */
  name: string;
  title: string;
  /** Hebrew H1: the phrase shoppers search for, not a catalog label */
  heading: string;
  description: string;
  /** Hebrew intro under the H1. Other languages keep the short catalog line. */
  intro?: string;
  guideTitle: string;
  sections: GuideSection[];
  faq: FaqItem[];
}

/** Category landing pages (/bags, /belts, /wallets) — the indexable replacements for /products?tab=… */
export const CATEGORY_PAGES: Record<ProductCategory, CategoryPage> = {
  bags: {
    category: 'bags',
    path: '/bags',
    name: 'תיקים',
    title: 'תיקים לנשים ולגברים מאיטליה – כתף, צד, יד וגב',
    heading: 'תיקים לנשים ולגברים',
    description:
      'תיקים מאיטליה מבית Renato Angi (עור איטלקי אמיתי), Mario Valentino ועוד: תיקי כתף, תיקי צד, תיקי גב ותיקי ערב. משלוח מהיום למחר, חינם מעל ₪500.',
    guideTitle: 'איך בוחרים תיק',
    sections: [
      {
        heading: 'איזה גודל מתאים לך?',
        paragraphs: [
          'לסידורים וליציאות ערב מספיק תיק קטן — תיק צד או תיק יד מיני שמחזיק טלפון, ארנק ומפתחות. לעבודה וללימודים כדאי לבחור תיק כתף גדול, תיק טוט או תיק גב, ולבדוק בעמוד המוצר שהמידות מתאימות למחשב או לטאבלט.',
          'תיק צד עם רצועה ארוכה או תיק גב משאירים את הידיים פנויות. תיק כתף עם ידיות נראה מסודר יותר בפגישות ובמשרד.',
        ],
      },
      {
        heading: 'עור איטלקי אמיתי או דמוי עור?',
        paragraphs: [ANSWERS.material],
      },
      {
        heading: 'תיק לעבודה לנשים',
        paragraphs: [
          'לעבודה מתאימים תיק טוט, תיק כתף גדול או תיק גב. משווים את המידות שבעמוד המוצר למידות המחשב, ובוחרים בין Renato Angi ל-Mario Valentino לפי העור ולפי הצורה.',
        ],
        links: [{ href: '/guides/womens-work-bags', label: 'מדריך: תיק לעבודה לנשים מעור איטלקי' }],
      },
      {
        heading: 'תיקים לגברים',
        paragraphs: ['בקטלוג יש גם תיקים לגבר: תיקי צד, תיקי מסנג׳ר ותיקי גב.'],
      },
    ],
    faq: [
      { question: 'האם התיקים עשויים מעור אמיתי?', answer: ANSWERS.material },
      {
        question: 'איך יודעים אם תיק מתאים ללפטופ?',
        answer: `המידות של התיק מפורטות בעמוד המוצר. השוו אותן למידות המחשב עצמו, ולא רק לגודל המסך באינצ׳ים. אם המידות לא מופיעות או שאתם לא בטוחים, שלחו לנו הודעה בוואטסאפ ${CONTACT.whatsappDisplay}.`,
      },
      { question: 'אפשר לראות את התיקים לפני שקונים?', answer: ANSWERS.showroom },
      { question: 'כמה זמן לוקח המשלוח?', answer: ANSWERS.shipping },
    ],
  },
  belts: {
    category: 'belts',
    path: '/belts',
    name: 'חגורות',
    title: 'חגורות לנשים – חגורות מעוצבות מאיטליה',
    heading: 'חגורות לנשים',
    description:
      'חגורות בעיצוב איטלקי ממותגים כמו Mario Valentino, עם אבזמים מעוצבים. משלוח עד הבית מהיום למחר, חינם מעל ₪500.',
    guideTitle: 'איך בוחרים חגורה',
    sections: [
      {
        heading: 'איך בוחרים מידה?',
        paragraphs: [
          'הדרך הפשוטה ביותר: מודדים חגורה שכבר יש לכם, מהאבזם ועד החור שבו אתם משתמשים הכי הרבה, ומשווים למידות שבעמוד המוצר. אפשר גם למדוד סביב המותניים, בגובה שבו החגורה יושבת על המכנסיים או על השמלה.',
        ],
      },
      {
        heading: 'חגורה רחבה או צרה?',
        paragraphs: [
          'חגורה רחבה עם אבזם בולט מתאימה לג׳ינס, למכנסיים בגזרה גבוהה ולמעילים. חגורה צרה עדינה יותר ומתאימה לשמלות, לחצאיות ולבלייזרים.',
        ],
      },
    ],
    faq: [
      {
        question: 'מה עושים אם המידה לא מתאימה?',
        answer: `${ANSWERS.exchange} מתאמים את ההחלפה מראש בוואטסאפ ${CONTACT.whatsappDisplay}.`,
      },
      {
        question: 'ממה עשויות החגורות?',
        answer: 'החומר משתנה מדגם לדגם ומצוין בעמוד של כל מוצר.',
      },
      { question: 'כמה זמן לוקח המשלוח?', answer: ANSWERS.shipping },
    ],
  },
  wallets: {
    category: 'wallets',
    path: '/wallets',
    name: 'ארנקים',
    title: 'ארנקי עור לגבר ולאישה – ארנק קטן ומחזיק כרטיסים',
    heading: 'ארנקי עור לגבר ולאישה',
    description:
      'ארנקי עור לגבר ולאישה – ארנק קטן ומחזיק כרטיסים. ארנקי עור לגבר של Renato Angi ו־Mario Valentino, ארנקי Biasia לאישה, ארנק קומפקטי ועם רוכסן. משלוח מהיום למחר.',
    intro:
      'ארנקי עור לגבר של Renato Angi מעור איטלקי: ארנק קטן עם חלון תעודה ותא מטבעות, ארנק בינוני, ארנק גדול עם כיס רוכסן וארנק עם כיס רוכסן אחורי. לצידם ארנק עור לגבר של Mario Valentino עם הגנת RFID, מחזיקי כרטיסים, וארנקי עור לאישה של Biasia. אפשר לראות אותם בבוטיק של קלומית ברחוב גאולה 45 בתל אביב, מאז 1983.',
    guideTitle: 'איך בוחרים ארנק',
    sections: [
      {
        heading: 'ארנקי עור לגבר',
        paragraphs: [
          'ארנק קטן לגבר נכנס לכיס קדמי ומתאים למי שרוצה ארנק מינימליסטי בלי נפח מיותר. יש דגמים עם חלון תעודה, חריצים לכרטיסי אשראי ותא מטבעות, וגם ארנק לגבר עם רוכסן לשטרות ולמטבעות. תיקי הצד לגבר נמצאים בעמוד התיקים והארנקים לגבר.',
        ],
        links: [{ href: '/guides/mens-leather-wallets', label: 'ארנק עור לגבר' }],
      },
      {
        heading: 'איזה ארנק מתאים לך?',
        paragraphs: [
          'ארנק גדול עם רוכסן מחזיק שטרות, מטבעות וכרטיסים ומתאים לשימוש בתוך תיק. ארנק קומפקטי או ארנק לכרטיסי אשראי נכנס לכיס או לתיק ערב קטן. מחזיק כרטיסים דק מספיק למי שמשלמים בעיקר בכרטיס או בטלפון.',
        ],
      },
      {
        heading: 'ארנק כמתנה',
        paragraphs: [
          'ארנק או מחזיק כרטיסים הם מתנה שלא צריך לנחש בשבילה מידה. אם המתנה לא מתאימה, אפשר להחליף אותה או לקבל זיכוי לפי מדיניות ההחלפות.',
        ],
      },
    ],
    faq: [
      {
        question: 'האם הארנקים עשויים מעור?',
        answer:
          'זה תלוי בדגם ובמותג. פריטי Renato Angi עשויים מעור איטלקי אמיתי, ובשאר המותגים החומר מצוין בעמוד המוצר.',
      },
      {
        question: 'יש ארנקים לגברים?',
        answer:
          'כן. ארנק קטן לגבר, ארנק מינימליסטי, ארנק לכרטיסי אשראי וארנק לגבר עם רוכסן נמצאים בעמוד הזה.',
      },
      {
        question: 'מה ההבדל בין ארנק קטן, ארנק קומפקטי ומחזיק כרטיסים?',
        answer:
          'ארנק קטן נכנס לכיס או לתיק קטן ומחזיק תעודה, כרטיסים ולעיתים מטבעות. ארנק קומפקטי דומה בגודל, ולרוב נשמר בתוך תיק. מחזיק כרטיסים דק יותר ומחזיק כרטיסים בלבד, בלי תא שטרות או מטבעות.',
      },
      { question: 'כמה זמן לוקח המשלוח?', answer: ANSWERS.shipping },
    ],
  },
};

/**
 * Shopify product tags that sort products into the sub-category pages below.
 * Set them in Shopify admin; a product can carry several type:* tags.
 */
export const PRODUCT_TAGS = {
  shoulder: 'type:shoulder',
  handbag: 'type:handbag',
  crossbody: 'type:crossbody',
  backpack: 'type:backpack',
  women: 'gender:women',
  men: 'gender:men',
  leather: 'material:leather',
  evening: 'occasion:evening',
} as const;

/** Below this many in-stock products a sub-category page is noindex and left out of the sitemap. */
export const MIN_SUBCATEGORY_PRODUCTS = 4;

export interface SubcategoryPage {
  slug: string;
  path: string;
  /** Category the breadcrumb goes back to; null for top-level pages such as /men */
  parent: ProductCategory | null;
  /** Short name for breadcrumbs and links */
  name: string;
  title: string;
  /** H1: the phrase shoppers search for */
  heading: string;
  description: string;
  intro: string[];
  /** A product is listed when it belongs to one of these categories… */
  categories: ProductCategory[];
  /** …carries every one of these tags… */
  tags: string[];
  /** …and none of these. */
  excludeTags?: string[];
  /** Clear internal links shown under the intro (product or category URLs) */
  featuredLinks?: Array<{ href: string; label: string }>;
  faq: FaqItem[];
}

const MATERIAL_VARIES =
  'רוב התיקים באתר עשויים מעור אמיתי, וחלקם מדמוי עור או מניילון עם פרטי עור. החומר של כל דגם מצוין בעמוד המוצר.';

export const SUBCATEGORY_PAGES: SubcategoryPage[] = [
  {
    slug: 'shoulder-bags',
    path: '/bags/shoulder-bags',
    parent: 'bags',
    name: 'תיקי כתף',
    title: 'תיקי כתף לנשים – Renato Angi ו-Mario Valentino',
    heading: 'תיקי כתף לנשים',
    description:
      'תיקי כתף לנשים מאיטליה: תיקי הובו, תיקי כתף עם דש ותיקי כתף מעור קלוע של Renato Angi ו-Mario Valentino. משלוח מהיום למחר, חינם מעל ₪500.',
    intro: [
      'תיקי כתף לנשים של Renato Angi ו-Mario Valentino: תיקי הובו, תיקי כתף עם דש, תיקי כתף מעור קלוע ותיקי כתף עם פרווה.',
      'תיק כתף בינוני מחזיק טלפון, ארנק ומפתחות ומתאים ליום-יום. לעבודה כדאי לבדוק בעמוד המוצר שהמידות מתאימות לטאבלט או למחשב.',
    ],
    categories: ['bags'],
    tags: [PRODUCT_TAGS.shoulder],
    excludeTags: [PRODUCT_TAGS.men],
    featuredLinks: [{ href: '/guides/womens-work-bags', label: 'תיק לעבודה לנשים מעור איטלקי' }],
    faq: [
      { question: 'האם תיקי הכתף עשויים מעור אמיתי?', answer: MATERIAL_VARIES },
      { question: 'אפשר לראות את התיקים לפני שקונים?', answer: ANSWERS.showroom },
      { question: 'כמה זמן לוקח המשלוח?', answer: ANSWERS.shipping },
    ],
  },
  {
    slug: 'handbags',
    path: '/bags/handbags',
    parent: 'bags',
    name: 'תיקי יד',
    title: 'תיקי יד לנשים – תיקי טוט ותיקי יד מעור',
    heading: 'תיקי יד לנשים',
    description:
      'תיקי יד לנשים מאיטליה: תיקי טוט, תיקי יד קטנים ותיקי יד מיני של Renato Angi, Mario Valentino ו-Byblos. משלוח מהיום למחר, חינם מעל ₪500.',
    intro: [
      'תיקי יד לנשים: תיקי טוט גדולים לעבודה, תיקי יד קטנים ותיקי יד מיני של Renato Angi, Mario Valentino ו-Byblos.',
      'לחלק מהדגמים יש גם רצועת כתף, ואז אפשר לשאת אותם ביד או על הכתף. זה מצוין בתיאור של כל תיק.',
    ],
    categories: ['bags'],
    tags: [PRODUCT_TAGS.handbag],
    excludeTags: [PRODUCT_TAGS.men],
    featuredLinks: [{ href: '/guides/womens-work-bags', label: 'תיק לעבודה לנשים מעור איטלקי' }],
    faq: [
      {
        question: 'אפשר לשאת תיק יד גם על הכתף?',
        answer:
          'בחלק מהדגמים כן: יש להם רצועת כתף נוספת, לפעמים נשלפת. זה מצוין בתיאור של כל תיק.',
      },
      { question: 'האם תיקי היד עשויים מעור אמיתי?', answer: MATERIAL_VARIES },
      { question: 'כמה זמן לוקח המשלוח?', answer: ANSWERS.shipping },
    ],
  },
  {
    slug: 'crossbody-bags',
    path: '/bags/crossbody-bags',
    parent: 'bags',
    name: 'תיקי צד',
    title: 'תיקי צד לנשים – תיקי קרוסבודי ותיקי צד מעור',
    heading: 'תיקי צד לנשים',
    description:
      'תיקי צד לנשים מאיטליה: תיקי קרוסבודי קטנים, תיקי צד לטלפון ותיקי צד מעור. משלוח מהיום למחר, חינם מעל ₪500.',
    intro: [
      'תיקי צד לנשים: תיקי קרוסבודי קטנים לטלפון ולארנק, ותיקי צד גדולים יותר ליום שלם.',
      'תיק צד נישא באלכסון על הגוף ומשאיר את הידיים פנויות. אורך הרצועה והמידות מפורטים בעמוד של כל תיק. לגברים יש גם תיק צד לגבר מעור בעמוד ייעודי.',
    ],
    categories: ['bags'],
    tags: [PRODUCT_TAGS.crossbody],
    excludeTags: [PRODUCT_TAGS.men],
    featuredLinks: [
      { href: '/men', label: 'תיקים וארנקים לגבר' },
      { href: '/products/תיק-צד-לגבר-מעור-שחור', label: 'תיק צד לגבר מעור שחור' },
    ],
    faq: [
      {
        question: 'מה ההבדל בין תיק צד לתיק כתף?',
        answer:
          'תיק צד (קרוסבודי) נישא באלכסון על הגוף, עם רצועה ארוכה שעוברת מעל הכתף הנגדית. תיק כתף נישא על כתף אחת. יש דגמים שמתאימים לשתי הדרכים, עם רצועה מתכווננת או נשלפת.',
      },
      {
        question: 'יש גם תיקי צד לגבר?',
        answer:
          'כן. תיקי הצד לגבר, כולל תיק צד לגבר מעור שחור של Renato Angi, נמצאים בעמוד התיקים והארנקים לגבר.',
      },
      { question: 'כמה זמן לוקח המשלוח?', answer: ANSWERS.shipping },
    ],
  },
  {
    slug: 'backpacks',
    path: '/bags/backpacks',
    parent: 'bags',
    name: 'תיקי גב',
    title: 'תיקי גב לנשים – תיק גב אופנתי ואלגנטי מעור איטלקי',
    heading: 'תיקי גב לנשים מעור איטלקי',
    description:
      'תיקי גב לנשים – תיק גב אופנתי ואלגנטי מעור איטלקי של Renato Angi, Mario Valentino ו-Byblos. לעבודה ולעיר, משלוח מהיום למחר.',
    intro: [
      'תיקי גב לנשים של Renato Angi מעור איטלקי – עור מגורען ועור קלוע – לצד תיקי גב של Mario Valentino ו-Byblos. לעבודה, ללימודים וליום בעיר, כשהידיים צריכות להיות פנויות.',
      'בחלק מהדגמים יש תא לאייפד או תא נסתר בגב התיק. המידות והחומר של כל תיק מפורטים בעמוד המוצר, ואפשר לראות ולמשש אותם בבוטיק של קלומית ברחוב גאולה 45 בתל אביב.',
    ],
    categories: ['bags'],
    tags: [PRODUCT_TAGS.backpack],
    excludeTags: [PRODUCT_TAGS.men],
    featuredLinks: [{ href: '/guides/womens-work-bags', label: 'תיק לעבודה לנשים מעור איטלקי' }],
    faq: [
      {
        question: 'יש תיק גב שמתאים לאייפד או לטאבלט?',
        answer: `בחלק מתיקי הגב יש תא ייעודי לאייפד, וזה מצוין בתיאור. כדאי להשוות את המידות שבעמוד המוצר למידות המכשיר עצמו, ואם לא בטוחים, לשלוח לנו הודעה בוואטסאפ ${CONTACT.whatsappDisplay}.`,
      },
      { question: 'האם תיקי הגב עשויים מעור אמיתי?', answer: MATERIAL_VARIES },
      { question: 'כמה זמן לוקח המשלוח?', answer: ANSWERS.shipping },
    ],
  },
  {
    slug: 'evening-bags',
    path: '/bags/evening-bags',
    parent: 'bags',
    name: 'תיקי ערב',
    title: 'תיקי ערב לנשים – תיקי ערב קטנים מעור לאירוע',
    heading: 'תיקי ערב לנשים לאירועים',
    description:
      'תיקי ערב לנשים לחתונות ולאירועים: תיקי יד מיני מעור ותיק ערב מעור נאפה של Renato Angi, ותיק כתף עם רצועת שרשרת. רחוב גאולה 45, תל אביב. משלוח מהיום למחר.',
    intro: [
      'תיקי ערב לנשים לחתונות, לאירועים וליציאות: תיקי יד מיני מעור של Renato Angi, תיק ערב מעור נאפה ותיק כתף קלוע עם רצועת שרשרת.',
      'הם קטנים מספיק לשמלת ערב, ומחזיקים טלפון, כרטיסים ושפתון. המידות של כל תיק מפורטות בעמוד המוצר, ואפשר לראות אותם בבוטיק של קלומית ברחוב גאולה 45 בתל אביב.',
    ],
    categories: ['bags'],
    tags: [PRODUCT_TAGS.evening],
    featuredLinks: [{ href: '/blog/how-to-choose-evening-bag', label: 'איך בוחרים תיק ערב לחתונה ולאירוע' }],
    faq: [
      {
        question: 'מה נכנס בתיק ערב קטן?',
        answer:
          'בתיק ערב מיני נכנסים בדרך כלל טלפון, מחזיק כרטיסים, מפתחות ושפתון. המידות של כל תיק מפורטות בעמוד המוצר.',
      },
      { question: 'אפשר לראות את התיקים לפני שקונים?', answer: ANSWERS.showroom },
      { question: 'כמה זמן לוקח המשלוח?', answer: ANSWERS.shipping },
    ],
  },
  {
    slug: 'leather-bags-for-women',
    path: '/bags/leather-bags-for-women',
    parent: 'bags',
    name: 'תיקי עור לנשים',
    title: 'תיקי עור לנשים – תיקי עור איטלקיים של Renato Angi',
    heading: 'תיקי עור לנשים',
    description:
      'תיקי עור אמיתי לנשים מאיטליה: תיקי כתף, תיקי יד, תיקי צד ותיקי גב של Renato Angi Venezia, שקלומית מייבאת לישראל באופן בלעדי. משלוח מהיום למחר.',
    intro: [
      'בעמוד הזה מוצגים רק תיקים מעור אמיתי. רובם של Renato Angi Venezia, מותג תיקים איטלקי מוונציה שקלומית מייבאת לישראל באופן בלעדי.',
      'סוג העור מצוין בעמוד של כל מוצר: עור מגורען, עור נאפה רך או עור קלוע. בחנות בתל אביב אפשר למשש את העור לפני שקונים.',
    ],
    categories: ['bags'],
    tags: [PRODUCT_TAGS.leather, PRODUCT_TAGS.women],
    featuredLinks: [{ href: '/guides/womens-work-bags', label: 'תיק לעבודה לנשים מעור איטלקי' }],
    faq: [
      {
        question: 'איך יודעים שהתיק עשוי מעור אמיתי?',
        answer:
          'בעמוד הזה מוצגים רק דגמים מעור אמיתי, ובעמוד של כל מוצר מצוין ממה הוא עשוי. בחנות אפשר למשש את העור ולבדוק את התווית לפני שקונים.',
      },
      { question: 'אפשר לראות את התיקים לפני שקונים?', answer: ANSWERS.showroom },
      { question: 'כמה זמן לוקח המשלוח?', answer: ANSWERS.shipping },
    ],
  },
  {
    slug: 'men',
    path: '/men',
    parent: null,
    name: 'תיקים וארנקים לגבר',
    title: 'תיקים וארנקים לגבר מעור – תיק צד וארנק עור',
    heading: 'תיקים וארנקים לגבר',
    description:
      'תיקים וארנקים לגבר: תיק צד לגבר מעור, סלינג ומסנג\'ר, וארנקי עור לגבר של Renato Angi ו-Mario Valentino. רחוב גאולה 45, תל אביב. משלוח מהיום למחר.',
    intro: [
      'תיק צד לגבר מעור, סלינג ומסנג׳ר של Renato Angi ו-Mario Valentino. מומלץ להתחיל מתיק הצד לגבר מעור שחור, שנישא באלכסון או על הכתף.',
      'החומר והמידות של כל דגם מפורטים בעמוד המוצר, ואפשר לראות אותם בבוטיק של קלומית ברחוב גאולה 45 בתל אביב.',
    ],
    categories: ['bags', 'wallets'],
    tags: [PRODUCT_TAGS.men],
    featuredLinks: [
      { href: '/products/תיק-צד-לגבר-מעור-שחור', label: 'תיק צד לגבר מעור שחור' },
      { href: '/wallets', label: 'ארנקי עור לגבר' },
      { href: '/guides/mens-leather-wallets', label: 'ארנקי עור לגבר: איך בוחרים' },
      { href: '/products/ארנק-גבר-קטן-מעור-עם-חלון-תעודה-ותא-מטבעות', label: 'ארנק עור קטן לגבר' },
      { href: '/bags/crossbody-bags', label: 'תיקי צד' },
    ],
    faq: [
      {
        question: 'ממה עשויים התיקים והארנקים לגבר?',
        answer: 'יש דגמים מעור אמיתי, מדמוי עור ומבד טקסטיל עמיד. החומר של כל דגם מצוין בעמוד המוצר.',
      },
      {
        question: 'קונים ארנק במתנה. אפשר להחליף אם הוא לא מתאים?',
        answer: `${ANSWERS.exchange} מתאמים את ההחלפה מראש בוואטסאפ ${CONTACT.whatsappDisplay}.`,
      },
      { question: 'כמה זמן לוקח המשלוח?', answer: ANSWERS.shipping },
    ],
  },
];

export function getSubcategoryPage(slug: string) {
  return SUBCATEGORY_PAGES.find((page) => page.slug === slug);
}

/** Sub-category pages listed under one category (e.g. the bag types under /bags) */
export function subcategoriesOf(category: ProductCategory) {
  return SUBCATEGORY_PAGES.filter((page) => page.parent === category);
}
