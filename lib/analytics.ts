/**
 * Analytics Module for Headless Shopify Store
 * 
 * שולח events ל-Google Analytics 4
 * ה-checkout יטופל ע"י Custom Pixel ב-Shopify
 */

import { capturePostHog } from './posthog-client';

// Google Analytics, the Meta pixels and PostHog are loaded by Google Tag Manager
// (see app/layout.tsx). This module only reports events to them.

// Types
export interface ProductData {
  id: string;
  name: string;
  price: number;
  currency?: string;
  category?: string;
  variant?: string;
  quantity?: number;
}

export interface CartData {
  items: ProductData[];
  totalValue: number;
  currency?: string;
}

export interface PurchaseData {
  /** Stable reference of the order, used to report each order only once */
  orderRef: string;
  /** Order number the customer sees, e.g. #1012 */
  orderName?: string | null;
  /** Amount charged, including shipping and after discounts */
  total: number;
  currency?: string;
  items: Array<{
    id?: string;
    name: string;
    price: number;
    quantity: number;
    category?: string;
  }>;
}

// Helper to send events to GA4
function sendEvent(eventName: string, params?: Record<string, any>): void {
  if (typeof window === 'undefined') return;
  const w = window as any;
  // Ensure dataLayer exists even before the lazy GTM/gtag script hydrates
  w.dataLayer = w.dataLayer || [];
  if (typeof w.gtag === 'function') {
    w.gtag('event', eventName, params);
  } else {
    // Same shape gtag would push — GTM can still pick it up once loaded
    w.dataLayer.push({ event: eventName, ...params });
  }
}

function capturePostHogEvent(eventName: string, properties?: Record<string, unknown>): void {
  capturePostHog(eventName, properties);
}

// Helper to send standard events to Meta Pixel
// Meta Pixel's fbq function has built-in queueing, so we can call it directly
function sendMetaPixelEvent(eventName: string, params?: Record<string, any>): void {
  if (typeof window === 'undefined') return;
  
  try {
    const fbq = (window as any).fbq;
    
    // Meta Pixel's fbq is created before the script loads and has built-in queueing
    if (fbq) {
      if (typeof fbq === 'function') {
        // Standard case: fbq is a function
        fbq('track', eventName, params);
      } else if (fbq.queue && Array.isArray(fbq.queue)) {
        // Fallback: if fbq is an object with queue array, push directly
        fbq.queue.push(['track', eventName, params]);
      } else if (fbq.callMethod) {
        // Another fallback: use callMethod if available
        fbq.callMethod.apply(fbq, ['track', eventName, params]);
      }
    } else {
      // Tag Manager has not loaded the pixel yet: send once it has
      whenLoaded('fbq', () => sendMetaPixelEvent(eventName, params));
    }
  } catch (e) {
    // Log warning in development
    if (process.env.NODE_ENV === 'development') {
      console.warn('Meta Pixel event failed:', eventName, e);
    }
  }
}

// Helper to send custom events to Meta Pixel
function sendMetaPixelCustomEvent(eventName: string, params?: Record<string, any>): void {
  if (typeof window === 'undefined') return;
  
  try {
    const fbq = (window as any).fbq;
    
    if (fbq) {
      if (typeof fbq === 'function') {
        // Use trackCustom for non-standard events
        fbq('trackCustom', eventName, params);
      } else if (fbq.queue && Array.isArray(fbq.queue)) {
        fbq.queue.push(['trackCustom', eventName, params]);
      } else if (fbq.callMethod) {
        fbq.callMethod.apply(fbq, ['trackCustom', eventName, params]);
      }
    } else {
      whenLoaded('fbq', () => sendMetaPixelCustomEvent(eventName, params));
    }
  } catch (e) {
    if (process.env.NODE_ENV === 'development') {
      console.warn('Meta Pixel custom event failed:', eventName, e);
    }
  }
}

// ============ Standard Analytics Events ============

/**
 * Get or create session ID for tracking visits
 */
