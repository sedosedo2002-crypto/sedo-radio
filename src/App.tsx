import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EqualizerPanel } from './components/EqualizerPanel';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RecordingsPanel } from './components/RecordingsPanel';
import {
  Egypt3DIcon,
  Equalizer3DIcon,
  Globe3DIcon,
  Heart3DIcon,
  SculptedIconDefs,
  Tape3DIcon,
} from './components/SculptedIcons';
import { StationDirectory } from './components/StationDirectory';
import { VintageRadioConsole } from './components/VintageRadioConsole';
import { useRadioEngine } from './hooks/useRadioEngine';
import { fetchCountries, fetchStations } from './services/radioApi';
import type { CountryInfo, RadioStation, WorkspaceTab } from './types/radio';

const BACKDROP_URL = '/src/assets/images/vintage_studio_backdrop_1798386485949.jpg';
const FAVORITES_KEY = 'classic_radio_favorites_v1';
const LAST_STATION_KEY = 'classic_radio_last_station_v1';

function loadFavorites(): RadioStation[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RadioStation[]) : [];
  } catch {
    return [];
  }
}

const RETIRED_URL_FRAGMENTS = [
  'nrpstream.com',
  'live.radiomasr.net',
  'nrjaudio.fm/admp/mp3/nrj_egypt',
  'nebula.shoutca.st/radio/8160',
  's2.radio.co/s9e6372665',
  'live.wostreaming.net/direct/ppm-jazz24',
  'stream.radiojar.com/5t8x829ytzuv',
  'stream.zeno.fm/49y3z5q9n98uv',
  'n0a.radiojar.com/8s5u5tpdtwzuv',
  'n07.radiojar.com/8s5u5tpdtwzuv',
  'n04.radiojar.com/8s5u5tpdtwzuv',
  'n02.radiojar.com/8s5u5tpdtwzuv',
];

