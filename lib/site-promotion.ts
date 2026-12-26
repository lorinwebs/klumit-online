/**
 * Scheduled sales the storefront prices itself.
 *
 * Hanukkah 2026 was a site-wide 20% (7–11 Dec). The site showed the discount;
 * Shopify charged it through the automatic discount "מבצע חנוכה – 20% על כל האתר"
 * on draft orders (`acceptAutomaticDiscounts`). Coupons were turned off for the
 * whole order so they could not replace or stack on that discount.
 *
 * A later sale can name Shopify vendors instead of every product. The same
 * rules apply: one sale per line (promotions do not stack with each other),
 * a sale that does not combine with coupons keeps its own percent on those
 * lines, and no line is ever discounted by more than 30% in total.
 * Change the dates here. The checkout applies the percent itself and turns
 * Shopify automatic discounts off for that order so a leftover automatic
 * discount cannot take the same sale off a second time.
 */

export const MAX_DISCOUNT_PERCENT = 30;

export type LanguageCode = 'he' | 'en' | 'ru';

export interface SitePromotion {
  id: string;
  percent: number;
  startsAt: string;
  endsAt: string;
  /** Last day as printed on the banner, e.g. 31.12 */
  lastDay: string;
  /**
   * Shopify vendors this sale applies to, matched exactly (case and extra
   * spaces ignored). Omit for every product.
   */
  vendors?: readonly string[];
  /** Where the announcement and the homepage banner link. */
  href: string;
  /**
   * Hanukkah did not combine with coupons: the sale stayed, and the code was
   * not applied on top of it. A combining sale may add a coupon only up to
   * {@link MAX_DISCOUNT_PERCENT}.
   */
  combinesWithCoupons: boolean;
  announcement: Record<LanguageCode, string>;
  /** Cart and checkout discount row. */
  label: Record<LanguageCode, string>;
}

export const SITE_PROMOTIONS: readonly SitePromotion[] = [
  {
    id: 'hanukkah-2026',
    percent: 20,
    startsAt: '2026-12-07T16:20:00+02:00',
    endsAt: '2026-12-11T23:59:59+02:00',
    lastDay: '11.12',
    href: '/products?tab=all',
    combinesWithCoupons: false,
    announcement: {
      he: 'מבצע חנוכה: 20% הנחה על כל האתר, בלי קופון · עד 11.12',
      en: 'Hanukkah sale: 20% off everything, no code needed · until 11.12',
      ru: 'Распродажа к Хануке: −20% на всё, без промокода · до 11.12',
    },
    label: {
      he: 'הנחת חנוכה 20%',
      en: 'Hanukkah sale 20%',
      ru: 'Скидка к Хануке 20%',
    },
  },
  {
    id: 'mario-valentino-dec-2026',
    percent: 20,
    startsAt: '2026-12-14T00:00:00+02:00',
    // Ended the day before the New Year site-wide sale so Valentino cannot keep 20%
    // or stack with the 30% that every product now receives.
    endsAt: '2026-12-19T23:59:59+02:00',
    lastDay: '19.12',
    vendors: ['Mario Valentino'],
    href: '/brands/mario-valentino',
    combinesWithCoupons: false,
    announcement: {
      he: '20% הנחה על Mario Valentino, בלי קופון על פריטי המבצע · עד 19.12',
      en: '20% off Mario Valentino, no code on sale items · until 19.12',
      ru: '−20% на Mario Valentino, без промокода на товары акции · до 19.12',
    },
    label: {
      he: 'הנחת Mario Valentino 20%',
      en: 'Mario Valentino 20% off',
      ru: 'Скидка Mario Valentino 20%',
    },
  },
  {
    id: 'new-year-2027',
    percent: 30,
    startsAt: '2026-12-20T00:00:00+02:00',
    endsAt: '2026-12-31T23:59:59+02:00',
    lastDay: '31.12',
    href: '/products?tab=all',
    combinesWithCoupons: false,
    announcement: {
      he: 'הנחה לכבוד השנה האזרחית החדשה 30% על כל האתר',
      en: 'New Year Sale — 30% off site-wide',
      ru: 'Новогодняя скидка 30% на весь сайт',
    },
    label: {
      he: 'הנחת שנה אזרחית חדשה 30%',
      en: 'New Year sale 30%',
      ru: 'Новогодняя скидка 30%',
    },
  },
];

