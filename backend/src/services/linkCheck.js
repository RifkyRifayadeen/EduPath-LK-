// Checks that a study link really works before a student sees it.
// A link is shown only when this returns true. Results are remembered for a while.
const dns = require('dns').promises;
const net = require('net');

const OK_FOR_MS = 12 * 60 * 60 * 1000; // re-check working links twice a day
const FAILED_FOR_MS = 10 * 60 * 1000; // try failed links again sooner
const TIMEOUT_MS = 8000;
const NOT_FOUND_TITLE = /\b404\b|not found|page unavailable|can'?t find|video unavailable/i;

const cache = new Map();

const decode = (text) => text
  .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&amp;/g, '&');

// Only public web addresses: the server must never be used to reach private network addresses.
function isPrivateAddress(ip) {
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower.startsWith('::ffff:')) return isPrivateAddress(lower.slice(7));
    return lower === '::' || lower === '::1' || /^(fc|fd|fe8|fe9|fea|feb)/.test(lower);
  }
  const [a, b] = ip.split('.').map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254)
    || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
}

async function assertPublicUrl(url) {
  const parsed = new URL(url);
  if (!['http:', 'https:'].includes(parsed.protocol)) throw new Error('not a web link');
  const host = parsed.hostname.replace(/^\[|\]$/g, '');
  const addresses = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
  if (addresses.some((a) => isPrivateAddress(a.address))) throw new Error('private address');
}

const youtubeId = (url) => url.match(/^https?:\/\/(?:www\.|m\.)?(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/)([\w-]{11})/)?.[1];

const request = (url) => fetch(url, {
  redirect: 'manual',
  signal: AbortSignal.timeout(TIMEOUT_MS),
  headers: { 'User-Agent': 'Mozilla/5.0 (compatible; LinkChecker/1.0)', Accept: 'text/html,application/pdf,*/*' },
});

async function openLink(url, redirects = 5) {
  await assertPublicUrl(url);
  const res = await request(url);
  if (res.status >= 300 && res.status < 400 && res.headers.get('location') && redirects > 0) {
    res.body?.cancel();
    return openLink(new URL(res.headers.get('location'), url).href, redirects - 1);
  }
  return res;
}

async function check({ url, expect, type }) {
  const video = youtubeId(url);
  if (video) {
    // YouTube's own lookup: it fails for removed, private or invented videos.
    const res = await request(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${video}`)}`);
    res.body?.cancel();
    return res.status === 200;
  }
  const res = await openLink(url);
  if (res.status !== 200) { res.body?.cancel(); return false; }
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('html')) {
    res.body?.cancel();
    return type !== 'pdf' || contentType.includes('pdf');
  }
  if (url.includes('/api/rest_v1/page/pdf/')) { res.body?.cancel(); return false; }
  const title = decode((await res.text()).match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '').replace(/\s+/g, ' ');
  if (NOT_FOUND_TITLE.test(title)) return false;
  return !expect || title.toLowerCase().includes(expect.toLowerCase());
}

// resource: {url, expect?, type?}. Never throws; a link that can't be checked is not shown.
async function verifyLink(resource, now = Date.now()) {
  const key = `${resource.url}|${resource.expect || ''}`;
  const saved = cache.get(key);
  if (saved && now - saved.at < (saved.ok ? OK_FOR_MS : FAILED_FOR_MS)) return saved;
  if (saved?.pending) return saved.pending;
  const pending = check(resource)
    .catch(() => false)
    .then((ok) => {
      const result = { ok, at: Date.now() };
      cache.set(key, result);
      return result;
    });
  cache.set(key, { ok: false, at: 0, pending });
  return pending;
}

module.exports = { verifyLink, isPrivateAddress, youtubeId, clearCache: () => cache.clear() };
