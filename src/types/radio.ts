export interface RadioStation {
  id: string;
  name: string;
  nameEn?: string;
  streamUrl: string;
  country: string;
  countryCode: string;
  city?: string;
  frequency?: string;
  band?: 'FM' | 'MW' | 'SW' | 'WEB';
  bitrate: number;
  codec?: string;
  tags: string[];
  favicon?: string;
  votes?: number;
  curated?: boolean;
}

export interface CountryInfo {
  code: string;
  nameAr: string;
  nameEn: string;
  stationCount: number;
}

export interface EQBandConfig {
  freq: number;
  label: string;
  gain: number;
}

export interface EQPreset {
  id: string;
  nameAr: string;
  gains: number[];
}

export interface RecordingItem {
  id: string;
  stationId: string;
  stationName: string;
  stationCountry: string;
  frequency: string;
  mimeType: string;
  extension: string;
  sizeBytes: number;
  durationSec: number;
  createdAt: number;
  blob: Blob;
}

export type StreamStatus =
  | 'idle'
  | 'connecting'
  | 'playing'
  | 'paused'
  | 'buffering'
  | 'error';

export type WorkspaceTab = 'egypt' | 'world' | 'favorites' | 'equalizer' | 'recordings';

export const EQ_BANDS: { freq: number; label: string }[] = [
  { freq: 32, label: '32Hz' },
  { freq: 64, label: '64Hz' },
  { freq: 125, label: '125Hz' },
  { freq: 250, label: '250Hz' },
  { freq: 500, label: '500Hz' },
  { freq: 1000, label: '1kHz' },
  { freq: 2000, label: '2kHz' },
  { freq: 4000, label: '4kHz' },
  { freq: 8000, label: '8kHz' },
  { freq: 16000, label: '16kHz' },
];

export const EQ_PRESETS: EQPreset[] = [
  { id: 'vintage', nameAr: 'دفء كلاسيكي', gains: [2.5, 3, 2, 1, 0, -0.5, 1, 1.5, -1, -2] },
  { id: 'flat', nameAr: 'طبيعي', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  { id: 'quran', nameAr: 'قرآن ووضوح', gains: [-2, -1, 0, 2, 3.5, 4, 3, 2, 0.5, -1] },
  { id: 'tarab', nameAr: 'طرب وموسيقى عربية', gains: [2, 3, 2, 1, 1.5, 2, 2.5, 3, 2, 1] },
  { id: 'voice', nameAr: 'أخبار وصوت', gains: [-3, -2, -1, 1.5, 4, 4.5, 3, 1.5, 0, -1] },
  { id: 'bass', nameAr: 'باس عميق', gains: [6, 5.5, 4, 2, 0, 0, 1, 1.5, 2, 1.5] },
  { id: 'jazz', nameAr: 'جاز', gains: [3, 2.5, 1, 1.5, -1, -1, 0, 2, 3, 3.5] },
  { id: 'rock', nameAr: 'روك', gains: [4.5, 3.5, 2, -1, -1.5, 0.5, 2.5, 3.5, 4, 4] },
];