function windowOf(promo: SitePromotion): { start: number; end: number } {
  return { start: Date.parse(promo.startsAt), end: Date.parse(promo.endsAt) };
}

export function isPromotionInWindow(promo: SitePromotion, now: number = Date.now()): boolean {
  const { start, end } = windowOf(promo);
  return now >= start && now <= end;
}

export function activePromotions(now: number = Date.now()): SitePromotion[] {
  return SITE_PROMOTIONS.filter((promo) => isPromotionInWindow(promo, now));
}

/** A site-wide sale is running (Hanukkah, New Year). Vendor sales do not count. */
export function isSiteWidePromotionActive(now: number = Date.now()): boolean {
  return activePromotions(now).some((promo) => !promo.vendors?.length);
}

/** @deprecated Use isSiteWidePromotionActive or promotionForVendor. Site-wide only. */
export function isPromotionActive(now: number = Date.now()): boolean {
  return isSiteWidePromotionActive(now);
}

export function normalizeVendor(vendor: string): string {
  return vendor.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
}

export function promotionMatchesVendor(promo: SitePromotion, vendor: string | null | undefined): boolean {
  if (!promo.vendors?.length) return true;
  if (!vendor?.trim()) return false;
  const normalized = normalizeVendor(vendor);
  return promo.vendors.some((name) => normalizeVendor(name) === normalized);
}

/**
 * The sale that applies to this vendor right now.
 * Two sales never stack: the higher percent wins, and a vendor sale wins a tie
 * with a site-wide sale so the label names the brand.
 */
export function promotionForVendor(
  vendor: string | null | undefined,
  now: number = Date.now()
): SitePromotion | null {
  const matches = activePromotions(now).filter((promo) => promotionMatchesVendor(promo, vendor));
  if (!matches.length) return null;
  return matches.reduce((best, promo) => {
    if (promo.percent !== best.percent) return promo.percent > best.percent ? promo : best;
    const promoIsVendor = !!promo.vendors?.length;
    const bestIsVendor = !!best.vendors?.length;
    return promoIsVendor && !bestIsVendor ? promo : best;
  });
}

/** Header announcement and homepage banner: the site-wide sale, otherwise a vendor sale. */
export function activeAnnouncedPromotion(now: number = Date.now()): SitePromotion | null {
  const active = activePromotions(now);
  return active.find((promo) => !promo.vendors?.length) ?? active[0] ?? null;
}

function clampPercent(percent: number): number {
  if (!Number.isFinite(percent) || percent <= 0) return 0;
  return Math.min(MAX_DISCOUNT_PERCENT, Math.round(percent * 100) / 100);
}

/** Price after a percent off, rounded to agorot the way the Hanukkah sale rounded. */
export function discountedPrice(price: number, percent: number): number {
  const off = clampPercent(percent);
  if (!(price > 0) || off <= 0) return price;
  return Math.round(price * (100 - off)) / 100;
}

export function promotionPrice(price: number, percent: number = 20): number {
  return discountedPrice(price, percent);
}

/**
 * How a sale and a coupon share one line.
 * A non-combining sale (Hanukkah, Mario Valentino, New Year) keeps its
 * percent and ignores the coupon on that line. Otherwise the coupon fills
 * only the room left under 30%.
 */
export function lineDiscountPercents(
  salePercent: number,
  couponPercent: number,
  combinesWithCoupons: boolean
): { salePercent: number; couponPercent: number; totalPercent: number } {
  const sale = clampPercent(salePercent);
  const coupon = clampPercent(couponPercent);
  if (sale > 0 && !combinesWithCoupons) {
    return { salePercent: sale, couponPercent: 0, totalPercent: sale };
  }
  const appliedCoupon = Math.min(coupon, MAX_DISCOUNT_PERCENT - sale);
  return {
    salePercent: sale,
    couponPercent: appliedCoupon,
    totalPercent: Math.round((sale + appliedCoupon) * 100) / 100,
  };
}

