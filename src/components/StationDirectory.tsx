import { useState, type FC } from 'react';
import { Search } from 'lucide-react';
import type { CountryInfo, RadioStation } from '../types/radio';
import {
  Egypt3DIcon,
  Globe3DIcon,
  Heart3DIcon,
  Pause3DIcon,
  Play3DIcon,
} from './SculptedIcons';

const GENRE_FILTERS = [
  { id: 'all', label: 'الكل' },
  { id: 'quran', label: 'قرآن كريم' },
  { id: 'news', label: 'أخبار' },
  { id: 'music', label: 'موسيقى ومنوعات' },
  { id: 'classic', label: 'طرب وكلاسيك' },
  { id: 'sports', label: 'رياضة' },
  { id: 'jazz', label: 'جاز' },
];

interface StationDirectoryProps {
  mode: 'egypt' | 'world' | 'favorites';
  stations: RadioStation[];
  countries: CountryInfo[];
  selectedCountry: string;
  selectedTag: string;
  searchQuery: string;
  hqOnly: boolean;
  isLoading: boolean;
  error: string | null;
  currentStationId: string | null;
  isPowerOn: boolean;
  isPlaying: boolean;
  favoriteIds: Set<string>;
  onSelectCountry: (code: string) => void;
  onSelectTag: (tag: string) => void;
  onSearchChange: (q: string) => void;
  onToggleHqOnly: (hq: boolean) => void;
  onPlayStation: (station: RadioStation) => void;
  onToggleFavorite: (station: RadioStation) => void;
}

