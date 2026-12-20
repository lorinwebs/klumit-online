import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BUYING_GUIDES } from './buying-guides';
import { CATEGORY_PAGES, SUBCATEGORY_PAGES } from './category-pages';
import {
  MENS_LEATHER_WALLET_HANDLES,
  PRODUCT_FAQS,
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
      'ארנק גדול לגבר מעור שחור של Renato Angi, 9.5×12 ס״מ, עם תפרים לבנים וכיס רוכסן אחורי. מקום לשטרות, לכרטיסים ולקבלות. ₪420, משלוח מהיום למחר.'
    );
    assert.equal(
      productSeoOverride(MENS_LEATHER_WALLET_HANDLES.navy)?.title,
      'ארנק עור לגבר Mario Valentino עם RFID – כחול נייבי | קלומית'
    );
    assert.doesNotMatch(productSeoOverride(MENS_LEATHER_WALLET_HANDLES.navy)?.description ?? '', /%/);
  });

  it('keeps the wallets category title free of a second Klumit suffix', () => {
    assert.equal(CATEGORY_PAGES.wallets.title, 'ארנקים לגבר ולאישה – ארנקי עור ומחזיקי כרטיסים');
    assert.equal(
      CATEGORY_PAGES.wallets.description,
      'ארנקי עור לגבר של Renato Angi ו־Mario Valentino, ארנקי עור לאישה של Biasia ומחזיקי כרטיסים. ארנק קטן, קומפקטי, עם רוכסן או לכרטיסי אשראי. משלוח מהיום למחר.'
    );
  });

  it('updates the buying-guide description and brand sentence', () => {
    const guide = BUYING_GUIDES.find((item) => item.slug === 'mens-leather-wallets');
    assert.equal(guide?.title, 'ארנקי עור לגבר: קטן, מינימליסטי ועם רוכסן | קלומית');
    assert.equal(
      guide?.description,
      'איך בוחרים ארנק עור לגבר: ארנק קטן לגברים לכיס, ארנק מינימליסטי, ארנק לכרטיסי אשראי וארנק עם רוכסן. השוואת מידות ומחירים של Renato Angi ו־Mario Valentino.'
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
    assert.equal(walletsGuide?.label, 'ארנקי עור לגבר: איך בוחרים');
    const men = SUBCATEGORY_PAGES.find((page) => page.slug === 'men');
    assert.equal(
      men?.featuredLinks?.find((link) => link.href === '/guides/mens-leather-wallets')?.label,
      'ארנקי עור לגבר: איך בוחרים'
    );
  });
});
