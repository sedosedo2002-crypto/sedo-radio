import type { CountryInfo, RadioStation } from '../types/radio';

export interface FetchStationsParams {
  scope?: 'egypt' | 'world' | 'all';
  country?: string;
  tag?: string;
  search?: string;
  minBitrate?: number;
  limit?: number;
}

export interface FetchStationsResponse {
  stations: RadioStation[];
  total: number;
  source: 'live' | 'curated';
}

export async function fetchStations(params: FetchStationsParams): Promise<FetchStationsResponse> {
  const qs = new URLSearchParams();
  if (params.scope) qs.set('scope', params.scope);
  if (params.country) qs.set('country', params.country);
  if (params.tag && params.tag !== 'all') qs.set('tag', params.tag);
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.minBitrate && params.minBitrate > 0) qs.set('minBitrate', String(params.minBitrate));
  if (params.limit) qs.set('limit', String(params.limit));

  const res = await fetch(`/api/stations?${qs.toString()}`);
  if (!res.ok) {
    throw new Error('فشل تحميل قائمة المحطات');
  }
  return (await res.json()) as FetchStationsResponse;
}

export async function fetchCountries(): Promise<CountryInfo[]> {
  const res = await fetch('/api/countries');
  if (!res.ok) {
    throw new Error('فشل تحميل قائمة الدول');
  }
  const data = (await res.json()) as { countries: CountryInfo[] };
  return data.countries || [];
}

export function getProxiedStreamUrl(streamUrl: string): string {
  return `/api/stream?url=${encodeURIComponent(streamUrl)}`;
}