const StationAvatar: FC<{ station: RadioStation }> = ({ station }) => {
  const [failed, setFailed] = useState(false);
  const letter = station.name.trim().charAt(0) || 'ر';

  if (station.favicon && !failed) {
    return (
      <img
        src={station.favicon}
        alt={station.name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-11 w-11 shrink-0 rounded-xl border border-amber-200/20 bg-[#1a130e] object-cover"
      />
    );
  }

  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-gradient-to-br from-[#3d2c1e] to-[#1a120c] font-display text-lg font-bold text-amber-200 shadow-inner">
      {letter}
    </div>
  );
};

export const StationDirectory: FC<StationDirectoryProps> = ({
  mode,
  stations,
  countries,
  selectedCountry,
  selectedTag,
  searchQuery,
  hqOnly,
  isLoading,
  error,
  currentStationId,
  isPowerOn,
  isPlaying,
  favoriteIds,
  onSelectCountry,
  onSelectTag,
  onSearchChange,
  onToggleHqOnly,
  onPlayStation,
  onToggleFavorite,
}) => {
  const heading =
    mode === 'egypt'
      ? 'إذاعات مصر الكاملة'
      : mode === 'favorites'
      ? 'المحطات المفضلة'
      : 'إذاعات العالم';

  const subtitle =
    mode === 'egypt'
      ? 'محطات القرآن الكريم، البرنامج العام، نجوم، نايل، 9090، راديو مصر، الإسكندرية، أم كلثوم، وأكثر.'
      : mode === 'favorites'
      ? 'تُربط أول 6 محطات مفضلة تلقائياً بأزرار الذاكرة النحاسية (1–6) في واجهة الراديو.'
      : 'تصفح آلاف المحطات المباشرة من الدول العربية والعالم بجودة بث نقية.';

  return (
    <div className="brass-frame rounded-[20px] p-[2px]">
      <div className="bakelite-panel rounded-[18px] p-4 sm:p-5">
        {/* Section Heading */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-amber-200/12 pb-3">
          <div className="flex items-center gap-3">
            {mode === 'egypt' ? (
              <Egypt3DIcon className="h-9 w-9 shrink-0" />
            ) : mode === 'favorites' ? (
              <Heart3DIcon className="h-9 w-9 shrink-0" active />
            ) : (
              <Globe3DIcon className="h-9 w-9 shrink-0" />
            )}
            <div>
              <h3 className="font-display text-2xl font-bold text-[#f6e7c8]">{heading}</h3>
              <p className="text-xs text-[#bfa984]">{subtitle}</p>
            </div>
          </div>

          <div className="font-mono-num text-xs text-[#cbb692]">
            {isLoading ? 'جاري التحديث…' : `${stations.length} محطة`}
          </div>
        </div>

        {/* Search & Country Controls */}
        {mode !== 'favorites' && (
          <div className="mt-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_240px_auto]">
              <div className="relative">
                <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#a89069]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={
                    mode === 'egypt'
                      ? 'ابحث باسم المحطة أو التردد (مثال: قرآن، نجوم، 9090)...'
                      : 'ابحث في إذاعات العالم بالاسم أو المدينة أو النوع...'
                  }
                  className="h-11 w-full rounded-xl border border-amber-200/20 bg-black/45 pr-10 pl-4 text-sm text-[#f4e8d3] placeholder:text-[#867256] focus:border-amber-400/60 focus:outline-none"
                />
              </div>

              {mode === 'world' && (
                <select
                  value={selectedCountry}
                  onChange={(e) => onSelectCountry(e.target.value)}
                  aria-label="اختيار الدولة"
                  className="h-11 rounded-xl border border-amber-200/20 bg-[#1a130e] px-3.5 text-sm text-[#f4e8d3] focus:border-amber-400/60 focus:outline-none"
                >
                  <option value="">كل دول العالم (الأعلى جودة)</option>
                  {countries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.nameAr} ({c.stationCount})
                    </option>
                  ))}
                </select>
              )}

              <button
                type="button"
                onClick={() => onToggleHqOnly(!hqOnly)}
                className={`btn-sculpted flex h-11 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold whitespace-nowrap ${
                  hqOnly ? 'border-emerald-400/55 text-emerald-300' : 'text-[#cbb692]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-2.5 w-2.5 rounded-full ${hqOnly ? 'lamp-emerald-on' : 'lamp-emerald-off'}`}
                />
                <span>جودة عالية (128+ kbps)</span>
              </button>
            </div>

            {/* Genre Filter Bar */}
            <div className="flex flex-wrap items-center gap-1.5">
              {GENRE_FILTERS.map((g) => {
                const active = selectedTag === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onSelectTag(g.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? 'btn-brass-key btn-brass-key-active'
                        : 'btn-sculpted text-[#d7c5a6] hover:text-amber-200'
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Loading / Error / Empty / Compact Scrollable Station Frame */}
        <div className="mt-3.5">
          {error && (
            <div className="rounded-xl border border-red-400/30 bg-red-950/40 px-4 py-2.5 text-sm text-red-100">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="grid max-h-[310px] grid-cols-1 gap-2 overflow-y-auto rounded-xl border border-amber-200/12 bg-black/30 p-2.5 md:grid-cols-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-[58px] animate-pulse rounded-lg border border-amber-200/10 bg-[#221912]/60"
                />
              ))}
            </div>
          ) : stations.length === 0 ? (
            <div className="rounded-2xl border border-amber-200/12 bg-black/30 px-6 py-8 text-center">
              <div className="mx-auto mb-2 flex justify-center">
                {mode === 'favorites' ? (
                  <Heart3DIcon className="h-10 w-10 opacity-60" />
                ) : (
                  <Globe3DIcon className="h-10 w-10 opacity-60" />
                )}
              </div>
              <p className="text-sm font-semibold text-[#e6d5b8]">
                {mode === 'favorites'
                  ? 'لا توجد محطات في المفضلة بعد.'
                  : 'لم يتم العثور على محطات مطابقة لبحثك.'}
              </p>
              <p className="mt-1 text-xs text-[#a18b6a]">
                {mode === 'favorites'
                  ? 'اضغط على أيقونة القلب المجسمة بجانب أي محطة لإضافتها هنا.'
                  : 'جرّب تغيير كلمة البحث أو اختيار دولة أو تصنيف آخر.'}
              </p>
            </div>
          ) : (
            <div className="max-h-[310px] overflow-y-auto rounded-xl border border-amber-200/15 bg-black/35 p-2.5 shadow-inner sm:max-h-[340px]">
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {stations.map((st, idx) => {
                  const isCurrent = currentStationId === st.id && isPowerOn;
                  const isFav = favoriteIds.has(st.id);
                  return (
                    <div
                      key={st.id}
                      className={`group flex items-center justify-between gap-2.5 rounded-lg border px-3 py-2 transition-all duration-150 ${
                        isCurrent
                          ? 'border-emerald-400/50 bg-[#1a241b]/80 shadow-[0_0_16px_rgba(32,201,88,0.12)]'
                          : 'border-amber-200/12 bg-[#1c150f]/85 hover:border-amber-300/35 hover:bg-[#241b13]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onPlayStation(st)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-right focus-visible:outline-none"
                      >
                        <StationAvatar station={st} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-1.5">
                            <span
                              className={`text-sm font-semibold leading-snug break-words ${
                                isCurrent ? 'text-emerald-200' : 'text-[#f3e6ce] group-hover:text-amber-100'
                              }`}
                            >
                              {st.name}
                            </span>
                            {mode === 'favorites' && idx < 6 && (
                              <span className="font-mono-num shrink-0 text-[10px] font-semibold text-amber-300">
                                [ذاكرة {idx + 1}]
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-[#b49f7d]">
                            <span>{st.country}</span>
                            {st.frequency && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-num text-amber-300/90">{st.frequency}</span>
                              </>
                            )}
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-num">{st.bitrate} kbps</span>
                            {isCurrent && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-emerald-300">يعمل</span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(st)}
                          className="btn-sculpted flex h-9 w-9 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                          title={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                          aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                        >
                          <Heart3DIcon className="h-4.5 w-4.5" active={isFav} />
                        </button>

                        <button
                          type="button"
                          onClick={() => onPlayStation(st)}
                          className="btn-sculpted flex h-9 w-9 items-center justify-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                          title={isCurrent && isPlaying ? 'إيقاف مؤقت' : 'تشغيل المحطة'}
                          aria-label={isCurrent && isPlaying ? 'إيقاف مؤقت' : 'تشغيل المحطة'}
                        >
                          {isCurrent && isPlaying ? (
                            <Pause3DIcon className="h-5 w-5" />
                          ) : (
                            <Play3DIcon className="h-5 w-5" active={isCurrent} />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
