import { useCallback, useEffect, useRef, useState } from 'react';

export const HADEDA_CALL_EVENT = 'finflow-hadeda-calling';

let sharedAudio: HTMLAudioElement | null = null;
let callResetTimer: number | null = null;

function notifyCallingState(calling: boolean, birdId: 'lead' | 'mate' | 'scout' = 'lead') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(HADEDA_CALL_EVENT, {
      detail: { calling, birdId },
    })
  );
}

/**
 * Zero-dependency Web Audio bio-acoustic fallback if the MP3 cannot load offline.
 */
function playProceduralHadedaFallback() {
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const syllables = [
      { start: 0.0, dur: 0.34, f0: 360, f1: 315 },
      { start: 0.44, dur: 0.24, f0: 385, f1: 345 },
      { start: 0.76, dur: 0.26, f0: 375, f1: 330 },
      { start: 1.12, dur: 0.56, f0: 355, f1: 265 },
    ];

    syllables.forEach((s) => {
      const osc = ctx.createOscillator();
      const nasal = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(s.f0, ctx.currentTime + s.start);
      osc.frequency.exponentialRampToValueAtTime(s.f1, ctx.currentTime + s.start + s.dur);

      nasal.type = 'bandpass';
      nasal.frequency.setValueAtTime(1180, ctx.currentTime + s.start);
      nasal.Q.setValueAtTime(3.2, ctx.currentTime + s.start);

      gain.gain.setValueAtTime(0.0001, ctx.currentTime + s.start);
      gain.gain.exponentialRampToValueAtTime(0.09, ctx.currentTime + s.start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + s.start + s.dur);

      osc.connect(nasal);
      nasal.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + s.start);
      osc.stop(ctx.currentTime + s.start + s.dur + 0.02);
    });

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 2200);
  } catch {
    // ignore Web Audio restrictions
  }
}

/**
 * Plays the real recorded South African Garden Route Hadeda Ibis flight call (/audio/hadeda-call.mp3)
 * and broadcasts a 3.4s visual beak-ripple event to CapeHorizonLivingScene.
 */
export function playHadedaCall(options: { volume?: number; birdId?: 'lead' | 'mate' | 'scout' } = {}): void {
  if (typeof window === 'undefined') return;
  const volume = options.volume ?? 0.52;
  const birdId = options.birdId ?? 'lead';

  if (callResetTimer !== null) {
    window.clearTimeout(callResetTimer);
  }
  notifyCallingState(true, birdId);
  callResetTimer = window.setTimeout(() => {
    notifyCallingState(false, birdId);
    callResetTimer = null;
  }, 3400);

  try {
    if (!sharedAudio) {
      sharedAudio = new Audio('/audio/hadeda-call.mp3');
      sharedAudio.preload = 'auto';
    }
    sharedAudio.volume = Math.max(0.05, Math.min(1, volume));
    sharedAudio.currentTime = 0;
    const playPromise = sharedAudio.play();
    if (playPromise) {
      playPromise.catch(() => {
        playProceduralHadedaFallback();
      });
    }
  } catch {
    playProceduralHadedaFallback();
  }
}

export function stopHadedaCall(): void {
  if (callResetTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(callResetTimer);
    callResetTimer = null;
  }
  notifyCallingState(false, 'lead');
  if (sharedAudio) {
    try {
      sharedAudio.pause();
      sharedAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }
}

/**
 * Optional Cape Morning Soundscape toggle for the Login Horizon:
 * - Plays the authentic Hadeda call immediately when unmuted + gently every 24s as the flock passes
 * - Generates a whisper-soft Web Audio Table Bay ocean surf wash (0 KB download, cleaned up on unmount)
 */
export function useCapeHorizonAudio() {
  const [soundEnabled, setSoundEnabled] = useState(false);
  const surfCtxRef = useRef<AudioContext | null>(null);
  const intervalRef = useRef<number | null>(null);

  const stopAmbient = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    stopHadedaCall();
    if (surfCtxRef.current) {
      const ctx = surfCtxRef.current;
      surfCtxRef.current = null;
      void ctx.close().catch(() => {});
    }
  }, []);

  const startOceanSurf = useCallback(() => {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      surfCtxRef.current = ctx;

      // 3-second looping pink-brown noise buffer shaped like distant Table Bay surf
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * 3;
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.03 * white) / 1.03;
        // Crossfade loop seam smoothly
        const edge =
          i < 2200 ? i / 2200 : i > length - 2200 ? (length - i) / 2200 : 1;
        data[i] = lastOut * 2.2 * edge;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 460;

      const masterGain = ctx.createGain();
      masterGain.gain.value = 0.032;

      // Slow 0.14 Hz swell modulation (7-second ocean wave rhythm)
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 0.016;
      lfo.connect(lfoGain);
      lfoGain.connect(masterGain.gain);

      noise.connect(lowpass);
      lowpass.connect(masterGain);
      masterGain.connect(ctx.destination);

      noise.start();
      lfo.start();
    } catch {
      // ignore Web Audio restrictions
    }
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        startOceanSurf();
        playHadedaCall({ volume: 0.5, birdId: 'lead' });
        intervalRef.current = window.setInterval(() => {
          if (!document.hidden) {
            playHadedaCall({ volume: 0.44, birdId: 'lead' });
          }
        }, 24000);
      } else {
        stopAmbient();
      }
      return next;
    });
  }, [startOceanSurf, stopAmbient]);

  useEffect(() => {
    const onVis = () => {
      if (document.hidden && surfCtxRef.current?.state === 'running') {
        void surfCtxRef.current.suspend().catch(() => {});
      } else if (!document.hidden && soundEnabled && surfCtxRef.current?.state === 'suspended') {
        void surfCtxRef.current.resume().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [soundEnabled]);

  useEffect(() => {
    return () => {
      stopAmbient();
    };
  }, [stopAmbient]);

  return { soundEnabled, toggleSound };
}