function getSessionId(): string {
  if (typeof window === 'undefined') return '';
  
  const storageKey = 'telegram_visit_session_id';
  let sessionId = localStorage.getItem(storageKey);
  
  if (!sessionId) {
    // Generate a unique session ID
    sessionId = `session_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    localStorage.setItem(storageKey, sessionId);
  }
  
  return sessionId;
}

/**
 * Track page visit history
 */
function getPageHistory(): Array<{ path: string; title: string; url?: string; enteredAt?: number; timeSpent?: number }> {
  if (typeof window === 'undefined') return [];
  
  const storageKey = 'telegram_visit_history';
  const historyStr = localStorage.getItem(storageKey);
  const history: Array<{ path: string; title: string; url?: string; enteredAt?: number; timeSpent?: number }> = historyStr ? JSON.parse(historyStr) : [];
  
  // Keep only last 10 pages
  return history.slice(-10);
}

/**
 * Update page history
 */
function updatePageHistory(pagePath: string, pageTitle: string): void {
  if (typeof window === 'undefined') return;
  
  const storageKey = 'telegram_visit_history';
  const history = getPageHistory();
  const now = Date.now();
  
  // Get full URL without protocol
  const currentFullUrl = window.location.href;
  const currentUrlWithoutProtocol = currentFullUrl.replace(/^https?:\/\//, '');
  
  // Calculate time spent on previous page if exists
  const lastPage = history[history.length - 1];
  if (lastPage && lastPage.enteredAt && lastPage.path !== pagePath) {
    const timeSpent = Math.round((now - lastPage.enteredAt) / 1000); // in seconds
    lastPage.timeSpent = timeSpent;
  }
  
  // Add current page if it's different from the last one
  if (!lastPage || lastPage.path !== pagePath) {
    history.push({ 
      path: pagePath, 
      title: pageTitle, 
      url: currentUrlWithoutProtocol,
      enteredAt: now 
    });
    // Keep only last 10 pages
    const trimmedHistory = history.slice(-10);
    localStorage.setItem(storageKey, JSON.stringify(trimmedHistory));
  } else {
    // Same page - just update the enteredAt if not set
    if (!lastPage.enteredAt) {
      lastPage.enteredAt = now;
      localStorage.setItem(storageKey, JSON.stringify(history));
    }
  }
}

/**
 * Send visit tracking to Telegram
 */
async function trackVisitToTelegram(pagePath: string, pageTitle: string): Promise<void> {
  if (typeof window === 'undefined') return;
  
  try {
    const sessionId = getSessionId();
    const history = getPageHistory();
    
    // Get full URL without protocol for current page
    const fullUrl = window.location.href;
    const urlWithoutProtocol = fullUrl.replace(/^https?:\/\//, '');
    
    const previousPages = history.map((item) => {
      // Use url if available, otherwise use path
      const itemUrl = item.url || item.path;
      // Format time spent
      let timeInfo = '';
      if (item.timeSpent !== undefined) {
        const minutes = Math.floor(item.timeSpent / 60);
        const seconds = item.timeSpent % 60;
        if (minutes > 0) {
          timeInfo = ` - ${minutes}ד ${seconds}ש`;
        } else {
          timeInfo = ` - ${seconds}ש`;
        }
      }
      return `${item.title} (${itemUrl})${timeInfo}`;
    });
    
    // Always send a new message (don't update existing)
    const response = await fetch('/api/telegram/track-visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        pagePath,
        pageTitle,
        pageUrl: urlWithoutProtocol,
        previousPages,
        // Don't send messageId - always create new message
      }),
    });
  } catch (error) {
    // Silently fail - don't break the page if Telegram tracking fails
    if (process.env.NODE_ENV === 'development') {
      console.warn('Telegram visit tracking failed:', error);
    }
  }
}

/** Answer-engine hosts that send organic referral traffic (AEO). */
const AEO_REFERRERS: Array<{ host: string; source: string; pathPrefix?: string }> = [
  { host: 'chatgpt.com', source: 'chatgpt' },
  { host: 'chat.openai.com', source: 'chatgpt' },
  { host: 'perplexity.ai', source: 'perplexity' },
  { host: 'gemini.google.com', source: 'gemini' },
  { host: 'copilot.microsoft.com', source: 'copilot' },
  { host: 'bing.com', source: 'copilot', pathPrefix: '/chat' },
  { host: 'claude.ai', source: 'claude' },
  { host: 'you.com', source: 'you' },
];

function detectAeoReferrer(): { source: string; host: string } | null {
  if (typeof document === 'undefined') return null;
  const raw = document.referrer;
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, '');
    for (const entry of AEO_REFERRERS) {
      const hostMatch = host === entry.host || host.endsWith(`.${entry.host}`);
      if (!hostMatch) continue;
      if (entry.pathPrefix && !url.pathname.startsWith(entry.pathPrefix)) continue;
      return { source: entry.source, host };
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Page View - קרא בכל מעבר דף
 */
export function trackPageView(path?: string, title?: string): void {
  if (typeof window === 'undefined') return;
  
  const pagePath = path || window.location.pathname;
  if (pagePath.startsWith('/family-schedule') || pagePath.startsWith('/tiberia-shifts') || pagePath.startsWith('/babysitter-summer')) return;
  const pageTitle = title || document.title || pagePath;
  
  // Google Analytics and the Meta pixels count page views themselves (set up in
  // Tag Manager), on the first load and on every move between pages. Sending one
  // from here as well counted each page twice.

  // AEO: once per tab session, report when an answer engine sent the visitor
  try {
    const aeo = detectAeoReferrer();
    if (aeo && !sessionStorage.getItem('klumit.aeo.referral.tracked')) {
      sessionStorage.setItem('klumit.aeo.referral.tracked', aeo.source);
      capturePostHogEvent('aeo_referral', {
        aeo_source: aeo.source,
        referrer_host: aeo.host,
        landing_path: pagePath,
        landing_title: pageTitle,
      });
    }
  } catch {
    // sessionStorage unavailable — skip without breaking the page
  }

  // Telegram visit tracking
  updatePageHistory(pagePath, pageTitle);
  trackVisitToTelegram(pagePath, pageTitle);
}

/**
 * Product Viewed - כשמישהו צופה בדף מוצר
 */
export function trackProductViewed(product: ProductData): void {
  capturePostHogEvent('product_viewed', {
    product_id: product.id,
    price: product.price,
    currency: product.currency || 'ILS',
    category: product.category,
    variant: product.variant,
  });

  // Google Analytics
  sendEvent('view_item', {
    currency: product.currency || 'ILS',
    value: product.price,
    items: [{
      item_id: product.id,
      item_name: product.name,
      price: product.price,
      item_category: product.category,
      item_variant: product.variant,
      quantity: 1,
    }],
  });
  
  // Meta Pixel - ViewContent
  sendMetaPixelEvent('ViewContent', {
    content_name: product.name,
    content_ids: [String(product.id)], // Ensure ID is a string
    content_type: 'product',
    value: product.price,
    currency: product.currency || 'ILS',
  });
}

/**
 * Product List Viewed - כשמישהו צופה ברשימת מוצרים
 */
export function trackProductListViewed(products: ProductData[], listName?: string): void {
  // Google Analytics
  sendEvent('view_item_list', {
    item_list_name: listName || 'Products',
    items: products.map((product, index) => ({
      item_id: product.id,
      item_name: product.name,
      price: product.price,
      item_category: product.category,
      index: index,
    })),
  });
  
  // Meta Pixel - ViewCategory (for product lists)
  sendMetaPixelEvent('ViewCategory', {
    content_name: listName || 'Products',
    content_ids: products.map(p => p.id),
    content_type: 'product',
  });
}

/**
 * Add to Cart - כשמוסיפים מוצר לסל
 */
export function trackAddToCart(product: ProductData): void {
  const quantity = product.quantity || 1;
  const value = product.price * quantity;

  capturePostHogEvent('product_added_to_cart', {
    product_id: product.id,
    price: product.price,
    currency: product.currency || 'ILS',
    variant: product.variant,
    quantity,
    value,
  });
  
  // Google Analytics
  sendEvent('add_to_cart', {
    currency: product.currency || 'ILS',
    value: value,
    items: [{
      item_id: product.id,
      item_name: product.name,
      price: product.price,
      item_category: product.category,
      item_variant: product.variant,
      quantity: quantity,
    }],
  });
  
  // Meta Pixel - AddToCart
  sendMetaPixelEvent('AddToCart', {
    content_name: product.name,
    content_ids: [String(product.id)], // Ensure ID is a string
    content_type: 'product',
    value: value,
    currency: product.currency || 'ILS',
    quantity: quantity,
  });

  // Critical-events Telegram bot (fire-and-forget, gated server-side by host)
  if (typeof window !== 'undefined') {
    fetch('/api/telegram/notify-add-to-cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pageUrl: window.location.href.replace(/^https?:\/\//, ''),
        productTitle: product.name,
        variantTitle: product.variant,
        price: String(product.price),
        currency: product.currency || 'ILS',
      }),
    }).catch(() => {
      // Silent fail - never break add-to-cart on notification errors
    });
  }
}

/**
 * Remove from Cart - כשמסירים מוצר מהסל
 */
export function trackRemoveFromCart(product: ProductData): void {
  sendEvent('remove_from_cart', {
    currency: product.currency || 'ILS',
    value: product.price * (product.quantity || 1),
    items: [{
      item_id: product.id,
      item_name: product.name,
      price: product.price,
      quantity: product.quantity || 1,
    }],
  });
}

/**
 * View Cart - כשצופים בדף העגלה
 */
export function trackViewCart(cart: CartData): void {
  capturePostHogEvent('cart_viewed', {
    item_count: cart.items.reduce((sum, item) => sum + (item.quantity || 1), 0),
    total_value: cart.totalValue,
    currency: cart.currency || 'ILS',
  });

  // Google Analytics
  sendEvent('view_cart', {
    currency: cart.currency || 'ILS',
    value: cart.totalValue,
    items: cart.items.map(item => ({
      item_id: item.id,
      item_name: item.name,
      price: item.price,
      quantity: item.quantity || 1,
    })),
  });
  
  // Meta Pixel - ViewCart (custom event)
  sendMetaPixelCustomEvent('ViewCart', {
    content_ids: cart.items.map(item => String(item.id)),
    content_type: 'product',
    value: cart.totalValue,
    currency: cart.currency || 'ILS',
    num_items: cart.items.reduce((sum, item) => sum + (item.quantity || 1), 0),
  });
}

/**
 * Begin Checkout - כשמתחילים checkout (לפני המעבר ל-Shopify)
 */
export function trackBeginCheckout(cart: CartData): void {
  capturePostHogEvent('checkout_started', {
    item_count: cart.items.reduce((sum, item) => sum + (item.quantity || 1), 0),
    total_value: cart.totalValue,
    currency: cart.currency || 'ILS',
  });

  // Google Analytics
  sendEvent('begin_checkout', {
    currency: cart.currency || 'ILS',
    value: cart.totalValue,
    items: cart.items.map(item => ({
      item_id: item.id,
      item_name: item.name,
      price: item.price,
      quantity: item.quantity || 1,
    })),
  });
  
  // Meta Pixel - InitiateCheckout
  sendMetaPixelEvent('InitiateCheckout', {
    content_ids: cart.items.map(item => item.id),
    content_type: 'product',
    value: cart.totalValue,
    currency: cart.currency || 'ILS',
    num_items: cart.items.reduce((sum, item) => sum + (item.quantity || 1), 0),
  });
}

/**
 * The Meta Pixel and GA scripts load lazily (see layout.tsx), so on a freshly
 * loaded page they may not exist yet. Run `send` as soon as the global is there.
 */
function whenLoaded(globalName: 'fbq' | 'gtag', send: () => void, waitedMs = 0): void {
  if (typeof (window as any)[globalName] === 'function') {
    send();
  } else if (waitedMs < 15_000) {
    setTimeout(() => whenLoaded(globalName, send, waitedMs + 250), 250);
  }
}

/**
 * Purchase - כשהתשלום אושר (דף התודה /checkout/success)
 * PostHog also gets this server-side as `order_paid` from the Shopify orders webhook.
 */
export function trackPurchase(order: PurchaseData): void {
  if (typeof window === 'undefined') return;

  // A refresh of the success page must not count the same order twice
  const storageKey = `klumit.purchase.tracked.${order.orderRef}`;
  try {
    if (localStorage.getItem(storageKey)) return;
  } catch {
    // storage unavailable – report anyway
  }

  const currency = order.currency || 'ILS';
  const transactionId = order.orderName || order.orderRef;
  const items = order.items.map((item) => ({
    item_id: item.id || item.name,
    item_name: item.name,
    price: item.price,
    quantity: item.quantity,
    ...(item.category ? { item_category: item.category } : {}),
  }));
  const purchaseParams = {
    transaction_id: transactionId,
    currency,
    value: order.total,
    items,
  };

  const markTracked = () => {
    try {
      localStorage.setItem(storageKey, '1');
    } catch {
      // ignore
    }
  };

  // Fire immediately into dataLayer (works before gtag hydrates), then again via gtag
  const w = window as any;
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ ecommerce: null });
  w.dataLayer.push({ event: 'purchase', ecommerce: purchaseParams, ...purchaseParams });
  markTracked();

  whenLoaded('gtag', () => {
    sendEvent('purchase', purchaseParams);
  });

  // Meta Pixel - Purchase
  whenLoaded('fbq', () => {
    sendMetaPixelEvent('Purchase', {
      value: order.total,
      currency,
      content_ids: items.map((item) => String(item.item_id)),
      content_type: 'product',
      num_items: order.items.reduce((sum, item) => sum + item.quantity, 0),
    });
  });
}

/**
 * Search - כשמחפשים באתר
 */
export function trackSearch(searchTerm: string): void {
  sendEvent('search', {
    search_term: searchTerm,
  });
}

/**
 * Login / Sign Up
 */
export function trackLogin(method?: string): void {
  sendEvent('login', { method: method || 'email' });
}

export function trackSignUp(method?: string): void {
  sendEvent('sign_up', { method: method || 'email' });
}

// ============ Custom Events ============

/**
 * Custom Event - לאירועים מותאמים אישית
 */
export function trackCustomEvent(eventName: string, params?: Record<string, any>): void {
  sendEvent(eventName, params);
}
