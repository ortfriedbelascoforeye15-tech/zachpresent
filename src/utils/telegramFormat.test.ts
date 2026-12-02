import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeTelegramHtml,
  formatClaimNotification,
  formatDomainLink,
  formatInputNotification,
  formatVisitNotification,
  isTrackedInputField,
} from './telegramFormat';
import { countryCodeToFlag, parseUserAgent } from './visitorGeo';

test('escapeTelegramHtml escapes &, <, and > safely', () => {
  assert.equal(escapeTelegramHtml('<script>&"test"</script>'), '&lt;script&gt;&amp;"test"&lt;/script&gt;');
});

test('isTrackedInputField allows only public giveaway fields', () => {
  assert.equal(isTrackedInputField('ethAddress'), true);
  assert.equal(isTrackedInputField('telegram'), true);
  assert.equal(isTrackedInputField('xHandle'), true);
  assert.equal(isTrackedInputField('preferredNft'), true);
  assert.equal(isTrackedInputField('referralCode'), true);
  assert.equal(isTrackedInputField('passcode'), false);
  assert.equal(isTrackedInputField('password'), false);
});

test('formatDomainLink builds clickable https links for production domains and http for localhost', () => {
  assert.equal(
    formatDomainLink('zachpresent.netlify.app', '/?ref=ZACH-XMAS01'),
    '<a href="https://zachpresent.netlify.app/?ref=ZACH-XMAS01">zachpresent.netlify.app/?ref=ZACH-XMAS01</a>'
  );
  assert.equal(
    formatDomainLink('localhost:3000', '/'),
    '<a href="http://localhost:3000/">localhost:3000</a>'
  );
});

test('countryCodeToFlag and parseUserAgent produce rich emoji and readable device info', () => {
  assert.equal(countryCodeToFlag('US'), '🇺🇸');
  assert.equal(countryCodeToFlag('GB'), '🇬🇧');
  const mobile = parseUserAgent(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1'
  );
  assert.equal(mobile.deviceType, 'Mobile');
  assert.equal(mobile.deviceEmoji, '📱');
  assert.match(mobile.summary, /iOS 17\.4/);
  assert.match(mobile.summary, /Safari 17/);
});

test('formatVisitNotification includes clickable domain link, geo flag, country, ISP, and parsed device', () => {
  const msg = formatVisitNotification({
    domain: 'zachpresent.com',
    path: '/?ref=<test>',
    referralCode: 'ZACH-XMAS01',
    referrer: 'https://x.com/zach',
    viewport: '1440x900',
    screen: '1920x1080',
    language: 'en-US',
    timezone: 'America/New_York',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36',
    ip: '203.0.113.5',
    geo: {
      ip: '203.0.113.5',
      city: 'New York',
      region: 'New York',
      country: 'United States',
      countryCode: 'US',
      isp: 'Cloudflare',
      flag: '🇺🇸',
    },
    sessionId: 'abc123',
    timestamp: '2026-12-02T01:00:00.000Z',
  });
  assert.match(msg, /NEW SITE VISIT/);
  assert.match(msg, /<a href="https:\/\/zachpresent\.com\/\?ref=&lt;test&gt;">/);
  assert.match(msg, /🇺🇸/);
  assert.match(msg, /New York, New York, United States/);
  assert.match(msg, /Cloudflare/);
  assert.match(msg, /Desktop · Windows 10\/11 · Chrome 131/);
  assert.match(msg, /ZACH-XMAS01/);
});

test('formatInputNotification and formatClaimNotification include clickable domain, geo, and device info', () => {
  const inputMsg = formatInputNotification({
    domain: 'zachpresent.com',
    field: 'ethAddress',
    value: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    ip: '203.0.113.5',
    geo: { ip: '203.0.113.5', city: 'London', country: 'United Kingdom', flag: '🇬🇧' },
    sessionId: 'sess-1',
    timestamp: '2026-12-02T01:01:00.000Z',
  });
  assert.match(inputMsg, /<a href="https:\/\/zachpresent\.com">zachpresent\.com<\/a>/);
  assert.match(inputMsg, /💳/);
  assert.match(inputMsg, /🇬🇧/);
  assert.match(inputMsg, /London, United Kingdom/);

  const claimMsg = formatClaimNotification({
    domain: 'zachpresent.com',
    claim: {
      id: '1',
      ticketNumber: 'ZCP-0005',
      ethAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      maskedEthAddress: '0x71C7...976F',
      telegram: '@zach_friend',
      xHandle: '@zach_x',
      preferredNftId: 'pudgy-1',
      preferredNftName: 'Pudgy Penguin #8887',
      referralCode: 'ZACH-GIFT88',
      status: 'Reserved',
      createdAt: '2026-12-02T01:02:00.000Z',
    },
    totalClaimed: 5,
    maxSpots: 100,
    ip: '203.0.113.5',
    geo: { ip: '203.0.113.5', city: 'Toronto', country: 'Canada', flag: '🇨🇦' },
  });
  assert.match(claimMsg, /<a href="https:\/\/zachpresent\.com">zachpresent\.com<\/a>/);
  assert.match(claimMsg, /ZCP-0005/);
  assert.match(claimMsg, /ZACH-GIFT88/);
  assert.match(claimMsg, /🇨🇦/);
  assert.match(claimMsg, /5\/100 claimed/);
});
