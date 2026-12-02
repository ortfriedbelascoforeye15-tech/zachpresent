import type { FullClaimRecord } from '../types/giveaway';

export type TrackedInputField =
  | 'ethAddress'
  | 'telegram'
  | 'xHandle'
  | 'preferredNft'
  | 'referralCode';

const FIELD_LABELS: Record<TrackedInputField, string> = {
  ethAddress: 'ETH Wallet Address',
  telegram: 'Telegram Username',
  xHandle: 'X (Twitter) Handle',
  preferredNft: 'Preferred NFT',
  referralCode: 'Referral Code',
};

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

export function formatVisitNotification(info: {
  domain?: string;
  path: string;
  referralCode?: string;
  referrer?: string;
  viewport?: string;
  userAgent?: string;
  ip?: string;
  sessionId?: string;
  timestamp?: string;
}): string {
  const lines = [
    '<b>👀 New Visitor — Zach Christmas Present</b>',
  ];
  if (info.domain) {
    lines.push(`• <b>Domain:</b> <code>${escapeTelegramHtml(info.domain)}</code>`);
  }
  lines.push(`• <b>Page:</b> <code>${escapeTelegramHtml(info.path || '/')}</code>`);
  if (info.referralCode) {
    lines.push(`• <b>Referral Code:</b> <code>${escapeTelegramHtml(info.referralCode)}</code>`);
  }
  if (info.referrer) {
    lines.push(`• <b>Referrer:</b> ${escapeTelegramHtml(info.referrer)}`);
  }
  if (info.viewport) {
    lines.push(`• <b>Viewport:</b> <code>${escapeTelegramHtml(info.viewport)}</code>`);
  }
  if (info.ip) {
    lines.push(`• <b>IP:</b> <code>${escapeTelegramHtml(info.ip)}</code>`);
  }
  if (info.userAgent) {
    lines.push(`• <b>Device:</b> ${escapeTelegramHtml(info.userAgent.slice(0, 120))}`);
  }
  if (info.sessionId) {
    lines.push(`• <b>Session:</b> <code>${escapeTelegramHtml(info.sessionId)}</code>`);
  }
  lines.push(`• <b>Time:</b> ${escapeTelegramHtml(info.timestamp ?? new Date().toISOString())}`);
  return lines.join('\n');
}

export function formatInputNotification(info: {
  domain?: string;
  field: TrackedInputField;
  value: string;
  sessionId?: string;
  ip?: string;
  timestamp?: string;
}): string {
  const label = FIELD_LABELS[info.field];
  const lines = [
    '<b>⌨️ Form Input Activity — Zach Christmas Present</b>',
  ];
  if (info.domain) {
    lines.push(`• <b>Domain:</b> <code>${escapeTelegramHtml(info.domain)}</code>`);
  }
  lines.push(`• <b>Field:</b> ${escapeTelegramHtml(label)}`);
  lines.push(`• <b>Value:</b> <code>${escapeTelegramHtml(info.value)}</code>`);
  if (info.sessionId) {
    lines.push(`• <b>Session:</b> <code>${escapeTelegramHtml(info.sessionId)}</code>`);
  }
  if (info.ip) {
    lines.push(`• <b>IP:</b> <code>${escapeTelegramHtml(info.ip)}</code>`);
  }
  lines.push(`• <b>Time:</b> ${escapeTelegramHtml(info.timestamp ?? new Date().toISOString())}`);
  return lines.join('\n');
}

export function formatClaimNotification(info: {
  domain?: string;
  claim: FullClaimRecord;
  totalClaimed: number;
  maxSpots: number;
  ip?: string;
}): string {
  const { domain, claim, totalClaimed, maxSpots, ip } = info;
  const lines = [
    '<b>🎁 New Christmas Present Claim!</b>',
  ];
  if (domain) {
    lines.push(`• <b>Domain:</b> <code>${escapeTelegramHtml(domain)}</code>`);
  }
  lines.push(
    `• <b>Ticket:</b> <code>${escapeTelegramHtml(claim.ticketNumber)}</code>`,
    `• <b>ETH Address:</b> <code>${escapeTelegramHtml(claim.ethAddress)}</code>`,
    `• <b>Telegram:</b> ${escapeTelegramHtml(claim.telegram)}`,
    `• <b>X Handle:</b> ${escapeTelegramHtml(claim.xHandle)}`,
    `• <b>Selected NFT:</b> ${escapeTelegramHtml(claim.preferredNftName)}`
  );
  if (claim.referralCode) {
    lines.push(`• <b>Referral Code:</b> <code>${escapeTelegramHtml(claim.referralCode)}</code>`);
  }
  lines.push(`• <b>Progress:</b> ${totalClaimed} / ${maxSpots} claimed`);
  if (ip) {
    lines.push(`• <b>IP:</b> <code>${escapeTelegramHtml(ip)}</code>`);
  }
  lines.push(`• <b>Time:</b> ${escapeTelegramHtml(claim.createdAt)}`);
  return lines.join('\n');
}
