const SOCIAL_PREVIEW_BOT_REGEX =
  /(TelegramBot|Twitterbot|Discordbot|WhatsApp|facebookexternalhit|Facebot|Slackbot|LinkedInBot|Pinterest|Applebot|vkShare|Embedly|SkypeUriPreview)/i;

const BLOCKED_BOT_OR_SCRAPER_REGEX =
  /(HeadlessChrome|PhantomJS|Selenium|Playwright|Puppeteer|WebDriver|Cypress|SlimerJS|CasperJS|Electron|curl\/|wget\/|python-requests|python-urllib|aiohttp|httpx|Scrapy|Go-http-client|Java\/|Apache-HttpClient|okhttp|node-fetch|undici|axios\/|libwww-perl|Mechanize|HTTrack|WebCopier|SiteSucker|Offline Explorer|Teleport|GPTBot|ChatGPT-User|OAI-SearchBot|CCBot|Bytespider|ClaudeBot|Claude-Web|anthropic-ai|Amazonbot|AhrefsBot|SemrushBot|MJ12bot|DotBot|BLEXBot|PetalBot|YandexBot|Baiduspider|Sogou|DataForSeoBot|MauiBot|ZoominfoBot|Censys|Shodan|zgrab|nikto|sqlmap|nmap|masscan|dirbuster|gobuster|nuclei|wpscan|acunetix|netsparker|burpsuite|colly|grabber|spider|crawler|scraper)/i;

export default async function antibot(
  request: Request,
  context: { next: () => Promise<Response> }
): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const ua = (request.headers.get('user-agent') ?? '').trim();
  const acceptLanguage = request.headers.get('accept-language');
  const isApi = pathname.startsWith('/api') || pathname.startsWith('/.netlify/functions');

  // Allow social link-preview crawlers to fetch HTML & preview image so shares show rich cards
  if (SOCIAL_PREVIEW_BOT_REGEX.test(ua)) {
    if (isApi) {
      return new Response('Forbidden', { status: 403 });
    }
    return context.next();
  }

  // Block missing/short User-Agents, automated scrapers, headless browsers, and CLI fetchers
  const isBlocked =
    !ua ||
    ua.length < 12 ||
    BLOCKED_BOT_OR_SCRAPER_REGEX.test(ua) ||
    (!isApi && !acceptLanguage && !/Mozilla\/5\.0/i.test(ua));

  if (isBlocked) {
    return new Response('Access denied.', {
      status: 403,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
      },
    });
  }

  return context.next();
}
