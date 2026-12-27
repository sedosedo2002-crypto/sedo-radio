import { useEffect, useMemo, useRef, type FC } from 'react';
import { formatDuration } from '../services/recordingsStore';
import type { RadioStation, StreamStatus, WorkspaceTab } from '../types/radio';
import { Heart3DIcon } from './SculptedIcons';

interface VintageRadioConsoleProps {
  station: RadioStation | null;
  isPowerOn: boolean;
  status: StreamStatus;
  errorMessage: string | null;
  usingDirectFallback: boolean;
  volume: number;
  isMuted: boolean;
  isFavorite: boolean;
  presetFavorites: RadioStation[];
  isRecording: boolean;
  isRecordingPaused: boolean;
  recordingSeconds: number;
  activeTab: WorkspaceTab;
  favoritesCount: number;
  recordingsCount: number;
  analyserRef: React.MutableRefObject<AnalyserNode | null>;
  onSelectTab: (tab: WorkspaceTab) => void;
  onTogglePower: () => void;
  onTogglePlayPause: () => void;
  onPrevStation: () => void;
  onNextStation: () => void;
  onToggleFavorite: () => void;
  onSelectPreset: (station: RadioStation) => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onStartRecording: () => void;
  onPauseResumeRecording: () => void;
  onStopRecording: () => void;
}

interface SchaubKnobProps {
  topLabel: string;
  bottomValue: string;
  rotationDeg: number;
  isPowerOn: boolean;
  onStepDelta: (delta: number) => void;
  onWheelDelta: (deltaY: number) => void;
  onCenterClick?: () => void;
  title: string;
}

/**
 * Authentic Schaub-Lorenz recessed dial knob:
 * fluted dark brown bakelite outer ring + raised brushed champagne-gold center dome.
 */
const SchaubKnob: FC<SchaubKnobProps> = ({
  topLabel,
  bottomValue,
  rotationDeg,
  isPowerOn,
  onStepDelta,
  onWheelDelta,
  onCenterClick,
  title,
}) => {
  const dragRef = useRef<{ active: boolean; lastY: number; accum: number }>({
    active: false,
    lastY: 0,
    accum: 0,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current = { active: true, lastY: e.clientY, accum: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dy = dragRef.current.lastY - e.clientY;
    dragRef.current.lastY = e.clientY;
    dragRef.current.accum += dy;
    if (Math.abs(dragRef.current.accum) >= 6) {
      const steps = Math.trunc(dragRef.current.accum / 6);
      dragRef.current.accum -= steps * 6;
      onStepDelta(steps);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col items-center gap-1.5 select-none">
      {/* Small gold framed vintage label box above knob */}
      <div className="border border-[#c5ad73]/60 bg-black/70 px-2 py-0.5 text-[9px] font-semibold tracking-wider text-[#dfd0a8] whitespace-nowrap">
        {topLabel}
      </div>

      {/* Outer glossy gold mounting ring & ribbed knob */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={(e) => {
          e.preventDefault();
          onWheelDelta(e.deltaY);
        }}
        role="slider"
        aria-label={topLabel}
        aria-valuenow={Math.round(rotationDeg)}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
            e.preventDefault();
            onStepDelta(1);
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
            e.preventDefault();
            onStepDelta(-1);
          }
        }}
        title={title}
        className="schaub-red-glow-ring relative flex h-[74px] w-[74px] cursor-grab items-center justify-center rounded-full border-2 border-red-500 bg-black/65 p-1 active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-300 sm:h-[86px] sm:w-[86px]"
      >
        <div
          className="schaub-knob-skirt relative flex h-full w-full items-center justify-center rounded-full transition-transform duration-150 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{ transform: `rotate(${rotationDeg}deg)` }}
        >
          {/* Small pointer notch */}
          <span
            aria-hidden="true"
            className={`absolute left-1/2 top-1 h-2.5 w-[3px] -translate-x-1/2 rounded-full ${
              isPowerOn ? 'bg-[#ffe39c] shadow-[0_0_6px_#ffd46e]' : 'bg-[#7d6d4d]'
            }`}
          />

          {/* Brushed Champagne-Gold Center Cap */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onCenterClick?.();
            }}
            onPointerDown={(e) => e.stopPropagation()}
            title={title}
            className="schaub-knob-gold h-[42px] w-[42px] rounded-full border border-[#5e4a20]/80 transition-transform duration-100 active:scale-95 focus-visible:outline-none sm:h-[50px] sm:w-[50px]"
            aria-label={title}
          >
            <span className="sr-only">{topLabel}</span>
          </button>
        </div>
      </div>

      <div className="font-mono-num text-[10px] font-medium text-[#cbb88e]">{bottomValue}</div>
    </div>
  );
};