export interface CartPriceLine {
  unitPrice: number;
  quantity: number;
  vendor?: string | null;
}

export interface PricedCartLine extends CartPriceLine {
  salePercent: number;
  couponPercent: number;
  totalPercent: number;
  payableUnit: number;
  promotion: SitePromotion | null;
}

/** What the customer pays for each cart line. `couponPercent` is the code's rate, 0 when there is no code. */
export function priceCartLines(
  lines: CartPriceLine[],
  couponPercent: number = 0,
  now: number = Date.now()
): PricedCartLine[] {
  return lines.map((line) => {
    const promotion = promotionForVendor(line.vendor, now);
    const parts = lineDiscountPercents(
      promotion?.percent ?? 0,
      couponPercent,
      promotion ? promotion.combinesWithCoupons : true
    );
    return {
      ...line,
      ...parts,
      promotion,
      payableUnit: discountedPrice(line.unitPrice, parts.totalPercent),
    };
  });
}

export function money(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function sumLineMoney(lines: PricedCartLine[], pick: (line: PricedCartLine) => number): number {
  return money(lines.reduce((sum, line) => sum + pick(line) * line.quantity, 0));
}

export interface CheckoutDiscountLine {
  variantId: string;
  quantity: number;
  totalPercent: number;
  discountTitle: string;
}

export interface CheckoutDiscountPlan {
  /**
   * False when this order applies its own sale discount, so a Shopify automatic
   * discount (for example a leftover Mario Valentino 20%) cannot take it off again.
   */
  acceptAutomaticDiscounts: boolean;
  /** False when a code would also hit sale lines. The coupon is applied per line instead, or dropped. */
  passDiscountCode: boolean;
  lines: CheckoutDiscountLine[];
}

/**
 * How a draft order should be discounted.
 * No sale line: leave the code and Shopify's automatic discounts as they are.
 * Any sale line: this order applies the percents itself, does not pass the code
 * through (it would land on the sale lines too), and does not accept automatic discounts.
 */
export function planCheckoutDiscounts(input: {
  lines: Array<{ variantId: string; quantity: number; vendor?: string | null }>;
  hasDiscountCode: boolean;
  /** All-products coupon rate. Null when there is no code, or the code is not a simple percent off everything. */
  couponPercent: number | null;
  couponCode?: string | null;
  now?: number;
}): CheckoutDiscountPlan {
  const now = input.now ?? Date.now();
  const detailed = input.lines.map((line) => ({
    ...line,
    promotion: promotionForVendor(line.vendor, now),
  }));
  const anySale = detailed.some((line) => (line.promotion?.percent ?? 0) > 0);

  if (!anySale) {
    return {
      acceptAutomaticDiscounts: true,
      passDiscountCode: input.hasDiscountCode,
      lines: detailed.map((line) => ({
        variantId: line.variantId,
        quantity: line.quantity,
        totalPercent: 0,
        discountTitle: '',
      })),
    };
  }

  const coupon = input.couponPercent ?? 0;
  return {
    acceptAutomaticDiscounts: false,
    passDiscountCode: false,
    lines: detailed.map((line) => {
      const parts = lineDiscountPercents(
        line.promotion?.percent ?? 0,
        coupon,
        line.promotion ? line.promotion.combinesWithCoupons : true
      );
      let discountTitle = '';
      if (parts.salePercent > 0 && parts.couponPercent > 0) {
        discountTitle = `${line.promotion?.label.he ?? 'הנחה'} + קופון`;
      } else if (parts.salePercent > 0) {
        discountTitle = line.promotion?.label.he ?? 'הנחה';
      } else if (parts.couponPercent > 0) {
        discountTitle = input.couponCode ? `קופון ${input.couponCode}` : 'קופון';
      }
      return {
        variantId: line.variantId,
        quantity: line.quantity,
        totalPercent: parts.totalPercent,
        discountTitle,
      };
    }),
  };
}
