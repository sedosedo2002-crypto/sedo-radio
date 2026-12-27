import express from 'express';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import {
  ARAB_COUNTRY_PRIORITY,
  COUNTRY_NAMES_AR,
  CURATED_STATIONS,
} from './server/stationsData.ts';
import type { CountryInfo, RadioStation } from './src/types/radio.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD =
  process.env.NODE_ENV === 'production' ||
  __filename.endsWith(path.join('dist', 'server.js'));

const RADIO_BROWSER_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://nl1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
];

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

const brokenStreamCache = new Map<string, number>();
const BROKEN_TTL_MS = 15 * 60 * 1000;

const BLOCKED_STREAM_PATTERNS = [
  'nrpstream.com',
  'live.radiomasr.net',
  'nrjaudio.fm/admp/mp3/nrj_egypt',
  'nebula.shoutca.st/radio/8160',
  's2.radio.co/s9e6372665',
  'live.wostreaming.net/direct/ppm-jazz24',
  'stream.radiojar.com/5t8x829ytzuv',
  'stream.zeno.fm/49y3z5q9n98uv',
];

function cleanStreamUrl(raw: string): string {
  const trimmed = raw.trim();
  // Strip expired JWT/token query params from radiojar/zeno URLs so they resolve freshly
  if (
    trimmed.includes('radiojar.com') ||
    trimmed.includes('zeno.fm')
  ) {
    try {
      const u = new URL(trimmed);
      if (u.searchParams.has('zt') || u.searchParams.has('rj-tok') || u.searchParams.has('zs') || u.searchParams.has('listening-from-radio-garden')) {
        u.search = '';
        return u.toString();
      }
    } catch {
      return trimmed;
    }
  }
  return trimmed;
}

function isKnownBrokenUrl(url: string): boolean {
  const lower = url.toLowerCase();
  if (BLOCKED_STREAM_PATTERNS.some((p) => lower.includes(p))) return true;
  const exp = brokenStreamCache.get(lower);
  if (exp && exp > Date.now()) return true;
  if (exp) brokenStreamCache.delete(lower);
  return false;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const stationCache = new Map<string, CacheEntry<RadioStation[]>>();
let countriesCache: CacheEntry<CountryInfo[]> | null = null;
const CACHE_TTL_MS = 10 * 60 * 1000;

interface RadioBrowserStation {
  stationuuid: string;
  name: string;
  url: string;
  url_resolved: string;
  country: string;
  countrycode: string;
  state: string;
  bitrate: number;
  codec: string;
  tags: string;
  favicon: string;
  votes: number;
  lastcheckok: number;
}

interface RadioBrowserCountry {
  iso_3166_1: string;
  name: string;
  stationcount: number;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const cleaned = ip.trim().toLowerCase();

  if (net.isIPv4(cleaned)) {
    const parts = cleaned.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (net.isIPv6(cleaned)) {
    if (cleaned === '::' || cleaned === '::1') return true;
    if (cleaned.startsWith('fc') || cleaned.startsWith('fd')) return true;
    if (cleaned.startsWith('fe8') || cleaned.startsWith('fe9') || cleaned.startsWith('fea') || cleaned.startsWith('feb')) {
      return true;
    }
    if (cleaned.startsWith('ff')) return true;
    // Check IPv4-mapped IPv6 addresses like ::ffff:127.0.0.1
    const v4Match = cleaned.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (v4Match) {
      return isPrivateOrReservedIp(v4Match[1]);
    }
    // Check hex IPv4-mapped form ::ffff:7f00:0001
    if (cleaned.startsWith('::ffff:')) {
      return true;
    }
    return false;
  }

  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('INVALID_URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('UNSUPPORTED_PROTOCOL');
  }

  if (parsed.username || parsed.password) {
    throw new Error('CREDENTIALS_NOT_ALLOWED');
  }

  const hostname = parsed.hostname.toLowerCase();
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname === 'metadata.google.internal'
  ) {
    throw new Error('BLOCKED_HOST');
  }

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error('BLOCKED_IP');
    }
    return parsed;
  }

  const records = await dns.lookup(hostname, { all: true });
  if (!records.length) {
    throw new Error('DNS_FAILED');
  }

  for (const rec of records) {
    if (isPrivateOrReservedIp(rec.address)) {
      throw new Error('BLOCKED_IP');
    }
  }

  return parsed;
}

