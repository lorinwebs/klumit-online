'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { usePathname } from 'next/navigation';
import { Check, Copy, X } from 'lucide-react';
import { useLanguage } from '@/lib/LanguageContext';

/**
 * Black Friday 2026: 20% off with a coupon code, offered once per visitor after 15 seconds on the site.
 * The code is a Shopify discount code, entered in the coupon field at checkout.
 * For another promotion, change the values here and the `promo.*` texts in lib/translations.ts.
 */
const PROMO = {
  code: 'BLACKFR26',
  /** The offer runs through 3 December 2026, Israel time (UTC+2 in winter) */
  endsAt: Date.parse('2026-12-04T00:00:00+02:00'),
  /** Time on the site before the offer appears */
  delayMs: 15_000,
};

/** Set once the offer has been shown, so it never appears twice in the same browser */
const SEEN_KEY = 'promo_blackfr26_seen';
/** When this visit started, so the 15 seconds carry over a page reload */
const ARRIVED_KEY = 'promo_blackfr26_arrived';
/** If the 15 seconds have already passed when a page loads, still let it settle first */
const SETTLE_MS = 1500;

/** Not shown while paying, or on pages that are not part of the shop */
const HIDDEN_ON = [
  '/checkout',
  '/payment',
  '/admin',
  '/auth',
  '/austria',
  '/ischia',
  '/family-schedule',
  '/tiberia-shifts',
  '/babysitter-summer',
];

function readStorage(storage: 'localStorage' | 'sessionStorage', key: string): string | null {
  try {
    return window[storage].getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(storage: 'localStorage' | 'sessionStorage', key: string, value: string): void {
  try {
    window[storage].setItem(key, value);
  } catch {
    /* storage blocked (private mode): the offer may show again on the next page load */
  }
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.setAttribute('readonly', '');
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
  }
}

export default function PromoPopup() {
  const { t, language } = useLanguage();
  const pathname = usePathname();
  const [due, setDue] = useState(false);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const returnFocusTo = useRef<HTMLElement | null>(null);

  const hidden = HIDDEN_ON.some((p) => pathname === p || pathname?.startsWith(p + '/'));

  // Count 15 seconds from the start of the visit
  useEffect(() => {
    if (Date.now() >= PROMO.endsAt || readStorage('localStorage', SEEN_KEY)) return;

    let arrived = Number(readStorage('sessionStorage', ARRIVED_KEY));
    if (!arrived) {
      arrived = Date.now();
      writeStorage('sessionStorage', ARRIVED_KEY, String(arrived));
    }
    const wait = Math.max(SETTLE_MS, PROMO.delayMs - (Date.now() - arrived));
    const timer = setTimeout(() => setDue(true), wait);
    return () => clearTimeout(timer);
  }, []);

  // Open once the time is up; if that happens on a hidden page, wait for the next shop page
  useEffect(() => {
    if (!due || open || hidden) return;
    // Checked again here: the offer may have ended, or been shown in another tab, in the meantime
    if (Date.now() >= PROMO.endsAt || readStorage('localStorage', SEEN_KEY)) return;
    writeStorage('localStorage', SEEN_KEY, String(Date.now()));
    returnFocusTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setOpen(true);
  }, [due, open, hidden]);

  useEffect(() => {
    if (open) panelRef.current?.focus();
  }, [open]);

  const close = useCallback(() => {
    setOpen(false);
    returnFocusTo.current?.focus();
  }, []);

  const handleCopy = async () => {
    await copyText(PROMO.code);
    setCopied(true);
  };

  /** Escape closes; Tab stays inside the dialog */
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key !== 'Tab' || !panelRef.current) return;
    const focusable = panelRef.current.querySelectorAll<HTMLElement>('button');
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === panelRef.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  if (!open || hidden) return null;

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/55 p-4 animate-reveal-fade"
      onClick={close}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="promo-popup-title"
        aria-describedby="promo-popup-details"
        tabIndex={-1}
        dir={language === 'he' ? 'rtl' : 'ltr'}
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="relative w-full max-w-[400px] bg-espresso px-7 pb-8 pt-12 text-center text-cream shadow-[0_24px_60px_rgba(0,0,0,0.35)] ring-1 ring-cream/20 !outline-none md:px-10"
      >
        <button
          type="button"
          onClick={close}
          aria-label={t('promo.close')}
          className="absolute end-1 top-1 flex h-11 w-11 items-center justify-center text-cream/70 transition-colors hover:text-cream"
        >
          <X size={22} aria-hidden="true" />
        </button>

        <p dir="ltr" className="text-xs font-medium uppercase tracking-[0.3em] text-terracotta-light">
          Black Friday
        </p>
        <h2 id="promo-popup-title" className="mt-4 font-display text-5xl leading-none text-cream md:text-6xl">
          {t('promo.title')}
        </h2>

        <div id="promo-popup-details">
          <p className="mt-4 text-base text-cream/80">{t('promo.withCode')}</p>

          <button
            type="button"
            onClick={handleCopy}
            className="mt-4 flex w-full items-center justify-between gap-3 border border-dashed border-cream/40 px-5 py-4 transition-colors hover:border-cream"
          >
            <span dir="ltr" className="text-2xl font-semibold tracking-[0.16em]">
              {PROMO.code}
            </span>
            <span className="flex shrink-0 items-center gap-1.5 text-sm text-terracotta-light" aria-live="polite">
              {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              {copied ? t('promo.copied') : t('promo.copy')}
            </span>
          </button>

          <p className="mt-4 text-sm leading-relaxed text-cream/70">{t('promo.terms')}</p>
        </div>

        <button
          type="button"
          onClick={close}
          className="mt-7 w-full bg-cream px-6 py-3.5 text-base font-medium text-espresso transition-opacity hover:opacity-90"
        >
          {t('promo.continue')}
        </button>
      </div>
    </div>
  );
}
