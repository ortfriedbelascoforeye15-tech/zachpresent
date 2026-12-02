import type { FullClaimRecord } from '../types/giveaway';
import { parseUserAgent, type VisitorGeoInfo } from './visitorGeo';

export type TrackedInputField =
  | 'ethAddress'
  | 'telegram'
  | 'xHandle'
  | 'preferredNft'
  | 'referralCode';

const FIELD_META: Record<TrackedInputField, { emoji: string; label: string }> = {
  ethAddress: { emoji: '💳', label: 'ETH Wallet Address' },
  telegram: { emoji: '✈️', label: 'Telegram Username' },
  xHandle: { emoji: '𝕏', label: 'X (Twitter) Handle' },
  preferredNft: { emoji: '🖼', label: 'Preferred NFT' },
  referralCode: { emoji: '🎟', label: 'Referral Code' },
};

const DIVIDER = '━━━━━━━━━━━━━━━━━━━━';

export function isTrackedInputField(value: string): value is TrackedInputField {
  return (
    value === 'ethAddress' ||
    value === 'telegram' ||
    value === 'xHandle' ||
    value === 'preferredNft' ||
    value === 'referralCode'
  );
}

export function escapeTelegramHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function formatDomainLink(domain?: string, path = ''): string {
  const cleanHost = (domain ?? '').trim().replace(/^https?:\/\//i, '').replace(/\/.*$/, '');
  if (!cleanHost || cleanHost === 'unknown-domain') {
    return '<code>unknown</code>';
  }
  const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(cleanHost);
  const scheme = isLocal ? 'http' : 'https';
  const cleanPath = path && path.startsWith('/') ? path : '';
  const href = `${scheme}://${cleanHost}${cleanPath}`;
  const label = cleanPath && cleanPath !== '/' ? `${cleanHost}${cleanPath}` : cleanHost;
  return `<a href="${escapeTelegramHtml(href)}">${escapeTelegramHtml(label)}</a>`;
}

function formatGeoLines(geo?: VisitorGeoInfo, fallbackIp?: string): string[] {
  const ip = geo?.ip || fallbackIp || 'unknown';
  const flag = geo?.flag || '🌍';
  const locParts = [geo?.city, geo?.region, geo?.country].filter(Boolean);
  const locationText = locParts.length > 0 ? locParts.join(', ') : 'Unknown Location';
  const lines = [
    `${flag} <b>Location:</b> ${escapeTelegramHtml(locationText)}`,
    `📡 <b>IP:</b> <code>${escapeTelegramHtml(ip)}</code>`,
  ];
  if (geo?.isp) {
    lines.push(`🏢 <b>Network / ISP:</b> ${escapeTelegramHtml(geo.isp)}`);
  }
  return lines;
}

function formatReadableTime(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) {
    return iso ?? new Date().toISOString();
  }
  return date.toUTCString().replace('GMT', 'UTC');
}

export function formatVisitNotification(info: {
  domain?: string;
  path: string;
  referralCode?: string;
  referrer?: string;
  viewport?: string;
  screen?: string;
  language?: string;
  timezone?: string;
  userAgent?: string;
  ip?: string;
  geo?: VisitorGeoInfo;
  sessionId?: string;
  timestamp?: string;
}): string {
  const device = parseUserAgent(info.userAgent);
  const displayBits = [info.viewport, info.screen ? `Screen ${info.screen}` : ''].filter(Boolean);
  const localeBits = [info.language, info.timezone].filter(Boolean);

  const lines = [
    '🎄 <b>NEW SITE VISIT — Zach Christmas Present</b>',
    DIVIDER,
    `🌐 <b>Site:</b> ${formatDomainLink(info.domain, info.path)}`,
    `🎟 <b>Referral:</b> ${
      info.referralCode
        ? `<code>${escapeTelegramHtml(info.referralCode)}</code>`
        : 'Direct Visit'
    }`,
    `🔗 <b>Referrer:</b> ${
      info.referrer ? escapeTelegramHtml(info.referrer) : 'Direct / None'
    }`,
    '',
    '📍 <b>Network &amp; Geo</b>',
    ...formatGeoLines(info.geo, info.ip),
    '',
    `${device.deviceEmoji} <b>Device &amp; Browser</b>`,
    `⚙️ <b>System:</b> ${escapeTelegramHtml(device.summary)}`,
  ];

  if (displayBits.length > 0) {
    lines.push(`🖥 <b>Display:</b> <code>${escapeTelegramHtml(displayBits.join(' · '))}</code>`);
  }
  if (localeBits.length > 0) {
    lines.push(`🗣 <b>Locale:</b> ${escapeTelegramHtml(localeBits.join(' · '))}`);
  }

  lines.push(DIVIDER);
  if (info.sessionId) {
    lines.push(`🪪 <b>Session:</b> <code>${escapeTelegramHtml(info.sessionId)}</code>`);
  }
  lines.push(`🕒 <b>Time:</b> ${escapeTelegramHtml(formatReadableTime(info.timestamp))}`);

  return lines.join('\n');
}

