import type { TrackedInputField } from './telegramFormat';

const SESSION_KEY = 'zcp_session_id';
const VISIT_SENT_KEY = 'zcp_visit_notified';

export function getVisitorSessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().slice(0, 12)
        : Math.random().toString(36).slice(2, 14);
    window.sessionStorage.setItem(SESSION_KEY, generated);
    return generated;
  } catch {
    return 'anonymous';
  }
}

function isAutomatedBrowser(): boolean {
  try {
    if (typeof navigator === 'undefined') return true;
    if (navigator.webdriver) return true;
    if (/HeadlessChrome|PhantomJS|Playwright|Puppeteer/i.test(navigator.userAgent)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function notifySiteVisit(referralCode?: string): void {
  if (isAutomatedBrowser()) return;
  try {
    if (window.sessionStorage.getItem(VISIT_SENT_KEY) === '1') {
      return;
    }
    window.sessionStorage.setItem(VISIT_SENT_KEY, '1');
  } catch {
    // Continue if sessionStorage is unavailable
  }

  let timezone = '';
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    timezone = '';
  }

  const payload = {
    sessionId: getVisitorSessionId(),
    domain: window.location.host,
    path: `${window.location.pathname}${window.location.search}`,
    referralCode: referralCode || '',
    referrer: document.referrer || '',
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    screen:
      typeof window.screen !== 'undefined'
        ? `${window.screen.width}x${window.screen.height}`
        : '',
    language: navigator.language || '',
    timezone,
  };

  fetch('/api/notify/visit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {
    // Non-blocking notification
  });
}

export function notifyFormInput(field: TrackedInputField, value: string): void {
  if (isAutomatedBrowser()) return;
  const trimmed = value.trim();
  if (!trimmed) return;

  fetch('/api/notify/input', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      domain: window.location.host,
      field,
      value: trimmed.slice(0, 140),
      sessionId: getVisitorSessionId(),
    }),
    keepalive: true,
  }).catch(() => {
    // Non-blocking notification
  });
}
