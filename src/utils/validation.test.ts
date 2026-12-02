import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClaimsCsv,
  interleaveCollectionBuckets,
  isValidChain,
  isValidCollectionSlug,
  maskEthAddress,
  normalizeOpenSeaNft,
  normalizeSocialHandle,
  sanitizeCsvCell,
  sanitizeExternalUrl,
  validateClaimInput,
  validateEthAddress,
} from './validation';

test('validateEthAddress accepts valid 40-hex 0x addresses and rejects malformed inputs', () => {
  assert.equal(validateEthAddress('0x71C7656EC7ab88b098defB751B7401B5f6d8976F'), true);
  assert.equal(validateEthAddress('  0x000000000000000000000000000000000000dead  '), true);
  assert.equal(validateEthAddress('0x12345'), false);
  assert.equal(validateEthAddress('71C7656EC7ab88b098defB751B7401B5f6d8976F'), false);
  assert.equal(validateEthAddress('0xZZZZ656EC7ab88b098defB751B7401B5f6d8976F'), false);
});

test('normalizeSocialHandle strips leading @ and social URL prefixes cleanly', () => {
  assert.equal(normalizeSocialHandle('@zach_eth'), 'zach_eth');
  assert.equal(normalizeSocialHandle('https://t.me/zach_holiday'), 'zach_holiday');
  assert.equal(normalizeSocialHandle('https://x.com/zach_nft?s=21'), 'zach_nft');
  assert.equal(normalizeSocialHandle('@@double'), 'double');
});

test('validateClaimInput enforces required fields and normalizes handles', () => {
  const emptyResult = validateClaimInput({
    ethAddress: '',
    telegram: '',
    xHandle: '',
  });
  assert.equal(emptyResult.valid, false);
  assert.ok(emptyResult.errors.ethAddress);
  assert.ok(emptyResult.errors.telegram);
  assert.ok(emptyResult.errors.xHandle);

  const validResult = validateClaimInput({
    ethAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    telegram: 'https://t.me/santa_collector',
    xHandle: '@santa_eth',
    preferredNftId: 'zach-014',
    preferredNftName: 'Cliffside Hearth #014',
  });
  assert.equal(validResult.valid, true);
  assert.equal(validResult.normalized.telegram, '@santa_collector');
  assert.equal(validResult.normalized.xHandle, '@santa_eth');
  assert.equal(validResult.normalized.preferredNftName, 'Cliffside Hearth #014');
});

test('maskEthAddress formats wallet addresses cleanly', () => {
  assert.equal(
    maskEthAddress('0x71C7656EC7ab88b098defB751B7401B5f6d8976F'),
    '0x71C7...976F'
  );
});

test('sanitizeExternalUrl blocks javascript and data URIs while allowing https and ipfs', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)', '/fallback.jpg'), '/fallback.jpg');
  assert.equal(sanitizeExternalUrl('data:text/html,<script>', '/fallback.jpg'), '/fallback.jpg');
  assert.equal(
    sanitizeExternalUrl('ipfs://QmTestHash/1.png', '/fallback.jpg'),
    'https://ipfs.io/ipfs/QmTestHash/1.png'
  );
  assert.equal(
    sanitizeExternalUrl('https://i.seadn.io/item.png', '/fallback.jpg'),
    'https://i.seadn.io/item.png'
  );
  assert.equal(
    sanitizeExternalUrl('/src/assets/images/test.jpg', '/fallback.jpg'),
    '/src/assets/images/test.jpg'
  );
});

test('collection slug and chain allowlist validators block path traversal', () => {
  assert.equal(isValidCollectionSlug('pudgypenguins'), true);
  assert.equal(isValidCollectionSlug('../admin'), false);
  assert.equal(isValidChain('ethereum'), true);
  assert.equal(isValidChain('localhost'), false);
});

test('normalizeOpenSeaNft maps raw OpenSea v2 payload safely', () => {
  const item = normalizeOpenSeaNft(
    {
      identifier: '4201',
      contract: '0xbd3531da5cf5857e7cfaa92426877b022e612cf8',
      token_standard: 'erc721',
      name: 'Pudgy Penguin #4201',
      description: 'Waddling into Christmas.',
      image_url: 'https://i.seadn.io/gae/penguin4201.png',
      opensea_url: 'https://opensea.io/assets/ethereum/0xbd3531da5cf5857e7cfaa92426877b022e612cf8/4201',
      rarity: { rank: 312 },
      traits: [{ trait_type: 'Head', value: 'Santa Hat' }],
    },
    'pudgypenguins',
    'Pudgy Penguins',
    '/src/assets/images/fallback.jpg',
    0
  );
  assert.equal(item.id, 'pudgypenguins-612cf8-4201');
  assert.equal(item.tokenStandard, 'ERC721');
  assert.equal(item.rarityRank, 312);
  assert.equal(item.traits.length, 1);
  assert.equal(item.traits[0].traitType, 'Head');
  assert.equal(item.traits[0].value, 'Santa Hat');
});

test('sanitizeCsvCell and buildClaimsCsv neutralize spreadsheet formula prefixes', () => {
  assert.equal(sanitizeCsvCell('=CMD()'), `"'=CMD()"`);
  assert.equal(sanitizeCsvCell('@zach'), `"'@zach"`);
  const csv = buildClaimsCsv([
    {
      id: '1',
      ticketNumber: 'ZCP-0001',
      ethAddress: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
      maskedEthAddress: '0x71C7...976F',
      telegram: '@zach_friend',
      xHandle: '@zach_x',
      preferredNftId: 'zach-014',
      preferredNftName: 'Cliffside Hearth #014',
      referralCode: 'ZACH-XMAS01',
      status: 'Reserved',
      createdAt: '2026-12-01T12:00:00.000Z',
    },
  ]);
  assert.match(csv, /"Ticket","ETH Address"/);
  assert.match(csv, /"'@zach_friend"/);
  assert.match(csv, /"ZACH-XMAS01"/);
});

test('interleaveCollectionBuckets mixes collections evenly in round-robin order', () => {
  const mixed = interleaveCollectionBuckets(
    [
      ['pudgy-1', 'pudgy-2'],
      ['doodle-1', 'doodle-2'],
      ['azuki-1', 'azuki-2'],
      ['coolcat-1', 'coolcat-2'],
    ],
    8
  );
  assert.deepEqual(mixed, [
    'pudgy-1',
    'doodle-1',
    'azuki-1',
    'coolcat-1',
    'pudgy-2',
    'doodle-2',
    'azuki-2',
    'coolcat-2',
  ]);
});