function computeNeedlePercent(station: RadioStation | null): number {
  if (!station) return 24;
  const freqStr = station.frequency || '';
  const match = freqStr.match(/(\d+(?:\.\d+)?)/);
  const num = match ? Number(match[1]) : 98.2;
  if (freqStr.includes('MW') || station.band === 'MW') {
    const pct = ((num - 530) / (1620 - 530)) * 84 + 8;
    return Math.max(6, Math.min(94, pct));
  }
  if (freqStr.includes('SW') || station.band === 'SW') {
    const pct = ((num - 5900) / (17500 - 5900)) * 84 + 8;
    return Math.max(6, Math.min(94, pct));
  }
  const pct = ((num - 87.5) / (108.0 - 87.5)) * 84 + 8;
  return Math.max(6, Math.min(94, pct));
}

export const VintageRadioConsole: FC<VintageRadioConsoleProps> = ({
  station,
  isPowerOn,
  status,
  errorMessage,
  usingDirectFallback,
  volume,
  isMuted,
  isFavorite,
  presetFavorites,
  isRecording,
  isRecordingPaused,
  recordingSeconds,
  activeTab,
  favoritesCount,
  recordingsCount,
  analyserRef,
  onSelectTab,
  onTogglePower,
  onTogglePlayPause,
  onPrevStation,
  onNextStation,
  onToggleFavorite,
  onSelectPreset,
  onVolumeChange,
  onToggleMute,
  onStartRecording,
  onPauseResumeRecording,
  onStopRecording,
}) => {
  const magicEyeGlowRef = useRef<HTMLDivElement | null>(null);
  const needlePercent = useMemo(() => computeNeedlePercent(station), [station]);
  const isPlaying = isPowerOn && (status === 'playing' || status === 'buffering');
  const effectiveVolume = isMuted ? 0 : volume;
  const volumeRotation = -135 + effectiveVolume * 270;
  const tuningRotation = -135 + (needlePercent / 100) * 270;

  // Live audio reactivity for the vertical EM80 emerald magic-eye tube
  useEffect(() => {
    const el = magicEyeGlowRef.current;
    if (!el) return;
    let rafId = 0;
    const data = new Uint8Array(64);
    let phase = 0;

    const tick = () => {
      if (!isPowerOn) {
        el.style.transform = 'scale(1)';
        el.style.opacity = '0.92';
        el.style.filter = 'brightness(0.75)';
      } else {
        let energy = 1;
        const analyser = analyserRef.current;
        if (analyser && isPlaying && !usingDirectFallback) {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < 20; i += 1) sum += data[i];
          energy = 0.92 + Math.min(0.28, (sum / (20 * 255)) * 0.55);
        } else if (isPlaying) {
          phase += 0.1;
          energy = 1 + Math.sin(phase) * 0.08;
        }
        el.style.transform = 'scale(1)';
        el.style.opacity = '1';
        el.style.filter = `brightness(${energy.toFixed(2)})`;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [analyserRef, isPlaying, isPowerOn, usingDirectFallback]);

  const statusText = !isPowerOn
    ? 'مغلق'
    : status === 'playing'
    ? 'يبث الآن'
    : status === 'connecting'
    ? 'جاري الاتصال…'
    : status === 'buffering'
    ? 'تحميل الإشارة…'
    : status === 'paused'
    ? 'إيقاف مؤقت'
    : status === 'error'
    ? 'تعذّر الاتصال'
    : 'جاهز';

  return (
    <section aria-label="جهاز الراديو الكلاسيكي sedo radio" className="mx-auto w-full max-w-[1000px]">
      {/* Authentic 1950s Schaub-Lorenz Glossy Mahogany Cabinet */}
      <div className="relative">
        <div className="schaub-wood-cabinet relative overflow-hidden rounded-t-[30px] rounded-b-[16px] px-5 pt-7 pb-4 sm:px-9 sm:pt-9 sm:pb-5">
          {/* Iconic Double Brass Edge Pinstripes on Left & Right Edges */}
          <span aria-hidden="true" className="schaub-side-trim pointer-events-none absolute top-0 bottom-0 left-2.5 w-[7px] opacity-90 sm:left-3.5" />
          <span aria-hidden="true" className="schaub-side-trim pointer-events-none absolute top-0 bottom-0 right-2.5 w-[7px] opacity-90 sm:right-3.5" />

          {/* Unified Thick Sculpted Champagne-Gold Bezel Wrapping Speaker Grille + Glass Dial + Piano Keys */}
          <div className="champagne-frame relative rounded-[24px] p-[9px] sm:p-[13px]">
            <div className="overflow-hidden rounded-[16px] bg-[#140e0a]">
              {/* UPPER HALF: Authentic Large Champagne Diamond-Lattice Woven Speaker Grille */}
              <div className="diamond-speaker-cloth relative h-[165px] w-full sm:h-[215px] md:h-[240px]">
                {/* Top Aligned Row on Speaker Grille: Green Lamp (LEFT) & Raised Gold sedo radio Name (RIGHT) */}
                <div
                  dir="ltr"
                  className="relative z-10 flex items-center justify-between px-4 pt-3.5 sm:px-6 sm:pt-5"
                >
                  {/* Upper-LEFT Glowing Emerald Green Lamp */}
                  <button
                    type="button"
                    onClick={onTogglePower}
                    title={isPowerOn ? 'لمبة التشغيل الخضراء (تعمل)' : 'اضغط لتشغيل الراديو'}
                    aria-label={isPowerOn ? 'إيقاف تشغيل الراديو' : 'تشغيل الراديو'}
                    className="group flex items-center gap-2 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  >
                    <div className="champagne-frame flex h-10 w-10 items-center justify-center rounded-full p-[3px] shadow-[0_6px_14px_rgba(0,0,0,0.85)] transition-transform duration-150 group-active:scale-95 sm:h-11 sm:w-11">
                      <div
                        ref={magicEyeGlowRef}
                        className={`h-full w-full origin-center rounded-full transition-all duration-300 ${
                          isPowerOn ? 'lamp-emerald-on' : 'lamp-emerald-off'
                        }`}
                      />
                    </div>
                  </button>

                  {/* Upper-RIGHT Embossed Raised Gold Nameplate (Arabella script style) */}
                  <div
                    dir="ltr"
                    className="gold-embossed-nameplate select-none text-3xl tracking-normal sm:text-5xl md:text-[54px]"
                  >
                    Sedo Radio
                  </div>
                </div>

                {/* Subtle centered warm glow halo when powered on */}
                {isPowerOn && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(245,198,108,0.18)_0%,transparent_68%)]"
                  />
                )}
              </div>

              {/* Sculpted Horizontal Double Champagne Dividing Bar */}
              <div aria-hidden="true" className="champagne-divider h-[10px] w-full sm:h-[13px]" />

              {/* LOWER HALF: Glossy Black Glass Frequency Dial flanked by Left & Right Knobs */}
              <div
                dir="ltr"
                className={`relative overflow-hidden px-3 py-3.5 transition-all duration-500 sm:px-5 sm:py-4 ${
                  isPowerOn ? 'schaub-glass-dial-on' : 'schaub-glass-dial-off'
                }`}
              >
                {/* Glass diagonal specular reflection */}
                <div aria-hidden="true" className="glass-reflection absolute inset-0" />

                {/* Fine horizontal gold dial grid lines in background (authentic German dial look) */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col justify-evenly opacity-20">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <span key={idx} className="h-px w-full bg-[#e6cf94]" />
                  ))}
                </div>

                {/* 3-Column Classic Dial Interior: [Left Knob + Magic Eye] | [Center Glass Scale] | [70/32 Badge + Right Knob] */}
                <div className="relative z-10 grid grid-cols-[auto_1fr_auto] items-center gap-2 sm:gap-4">
                  {/* LEFT KNOB */}
                  <div className="flex items-center">
                    <SchaubKnob
                      topLabel="الصوت"
                      bottomValue={`${Math.round(effectiveVolume * 100)}%`}
                      rotationDeg={volumeRotation}
                      isPowerOn={isPowerOn}
                      onStepDelta={(steps) => onVolumeChange(volume + steps * 0.04)}
                      onWheelDelta={(dy) => onVolumeChange(volume + (dy < 0 ? 0.05 : -0.05))}
                      onCenterClick={onTogglePower}
                      title="اسحب أو لف المفتاح لضبط الصوت · اضغط الوسط للتشغيل"
                    />
                  </div>

                  {/* CENTER: Authentic Multi-Band German Glass Frequency Scale + Live Arabic Station Name */}
                  <div className="min-w-0 px-1 sm:px-2">
                    {/* Active Station Header inside Glass */}
                    <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 border-b border-[#e5cc8e]/30 pb-1.5" dir="rtl">
                      <div className="min-w-0 flex-1">
                        <div className={`font-display text-lg font-bold leading-snug break-words sm:text-2xl ${isPowerOn ? 'text-[#fff3cf] drop-shadow-[0_0_10px_rgba(255,204,108,0.45)]' : 'text-[#6c5e4a]'}`}>
                          {station?.name || 'اختر محطة إذاعية'}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-1.5 text-[10px] text-[#cbb689]/90 sm:text-[11px]">
                          <span>{station?.country || 'مصر'}</span>
                          <span aria-hidden="true">·</span>
                          <span className={isPowerOn ? 'font-semibold text-emerald-300' : 'text-[#756752]'}>
                            {statusText}
                          </span>
                          {isRecording && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-num font-bold text-red-400">
                                ● تسجيل {formatDuration(recordingSeconds)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div dir="ltr" className={`font-mono-num shrink-0 text-base font-semibold sm:text-xl ${isPowerOn ? 'text-[#ffe08a]' : 'text-[#5b4f3d]'}`}>
                        {station?.frequency || '98.2 FM'}
                      </div>
                    </div>

                    {/* Multi-Row Printed Bands (LW / MW / KW / UKW) matching the photo */}
                    <div className="relative space-y-1.5 py-0.5">
                      {/* MW Cities Row */}
                      <div className={`flex items-center justify-between gap-2 font-mono-num text-[8px] tracking-wider sm:text-[9px] ${isPowerOn ? 'text-[#f0dfb4]/85' : 'text-[#4e4334]'}`}>
                        <span className="border border-[#c7ae73]/40 px-1 text-[8px] text-[#d5bd83]">MW</span>
                        <span>CAIRO</span>
                        <span className="hidden sm:inline">ALEXANDRIA</span>
                        <span>LUXOR</span>
                        <span className="hidden md:inline">BEIRUT</span>
                        <span>LONDON</span>
                        <span>PARIS</span>
                        <span>kHz</span>
                      </div>

                      {/* Main Illuminated Sliding Frequency Scale Track */}
                      <div className="relative h-5 rounded-sm border border-[#d6be82]/40 bg-black/55 px-1.5">
                        <div className="flex h-full items-center justify-between">
                          {Array.from({ length: 41 }).map((_, i) => (
                            <span
                              key={i}
                              className={`w-px ${i % 4 === 0 ? 'h-3' : 'h-1.5'} ${
                                isPowerOn
                                  ? i % 4 === 0
                                    ? 'bg-[#ffe4a0]'
                                    : 'bg-[#e3c882]/40'
                                  : 'bg-[#4f4435]/50'
                              }`}
                            />
                          ))}
                        </div>

                        {/* Glowing Sliding Tuning Needle */}
                        <div
                          aria-hidden="true"
                          className="absolute top-0 bottom-0 w-[3px] -translate-x-1/2 rounded-full transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                          style={{
                            left: `${needlePercent}%`,
                            background: isPowerOn
                              ? 'linear-gradient(180deg, #fff6d1 0%, #ff5a36 42%, #ff2e1a 100%)'
                              : '#6b473e',
                            boxShadow: isPowerOn
                              ? '0 0 10px 2px rgba(255, 86, 48, 0.9), 0 0 4px #ffe599'
                              : 'none',
                          }}
                        />
                      </div>

                      {/* FM / UKW Scale Numbers */}
                      <div className={`flex items-center justify-between font-mono-num text-[8px] sm:text-[9px] ${isPowerOn ? 'text-[#e9cf92]' : 'text-[#4c4234]'}`}>
                        <span className="rounded-[2px] bg-red-600/80 px-1 text-[8px] font-bold text-white">
                          FM
                        </span>
                        <span>88</span>
                        <span>92</span>
                        <span>96</span>
                        <span>100</span>
                        <span>104</span>
                        <span>108</span>
                        <span className="rounded-[2px] bg-emerald-600/85 px-1 text-[8px] font-bold text-white">
                          HD
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT QUALITY BADGE (mimics the 70/32 emblem) + RIGHT TUNING KNOB */}
                  <div className="flex items-center gap-2 sm:gap-3">
                    <div className="hidden flex-col items-center justify-center rounded-[4px] border border-[#c7ae73]/75 bg-[#d6c28e]/12 px-1.5 py-1 font-mono-num text-[9px] font-bold leading-tight text-[#f0dca8] sm:flex">
                      <span>{station?.bitrate || 128}</span>
                      <span className="my-0.5 h-px w-full bg-[#c7ae73]/60" />
                      <span>{station?.codec || 'MP3'}</span>
                    </div>

                    <SchaubKnob
                      topLabel="التوليف"
                      bottomValue={station?.frequency?.split(' ')[0] || '98.2'}
                      rotationDeg={tuningRotation}
                      isPowerOn={isPowerOn}
                      onStepDelta={(steps) => {
                        if (steps > 0) onNextStation();
                        else onPrevStation();
                      }}
                      onWheelDelta={(dy) => {
                        if (dy < 0) onNextStation();
                        else onPrevStation();
                      }}
                      onCenterClick={onNextStation}
                      title="اسحب أو لف المفتاح للتنقل بين المحطات"
                    />
                  </div>
                </div>

                {/* Error Message inside dial if stream fails */}
                {errorMessage && (
                  <div
                    role="alert"
                    dir="rtl"
                    className="relative z-10 mt-2 rounded border border-red-400/45 bg-red-950/70 px-3 py-1.5 text-center text-[11px] text-red-100"
                  >
                    {errorMessage}
                  </div>
                )}

                {/* Tiny Bottom Tone Graphics Row (bass/treble decorative motifs matching the photo) */}
                <div className="relative z-10 mt-3 flex items-center justify-between gap-2 text-[9px] text-[#cbb687]/80">
                  <div className="hidden items-center gap-1.5 rounded-[3px] border border-[#c7ae73]/40 bg-black/50 px-2 py-0.5 sm:flex">
                    <span className="text-[11px]">𝄢</span>
                    <span>باس</span>
                  </div>
                  <div className="flex flex-1 items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={onToggleFavorite}
                      className="flex items-center gap-1 rounded-[4px] border border-[#c7ae73]/45 bg-black/60 px-2.5 py-0.5 text-[10px] font-semibold text-[#f1deb0] hover:border-amber-300"
                      title={isFavorite ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                    >
                      <Heart3DIcon className="h-3.5 w-3.5" active={isFavorite} />
                      <span>{isFavorite ? 'في المفضلة' : 'أضف للمفضلة'}</span>
                    </button>
                  </div>
                  <div className="hidden items-center gap-1.5 rounded-[3px] border border-[#c7ae73]/40 bg-black/50 px-2 py-0.5 sm:flex">
                    <span>صوت</span>
                    <span className="text-[11px]">𝄞</span>
                  </div>
                </div>
              </div>

              {/* BOTTOM ICONIC IVORY-CREAM "PIANO KEY" ROW (matches Schaub-Lorenz buttons!) */}
              <div
                dir="rtl"
                className="relative flex flex-wrap items-end justify-center gap-1.5 border-t-2 border-[#3e2f18] bg-[#16100a] px-2 pt-2.5 pb-3.5 shadow-[inset_0_8px_16px_rgba(0,0,0,0.92)] sm:flex-nowrap sm:gap-2 sm:px-4"
              >
                {/* Left small ivory wheel / mute key */}
                <button
                  type="button"
                  onClick={onToggleMute}
                  title={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
                  className={`piano-key-ivory hidden h-5 w-8 shrink-0 rounded-t-full rounded-b-[4px] sm:block ${
                    isMuted ? 'piano-key-ivory-active' : ''
                  }`}
                  aria-label="كتم الصوت"
                />

                {/* Left pair of narrow vertical ivory rockers (Prev / Next) */}
                <div className="flex shrink-0 items-end gap-1">
                  <button
                    type="button"
                    onClick={onPrevStation}
                    title="المحطة السابقة"
                    className="piano-key-ivory flex h-10 w-8 flex-col items-center justify-center rounded-t-[4px] rounded-b-[7px] text-[10px] font-bold"
                  >
                    <span>‹</span>
                    <span className="text-[8px]">سابق</span>
                  </button>
                  <button
                    type="button"
                    onClick={onNextStation}
                    title="المحطة التالية"
                    className="piano-key-ivory flex h-10 w-8 flex-col items-center justify-center rounded-t-[4px] rounded-b-[7px] text-[10px] font-bold"
                  >
                    <span>›</span>
                    <span className="text-[8px]">تالي</span>
                  </button>
                </div>

                {/* CENTER 6 WIDE ICONIC IVORY PIANO KEYS */}
                <div className="flex flex-1 flex-wrap items-end justify-center gap-1 sm:flex-nowrap sm:gap-1.5">
                  <button
                    type="button"
                    onClick={onTogglePower}
                    className={`piano-key-ivory flex h-11 min-w-[54px] flex-1 flex-col items-center justify-center rounded-t-[4px] rounded-b-[8px] px-1.5 text-[11px] font-bold whitespace-nowrap ${
                      isPowerOn ? 'piano-key-ivory-active piano-key-emerald' : ''
                    }`}
                  >
                    <span className={`mb-0.5 h-1.5 w-1.5 rounded-full ${isPowerOn ? 'bg-emerald-500 shadow-[0_0_6px_#10b981]' : 'bg-[#94856c]'}`} />
                    <span>{isPowerOn ? 'إغلاق' : 'تشغيل'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={onTogglePlayPause}
                    className={`piano-key-ivory flex h-11 min-w-[54px] flex-1 flex-col items-center justify-center rounded-t-[4px] rounded-b-[8px] px-1.5 text-[11px] font-bold whitespace-nowrap ${
                      isPlaying ? 'piano-key-ivory-active' : ''
                    }`}
                  >
                    <span>{isPlaying ? 'إيقاف' : 'استماع'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab('egypt')}
                    className={`piano-key-ivory flex h-11 min-w-[54px] flex-1 flex-col items-center justify-center rounded-t-[4px] rounded-b-[8px] px-1.5 text-[11px] font-bold whitespace-nowrap ${
                      activeTab === 'egypt' ? 'piano-key-ivory-active' : ''
                    }`}
                  >
                    <span>مصر</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab('world')}
                    className={`piano-key-ivory flex h-11 min-w-[54px] flex-1 flex-col items-center justify-center rounded-t-[4px] rounded-b-[8px] px-1.5 text-[11px] font-bold whitespace-nowrap ${
                      activeTab === 'world' ? 'piano-key-ivory-active' : ''
                    }`}
                  >
                    <span>العالم</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab('favorites')}
                    className={`piano-key-ivory flex h-11 min-w-[54px] flex-1 flex-col items-center justify-center rounded-t-[4px] rounded-b-[8px] px-1.5 text-[11px] font-bold whitespace-nowrap ${
                      activeTab === 'favorites' ? 'piano-key-ivory-active' : ''
                    }`}
                  >
                    <span>المفضلة{favoritesCount > 0 ? ` (${favoritesCount})` : ''}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (isRecording) onStopRecording();
                      else onStartRecording();
                    }}
                    className={`piano-key-ivory flex h-11 min-w-[54px] flex-1 flex-col items-center justify-center rounded-t-[4px] rounded-b-[8px] px-1.5 text-[11px] font-bold whitespace-nowrap ${
                      isRecording ? 'piano-key-ivory-active piano-key-ruby text-red-800' : ''
                    }`}
                  >
                    <span className={`mb-0.5 h-1.5 w-1.5 rounded-full ${isRecording ? 'bg-red-600 shadow-[0_0_6px_#ef4444]' : 'bg-[#a65252]'}`} />
                    <span>{isRecording ? 'حفظ' : 'تسجيل'}</span>
                  </button>
                </div>

                {/* Right pair of narrow vertical ivory rockers (Equalizer / Recordings) */}
                <div className="flex shrink-0 items-end gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectTab('equalizer')}
                    title="الإكولايزر"
                    className={`piano-key-ivory flex h-10 w-11 flex-col items-center justify-center rounded-t-[4px] rounded-b-[7px] text-[9px] font-bold leading-tight ${
                      activeTab === 'equalizer' ? 'piano-key-ivory-active' : ''
                    }`}
                  >
                    <span>EQ</span>
                    <span className="text-[8px]">صوت</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectTab('recordings')}
                    title="مكتبة التسجيلات"
                    className={`piano-key-ivory flex h-10 w-11 flex-col items-center justify-center rounded-t-[4px] rounded-b-[7px] text-[9px] font-bold leading-tight ${
                      activeTab === 'recordings' ? 'piano-key-ivory-active' : ''
                    }`}
                  >
                    <span>{recordingsCount}</span>
                    <span className="text-[8px]">تسجيل</span>
                  </button>
                </div>

                {/* Right small ivory wheel / pause recording or mute */}
                <button
                  type="button"
                  onClick={() => {
                    if (isRecording) onPauseResumeRecording();
                    else onToggleMute();
                  }}
                  title={isRecording ? (isRecordingPaused ? 'استئناف التسجيل' : 'إيقاف مؤقت للتسجيل') : 'كتم الصوت'}
                  className="piano-key-ivory hidden h-5 w-8 shrink-0 rounded-t-full rounded-b-[4px] sm:block"
                  aria-label="التحكم السريع"
                />
              </div>
            </div>
          </div>

          {/* Subtle vintage brass center trim ornament on lower wood apron */}
          <div aria-hidden="true" className="mt-2.5 flex justify-center">
            <div className="flex gap-[4px]">
              {Array.from({ length: 7 }).map((_, i) => (
                <span key={i} className="h-2.5 w-[2px] rounded-full bg-gradient-to-b from-[#f0e0b2] to-[#7a602e] shadow" />
              ))}
            </div>
          </div>
        </div>

        {/* Classic Angled Wooden Splayed Legs underneath cabinet */}
        <div aria-hidden="true" className="mx-14 flex justify-between sm:mx-20">
          <div className="h-5 w-10 origin-top -skew-x-[18deg] rounded-b-md bg-gradient-to-b from-[#4b2914] to-[#1a0d06] shadow-[0_8px_14px_rgba(0,0,0,0.9)]" />
          <div className="h-5 w-10 origin-top skew-x-[18deg] rounded-b-md bg-gradient-to-b from-[#4b2914] to-[#1a0d06] shadow-[0_8px_14px_rgba(0,0,0,0.9)]" />
        </div>
      </div>

      {/* Slim Brass Memory Presets Bar (1–6) tucked unobtrusively beneath legs */}
      {presetFavorites.length > 0 && (
        <div className="mx-auto mt-3 flex flex-wrap items-center justify-center gap-2 rounded-xl border border-[#c5ad73]/25 bg-[#16100a]/80 px-4 py-2">
          <span className="text-[11px] font-medium text-[#cbb68e]">الذاكرة السريعة:</span>
          {presetFavorites.map((fav, idx) => {
            const active = station?.id === fav.id && isPowerOn;
            return (
              <button
                key={fav.id}
                type="button"
                onClick={() => onSelectPreset(fav)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                  active ? 'btn-brass-key btn-brass-key-active' : 'btn-sculpted text-[#e8d9bc]'
                }`}
              >
                <span className="font-mono-num ml-1">{idx + 1}.</span>
                <span>{fav.name}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
