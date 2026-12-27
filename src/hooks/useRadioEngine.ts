import { useCallback, useEffect, useRef, useState } from 'react';
import { getProxiedStreamUrl } from '../services/radioApi';
import { listRecordings, saveRecording, deleteRecording as removeRecordingDb } from '../services/recordingsStore';
import { EQ_BANDS, EQ_PRESETS, type RadioStation, type RecordingItem, type StreamStatus } from '../types/radio';

const STORAGE_KEYS = {
  volume: 'classic_radio_volume',
  eqGains: 'classic_radio_eq_gains',
  eqPreset: 'classic_radio_eq_preset',
  eqEnabled: 'classic_radio_eq_enabled',
  preamp: 'classic_radio_preamp',
};

function pickRecorderMime(): { mimeType: string; extension: string } {
  const candidates = [
    { mimeType: 'audio/webm;codecs=opus', extension: 'webm' },
    { mimeType: 'audio/webm', extension: 'webm' },
    { mimeType: 'audio/ogg;codecs=opus', extension: 'ogg' },
    { mimeType: 'audio/mp4', extension: 'm4a' },
  ];
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'audio/webm', extension: 'webm' };
  }
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: '', extension: 'webm' };
}

function loadNumber(key: string, fallback: number): number {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? n : fallback;
  } catch {
    return fallback;
  }
}

function loadEqGains(): number[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.eqGains);
    if (!raw) return [...EQ_PRESETS[0].gains];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length === EQ_BANDS.length) {
      return parsed.map((v) => Math.max(-12, Math.min(12, Number(v) || 0)));
    }
  } catch {
    // ignore
  }
  return [...EQ_PRESETS[0].gains];
}

export interface RadioEngine {
  currentStation: RadioStation | null;
  isPowerOn: boolean;
  status: StreamStatus;
  errorMessage: string | null;
  usingDirectFallback: boolean;
  volume: number;
  isMuted: boolean;
  eqEnabled: boolean;
  eqGains: number[];
  eqPresetId: string;
  preampDb: number;
  isRecording: boolean;
  isRecordingPaused: boolean;
  recordingSeconds: number;
  recordings: RecordingItem[];
  analyserRef: React.MutableRefObject<AnalyserNode | null>;
  playStation: (station: RadioStation) => void;
  togglePower: (fallbackStation?: RadioStation | null) => void;
  togglePlayPause: (fallbackStation?: RadioStation | null) => void;
  setVolume: (val: number) => void;
  toggleMute: () => void;
  setEqBandGain: (index: number, gainDb: number) => void;
  applyEqPreset: (presetId: string) => void;
  setEqEnabled: (enabled: boolean) => void;
  setPreampDb: (db: number) => void;
  resetEq: () => void;
  startRecording: () => void;
  pauseOrResumeRecording: () => void;
  stopRecording: () => void;
  deleteRecording: (id: string) => Promise<void>;
}

