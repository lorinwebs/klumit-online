import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { ARTICLE_SEO_OVERRIDES } from './article-seo';
import { BRAND_PAGES } from './brand-pages';
import { BUYING_GUIDES } from './buying-guides';
import { CATEGORY_PAGES, SUBCATEGORY_PAGES } from './category-pages';
import {
  MENS_LEATHER_WALLET_HANDLES,
  PRODUCT_FAQS,
  PRODUCT_SEO_OVERRIDES,
  productFaqs,
  productSeoOverride,
} from './product-seo';
import { rankRelated } from './related-products';
import { detectProductColor, generateProductJsonLd } from './seo';

describe('men\'s wallet titles and descriptions', () => {
  it('uses the approved SERP copy for each men\'s wallet', () => {
    assert.equal(
      productSeoOverride(MENS_LEATHER_WALLET_HANDLES.small)?.title,
      'ארנק קטן לגברים מעור עם חלון תעודה ותא מטבעות | קלומית'
    );
    assert.equal(
      productSeoOverride(MENS_LEATHER_WALLET_HANDLES.large)?.description,
      'ארנק גדול לגבר מעור שחור של Renato Angi, 9.5×12 ס״מ, עם תפרים לבנים וכיס רוכסן אחורי. מקום לשטרות, לכרטיסים ולקבלות. משלוח מהיום למחר.'
    );
    assert.equal(
      productSeoOverride(MENS_LEATHER_WALLET_HANDLES.navy)?.title,
      'ארנק עור לגבר Mario Valentino עם RFID – כחול נייבי | קלומית'
    );
    assert.doesNotMatch(productSeoOverride(MENS_LEATHER_WALLET_HANDLES.navy)?.description ?? '', /%/);
  });

  it('keeps hardcoded prices and promo percentages out of wallet meta descriptions', () => {
    for (const handle of Object.values(MENS_LEATHER_WALLET_HANDLES)) {
      const description = productSeoOverride(handle)?.description ?? '';
      assert.doesNotMatch(description, /₪\d+/);
      assert.doesNotMatch(description, /%/);
    }
    for (const handle of [
      'the-ultra-compact-grained-wallet',
      'the-mini-grained-zip-around-wallet',
      'the-signature-grained-leather-wallet',
    ]) {
      const override = PRODUCT_SEO_OVERRIDES[handle];
      assert.ok(override);
      assert.match(override.title, /[\u0590-\u05FF]/);
      assert.doesNotMatch(override.description, /₪\d+/);
      assert.doesNotMatch(override.description, /%/);
    }
    assert.equal(
      productSeoOverride('the-mini-grained-zip-around-wallet')?.title,
      'ארנק עור מיני לאישה Biasia עם רוכסן | קלומית'
    );
  });

  it('keeps the wallets category title free of a second Klumit suffix', () => {
    assert.equal(CATEGORY_PAGES.wallets.title, 'ארנקי עור לגבר ולאישה – ארנק קטן ומחזיק כרטיסים');
    assert.equal(
      CATEGORY_PAGES.wallets.description,
      'ארנקי עור לגבר ולאישה – ארנק קטן ומחזיק כרטיסים. ארנקי עור לגבר של Renato Angi ו־Mario Valentino, ארנקי Biasia לאישה, ארנק קומפקטי ועם רוכסן. משלוח מהיום למחר.'
    );
    assert.equal(
      CATEGORY_PAGES.wallets.faq.some(
        (item) => item.question === 'מה ההבדל בין ארנק קטן, ארנק קומפקטי ומחזיק כרטיסים?'
      ),
      true
    );
  });

  it('updates the buying-guide description and brand sentence', () => {
    const guide = BUYING_GUIDES.find((item) => item.slug === 'mens-leather-wallets');
    assert.equal(guide?.title, 'ארנק עור לגבר – ארנק קטן, מינימליסטי ועם רוכסן | קלומית');
    assert.equal(
      guide?.description,
      'ארנק עור לגבר לקנייה: ארנק קטן לכיס, ארנק מינימליסטי, ארנק לכרטיסי אשראי וארנק עם רוכסן. דגמים של Renato Angi ו־Mario Valentino, משלוח מהיום למחר.'
    );
    assert.match(guide?.intro.join(' ') ?? '', /בקלומית ארנקי העור לגבר הם של Renato Angi, ולצידם ארנק של Mario Valentino בכחול נייבי/);
    assert.equal(guide?.comparison?.rows.length, 5);
  });
});

