/**
 * PostHog in the browser. Its script is loaded by Google Tag Manager (see app/layout.tsx),
 * which puts it on `window.posthog` once the page has finished loading. Anything reported
 * before then waits here (keeping its original time) and is sent in order.
 */
type CaptureResult = { event: string; properties: Record<string, any> };
type BeforeSend = (event: CaptureResult | null) => CaptureResult | null;

type PostHog = {
  capture: (event: string, properties?: Record<string, unknown>, options?: { timestamp?: Date }) => void;
  identify: (userId: string, properties?: Record<string, unknown>) => void;
  reset: () => void;
  set_config?: (config: { before_send?: BeforeSend | BeforeSend[] }) => void;
  config?: { before_send?: BeforeSend | BeforeSend[] };
};

const CHECK_EVERY_MS = 250;
/** Give up if PostHog never arrives (blocked by an ad blocker, or removed from Tag Manager). */
const GIVE_UP_AFTER_MS = 30_000;

let queue: Array<(posthog: PostHog) => void> = [];
let waiting = false;

function getPostHog(): PostHog | undefined {
  return (window as Window & { posthog?: PostHog }).posthog;
}

function waitForPostHog(waitedMs = 0): void {
  const posthog = getPostHog();
  if (posthog) {
    queue.forEach((send) => send(posthog));
  } else if (waitedMs < GIVE_UP_AFTER_MS) {
    setTimeout(() => waitForPostHog(waitedMs + CHECK_EVERY_MS), CHECK_EVERY_MS);
    return;
  }
  queue = [];
  waiting = false;
}

function whenReady(send: (posthog: PostHog) => void): void {
  if (typeof window === 'undefined') return;
  const posthog = getPostHog();
  if (posthog && !waiting) {
    send(posthog);
    return;
  }
  queue.push(send);
  if (!waiting) {
    waiting = true;
    waitForPostHog();
  }
}

export function capturePostHog(eventName: string, properties?: Record<string, unknown>): void {
  const timestamp = new Date();
  whenReady((posthog) => posthog.capture(eventName, properties, { timestamp }));
}

export function identifyPostHog(userId: string, properties?: Record<string, unknown>): void {
  whenReady((posthog) => posthog.identify(userId, properties));
}

export function resetPostHog(): void {
  whenReady((posthog) => posthog.reset());
}

/**
 * Instagram's and Facebook's in-app browsers inject their own scripts (`iabjs://...`) into
 * the page. When the app closes the browser, those scripts throw
 * "Error invoking postMessage: Java object is gone", which is not a bug in the shop and
 * would otherwise fill error tracking during every paid Instagram campaign.
 */
function isInAppBrowserError(exception: { value?: string; stacktrace?: { frames?: Array<{ filename?: string }> } }): boolean {
  if (exception.value?.includes('Java object is gone')) return true;
  const frames = exception.stacktrace?.frames ?? [];
  return frames.length > 0 && frames.every((frame) => frame.filename?.startsWith('iabjs://'));
}

const dropInAppBrowserErrors: BeforeSend = (event) => {
  if (event?.event !== '$exception') return event;
  const exceptions = event.properties.$exception_list;
  if (Array.isArray(exceptions) && exceptions.length > 0 && exceptions.every(isInAppBrowserError)) {
    return null;
  }
  return event;
};

export function ignoreInAppBrowserErrors(): void {
  whenReady((posthog) => {
    if (typeof posthog.set_config !== 'function') return;
    const existing = posthog.config?.before_send;
    const others = existing ? (Array.isArray(existing) ? existing : [existing]) : [];
    if (others.includes(dropInAppBrowserErrors)) return;
    posthog.set_config({ before_send: [dropInAppBrowserErrors, ...others] });
  });
}
