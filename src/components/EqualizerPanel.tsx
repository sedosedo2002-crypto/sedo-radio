import { useEffect, useRef, type FC } from 'react';
import { EQ_BANDS, EQ_PRESETS } from '../types/radio';
import { Equalizer3DIcon } from './SculptedIcons';

interface EqualizerPanelProps {
  eqEnabled: boolean;
  eqGains: number[];
  eqPresetId: string;
  preampDb: number;
  usingDirectFallback: boolean;
  isPowerOn: boolean;
  analyserRef: React.MutableRefObject<AnalyserNode | null>;
  onToggleEnabled: (enabled: boolean) => void;
  onBandChange: (index: number, gainDb: number) => void;
  onApplyPreset: (presetId: string) => void;
  onPreampChange: (db: number) => void;
  onReset: () => void;
}

export const EqualizerPanel: FC<EqualizerPanelProps> = ({
  eqEnabled,
  eqGains,
  eqPresetId,
  preampDb,
  usingDirectFallback,
  isPowerOn,
  analyserRef,
  onToggleEnabled,
  onBandChange,
  onApplyPreset,
  onPreampChange,
  onReset,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const data = new Uint8Array(128);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Background subtle grid lines
      ctx.strokeStyle = 'rgba(212, 171, 88, 0.1)';
      ctx.lineWidth = 1;
      for (let r = 1; r <= 3; r += 1) {
        const gy = (h / 4) * r;
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      const analyser = analyserRef.current;
      const cols = 42;
      if (analyser && isPowerOn && !usingDirectFallback) {
        analyser.getByteFrequencyData(data);
        const gap = 4;
        const bw = (w - gap * (cols - 1)) / cols;
        for (let i = 0; i < cols; i += 1) {
          const idx = Math.min(data.length - 1, Math.floor((i / cols) * 64) + 1);
          const norm = data[idx] / 255;
          const bh = Math.max(3, norm * (h - 10));
          const x = i * (bw + gap);
          const y = h - bh;
          const grad = ctx.createLinearGradient(0, h, 0, 0);
          grad.addColorStop(0, '#1aa34a');
          grad.addColorStop(0.6, '#e8b24c');
          grad.addColorStop(1, '#e85135');
          ctx.fillStyle = grad;
          ctx.fillRect(x, y, bw, bh);
        }
      }

      // Draw smooth EQ response curve overlay
      ctx.beginPath();
      ctx.strokeStyle = eqEnabled ? '#f5d282' : '#73604a';
      ctx.lineWidth = 2.2;
      eqGains.forEach((gain, idx) => {
        const x = (idx / (eqGains.length - 1)) * (w - 20) + 10;
        const normalized = (12 - (eqEnabled ? gain : 0)) / 24;
        const y = normalized * (h - 24) + 12;
        if (idx === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [analyserRef, eqEnabled, eqGains, isPowerOn, usingDirectFallback]);

  return (
    <div className="brass-frame rounded-[20px] p-[2px]">
      <div className="bakelite-panel rounded-[18px] p-5 sm:p-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-amber-200/12 pb-4">
          <div className="flex items-center gap-3">
            <Equalizer3DIcon className="h-9 w-9 shrink-0" />
            <div>
              <h3 className="font-display text-2xl font-bold text-[#f6e7c8]">
                إكولايزر الصوت الاحترافي (10 نطاقات)
              </h3>
              <p className="text-xs text-[#bfa984]">
                اضبط دفء الصوت ووضوحه — تُحفظ التعديلات تلقائياً وتُطبق على التسجيل المباشر.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleEnabled(!eqEnabled)}
              className={`btn-sculpted flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap ${
                eqEnabled ? 'border-emerald-400/55 text-emerald-300' : 'text-[#9e8a6e]'
              }`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  eqEnabled ? 'lamp-emerald-on' : 'lamp-emerald-off'
                }`}
                aria-hidden="true"
              />
              <span>{eqEnabled ? 'مفعّل' : 'متجاوز'}</span>
            </button>

            <button
              type="button"
              onClick={onReset}
              className="btn-sculpted rounded-xl px-4 py-2 text-xs font-semibold text-[#e6d1ab] whitespace-nowrap"
            >
              إعادة ضبط
            </button>
          </div>
        </div>

        {usingDirectFallback && (
          <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-950/35 px-4 py-2.5 text-xs text-amber-100">
            هذه المحطة تعمل بالبث المباشر بدون معالجة؛ قد لا تظهر تأثيرات الإكولايزر عليها. جرّب محطة أخرى للاستفادة الكاملة من الإكولايزر والتسجيل.
          </div>
        )}

        {/* Spectrum Curve Visualizer */}
        <div className="mt-5 overflow-hidden rounded-xl border border-amber-200/15 bg-black/55 p-2 shadow-inner">
          <canvas
            ref={canvasRef}
            width={780}
            height={110}
            className="h-[104px] w-full"
            aria-label="رسم بياني لمستويات الإكولايزر والطيف الصوتي"
          />
        </div>

        {/* Classic EQ Presets */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="ml-1 text-xs font-medium text-[#c8b28c]">أوضاع جاهزة:</span>
          {EQ_PRESETS.map((preset) => {
            const active = eqPresetId === preset.id && eqEnabled;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'btn-brass-key btn-brass-key-active'
                    : 'btn-sculpted text-[#dfd0b3] hover:text-amber-200'
                }`}
              >
                {preset.nameAr}
              </button>
            );
          })}
        </div>

        {/* 10 Vertical Brass Faders */}
        <div className="mt-6 overflow-x-auto pb-2" dir="ltr">
          <div className="grid min-w-[660px] grid-cols-11 gap-2 rounded-2xl border border-amber-200/10 bg-black/35 px-4 py-5">
            {/* Preamp Fader */}
            <div className="flex flex-col items-center gap-2 border-r border-amber-200/15 pr-2">
              <span className="font-mono-num text-[11px] font-semibold text-amber-300">
                {preampDb > 0 ? `+${preampDb.toFixed(1)}` : preampDb.toFixed(1)}
              </span>
              <div className="relative flex h-[142px] w-10 items-center justify-center">
                <input
                  type="range"
                  min={-6}
                  max={6}
                  step={0.5}
                  value={preampDb}
                  onChange={(e) => onPreampChange(Number(e.target.value))}
                  aria-label="تضخيم أولي"
                  className="eq-slider-vertical"
                />
              </div>
              <span className="text-[11px] font-semibold text-[#e6cf9f]">الدخل</span>
            </div>

            {EQ_BANDS.map((band, idx) => {
              const val = eqGains[idx];
              return (
                <div key={band.freq} className="flex flex-col items-center gap-2">
                  <span
                    className={`font-mono-num text-[11px] font-semibold ${
                      val === 0
                        ? 'text-[#9e8c72]'
                        : val > 0
                        ? 'text-emerald-300'
                        : 'text-amber-300'
                    }`}
                  >
                    {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)}
                  </span>
                  <div className="relative flex h-[142px] w-10 items-center justify-center">
                    <input
                      type="range"
                      min={-12}
                      max={12}
                      step={0.5}
                      value={val}
                      onChange={(e) => onBandChange(idx, Number(e.target.value))}
                      aria-label={`نطاق ${band.label}`}
                      className="eq-slider-vertical"
                    />
                  </div>
                  <span className="font-mono-num text-[11px] text-[#cbb692]">{band.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