describe('men\'s wallet FAQ', () => {
  it('covers the four Renato Angi wallets with the approved questions', () => {
    assert.equal(productFaqs(MENS_LEATHER_WALLET_HANDLES.small)?.length, 6);
    assert.equal(PRODUCT_FAQS[MENS_LEATHER_WALLET_HANDLES.large]?.[2]?.answer, 'כן, יש בו כיס רוכסן אחורי.');
    assert.equal(productFaqs(MENS_LEATHER_WALLET_HANDLES.navy), undefined);
  });
});

describe('rankRelated for men\'s wallets', () => {
  const small = {
    title: 'ארנק עור קטן לגבר עם חלון תעודה ותא מטבעות',
    handle: MENS_LEATHER_WALLET_HANDLES.small,
    vendor: 'Renato Angi',
    productType: 'wallet',
    tags: ['gender:men', 'material:leather'],
  };
  const candidates = [
    {
      title: 'תיק צד עסקי לגבר מעור – שחור',
      handle: 'classic-business-crossbody-bag',
      vendor: 'Renato Angi',
      productType: 'Bag',
      tags: ['gender:men', 'material:leather', 'type:crossbody'],
    },
    {
      title: 'ארנק עור ארוך לאישה Biasia עם דש',
      handle: 'the-signature-grained-leather-wallet',
      vendor: 'Biasia',
      productType: 'wallet',
      tags: ['gender:women', 'material:leather'],
    },
    {
      title: 'ארנק עור לגבר Mario Valentino עם הגנת RFID – כחול נייבי',
      handle: MENS_LEATHER_WALLET_HANDLES.navy,
      vendor: 'Mario Valentino',
      productType: 'wallet',
      tags: ['gender:men', 'material:leather'],
    },
    {
      title: 'תיק יד לנשים',
      handle: 'womens-handbag',
      vendor: 'Renato Angi',
      productType: 'Bag',
      tags: ['gender:women', 'material:leather', 'type:handbag'],
    },
    {
      title: 'ארנק עור גדול לגבר עם תפרים לבנים וכיס רוכסן',
      handle: MENS_LEATHER_WALLET_HANDLES.large,
      vendor: 'Renato Angi',
      productType: 'wallet',
      tags: ['gender:men', 'material:leather'],
    },
  ];

  it('puts the other men\'s leather wallets first, then men\'s crossbody bags', () => {
    const ranked = rankRelated(small, candidates).map((product) => product.handle);
    assert.deepEqual(ranked.slice(0, 3), [
      MENS_LEATHER_WALLET_HANDLES.large,
      MENS_LEATHER_WALLET_HANDLES.navy,
      'classic-business-crossbody-bag',
    ]);
    assert.ok(ranked.indexOf('the-signature-grained-leather-wallet') > 2);
    assert.ok(ranked.indexOf('womens-handbag') > ranked.indexOf('classic-business-crossbody-bag'));
  });
});

describe('product JSON-LD color and audience', () => {
  it('maps a single Black option to שחור and tags men\'s products as Male', () => {
    assert.equal(
      detectProductColor({
        title: 'ארנק עור קטן לגבר',
        variants: [{ selectedOptions: [{ name: 'Color', value: 'Black' }] }],
      }),
      'שחור'
    );
    const jsonLd = generateProductJsonLd({
      title: 'ארנק עור לגבר Mario Valentino עם הגנת RFID – כחול נייבי',
      description: 'ארנק עור',
      handle: MENS_LEATHER_WALLET_HANDLES.navy,
      images: [{ url: 'https://example.com/wallet.jpg' }],
      brand: 'Mario Valentino',
      price: '380',
      available: true,
      productType: 'wallet',
      tags: ['gender:men', 'material:leather'],
      variants: [{ selectedOptions: [{ name: 'Title', value: 'Default Title' }] }],
    });
    assert.equal(jsonLd.color, 'כחול נייבי');
    assert.equal(
      detectProductColor({
        title: 'ארנק עור לגבר Mario Valentino עם הגנת RFID – כחול נייבי',
        description: 'מתאים גם כמתנה למי שמחפש צבע אחר. עור בטקסטורת סאפיאנו, כחול נייבי',
      }),
      'כחול נייבי'
    );
    assert.deepEqual(jsonLd.audience, { '@type': 'PeopleAudience', suggestedGender: 'Male' });
    assert.equal(jsonLd.brand.name, 'Mario Valentino');
  });
});