function estimateFrequency(id: string, countryCode: string): { frequency: string; band: 'FM' | 'MW' | 'SW' } {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  if (countryCode === 'EG' || hash % 5 !== 0) {
    const fm = 87.5 + ((hash % 205) / 10);
    return { frequency: `${fm.toFixed(1)} FM`, band: 'FM' };
  }
  const mw = 540 + (hash % 106) * 10;
  return { frequency: `${mw} MW`, band: 'MW' };
}

function normalizeUrl(url: string): string {
  return url.trim().toLowerCase().replace(/\/+$/, '');
}

function mapBrowserStation(st: RadioBrowserStation): RadioStation | null {
  const rawUrl = cleanStreamUrl(st.url_resolved || st.url || '');
  if (!rawUrl || (!rawUrl.startsWith('http://') && !rawUrl.startsWith('https://'))) {
    return null;
  }
  const lower = rawUrl.toLowerCase();
  if (
    lower.includes('.m3u8') ||
    lower.includes('.pls') ||
    lower.includes('.asx') ||
    lower.includes('.m3u') ||
    isKnownBrokenUrl(rawUrl)
  ) {
    return null;
  }

  const code = (st.countrycode || '').toUpperCase();
  const est = estimateFrequency(st.stationuuid, code);
  const tagList = (st.tags || '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6);

  return {
    id: `rb-${st.stationuuid}`,
    name: st.name.trim(),
    streamUrl: rawUrl,
    country: COUNTRY_NAMES_AR[code] || st.country || 'عالمي',
    countryCode: code || 'WW',
    city: st.state?.trim() || undefined,
    frequency: est.frequency,
    band: est.band,
    bitrate: Number(st.bitrate) > 0 ? Number(st.bitrate) : 128,
    codec: st.codec || 'MP3',
    tags: tagList,
    favicon: st.favicon?.startsWith('https://') ? st.favicon : undefined,
    votes: Number(st.votes) || 0,
    curated: false,
  };
}

async function fetchRadioBrowser<T>(endpointPath: string): Promise<T> {
  let lastErr: unknown = null;
  for (const base of RADIO_BROWSER_MIRRORS) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(`${base}${endpointPath}`, {
        headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return (await res.json()) as T;
    } catch (err) {
      lastErr = err;
    } finally {
      clearTimeout(timeout);
    }
  }
  throw lastErr || new Error('All Radio Browser mirrors failed');
}

function mergeStations(curated: RadioStation[], live: RadioStation[]): RadioStation[] {
  const seenUrls = new Set<string>();
  const seenNames = new Set<string>();
  const out: RadioStation[] = [];

  for (const s of [...curated, ...live]) {
    const urlKey = normalizeUrl(s.streamUrl);
    const nameKey = s.name.trim().toLowerCase();
    if (!s.name.trim() || seenUrls.has(urlKey) || (s.curated === false && seenNames.has(nameKey))) {
      continue;
    }
    seenUrls.add(urlKey);
    seenNames.add(nameKey);
    out.push(s);
  }

  return out;
}

const TAG_SYNONYMS: Record<string, string[]> = {
  quran: ['quran', 'قرآن', 'islamic', 'quraan', 'koran'],
  news: ['news', 'أخبار', 'talk', 'info'],
  music: ['music', 'موسيقى', 'pop', 'hits', 'arabic', 'طرب'],
  classic: ['classic', 'classical', 'كلاسيك', 'طرب', 'oldies'],
  jazz: ['jazz', 'جاز', 'blues', 'soul'],
  sports: ['sport', 'sports', 'رياضة', 'football'],
  rock: ['rock', 'روك', 'indie', 'alternative'],
};

function matchesFilter(station: RadioStation, search: string, tag: string, minBitrate: number): boolean {
  if (minBitrate > 0 && station.bitrate < minBitrate) return false;

  if (tag && tag !== 'all') {
    const syns = TAG_SYNONYMS[tag] || [tag.toLowerCase()];
    const hay = `${station.name} ${station.nameEn || ''} ${station.tags.join(' ')}`.toLowerCase();
    if (!syns.some((kw) => hay.includes(kw))) return false;
  }

  if (search) {
    const q = search.toLowerCase();
    const hay = `${station.name} ${station.nameEn || ''} ${station.country} ${station.city || ''} ${station.frequency || ''} ${station.tags.join(' ')}`.toLowerCase();
    if (!hay.includes(q)) return false;
  }

  return true;
}

async function setupServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/countries', async (_req, res) => {
    try {
      if (countriesCache && countriesCache.expiresAt > Date.now()) {
        res.json({ countries: countriesCache.data });
        return;
      }

      const raw = await fetchRadioBrowser<RadioBrowserCountry[]>('/json/countries?order=stationcount&reverse=true&hidebroken=true');
      const seen = new Set<string>();
      const list: CountryInfo[] = [];

      for (const c of raw) {
        const code = (c.iso_3166_1 || '').toUpperCase();
        if (!code || code.length !== 2 || seen.has(code) || c.stationcount < 5) continue;
        seen.add(code);
        list.push({
          code,
          nameAr: COUNTRY_NAMES_AR[code] || c.name,
          nameEn: c.name,
          stationCount: c.stationcount,
        });
      }

      list.sort((a, b) => {
        const ia = ARAB_COUNTRY_PRIORITY.indexOf(a.code);
        const ib = ARAB_COUNTRY_PRIORITY.indexOf(b.code);
        if (ia !== -1 && ib !== -1) return ia - ib;
        if (ia !== -1) return -1;
        if (ib !== -1) return 1;
        return b.stationCount - a.stationCount;
      });

      countriesCache = { data: list, expiresAt: Date.now() + CACHE_TTL_MS };
      res.json({ countries: list });
    } catch {
      const fallback: CountryInfo[] = Object.entries(COUNTRY_NAMES_AR).map(([code, nameAr]) => ({
        code,
        nameAr,
        nameEn: code,
        stationCount: code === 'EG' ? 40 : 25,
      }));
      res.json({ countries: fallback });
    }
  });

  app.get('/api/stations', async (req, res) => {
    const scope = String(req.query.scope || 'all').slice(0, 20);
    const country = String(req.query.country || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
    const tag = String(req.query.tag || 'all').toLowerCase().trim().slice(0, 32);
    const search = String(req.query.search || '').trim().slice(0, 80);
    const minBitrate = Math.max(0, Math.min(320, Number(req.query.minBitrate) || 0));
    const limit = Math.max(10, Math.min(180, Number(req.query.limit) || 120));

    const cacheKey = `${scope}|${country}|${search.toLowerCase()}`;

    let baseList: RadioStation[] = [];
    if (scope === 'egypt' || country === 'EG') {
      baseList = CURATED_STATIONS.filter((s) => s.countryCode === 'EG');
    } else if (country) {
      baseList = CURATED_STATIONS.filter((s) => s.countryCode === country);
    } else {
      baseList = CURATED_STATIONS;
    }

    let fetchedLive: RadioStation[] = [];
    const cached = stationCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      fetchedLive = cached.data;
    } else {
      try {
        let rbPath = '';
        if (search) {
          rbPath = `/json/stations/search?name=${encodeURIComponent(search)}&order=bitrate&reverse=true&hidebroken=true&limit=90`;
          if (country) rbPath += `&countrycode=${encodeURIComponent(country)}`;
          else if (scope === 'egypt') rbPath += '&countrycode=EG';
        } else if (scope === 'egypt' || country === 'EG') {
          rbPath = '/json/stations/bycountrycodeexact/EG?order=votes&reverse=true&hidebroken=true&limit=140';
        } else if (country) {
          rbPath = `/json/stations/bycountrycodeexact/${encodeURIComponent(country)}?order=bitrate&reverse=true&hidebroken=true&limit=120`;
        } else {
          rbPath = '/json/stations/topvote/120?hidebroken=true';
        }

        const raw = await fetchRadioBrowser<RadioBrowserStation[]>(rbPath);
        fetchedLive = raw
          .filter((st) => st && st.lastcheckok === 1)
          .map(mapBrowserStation)
          .filter((x): x is RadioStation => x !== null)
          .sort((a, b) => (b.bitrate >= 128 ? 1 : 0) - (a.bitrate >= 128 ? 1 : 0) || (b.votes || 0) - (a.votes || 0));

        stationCache.set(cacheKey, { data: fetchedLive, expiresAt: Date.now() + CACHE_TTL_MS });
      } catch {
        // Fallback seamlessly to curated stations if upstream Radio Browser API is unreachable.
        fetchedLive = [];
      }
    }

    const merged = mergeStations(baseList, fetchedLive);
    const filtered = merged
      .filter((s) => !isKnownBrokenUrl(s.streamUrl) && matchesFilter(s, search, tag, minBitrate))
      .slice(0, limit);

    res.json({
      stations: filtered,
      total: filtered.length,
      source: fetchedLive.length > 0 ? 'live' : 'curated',
    });
  });

  app.get('/api/stream', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl || rawUrl.length > 1024) {
      res.status(400).json({ error: 'رابط البث غير صالح' });
      return;
    }

    const clientAbort = new AbortController();
    req.on('close', () => {
      if (!res.writableEnded) {
        clientAbort.abort();
      }
    });

    const connectTimer = setTimeout(() => {
      clientAbort.abort();
    }, 15000);

    try {
      let currentUrl = rawUrl;
      let upstreamRes: Response | null = null;

      for (let hop = 0; hop < 6; hop += 1) {
        const safeUrl = await assertSafePublicUrl(currentUrl);
        upstreamRes = await fetch(safeUrl.toString(), {
          method: 'GET',
          redirect: 'manual',
          signal: clientAbort.signal,
          headers: {
            'User-Agent': USER_AGENT,
            Accept: 'audio/*, application/ogg, application/octet-stream, */*',
            'Accept-Encoding': 'identity',
            'Icy-MetaData': '0',
          },
        });

        if (
          upstreamRes.status >= 300 &&
          upstreamRes.status < 400 &&
          upstreamRes.headers.get('location')
        ) {
          const nextLocation = upstreamRes.headers.get('location')!;
          currentUrl = new URL(nextLocation, safeUrl).toString();
          await upstreamRes.body?.cancel().catch(() => {});
          upstreamRes = null;
          continue;
        }
        break;
      }

      clearTimeout(connectTimer);

      if (!upstreamRes || !upstreamRes.ok || !upstreamRes.body) {
        brokenStreamCache.set(rawUrl.toLowerCase(), Date.now() + BROKEN_TTL_MS);
        res.status(502).json({ error: 'تعذّر الاتصال بمحطة البث' });
        return;
      }

      const contentType = (upstreamRes.headers.get('content-type') || 'audio/mpeg').toLowerCase();
      if (
        contentType.includes('text/html') ||
        contentType.includes('application/json') ||
        contentType.includes('application/javascript')
      ) {
        brokenStreamCache.set(rawUrl.toLowerCase(), Date.now() + BROKEN_TTL_MS);
        await upstreamRes.body.cancel().catch(() => {});
        res.status(415).json({ error: 'الرابط لا يمثل بثاً صوتياً مباشراً' });
        return;
      }

      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Content-Type', contentType.split(';')[0] || 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.status(200);

      const nodeStream = Readable.fromWeb(upstreamRes.body as Parameters<typeof Readable.fromWeb>[0]);
      nodeStream.on('error', () => {
        if (!res.writableEnded) {
          res.end();
        }
      });
      nodeStream.pipe(res);
    } catch (err) {
      clearTimeout(connectTimer);
      if (!res.headersSent) {
        const message = err instanceof Error ? err.message : '';
        if (
          message === 'INVALID_URL' ||
          message === 'UNSUPPORTED_PROTOCOL' ||
          message === 'CREDENTIALS_NOT_ALLOWED' ||
          message === 'BLOCKED_HOST' ||
          message === 'BLOCKED_IP'
        ) {
          res.status(400).json({ error: 'رابط البث غير مسموح به' });
          return;
        }
        res.status(502).json({ error: 'انتهى وقت الاتصال بالمحطة' });
      } else if (!res.writableEnded) {
        res.end();
      }
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname);
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          }
        },
      })
    );
    app.get(/^(?!\/api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Classic Radio server running on http://localhost:${PORT}`);
  });
}

setupServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
