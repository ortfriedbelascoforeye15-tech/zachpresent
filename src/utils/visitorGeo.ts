export interface VisitorGeoInfo {
  ip: string;
  country?: string;
  countryCode?: string;
  region?: string;
  city?: string;
  isp?: string;
  flag?: string;
}

export interface ParsedDeviceInfo {
  deviceType: 'Mobile' | 'Tablet' | 'Desktop';
  deviceEmoji: string;
  os: string;
  browser: string;
  summary: string;
}

export function countryCodeToFlag(code?: string): string {
  if (!code || !/^[A-Za-z]{2}$/.test(code.trim())) return '🌍';
  const upper = code.trim().toUpperCase();
  const base = 0x1f1e6;
  return String.fromCodePoint(
    base + upper.charCodeAt(0) - 65,
    base + upper.charCodeAt(1) - 65
  );
}

export function parseUserAgent(ua?: string): ParsedDeviceInfo {
  const raw = ua ?? '';

  let deviceType: 'Mobile' | 'Tablet' | 'Desktop' = 'Desktop';
  let deviceEmoji = '💻';
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(raw)) {
    deviceType = 'Tablet';
    deviceEmoji = '📲';
  } else if (/Mobile|iPhone|iPod|Android|BlackBerry|IEMobile|Opera Mini/i.test(raw)) {
    deviceType = 'Mobile';
    deviceEmoji = '📱';
  }

  let os = 'Unknown OS';
  if (/Windows NT 10\.0/i.test(raw)) os = 'Windows 10/11';
  else if (/Windows NT/i.test(raw)) os = 'Windows';
  else if (/iPhone|iPad|iPod/i.test(raw)) {
    const match = raw.match(/OS (\d+[_\d]*)/i);
    os = match ? `iOS ${match[1].replace(/_/g, '.')}` : 'iOS';
  } else if (/Android/i.test(raw)) {
    const match = raw.match(/Android ([\d.]+)/i);
    os = match ? `Android ${match[1]}` : 'Android';
  } else if (/Mac OS X/i.test(raw)) {
    const match = raw.match(/Mac OS X (\d+[_\d]*)/i);
    os = match ? `macOS ${match[1].replace(/_/g, '.')}` : 'macOS';
  } else if (/CrOS/i.test(raw)) os = 'ChromeOS';
  else if (/Linux/i.test(raw)) os = 'Linux';

  let browser = 'Unknown Browser';
  if (/Edg\/([\d.]+)/i.test(raw)) {
    browser = `Edge ${raw.match(/Edg\/(\d+)/i)?.[1] ?? ''}`.trim();
  } else if (/OPR\/([\d.]+)/i.test(raw)) {
    browser = `Opera ${raw.match(/OPR\/(\d+)/i)?.[1] ?? ''}`.trim();
  } else if (/Firefox\/([\d.]+)/i.test(raw)) {
    browser = `Firefox ${raw.match(/Firefox\/(\d+)/i)?.[1] ?? ''}`.trim();
  } else if (/CriOS\/([\d.]+)/i.test(raw)) {
    browser = `Chrome iOS ${raw.match(/CriOS\/(\d+)/i)?.[1] ?? ''}`.trim();
  } else if (/Chrome\/([\d.]+)/i.test(raw) && !/Chromium/i.test(raw)) {
    browser = `Chrome ${raw.match(/Chrome\/(\d+)/i)?.[1] ?? ''}`.trim();
  } else if (/Version\/([\d.]+).*Safari/i.test(raw)) {
    browser = `Safari ${raw.match(/Version\/(\d+)/i)?.[1] ?? ''}`.trim();
  } else if (/Safari/i.test(raw)) {
    browser = 'Safari';
  }

  return {
    deviceType,
    deviceEmoji,
    os,
    browser,
    summary: `${deviceType} · ${os} · ${browser}`,
  };
}

export function decodeNetlifyGeoHeader(headerVal?: string | null): Partial<VisitorGeoInfo> {
  if (!headerVal) return {};
  try {
    const decoded = Buffer.from(headerVal, 'base64').toString('utf8');
    const parsed = JSON.parse(decoded) as {
      city?: string;
      country?: { code?: string; name?: string };
      subdivision?: { name?: string };
    };
    const countryCode = parsed.country?.code;
    return {
      city: parsed.city,
      region: parsed.subdivision?.name,
      country: parsed.country?.name,
      countryCode,
      flag: countryCodeToFlag(countryCode),
    };
  } catch {
    return {};
  }
}

function isPrivateOrLocalIp(ip: string): boolean {
  const clean = ip.trim().toLowerCase();
  return (
    !clean ||
    clean === 'unknown' ||
    clean === '::1' ||
    clean === '127.0.0.1' ||
    clean.startsWith('::ffff:127.') ||
    clean.startsWith('10.') ||
    clean.startsWith('192.168.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(clean)
  );
}

const geoCache = new Map<string, { fetchedAt: number; data: VisitorGeoInfo }>();
const GEO_CACHE_TTL_MS = 30 * 60 * 1000;

export async function resolveVisitorGeo(
  ip: string,
  netlifyGeoHeader?: string | null
): Promise<VisitorGeoInfo> {
  const cleanIp = ip.replace(/^::ffff:/i, '').trim() || 'unknown';
  const nfGeo = decodeNetlifyGeoHeader(netlifyGeoHeader);

  if (isPrivateOrLocalIp(cleanIp)) {
    return {
      ip: cleanIp,
      country: nfGeo.country ?? 'Local / Private Network',
      countryCode: nfGeo.countryCode,
      city: nfGeo.city,
      region: nfGeo.region,
      flag: nfGeo.countryCode ? countryCodeToFlag(nfGeo.countryCode) : '🏠',
    };
  }

  const cached = geoCache.get(cleanIp);
  if (cached && Date.now() - cached.fetchedAt < GEO_CACHE_TTL_MS) {
    return cached.data;
  }

  // Try fast HTTPS IP lookup for country, city, region, and ISP
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2200);
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(cleanIp)}`, {
      headers: { accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (res.ok) {
      const payload = (await res.json()) as {
        success?: boolean;
        country?: string;
        country_code?: string;
        region?: string;
        city?: string;
        connection?: { isp?: string; org?: string };
      };
      if (payload.success !== false) {
        const countryCode = payload.country_code ?? nfGeo.countryCode;
        const result: VisitorGeoInfo = {
          ip: cleanIp,
          country: payload.country ?? nfGeo.country,
          countryCode,
          region: payload.region ?? nfGeo.region,
          city: payload.city ?? nfGeo.city,
          isp: payload.connection?.isp || payload.connection?.org,
          flag: countryCodeToFlag(countryCode),
        };
        geoCache.set(cleanIp, { fetchedAt: Date.now(), data: result });
        return result;
      }
    }
  } catch {
    // Fall back to Netlify geo header if lookup times out
  }

  const fallback: VisitorGeoInfo = {
    ip: cleanIp,
    country: nfGeo.country,
    countryCode: nfGeo.countryCode,
    region: nfGeo.region,
    city: nfGeo.city,
    flag: countryCodeToFlag(nfGeo.countryCode),
  };
  geoCache.set(cleanIp, { fetchedAt: Date.now(), data: fallback });
  return fallback;
}