describe('internal link anchors', () => {
  it('uses the approved anchors on /wallets and /men', () => {
    const walletsGuide = CATEGORY_PAGES.wallets.sections[0]?.links?.[0];
    assert.equal(walletsGuide?.label, 'ארנק עור לגבר');
    const men = SUBCATEGORY_PAGES.find((page) => page.slug === 'men');
    assert.equal(
      men?.featuredLinks?.find((link) => link.href === '/guides/mens-leather-wallets')?.label,
      'ארנקי עור לגבר: איך בוחרים'
    );
  });
});

describe('organic and AI-search metadata', () => {
  it('shortens the Mario Valentino title and adds the Hebrew spelling', () => {
    const brand = BRAND_PAGES.find((item) => item.slug === 'mario-valentino');
    assert.equal(brand?.title, 'מריו ולנטינו – תיקי ולנטינו, ארנקים וחגורות');
    assert.match(brand?.description ?? '', /מריו ולנטינו/);
    assert.match(brand?.intro.join(' ') ?? '', /מריו ולנטינו/);
    assert.equal(
      brand?.faq.some((item) => item.question === 'איפה קונים מריו ולנטינו בישראל?'),
      true
    );
    assert.match(
      brand?.faq.find((item) => item.question === 'איפה קונים מריו ולנטינו בישראל?')?.answer ?? '',
      /גאולה 45/
    );
  });

  it('leaves the homepage-adjacent Renato Angi brand title unchanged', () => {
    const brand = BRAND_PAGES.find((item) => item.slug === 'renato-angi');
    assert.equal(brand?.title, 'Renato Angi בישראל – תיקי עור איטלקיים');
  });

  it('broadens the backpacks title beyond a single brand', () => {
    const backpacks = SUBCATEGORY_PAGES.find((page) => page.slug === 'backpacks');
    assert.equal(backpacks?.title, 'תיקי גב לנשים – תיק גב אופנתי ואלגנטי מעור איטלקי');
    assert.match(backpacks?.description ?? '', /Renato Angi/);
    assert.match(backpacks?.description ?? '', /Mario Valentino/);
    assert.match(backpacks?.description ?? '', /Byblos/);
  });

  it('adds click-worthy article titles for nappa leather and genuine leather', () => {
    assert.equal(
      ARTICLE_SEO_OVERRIDES['leather-types-nappa-grained-saffiano-woven']?.title,
      'מה זה עור נאפה? ההבדל מעור מגורען, סאפיאנו ועור קלוע | קלומית'
    );
    assert.equal(
      ARTICLE_SEO_OVERRIDES['how-to-tell-real-leather-bag']?.title,
      'Genuine leather מה זה? ואיך מזהים עור אמיתי מול faux leather | קלומית'
    );
  });

  it('points AI crawlers at the buying guides and Biasia wallets, without a missing brand page', () => {
    const llms = readFileSync(new URL('../public/llms.txt', import.meta.url), 'utf8');
    assert.match(llms, /\/guides\/mens-leather-wallets/);
    assert.match(llms, /\/guides\/womens-work-bags/);
    assert.match(llms, /רנאטו אנגי \(Renato Angi/);
    assert.match(llms, /מריו ולנטינו \(Mario Valentino\)/);
    assert.match(llms, /ביאסיה \(Biasia\)/);
    assert.match(llms, /אין עמוד מותג נפרד/);
    assert.doesNotMatch(llms, /\/brands\/biasia/);
  });
});
