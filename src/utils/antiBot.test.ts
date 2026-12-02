import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateBotRequest, isSocialPreviewBot } from './antiBot';

test('allows real desktop and mobile browsers', () => {
  const desktop = evaluateBotRequest({
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    pathname: '/',
    acceptLanguage: 'en-US,en;q=0.9',
  });
  assert.equal(desktop.blocked, false);

  const mobile = evaluateBotRequest({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    pathname: '/api/nfts',
    isApiRoute: true,
  });
  assert.equal(mobile.blocked, false);
});

test('allows social preview bots on pages/images but blocks them on API routes', () => {
  assert.equal(isSocialPreviewBot('TelegramBot (like TwitterBot)'), true);
  assert.equal(isSocialPreviewBot('Twitterbot/1.0'), true);

  const pageFetch = evaluateBotRequest({
    userAgent: 'TelegramBot (like TwitterBot)',
    pathname: '/',
  });
  assert.equal(pageFetch.blocked, false);
  assert.equal(pageFetch.isSocialPreview, true);

  const apiFetch = evaluateBotRequest({
    userAgent: 'TelegramBot (like TwitterBot)',
    pathname: '/api/nfts',
    isApiRoute: true,
  });
  assert.equal(apiFetch.blocked, true);
});

test('blocks headless browsers, scrapers, CLI tools, and missing UAs', () => {
  const blockedUAs = [
    '',
    'bot',
    'curl/8.4.0',
    'python-requests/2.31.0',
    'Scrapy/2.11.0 (+https://scrapy.org)',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 HeadlessChrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (compatible; GPTBot/1.0; +https://openai.com/gptbot)',
    'Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)',
    'Go-http-client/2.0',
  ];

  for (const ua of blockedUAs) {
    const res = evaluateBotRequest({ userAgent: ua, pathname: '/' });
    assert.equal(res.blocked, true, `Expected UA to be blocked: ${ua}`);
  }
});