export function useRadioEngine(initialStation: RadioStation | null): RadioEngine {
  const [currentStation, setCurrentStation] = useState<RadioStation | null>(initialStation);
  const [isPowerOn, setIsPowerOn] = useState(false);
  const [status, setStatus] = useState<StreamStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [usingDirectFallback, setUsingDirectFallback] = useState(false);

  const [volume, setVolumeState] = useState<number>(() => loadNumber(STORAGE_KEYS.volume, 0.8));
  const [isMuted, setIsMuted] = useState(false);

  const [eqEnabled, setEqEnabledState] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.eqEnabled);
      return raw === null ? true : raw === 'true';
    } catch {
      return true;
    }
  });
  const [eqGains, setEqGains] = useState<number[]>(() => loadEqGains());
  const [eqPresetId, setEqPresetId] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.eqPreset) || 'vintage';
    } catch {
      return 'vintage';
    }
  });
  const [preampDb, setPreampDbState] = useState<number>(() => loadNumber(STORAGE_KEYS.preamp, 0));

  const [isRecording, setIsRecording] = useState(false);
  const [isRecordingPaused, setIsRecordingPaused] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordings, setRecordings] = useState<RecordingItem[]>([]);

  // Audio graph refs
  const proxyAudioRef = useRef<HTMLAudioElement | null>(null);
  const directAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const filtersRef = useRef<BiquadFilterNode[]>([]);
  const preampNodeRef = useRef<GainNode | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recordDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const sourceAttachedRef = useRef(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const recordChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStationRef = useRef<RadioStation | null>(null);
  const recordMimeRef = useRef<{ mimeType: string; extension: string }>({ mimeType: '', extension: 'webm' });
  const recordSecondsRef = useRef(0);
  const fallbackAttemptedRef = useRef<string | null>(null);
  const currentStationRef = useRef<RadioStation | null>(initialStation);
  const isPowerOnRef = useRef(false);
  const volumeRef = useRef(volume);
  const isMutedRef = useRef(isMuted);

  currentStationRef.current = currentStation;
  isPowerOnRef.current = isPowerOn;
  volumeRef.current = volume;
  isMutedRef.current = isMuted;

  // Load saved recordings from IndexedDB
  useEffect(() => {
    listRecordings()
      .then((rows) => setRecordings(rows))
      .catch(() => {});
  }, []);

  // Create audio elements once
  useEffect(() => {
    const proxyAudio = new Audio();
    proxyAudio.crossOrigin = 'anonymous';
    proxyAudio.preload = 'none';

    const directAudio = new Audio();
    directAudio.preload = 'none';

    proxyAudioRef.current = proxyAudio;
    directAudioRef.current = directAudio;

    const onProxyPlaying = () => {
      if (!isPowerOnRef.current) return;
      setStatus('playing');
      setErrorMessage(null);
      setUsingDirectFallback(false);
    };
    const onProxyWaiting = () => {
      if (!isPowerOnRef.current) return;
      setStatus('buffering');
    };
    const onProxyError = () => {
      if (!isPowerOnRef.current) return;
      const st = currentStationRef.current;
      if (!st) return;
      // Attempt direct playback once if proxy fails
      if (fallbackAttemptedRef.current !== st.id) {
        fallbackAttemptedRef.current = st.id;
        setUsingDirectFallback(true);
        proxyAudio.pause();
        directAudio.src = st.streamUrl;
        directAudio.volume = isMutedRef.current ? 0 : volumeRef.current;
        directAudio.play().catch(() => {
          setStatus('error');
          setErrorMessage('تعذّر الاتصال بهذه المحطة حالياً، جرّب محطة أخرى.');
        });
      } else {
        setStatus('error');
        setErrorMessage('تعذّر الاتصال بهذه المحطة حالياً، جرّب محطة أخرى.');
      }
    };

    const onDirectPlaying = () => {
      if (!isPowerOnRef.current) return;
      setStatus('playing');
      setErrorMessage(null);
    };
    const onDirectWaiting = () => {
      if (!isPowerOnRef.current) return;
      setStatus('buffering');
    };
    const onDirectError = () => {
      if (!isPowerOnRef.current) return;
      setStatus('error');
      setErrorMessage('تعذّر الاتصال بهذه المحطة حالياً، جرّب محطة أخرى.');
    };

    proxyAudio.addEventListener('playing', onProxyPlaying);
    proxyAudio.addEventListener('waiting', onProxyWaiting);
    proxyAudio.addEventListener('error', onProxyError);

    directAudio.addEventListener('playing', onDirectPlaying);
    directAudio.addEventListener('waiting', onDirectWaiting);
    directAudio.addEventListener('error', onDirectError);

    return () => {
      proxyAudio.pause();
      proxyAudio.src = '';
      directAudio.pause();
      directAudio.src = '';
      proxyAudio.removeEventListener('playing', onProxyPlaying);
      proxyAudio.removeEventListener('waiting', onProxyWaiting);
      proxyAudio.removeEventListener('error', onProxyError);
      directAudio.removeEventListener('playing', onDirectPlaying);
      directAudio.removeEventListener('waiting', onDirectWaiting);
      directAudio.removeEventListener('error', onDirectError);
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const ensureAudioGraph = useCallback(() => {
    const proxyAudio = proxyAudioRef.current;
    if (!proxyAudio) return null;

    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const preamp = ctx.createGain();
      preamp.gain.value = Math.pow(10, preampDb / 20);

      const filters = EQ_BANDS.map((band, idx) => {
        const filter = ctx.createBiquadFilter();
        filter.type = idx === 0 ? 'lowshelf' : idx === EQ_BANDS.length - 1 ? 'highshelf' : 'peaking';
        filter.frequency.value = band.freq;
        filter.Q.value = idx === 0 || idx === EQ_BANDS.length - 1 ? 0.8 : 1.4;
        filter.gain.value = eqEnabled ? eqGains[idx] : 0;
        return filter;
      });

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.82;

      const masterGain = ctx.createGain();
      masterGain.gain.value = isMuted ? 0 : volume;

      const recordDest = ctx.createMediaStreamDestination();

      if (!sourceAttachedRef.current) {
        const source = ctx.createMediaElementSource(proxyAudio);
        source.connect(preamp);
        sourceAttachedRef.current = true;
      }

      let node: AudioNode = preamp;
      for (const f of filters) {
        node.connect(f);
        node = f;
      }
      node.connect(analyser);
      analyser.connect(masterGain);
      masterGain.connect(ctx.destination);
      // Record the equalized stream cleanly
      analyser.connect(recordDest);

      audioCtxRef.current = ctx;
      preampNodeRef.current = preamp;
      filtersRef.current = filters;
      analyserRef.current = analyser;
      masterGainRef.current = masterGain;
      recordDestRef.current = recordDest;
    }

    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }

    return audioCtxRef.current;
  }, [eqEnabled, eqGains, isMuted, preampDb, volume]);

  // Sync volume & mute to audio nodes and fallback element
  useEffect(() => {
    const effective = isMuted ? 0 : volume;
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(effective, audioCtxRef.current.currentTime, 0.02);
    }
    if (directAudioRef.current) {
      directAudioRef.current.volume = effective;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.volume, String(volume));
    } catch {
      // ignore
    }
  }, [volume, isMuted]);

  // Sync EQ gains & preamp
  useEffect(() => {
    if (filtersRef.current.length === EQ_BANDS.length && audioCtxRef.current) {
      const now = audioCtxRef.current.currentTime;
      filtersRef.current.forEach((filter, idx) => {
        const target = eqEnabled ? eqGains[idx] : 0;
        filter.gain.setTargetAtTime(target, now, 0.03);
      });
    }
    try {
      localStorage.setItem(STORAGE_KEYS.eqGains, JSON.stringify(eqGains));
      localStorage.setItem(STORAGE_KEYS.eqEnabled, String(eqEnabled));
      localStorage.setItem(STORAGE_KEYS.eqPreset, eqPresetId);
    } catch {
      // ignore
    }
  }, [eqGains, eqEnabled, eqPresetId]);

  useEffect(() => {
    if (preampNodeRef.current && audioCtxRef.current) {
      const lin = eqEnabled ? Math.pow(10, preampDb / 20) : 1;
      preampNodeRef.current.gain.setTargetAtTime(lin, audioCtxRef.current.currentTime, 0.03);
    }
    try {
      localStorage.setItem(STORAGE_KEYS.preamp, String(preampDb));
    } catch {
      // ignore
    }
  }, [preampDb, eqEnabled]);

  const stopRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
    setIsRecording(false);
    setIsRecordingPaused(false);
  }, []);

  const playStation = useCallback(
    (station: RadioStation) => {
      const proxyAudio = proxyAudioRef.current;
      const directAudio = directAudioRef.current;
      if (!proxyAudio || !directAudio) return;

      ensureAudioGraph();
      fallbackAttemptedRef.current = null;
      setUsingDirectFallback(false);
      setCurrentStation(station);
      currentStationRef.current = station;
      setIsPowerOn(true);
      isPowerOnRef.current = true;
      setStatus('connecting');
      setErrorMessage(null);

      directAudio.pause();
      directAudio.src = '';

      proxyAudio.pause();
      proxyAudio.src = getProxiedStreamUrl(station.streamUrl);
      proxyAudio.load();
      proxyAudio.play().catch((err) => {
        if (!isPowerOnRef.current) return;
        // Fallback immediately on autoplay/codec/CORS rejection if not aborted
        if (err?.name !== 'AbortError' && fallbackAttemptedRef.current !== station.id) {
          fallbackAttemptedRef.current = station.id;
          setUsingDirectFallback(true);
          directAudio.src = station.streamUrl;
          directAudio.volume = isMuted ? 0 : volume;
          directAudio.play().catch(() => {
            setStatus('error');
            setErrorMessage('تعذّر تشغيل هذه المحطة، جرّب محطة أخرى.');
          });
        }
      });
    },
    [ensureAudioGraph, isMuted, volume]
  );

  const powerOff = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      stopRecording();
    }
    isPowerOnRef.current = false;
    setIsPowerOn(false);
    setStatus('idle');
    setErrorMessage(null);
    proxyAudioRef.current?.pause();
    directAudioRef.current?.pause();
  }, [stopRecording]);

  const togglePower = useCallback(
    (fallbackStation?: RadioStation | null) => {
      if (isPowerOn) {
        powerOff();
      } else {
        const target = currentStation || fallbackStation;
        if (target) {
          playStation(target);
        } else {
          setIsPowerOn(true);
          isPowerOnRef.current = true;
        }
      }
    },
    [currentStation, isPowerOn, playStation, powerOff]
  );

  const togglePlayPause = useCallback(
    (fallbackStation?: RadioStation | null) => {
      if (isPowerOn && (status === 'playing' || status === 'connecting' || status === 'buffering')) {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          stopRecording();
        }
        proxyAudioRef.current?.pause();
        directAudioRef.current?.pause();
        setStatus('paused');
        return;
      }
      const target = currentStation || fallbackStation;
      if (target) {
        playStation(target);
      }
    },
    [currentStation, isPowerOn, playStation, status, stopRecording]
  );

  const setVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeState(clamped);
    if (clamped > 0 && isMuted) setIsMuted(false);
  }, [isMuted]);

  const toggleMute = useCallback(() => setIsMuted((m) => !m), []);

  const setEqBandGain = useCallback((index: number, gainDb: number) => {
    const clamped = Math.max(-12, Math.min(12, Math.round(gainDb * 2) / 2));
    setEqGains((prev) => {
      const next = [...prev];
      next[index] = clamped;
      return next;
    });
    setEqPresetId('custom');
  }, []);

  const applyEqPreset = useCallback((presetId: string) => {
    const preset = EQ_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setEqGains([...preset.gains]);
    setEqPresetId(preset.id);
    setEqEnabledState(true);
  }, []);

  const setEqEnabled = useCallback((enabled: boolean) => setEqEnabledState(enabled), []);
  const setPreampDb = useCallback((db: number) => setPreampDbState(Math.max(-6, Math.min(6, db))), []);

  const resetEq = useCallback(() => {
    setEqGains(new Array(EQ_BANDS.length).fill(0));
    setPreampDbState(0);
    setEqPresetId('flat');
    setEqEnabledState(true);
  }, []);

  const startRecording = useCallback(() => {
    if (!isPowerOn || !currentStation) {
      setErrorMessage('قم بتشغيل إحدى المحطات أولاً لبدء التسجيل.');
      return;
    }
    if (usingDirectFallback) {
      setErrorMessage('التسجيل المباشر متاح فقط للمحطات المتصلة عبر الخادم عالي الجودة.');
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      setErrorMessage('متصفحك لا يدعم ميزة التسجيل المباشر.');
      return;
    }

    ensureAudioGraph();
    const dest = recordDestRef.current;
    if (!dest) return;

    const { mimeType, extension } = pickRecorderMime();
    recordMimeRef.current = { mimeType, extension };
    recordChunksRef.current = [];
    recordStationRef.current = currentStation;
    recordSecondsRef.current = 0;
    setRecordingSeconds(0);

    try {
      const options = mimeType ? { mimeType } : undefined;
      const recorder = new MediaRecorder(dest.stream, options);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const chunks = recordChunksRef.current;
        recordChunksRef.current = [];
        if (!chunks.length) return;
        const mime = recordMimeRef.current.mimeType || chunks[0].type || 'audio/webm';
        const blob = new Blob(chunks, { type: mime });
        const st = recordStationRef.current;
        const item: RecordingItem = {
          id: `rec-${Date.now()}`,
          stationId: st?.id || 'unknown',
          stationName: st?.name || 'تسجيل إذاعي',
          stationCountry: st?.country || '',
          frequency: st?.frequency || '',
          mimeType: mime,
          extension: recordMimeRef.current.extension,
          sizeBytes: blob.size,
          durationSec: Math.max(1, recordSecondsRef.current),
          createdAt: Date.now(),
          blob,
        };
        try {
          await saveRecording(item);
          setRecordings((prev) => [item, ...prev]);
        } catch {
          setRecordings((prev) => [item, ...prev]);
        }
      };

      recorder.start(1000);
      recorderRef.current = recorder;
      setIsRecording(true);
      setIsRecordingPaused(false);
      setErrorMessage(null);

      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = window.setInterval(() => {
        if (recorderRef.current?.state === 'recording') {
          recordSecondsRef.current += 1;
          setRecordingSeconds(recordSecondsRef.current);
        }
      }, 1000);
    } catch {
      setErrorMessage('تعذّر بدء التسجيل الصوتي على هذه المحطة.');
    }
  }, [currentStation, ensureAudioGraph, isPowerOn, usingDirectFallback]);

  const pauseOrResumeRecording = useCallback(() => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      setIsRecordingPaused(true);
    } else if (rec.state === 'paused') {
      rec.resume();
      setIsRecordingPaused(false);
    }
  }, []);

  const deleteRecording = useCallback(async (id: string) => {
    await removeRecordingDb(id).catch(() => {});
    setRecordings((prev) => prev.filter((r) => r.id !== id));
  }, []);

  return {
    currentStation,
    isPowerOn,
    status,
    errorMessage,
    usingDirectFallback,
    volume,
    isMuted,
    eqEnabled,
    eqGains,
    eqPresetId,
    preampDb,
    isRecording,
    isRecordingPaused,
    recordingSeconds,
    recordings,
    analyserRef,
    playStation,
    togglePower,
    togglePlayPause,
    setVolume,
    toggleMute,
    setEqBandGain,
    applyEqPreset,
    setEqEnabled,
    setPreampDb,
    resetEq,
    startRecording,
    pauseOrResumeRecording,
    stopRecording,
    deleteRecording,
  };
}
