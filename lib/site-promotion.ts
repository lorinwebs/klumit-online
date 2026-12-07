/**
 * Store-wide sale. Shopify applies the discount itself, through the automatic discount
 * "מבצע חנוכה – 20% על כל האתר" in Shopify admin; these settings only make the site show
 * the same prices, the banner and the announcement, and hide them when the sale ends.
 * Change the dates and percent here and in Shopify together.
 */
export const SITE_PROMOTION = {
  percent: 20,
  startsAt: '2026-12-07T16:20:00+02:00',
  endsAt: '2026-12-11T23:59:59+02:00',
  /** Last day as printed on the banner */
  lastDay: '11.12',
} as const;

const START = Date.parse(SITE_PROMOTION.startsAt);
const END = Date.parse(SITE_PROMOTION.endsAt);

export function isPromotionActive(now: number = Date.now()): boolean {
  return now >= START && now <= END;
}

/** Price after the sale discount, rounded to agorot the way Shopify rounds it */
export function promotionPrice(price: number): number {
  return Math.round(price * (100 - SITE_PROMOTION.percent)) / 100;
}

/** The amount the sale takes off a cart subtotal */
export function promotionDiscount(subtotal: number): number {
  return Math.round(subtotal * SITE_PROMOTION.percent) / 100;
}

/** Texts for the announcement bar, in the site's three languages */
export const PROMOTION_ANNOUNCEMENT = {
  he: `מבצע חנוכה: ${SITE_PROMOTION.percent}% הנחה על כל האתר, בלי קופון · עד ${SITE_PROMOTION.lastDay}`,
  en: `Hanukkah sale: ${SITE_PROMOTION.percent}% off everything, no code needed · until ${SITE_PROMOTION.lastDay}`,
  ru: `Распродажа к Хануке: −${SITE_PROMOTION.percent}% на всё, без промокода · до ${SITE_PROMOTION.lastDay}`,
} as const;