function loadLastStation(): RadioStation | null {
  try {
    const raw = localStorage.getItem(LAST_STATION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as RadioStation;
    const url = (parsed?.streamUrl || '').toLowerCase();
    if (!url || RETIRED_URL_FRAGMENTS.some((frag) => url.includes(frag))) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('egypt');
  const [favorites, setFavorites] = useState<RadioStation[]>(() => loadFavorites());
  const [initialStation] = useState<RadioStation | null>(() => loadLastStation());

  const [countries, setCountries] = useState<CountryInfo[]>([]);
  const [egyptStations, setEgyptStations] = useState<RadioStation[]>([]);
  const [worldStations, setWorldStations] = useState<RadioStation[]>([]);
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedTag, setSelectedTag] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [hqOnly, setHqOnly] = useState(false);

  const [isLoadingStations, setIsLoadingStations] = useState(true);
  const [stationsError, setStationsError] = useState<string | null>(null);

  const workspaceRef = useRef<HTMLDivElement | null>(null);

  const engine = useRadioEngine(initialStation);

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);

  // Persist favorites
  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  // Persist last active station
  useEffect(() => {
    if (!engine.currentStation) return;
    try {
      localStorage.setItem(LAST_STATION_KEY, JSON.stringify(engine.currentStation));
    } catch {
      // ignore
    }
  }, [engine.currentStation]);

  // Debounce search query
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchQuery), 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Load countries once
  useEffect(() => {
    fetchCountries()
      .then((list) => setCountries(list))
      .catch(() => {});
  }, []);

  // Load Egypt stations when needed
  useEffect(() => {
    if (activeTab !== 'egypt' && egyptStations.length > 0) return;
    let cancelled = false;
    setIsLoadingStations(true);
    setStationsError(null);
    fetchStations({
      scope: 'egypt',
      tag: activeTab === 'egypt' ? selectedTag : 'all',
      search: activeTab === 'egypt' ? debouncedSearch : '',
      minBitrate: activeTab === 'egypt' && hqOnly ? 128 : 0,
      limit: 140,
    })
      .then((res) => {
        if (cancelled) return;
        setEgyptStations(res.stations);
        setIsLoadingStations(false);
        // Auto-upgrade any previously saved favorites whose streamUrl changed
        setFavorites((prev) => {
          let changed = false;
          const byId = new Map(res.stations.map((s) => [s.id, s]));
          const next = prev.map((fav) => {
            const fresh = byId.get(fav.id);
            if (fresh && fresh.streamUrl !== fav.streamUrl) {
              changed = true;
              return fresh;
            }
            return fav;
          });
          return changed ? next : prev;
        });
      })
      .catch(() => {
        if (cancelled) return;
        setStationsError('تعذّر تحميل قائمة محطات مصر الآن. تحقق من الاتصال وحاول مجدداً.');
        setIsLoadingStations(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, debouncedSearch, egyptStations.length, hqOnly, selectedTag]);

  // Load World stations when activeTab === 'world'
  useEffect(() => {
    if (activeTab !== 'world') return;
    let cancelled = false;
    setIsLoadingStations(true);
    setStationsError(null);
    fetchStations({
      scope: 'world',
      country: selectedCountry || undefined,
      tag: selectedTag,
      search: debouncedSearch,
      minBitrate: hqOnly ? 128 : 0,
      limit: 140,
    })
      .then((res) => {
        if (cancelled) return;
        setWorldStations(res.stations);
        setIsLoadingStations(false);
      })
      .catch(() => {
        if (cancelled) return;
        setStationsError('تعذّر تحميل محطات العالم الآن. حاول مجدداً بعد لحظات.');
        setIsLoadingStations(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, debouncedSearch, hqOnly, selectedCountry, selectedTag]);

  // Default station for power button — always prefer freshest verified stream URL for matching ID
  const defaultStation = useMemo(() => {
    const current = engine.currentStation;
    if (current) {
      const fresh =
        egyptStations.find((s) => s.id === current.id) ||
        worldStations.find((s) => s.id === current.id);
      if (fresh) return fresh;
      // If cached curated ID was retired (e.g. broken Nile FM/Radio Masr/Mega/NRJ), pick first verified Egypt station
      if (!engine.isPowerOn && current.curated && egyptStations.length > 0 && !egyptStations.some((s) => s.id === current.id) && current.countryCode === 'EG') {
        return egyptStations[0];
      }
      return current;
    }
    return egyptStations[0] || worldStations[0] || favorites[0] || null;
  }, [egyptStations, engine.currentStation, engine.isPowerOn, favorites, worldStations]);

  // Active navigable station list for prev/next tuning knobs
  const activePlaylist = useMemo(() => {
    if (activeTab === 'world' && worldStations.length > 0) return worldStations;
    if (activeTab === 'favorites' && favorites.length > 0) return favorites;
    if (egyptStations.length > 0) return egyptStations;
    return worldStations;
  }, [activeTab, egyptStations, favorites, worldStations]);

  const tuneByOffset = useCallback(
    (offset: number) => {
      if (!activePlaylist.length) return;
      const idx = engine.currentStation
        ? activePlaylist.findIndex((s) => s.id === engine.currentStation?.id)
        : -1;
      const nextIdx =
        idx === -1
          ? offset > 0
            ? 0
            : activePlaylist.length - 1
          : (idx + offset + activePlaylist.length) % activePlaylist.length;
      engine.playStation(activePlaylist[nextIdx]);
    },
    [activePlaylist, engine]
  );

  const handleToggleFavorite = useCallback((station: RadioStation) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === station.id);
      if (exists) return prev.filter((f) => f.id !== station.id);
      return [station, ...prev];
    });
  }, []);

  const handleStationClick = useCallback(
    (station: RadioStation) => {
      if (
        engine.currentStation?.id === station.id &&
        engine.isPowerOn &&
        (engine.status === 'playing' || engine.status === 'buffering')
      ) {
        engine.togglePlayPause(station);
      } else {
        engine.playStation(station);
      }
    },
    [engine]
  );

  const navigateTab = useCallback((tab: WorkspaceTab) => {
    setActiveTab(tab);
    setSearchQuery('');
    setDebouncedSearch('');
    setSelectedTag('all');
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const isPlaying =
    engine.isPowerOn && (engine.status === 'playing' || engine.status === 'buffering');

  const navItems: { id: WorkspaceTab; label: string; count?: number; icon: React.ReactNode }[] = [
    { id: 'egypt', label: 'محطات مصر', icon: <Egypt3DIcon className="h-5 w-5" /> },
    { id: 'world', label: 'محطات العالم', icon: <Globe3DIcon className="h-5 w-5" /> },
    {
      id: 'favorites',
      label: 'المفضلة',
      count: favorites.length,
      icon: <Heart3DIcon className="h-5 w-5" active={activeTab === 'favorites' || favorites.length > 0} />,
    },
    { id: 'equalizer', label: 'الإكولايزر', icon: <Equalizer3DIcon className="h-5 w-5" /> },
    {
      id: 'recordings',
      label: 'التسجيلات',
      count: engine.recordings.length,
      icon: <Tape3DIcon className="h-5 w-5" />,
    },
  ];

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#120d0a] text-[#f4eadb]">
      {/* Global 3D SVG Icon Gradient Definitions */}
      <SculptedIconDefs />

      {/* Moody Mid-Century Listening Room Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center"
        style={{
          backgroundImage: `linear-gradient(180deg, rgba(16,10,6,0.72) 0%, rgba(18,11,7,0.82) 52%, rgba(12,8,5,0.96) 100%), url("${BACKDROP_URL}")`,
        }}
      />

      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Clean 3-Zone Top Bar */}
        <header className="border-b border-amber-200/12 bg-[#140e0a]/75 backdrop-blur-md">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
            {/* Zone 1: Single-line brand wordmark */}
            <a
              href="#top"
              dir="ltr"
              className="font-display text-2xl font-bold tracking-wide text-[#f4dca8] whitespace-nowrap shrink-0"
            >
              sedo radio
            </a>

            {/* Zone 2: Concise single-line navigation links */}
            <nav className="hidden items-center gap-6 text-sm font-medium text-[#d4c2a3] md:flex">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTab(item.id)}
                  className={`whitespace-nowrap shrink-0 border-b-2 pb-0.5 transition-colors ${
                    activeTab === item.id
                      ? 'border-amber-400 text-amber-200'
                      : 'border-transparent hover:text-amber-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            {/* Zone 3: 1 Primary Action */}
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (engine.isRecording) {
                    engine.stopRecording();
                    setActiveTab('recordings');
                  } else if (isPlaying) {
                    engine.startRecording();
                  } else {
                    engine.togglePower(defaultStation);
                  }
                }}
                className="btn-brass-key rounded-lg px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0"
              >
                {engine.isRecording ? 'إيقاف وحفظ التسجيل' : isPlaying ? 'بدء التسجيل' : 'تشغيل الراديو'}
              </button>
            </div>
          </div>
        </header>

        {/* Main Studio Stage */}
        <main id="top" className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-7 sm:px-6 sm:py-9">
          {/* Centerpiece Classic Walnut Tabletop Radio Console */}
          <div ref={workspaceRef}>
            <VintageRadioConsole
              station={defaultStation}
              isPowerOn={engine.isPowerOn}
              status={engine.status}
              errorMessage={engine.errorMessage}
              usingDirectFallback={engine.usingDirectFallback}
              volume={engine.volume}
              isMuted={engine.isMuted}
              isFavorite={Boolean(defaultStation && favoriteIds.has(defaultStation.id))}
              presetFavorites={favorites.slice(0, 6)}
              isRecording={engine.isRecording}
              isRecordingPaused={engine.isRecordingPaused}
              recordingSeconds={engine.recordingSeconds}
              activeTab={activeTab}
              favoritesCount={favorites.length}
              recordingsCount={engine.recordings.length}
              analyserRef={engine.analyserRef}
              onSelectTab={(tab) => setActiveTab(tab)}
              onTogglePower={() => engine.togglePower(defaultStation)}
              onTogglePlayPause={() => engine.togglePlayPause(defaultStation)}
              onPrevStation={() => tuneByOffset(-1)}
              onNextStation={() => tuneByOffset(1)}
              onToggleFavorite={() => defaultStation && handleToggleFavorite(defaultStation)}
              onSelectPreset={(st) => engine.playStation(st)}
              onVolumeChange={engine.setVolume}
              onToggleMute={engine.toggleMute}
              onStartRecording={engine.startRecording}
              onPauseResumeRecording={engine.pauseOrResumeRecording}
              onStopRecording={engine.stopRecording}
            />
          </div>

          {/* Active Workspace Panel */}
          <div className="mx-auto mt-7 max-w-[1060px]">
            {activeTab === 'equalizer' ? (
              <EqualizerPanel
                eqEnabled={engine.eqEnabled}
                eqGains={engine.eqGains}
                eqPresetId={engine.eqPresetId}
                preampDb={engine.preampDb}
                usingDirectFallback={engine.usingDirectFallback}
                isPowerOn={engine.isPowerOn}
                analyserRef={engine.analyserRef}
                onToggleEnabled={engine.setEqEnabled}
                onBandChange={engine.setEqBandGain}
                onApplyPreset={engine.applyEqPreset}
                onPreampChange={engine.setPreampDb}
                onReset={engine.resetEq}
              />
            ) : activeTab === 'recordings' ? (
              <RecordingsPanel
                recordings={engine.recordings}
                onDelete={(id) => {
                  engine.deleteRecording(id);
                }}
              />
            ) : (
              <StationDirectory
                mode={activeTab}
                stations={
                  activeTab === 'egypt'
                    ? egyptStations
                    : activeTab === 'world'
                    ? worldStations
                    : favorites
                }
                countries={countries}
                selectedCountry={selectedCountry}
                selectedTag={selectedTag}
                searchQuery={searchQuery}
                hqOnly={hqOnly}
                isLoading={activeTab === 'favorites' ? false : isLoadingStations}
                error={activeTab === 'favorites' ? null : stationsError}
                currentStationId={engine.currentStation?.id || null}
                isPowerOn={engine.isPowerOn}
                isPlaying={isPlaying}
                favoriteIds={favoriteIds}
                onSelectCountry={setSelectedCountry}
                onSelectTag={setSelectedTag}
                onSearchChange={setSearchQuery}
                onToggleHqOnly={setHqOnly}
                onPlayStation={handleStationClick}
                onToggleFavorite={handleToggleFavorite}
              />
            )}
          </div>
        </main>

        {/* Quiet Minimal Footer with Phone Install Button */}
        <footer className="mt-10 border-t border-amber-200/10 py-5 text-center text-xs text-[#9c886a]">
          <div className="mx-auto flex max-w-[1060px] flex-wrap items-center justify-center gap-4 px-4">
            <span>
              <span dir="ltr" className="font-semibold text-[#cbb58e]">sedo radio</span> · إذاعات مصر والعالم المباشرة · تُحفظ المفضلة والتسجيلات محلياً في جهازك
            </span>
            <PWAInstallButton />
          </div>
        </footer>
      </div>
    </div>
  );
}
