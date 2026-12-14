'use client';

import Link from 'next/link';
import { useLanguage } from '@/lib/LanguageContext';
import { activeAnnouncedPromotion, type SitePromotion } from '@/lib/site-promotion';

function siteWideCopy(promo: SitePromotion) {
  return {
    he: {
      line: 'על כל האתר, בלי קופון',
      cta: 'לכל המוצרים',
      fine: `עד ${promo.lastDay} בחצות · ההנחה יורדת אוטומטית בסל ובקופה · ללא כפל מבצעים וקופונים`,
    },
    en: {
      line: 'Everything on the site, no code needed',
      cta: 'Shop everything',
      fine: `Until midnight, ${promo.lastDay} · taken off automatically in the cart · cannot be combined with coupons`,
    },
    ru: {
      line: 'На всё на сайте, без промокода',
      cta: 'Все товары',
      fine: `До полуночи ${promo.lastDay} · скидка применяется в корзине автоматически · не суммируется с промокодами`,
    },
  } as const;
}

function vendorCopy(promo: SitePromotion) {
  const brand = promo.vendors?.[0] ?? '';
  return {
    he: {
      line: `${promo.percent}% הנחה על ${brand}`,
      cta: `לכל ${brand}`,
      fine: `עד ${promo.lastDay} בחצות · ההנחה יורדת אוטומטית בסל ובקופה · לא משתלבת עם קופון על אותם פריטים`,
    },
    en: {
      line: `${promo.percent}% off ${brand}`,
      cta: `Shop ${brand}`,
      fine: `Until midnight, ${promo.lastDay} · taken off in the cart and at checkout · cannot be combined with a code on these items`,
    },
    ru: {
      line: `−${promo.percent}% на ${brand}`,
      cta: `Все ${brand}`,
      fine: `До полуночи ${promo.lastDay} · скидка в корзине и на кассе · не суммируется с промокодом на эти товары`,
    },
  } as const;
}

/** Nine candles, the middle one taller, drawn in hairlines */
function Hanukkiah() {
  const candles = Array.from({ length: 9 }, (_, i) => i);
  return (
    <svg viewBox="0 0 90 34" className="h-7 w-auto md:h-9" aria-hidden>
      {candles.map((i) => {
        const x = 5 + i * 10;
        const top = i === 4 ? 6 : 12;
        return (
          <g key={i}>
            <path
              d={`M${x} ${top - 1.5} c1.6 -2 1.6 -3.6 0 -5.5 c-1.6 1.9 -1.6 3.5 0 5.5z`}
              fill="currentColor"
              className="text-terracotta-light"
            />
            <line x1={x} y1={top} x2={x} y2={28} stroke="currentColor" strokeWidth="1.2" />
          </g>
        );
      })}
      <line x1="2" y1="28.5" x2="88" y2="28.5" stroke="currentColor" strokeWidth="1.2" />
      <line x1="45" y1="28.5" x2="45" y2="33" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

/** Sale banner at the top of the home page; disappears on its own when the sale ends. */
export default function PromotionBanner() {
  const { language } = useLanguage();
  const promotion = activeAnnouncedPromotion();
  if (!promotion) return null;
  const siteWide = !promotion.vendors?.length;
  const text = (siteWide ? siteWideCopy(promotion) : vendorCopy(promotion))[language];

  return (
    <section aria-label={promotion.label.en} className="bg-cream-deep text-espresso">
      <Link
        href={promotion.href}
        className="group mx-auto flex max-w-5xl flex-col items-center px-6 py-9 text-center md:py-12"
      >
        {siteWide ? (
          <span className="text-terracotta">
            <Hanukkiah />
          </span>
        ) : null}
        <span
          dir="ltr"
          className="mt-4 text-[11px] font-semibold uppercase tracking-[0.32em] text-terracotta-dark md:text-[13px]"
        >
          Klumit
        </span>
        <span dir="ltr" className="mt-1 font-display text-2xl italic text-espresso md:text-[34px]">
          {siteWide ? 'Hanukkah Sale' : promotion.vendors?.[0]}
        </span>
        <span dir="ltr" className="mt-2 flex items-start font-display leading-[0.85] text-terracotta md:mt-3">
          <span className="text-[104px] md:text-[168px]">{promotion.percent}%</span>
          <span className="ms-1.5 mt-3 text-[34px] md:mt-6 md:text-[56px]">OFF</span>
        </span>
        <span className="mt-3 font-display text-[22px] leading-snug md:mt-4 md:text-[30px]">{text.line}</span>
        <span className="mt-6 inline-flex min-h-[44px] items-center border border-espresso px-9 text-sm tracking-wide transition-colors duration-300 group-hover:bg-espresso group-hover:text-cream md:mt-7">
          {text.cta}
        </span>
        <span className="mt-5 max-w-xl text-[11px] leading-relaxed text-stone-dark md:text-xs">{text.fine}</span>
      </Link>
    </section>
  );
}
