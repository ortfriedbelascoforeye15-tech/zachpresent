const SOCIAL_PREVIEW_BOT_REGEX =
  /(TelegramBot|Twitterbot|Discordbot|WhatsApp|facebookexternalhit|Facebot|Slackbot|LinkedInBot|Pinterest|Applebot|vkShare|Embedly|SkypeUriPreview)/i;

const BLOCKED_BOT_OR_SCRAPER_REGEX =
  /(HeadlessChrome|PhantomJS|Selenium|Playwright|Puppeteer|WebDriver|Cypress|SlimerJS|CasperJS|Electron|curl\/|wget\/|python-requests|python-urllib|aiohttp|httpx|Scrapy|Go-http-client|Java\/|Apache-HttpClient|okhttp|node-fetch|undici|axios\/|libwww-perl|Mechanize|HTTrack|WebCopier|SiteSucker|Offline Explorer|Teleport|GPTBot|ChatGPT-User|OAI-SearchBot|CCBot|Bytespider|ClaudeBot|Claude-Web|anthropic-ai|Amazonbot|AhrefsBot|SemrushBot|MJ12bot|DotBot|BLEXBot|PetalBot|YandexBot|Baiduspider|Sogou|DataForSeoBot|MauiBot|ZoominfoBot|Censys|Shodan|zgrab|nikto|sqlmap|nmap|masscan|dirbuster|gobuster|nuclei|wpscan|acunetix|netsparker|burpsuite|colly|grabber|spider|crawler|scraper)/i;

export interface BotCheckResult {
  blocked: boolean;
  reason?: string;
  isSocialPreview: boolean;
}

export function isSocialPreviewBot(userAgent?: string | null): boolean {
  if (!userAgent) return false;
  return SOCIAL_PREVIEW_BOT_REGEX.test(userAgent);
}

export function evaluateBotRequest(options: {
  userAgent?: string | null;
  pathname?: string;
  acceptLanguage?: string | null;
  isApiRoute?: boolean;
}): BotCheckResult {
  const ua = (options.userAgent ?? '').trim();
  const pathname = options.pathname ?? '/';
  const isApi = Boolean(options.isApiRoute) || pathname.startsWith('/api');
  const socialPreview = isSocialPreviewBot(ua);

  // Allow social link-preview fetchers on HTML/preview assets so Telegram, X, Discord previews work
  if (socialPreview) {
    if (isApi) {
      return { blocked: true, reason: 'social-bot-api-blocked', isSocialPreview: true };
    }
    return { blocked: false, isSocialPreview: true };
  }

  // Block missing or suspiciously short User-Agent strings
  if (!ua || ua.length < 12) {
    return { blocked: true, reason: 'missing-or-short-ua', isSocialPreview: false };
  }

  // Block known automated bots, headless browsers, CLI fetchers, and scrapers
  if (BLOCKED_BOT_OR_SCRAPER_REGEX.test(ua)) {
    return { blocked: true, reason: 'blocked-bot-signature', isSocialPreview: false };
  }

  // Block non-browser generic HTTP clients on page requests that lack Accept-Language
  if (
    !isApi &&
    !options.acceptLanguage &&
    !/Mozilla\/5\.0/i.test(ua)
  ) {
    return { blocked: true, reason: 'non-browser-client', isSocialPreview: false };
  }

  return { blocked: false, isSocialPreview: false };
}