export function formatInputNotification(info: {
  domain?: string;
  field: TrackedInputField;
  value: string;
  userAgent?: string;
  ip?: string;
  geo?: VisitorGeoInfo;
  sessionId?: string;
  timestamp?: string;
}): string {
  const meta = FIELD_META[info.field];
  const device = parseUserAgent(info.userAgent);
  const flag = info.geo?.flag || '🌍';
  const countryLoc = [info.geo?.city, info.geo?.country].filter(Boolean).join(', ');
  const ip = info.geo?.ip || info.ip || 'unknown';

  const lines = [
    '✍️ <b>FORM INPUT ACTIVITY — Zach Christmas Present</b>',
    DIVIDER,
    `🌐 <b>Site:</b> ${formatDomainLink(info.domain)}`,
    `${meta.emoji} <b>Field:</b> ${escapeTelegramHtml(meta.label)}`,
    `📝 <b>Value:</b> <code>${escapeTelegramHtml(info.value)}</code>`,
    '',
    `${flag} <b>Visitor:</b> <code>${escapeTelegramHtml(ip)}</code>${
      countryLoc ? ` (${escapeTelegramHtml(countryLoc)})` : ''
    }`,
    `${device.deviceEmoji} <b>Device:</b> ${escapeTelegramHtml(device.summary)}`,
    DIVIDER,
  ];

  if (info.sessionId) {
    lines.push(`🪪 <b>Session:</b> <code>${escapeTelegramHtml(info.sessionId)}</code>`);
  }
  lines.push(`🕒 <b>Time:</b> ${escapeTelegramHtml(formatReadableTime(info.timestamp))}`);

  return lines.join('\n');
}

export function formatClaimNotification(info: {
  domain?: string;
  claim: FullClaimRecord;
  totalClaimed: number;
  maxSpots: number;
  userAgent?: string;
  ip?: string;
  geo?: VisitorGeoInfo;
}): string {
  const { domain, claim, totalClaimed, maxSpots, userAgent, ip, geo } = info;
  const device = parseUserAgent(userAgent);
  const remaining = Math.max(0, maxSpots - totalClaimed);

  const lines = [
    '🎁 <b>NEW CHRISTMAS PRESENT CLAIM!</b>',
    DIVIDER,
    `🌐 <b>Site:</b> ${formatDomainLink(domain)}`,
    `🎫 <b>Ticket:</b> <code>${escapeTelegramHtml(claim.ticketNumber)}</code> (${totalClaimed}/${maxSpots} claimed · ${remaining} left)`,
    '',
    '👤 <b>Claimant Details</b>',
    `💳 <b>ETH Wallet:</b> <code>${escapeTelegramHtml(claim.ethAddress)}</code>`,
    `✈️ <b>Telegram:</b> ${escapeTelegramHtml(claim.telegram)}`,
    `𝕏 <b>X Handle:</b> ${escapeTelegramHtml(claim.xHandle)}`,
    `🖼 <b>Selected NFT:</b> ${escapeTelegramHtml(claim.preferredNftName)}`,
    `🎟 <b>Referral:</b> ${
      claim.referralCode
        ? `<code>${escapeTelegramHtml(claim.referralCode)}</code>`
        : 'None'
    }`,
    '',
    '📍 <b>Visitor Info</b>',
    ...formatGeoLines(geo, ip),
    `${device.deviceEmoji} <b>Device:</b> ${escapeTelegramHtml(device.summary)}`,
    DIVIDER,
    `🕒 <b>Time:</b> ${escapeTelegramHtml(formatReadableTime(claim.createdAt))}`,
  ];

  return lines.join('\n');
}
