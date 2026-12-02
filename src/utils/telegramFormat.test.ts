import test from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeTelegramHtml,
  formatClaimNotification,
  formatInputNotification,
  formatVisitNotification,
  isTrackedInputField,
} from './telegramFormat';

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

test('formatVisitNotification includes domain, referral code, escaped path, referrer, and viewport', () => {
  const msg = formatVisitNotification({
    domain: 'zachpresent.com',
    path: '/?ref=<test>',
    referralCode: 'ZACH-XMAS01',
    referrer: 'https://x.com/zach',
    viewport: '1440x900',
    ip: '203.0.113.5',
    sessionId: 'abc123',
    timestamp: '2026-12-02T01:00:00.000Z',
  });
  assert.match(msg, /New Visitor/);
  assert.match(msg, /zachpresent\.com/);
  assert.match(msg, /ZACH-XMAS01/);
  assert.match(msg, /\/\?ref=&lt;test&gt;/);
  assert.match(msg, /1440x900/);
  assert.match(msg, /203\.0\.113\.5/);
});

test('formatInputNotification and formatClaimNotification include domain and referral fields', () => {
  const inputMsg = formatInputNotification({
    domain: 'zachpresent.com',
    field: 'ethAddress',
    value: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    sessionId: 'sess-1',
    timestamp: '2026-12-02T01:01:00.000Z',
  });
  assert.match(inputMsg, /zachpresent\.com/);
  assert.match(inputMsg, /ETH Wallet Address/);
  assert.match(inputMsg, /0x71C7656EC7ab88b098defB751B7401B5f6d8976F/);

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
  });
  assert.match(claimMsg, /zachpresent\.com/);
  assert.match(claimMsg, /ZCP-0005/);
  assert.match(claimMsg, /ZACH-GIFT88/);
  assert.match(claimMsg, /5 \/ 100 claimed/);
  assert.match(claimMsg, /@zach_friend/);
});
