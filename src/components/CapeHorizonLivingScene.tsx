import { useEffect, useRef, useState } from 'react';
import { HADEDA_CALL_EVENT, playHadedaCall } from '../utils/hadedaAudio';

/**
 * Zero-GPU, Zero-Credit 2.5D Procedural Game Animation Engine for FinFlow's Login Horizon:
 * 1. Multi-jointed Flap-and-Glide Hadeda Ibis flock (Bostrychia hagedash) with scalloped iridescent
 *    sage-emerald-bronze wing coverts, white cheek stripe, pearl eye ring, and crimson culmen ridge.
 * 2. Multi-layered Wind-Rigged Botanical Watercolor-and-Ink King Proteas (Protea cynaroides) with
 *    organic curved woody stems, asymmetrical rustling fynbos leaves & sprigs, 3-row imbricate
 *    chalice scales, olive-gold stamen collar, 3/4-tilted feathered floret cushion, and fluttering
 *    downy-edged rose-blush bracts matching FinFlow's heirloom watercolor art style.
 * 3. Procedural 2D Canvas Table Bay Watercolor Swells, Beach Shorebreak & Sunrise Caustics.
 */

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

interface BirdRigRefs {
  flight: HTMLDivElement | null;
  body: SVGGElement | null;
  backWing: SVGGElement | null;
  backTip: SVGGElement | null;
  frontWing: SVGGElement | null;
  frontTip: SVGGElement | null;
}

export function LivingHadedaFlock() {
  const [callingBird, setCallingBird] = useState<'lead' | 'mate' | 'scout' | null>(null);
  const leadFlightRef = useRef<HTMLDivElement | null>(null);
  const leadBodyRef = useRef<SVGGElement | null>(null);
  const leadBackWingRef = useRef<SVGGElement | null>(null);
  const leadBackTipRef = useRef<SVGGElement | null>(null);
  const leadFrontWingRef = useRef<SVGGElement | null>(null);
  const leadFrontTipRef = useRef<SVGGElement | null>(null);

  const mateFlightRef = useRef<HTMLDivElement | null>(null);
  const mateBodyRef = useRef<SVGGElement | null>(null);
  const mateBackWingRef = useRef<SVGGElement | null>(null);
  const mateBackTipRef = useRef<SVGGElement | null>(null);
  const mateFrontWingRef = useRef<SVGGElement | null>(null);
  const mateFrontTipRef = useRef<SVGGElement | null>(null);

  const scoutFlightRef = useRef<HTMLDivElement | null>(null);
  const scoutBodyRef = useRef<SVGGElement | null>(null);
  const scoutBackWingRef = useRef<SVGGElement | null>(null);
  const scoutBackTipRef = useRef<SVGGElement | null>(null);
  const scoutFrontWingRef = useRef<SVGGElement | null>(null);
  const scoutFrontTipRef = useRef<SVGGElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    let rafId = 0;
    const start = performance.now();

    const animateBird = (
      tSec: number,
      opts: {
        cycleDuration: number;
        timeOffset: number;
        baseY: number;
        waveAmpY: number;
        scale: number;
        flapFreq: number;
      },
      refs: BirdRigRefs
    ) => {
      if (!refs.flight) return;
      const localT = tSec + opts.timeOffset;
      const wrapped = (((localT % opts.cycleDuration) + opts.cycleDuration) % opts.cycleDuration) / opts.cycleDuration;

      // Cross viewport from -16vw to +110vw so evenly staggered birds keep the Cape sky alive
      const xVw = -16 + wrapped * 126;
      const thermalY =
        opts.baseY +
        Math.sin(wrapped * Math.PI * 2.3) * opts.waveAmpY +
        Math.cos(wrapped * Math.PI * 4.8) * (opts.waveAmpY * 0.3);

      // Authentic Hadeda flap-and-glide rhythm: 4 deep wingbeats followed by an outstretched thermal glide
      const cadencePeriod = 5.4;
      const cadencePhase = (localT % cadencePeriod) / cadencePeriod;
      let flapEnvelope = 1;
      if (cadencePhase > 0.62 && cadencePhase < 0.94) {
        const g = (cadencePhase - 0.62) / 0.32;
        flapEnvelope = 1 - 0.92 * Math.sin(g * Math.PI);
      }

      const omega = localT * opts.flapFreq * Math.PI * 2;
      const primaryStroke = Math.sin(omega) * flapEnvelope;
      const tipLagStroke = Math.sin(omega - 0.68) * flapEnvelope;

      const bodyLift = -primaryStroke * 3.2 - (1 - flapEnvelope) * 1.6;
      const pitchDeg = Math.cos(wrapped * Math.PI * 2.3) * -2.4 + primaryStroke * 1.5;

      const opacity =
        wrapped < 0.05
          ? wrapped / 0.05
          : wrapped > 0.94
            ? Math.max(0, (1 - wrapped) / 0.06)
            : 1;

      refs.flight.style.transform = `translate3d(${xVw.toFixed(2)}vw, ${thermalY.toFixed(1)}px, 0) scale(${opts.scale})`;
      refs.flight.style.opacity = opacity.toFixed(3);

      if (refs.body) {
        refs.body.style.transform = `translate3d(0, ${bodyLift.toFixed(2)}px, 0) rotate(${pitchDeg.toFixed(2)}deg)`;
      }

      const glideDihedral = (1 - flapEnvelope) * -6.5;
      if (refs.frontWing) {
        const rot = primaryStroke * 25 + glideDihedral;
        const sy = 0.88 - primaryStroke * 0.33;
        refs.frontWing.style.transform = `rotate(${rot.toFixed(2)}deg) scaleY(${sy.toFixed(3)})`;
      }
      if (refs.frontTip) {
        const tipRot = tipLagStroke * 18;
        refs.frontTip.style.transform = `rotate(${tipRot.toFixed(2)}deg)`;
      }
      if (refs.backWing) {
        const rot = primaryStroke * 19 + glideDihedral * 0.8 - 5;
        const sy = 0.9 - primaryStroke * 0.25;
        refs.backWing.style.transform = `rotate(${rot.toFixed(2)}deg) scaleY(${sy.toFixed(3)})`;
      }
      if (refs.backTip) {
        const tipRot = tipLagStroke * 14;
        refs.backTip.style.transform = `rotate(${tipRot.toFixed(2)}deg)`;
      }
    };

    const tick = (now: number) => {
      if (!document.hidden) {
        const tSec = (now - start) / 1000;
        // 3 phase-locked birds across a 24s cycle (offsets 3.5s, 11.5s, 19.5s -> always 1-2 birds visible)
        animateBird(
          tSec,
          {
            cycleDuration: 24,
            timeOffset: 4.5,
            baseY: 6,
            waveAmpY: 10,
            scale: 1,
            flapFreq: 1.52,
          },
          {
            flight: leadFlightRef.current,
            body: leadBodyRef.current,
            backWing: leadBackWingRef.current,
            backTip: leadBackTipRef.current,
            frontWing: leadFrontWingRef.current,
            frontTip: leadFrontTipRef.current,
          }
        );

        animateBird(
          tSec,
          {
            cycleDuration: 24,
            timeOffset: 12.5,
            baseY: 34,
            waveAmpY: 8.5,
            scale: 0.8,
            flapFreq: 1.66,
          },
          {
            flight: mateFlightRef.current,
            body: mateBodyRef.current,
            backWing: mateBackWingRef.current,
            backTip: mateBackTipRef.current,
            frontWing: mateFrontWingRef.current,
            frontTip: mateFrontTipRef.current,
          }
        );

        animateBird(
          tSec,
          {
            cycleDuration: 24,
            timeOffset: 20.5,
            baseY: 18,
            waveAmpY: 7,
            scale: 0.64,
            flapFreq: 1.74,
          },
          {
            flight: scoutFlightRef.current,
            body: scoutBodyRef.current,
            backWing: scoutBackWingRef.current,
            backTip: scoutBackTipRef.current,
            frontWing: scoutFrontWingRef.current,
            frontTip: scoutFrontTipRef.current,
          }
        );
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    const onCall = (e: Event) => {
      const detail = (e as CustomEvent<{ calling: boolean; birdId?: 'lead' | 'mate' | 'scout' }>).detail;
      setCallingBird(detail?.calling ? detail.birdId ?? 'lead' : null);
    };
    window.addEventListener(HADEDA_CALL_EVENT, onCall);
    return () => window.removeEventListener(HADEDA_CALL_EVENT, onCall);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="ff-birds-3d pointer-events-none fixed inset-x-0 top-2 sm:top-3 h-52 sm:h-56 overflow-hidden z-10"
    >
      <div
        ref={leadFlightRef}
        data-testid="hadeda-ibis"
        title="Click to hear the South African Hadeda Ibis call"
        onClick={() => playHadedaCall({ volume: 0.54, birdId: 'lead' })}
        style={{ transform: 'translate3d(18vw, 8px, 0)' }}
        className="pointer-events-auto cursor-pointer absolute top-1 sm:top-2 left-0 will-change-transform"
      >
        <RealisticHadedaSvg
          idPrefix="hadeda-lead"
          isCalling={callingBird === 'lead'}
          className="w-36 h-24 sm:w-44 sm:h-28 drop-shadow-[0_4px_8px_rgba(35,33,29,0.09)]"
          bodyRef={leadBodyRef}
          backWingRef={leadBackWingRef}
          backTipRef={leadBackTipRef}
          frontWingRef={leadFrontWingRef}
          frontTipRef={leadFrontTipRef}
        />
      </div>

      <div
        ref={mateFlightRef}
        title="Click to hear the South African Hadeda Ibis call"
        onClick={() => playHadedaCall({ volume: 0.48, birdId: 'mate' })}
        style={{ transform: 'translate3d(56vw, 36px, 0) scale(0.8)' }}
        className="pointer-events-auto cursor-pointer absolute top-6 sm:top-8 left-0 opacity-92 will-change-transform"
      >
        <RealisticHadedaSvg
          idPrefix="hadeda-mate"
          isCalling={callingBird === 'mate'}
          className="w-34 h-22 sm:w-40 sm:h-26 drop-shadow-[0_3px_6px_rgba(35,33,29,0.07)]"
          bodyRef={mateBodyRef}
          backWingRef={mateBackWingRef}
          backTipRef={mateBackTipRef}
          frontWingRef={mateFrontWingRef}
          frontTipRef={mateFrontTipRef}
        />
      </div>

      <div
        ref={scoutFlightRef}
        style={{ transform: 'translate3d(-24vw, 20px, 0) scale(0.64)' }}
        className="absolute top-3 sm:top-5 left-0 opacity-78 will-change-transform"
      >
        <RealisticHadedaSvg
          idPrefix="hadeda-scout"
          isCalling={callingBird === 'scout'}
          className="w-32 h-20 sm:w-36 sm:h-24"
          bodyRef={scoutBodyRef}
          backWingRef={scoutBackWingRef}
          backTipRef={scoutBackTipRef}
          frontWingRef={scoutFrontWingRef}
          frontTipRef={scoutFrontTipRef}
        />
      </div>
    </div>
  );
}

function RealisticHadedaSvg({
  idPrefix,
  isCalling = false,
  className,
  bodyRef,
  backWingRef,
  backTipRef,
  frontWingRef,
  frontTipRef,
}: {
  idPrefix: string;
  isCalling?: boolean;
  className?: string;
  bodyRef: React.RefObject<SVGGElement | null>;
  backWingRef: React.RefObject<SVGGElement | null>;
  backTipRef: React.RefObject<SVGGElement | null>;
  frontWingRef: React.RefObject<SVGGElement | null>;
  frontTipRef: React.RefObject<SVGGElement | null>;
}) {
  return (
    <svg
      viewBox="0 0 240 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <defs>
        {/* Warm olive-taupe & ash-brown Hadeda body plumage (Reference Photo 3) */}
        <linearGradient id={`${idPrefix}-body`} x1="56" y1="62" x2="164" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7A6E5E" />
          <stop offset="52%" stopColor="#695F53" />
          <stop offset="100%" stopColor="#524A42" />
        </linearGradient>

        <linearGradient id={`${idPrefix}-neck`} x1="132" y1="56" x2="176" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8A8279" />
          <stop offset="60%" stopColor="#706962" />
          <stop offset="100%" stopColor="#5A544E" />
        </linearGradient>

        {/* Natural feathered metallic sage-emerald-bronze iridescence (Reference Photos 3 & 4) */}
        <linearGradient id={`${idPrefix}-iridescent`} x1="120" y1="70" x2="58" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#736C55" />
          <stop offset="30%" stopColor="#5B7E60" />
          <stop offset="68%" stopColor="#57987E" />
          <stop offset="100%" stopColor="#386452" />
        </linearGradient>

        {/* Olive-charcoal flight primaries */}
        <linearGradient id={`${idPrefix}-primaries`} x1="96" y1="60" x2="22" y2="16" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F5249" />
          <stop offset="55%" stopColor="#393D3A" />
          <stop offset="100%" stopColor="#282C2B" />
        </linearGradient>

        <linearGradient id={`${idPrefix}-backwing`} x1="108" y1="68" x2="36" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4C6B5A" />
          <stop offset="55%" stopColor="#364840" />
          <stop offset="100%" stopColor="#272C2B" />
        </linearGradient>
      </defs>

      <g ref={bodyRef} style={{ transformOrigin: '116px 76px' }}>
        {/* === FAR / BACK ARTICULATED WING === */}
        <g ref={backWingRef} style={{ transformOrigin: '108px 70px' }}>
          <path
            d="M114 70 C104 49, 86 33, 64 25 C72 42, 84 57, 98 72 Z"
            fill={`url(#${idPrefix}-backwing)`}
            stroke="#3B352E"
            strokeOpacity="0.42"
            strokeWidth="1"
          />
          <g ref={backTipRef} style={{ transformOrigin: '68px 34px' }}>
            <path
              d="M72 34 C56 24, 41 19, 25 18 C31 23, 39 27, 46 30 L22 25 C28 30, 38 34, 47 36 L26 34 C34 39, 44 42, 54 44 L35 44 C46 49, 60 54, 76 58 Z"
              fill="#2E3331"
              stroke="#262928"
              strokeOpacity="0.42"
              strokeWidth="0.95"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* === STREAMLINED TRAILING DARK LEGS === */}
        <path
          d="M66 84 C52 87, 38 90, 26 92 M68 86.5 C55 90, 42 93, 30 95"
          stroke="#35383A"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M26 92 L19 91.5 M26 92 L20 94.2 M30 95 L23 95 M30 95 L24 97.4"
          stroke="#404346"
          strokeWidth="1.15"
          strokeLinecap="round"
        />

        {/* === BROAD ROUNDED BRONZE-SLATE TAIL === */}
        <path
          d="M68 78 L31 74 C26 78, 28 85, 36 88 L66 86 Z"
          fill="#3C413C"
          stroke="#2E2A26"
          strokeOpacity="0.48"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />

        {/* === BODY, EXTENDED NECK & HEAD === */}
        <path
          d="M60 80 C70 65, 95 60, 124 65 C137 67, 147 64, 156 59 C163 55, 172 55, 177 60 C180 65, 176 72, 167 74 C156 76, 147 83, 132 88 C108 94, 80 92, 60 80 Z"
          fill={`url(#${idPrefix}-body)`}
          stroke="#36302A"
          strokeOpacity="0.46"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />

        {/* Ash-grey neck & breast shading */}
        <path
          d="M126 66 C138 67, 149 64, 158 59 C164 56, 172 56, 176 61 C178 65, 174 71, 166 73 C156 75, 147 81, 135 85 C129 79, 126 72, 126 66 Z"
          fill={`url(#${idPrefix}-neck)`}
        />
        <path
          d="M84 87 C104 90, 124 87, 141 79"
          stroke="#A49A8D"
          strokeOpacity="0.48"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Dark lores + White Cheek Stripe + Pearl-Ringed Eye */}
        <path
          d="M166 59 C170 57.5, 175 58.5, 178 62 C176 65.5, 171 66.5, 166 64.5 Z"
          fill="#2E2C2A"
        />
        <path
          d="M160.8 65.1 C166.5 67.2, 172.5 67, 176.8 65.2 C173.5 68.8, 166.5 69.2, 160 66.8 Z"
          fill="#F6F1E7"
        />
        <circle cx="169.5" cy="61.2" r="2.3" fill="#ECE7DF" stroke="#282624" strokeWidth="0.55" />
        <circle cx="169.7" cy="61.2" r="1.2" fill="#141618" />
        <circle cx="170.2" cy="60.7" r="0.45" fill="#FFFFFF" />

        {/* Decurved Ibis Bill + Crimson Culmen Ridge */}
        <path
          d="M176.5 60.5 C195 62.5, 213 73.5, 225 91.5 C224.2 92.2, 222.8 91.5, 221.4 89.8 C209.5 75.8, 193.5 67.2, 175.8 65.4 Z"
          fill="#282B2E"
          stroke="#1D1F22"
          strokeOpacity="0.65"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
        <path
          d="M177.2 61.1 C189 62.6, 200.5 68.2, 209.5 75.8"
          stroke="#C2433D"
          strokeWidth="1.6"
          strokeLinecap="round"
        />

        {/* Subtle acoustic call arcs rippling from beak when "Haa-de-dah!" plays */}
        {isCalling && (
          <g stroke="#1F513F" strokeLinecap="round" fill="none">
            <path d="M225 78 Q232 84 227 92" strokeWidth="1.6" strokeOpacity="0.72" className="animate-ping" />
            <path d="M230 74 Q238 83 232 95" strokeWidth="1.3" strokeOpacity="0.48" />
          </g>
        )}

        {/* === NEAR / FOREGROUND 2-JOINT ARTICULATED WING === */}
        <g ref={frontWingRef} style={{ transformOrigin: '116px 73px' }}>
          {/* Outer wrist + slotted primary flight feathers */}
          <g ref={frontTipRef} style={{ transformOrigin: '78px 44px' }}>
            <path
              d="M86 44 C66 28, 45 18, 20 14 C27 20, 36 25, 45 29 L16 23 C23 29, 34 34, 44 37 L19 34 C27 40, 39 45, 50 47 L26 46 C36 52, 48 56, 59 58 L38 58 C52 64, 70 69, 90 72 Z"
              fill={`url(#${idPrefix}-primaries)`}
              stroke="#292C2B"
              strokeOpacity="0.48"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path
              d="M82 48 C63 35, 44 25, 25 18 M78 53 C59 42, 40 33, 22 27 M76 58 C58 50, 41 43, 25 38"
              stroke="#7A877E"
              strokeOpacity="0.34"
              strokeWidth="0.85"
              strokeLinecap="round"
            />
          </g>

          {/* Warm olive-taupe shoulder base blending smoothly into body */}
          <path
            d="M123 73 C115 52, 95 34, 71 27 C66 39, 68 54, 77 67 C90 73, 107 76, 123 73 Z"
            fill="#6E6557"
            stroke="#36302A"
            strokeOpacity="0.4"
            strokeWidth="0.95"
          />

          {/* Layered Scalloped Iridescent Emerald-Bronze Covert Feathers (blended, non-blocky) */}
          <path
            d="M115 69 C106 52, 90 38, 71 31 C68 42, 71 54, 79 65 C90 69, 103 71, 115 69 Z"
            fill={`url(#${idPrefix}-iridescent)`}
            fillOpacity="0.92"
          />
          {/* Individual scalloped covert feather arcs */}
          <path
            d="M73 38 Q81 36 87 43 Q94 41 100 49 Q107 48 112 56"
            stroke="#87C4AA"
            strokeOpacity="0.52"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M72 48 Q80 46 86 53 Q93 52 99 59 Q106 58 112 65"
            stroke="#7AB89E"
            strokeOpacity="0.48"
            strokeWidth="1.15"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M76 58 Q84 57 90 63 Q98 62 105 68"
            stroke="#315244"
            strokeOpacity="0.42"
            strokeWidth="1"
            strokeLinecap="round"
            fill="none"
          />
          {/* Taupe-olive lesser coverts overlapping top of shoulder */}
          <path
            d="M122 72 C116 58, 104 46, 89 40 C94 51, 102 62, 114 72 Z"
            fill="#766C5D"
            fillOpacity="0.76"
          />
        </g>
      </g>
    </svg>
  );
}

/**
 * Multi-Layered Wind-Rigged Botanical Watercolor-and-Ink King Proteas (Protea cynaroides)
 * Styled after FinFlow's heirloom watercolor illustrations & Reference Photos 5 & 6.
 */
export function LivingForegroundProteas() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const root = containerRef.current;
      if (root && !document.hidden) {
        const t = (now - start) / 1000;

        // Organic Cape coastal sea-breeze harmonics
        const gustA =
          Math.sin(t * 1.12) * 3.9 +
          Math.sin(t * 2.32 + 0.8) * 1.7 +
          Math.cos(t * 0.6) * 1.1;
        const headLagA =
          Math.sin(t * 1.12 - 0.48) * 2.7 +
          Math.sin(t * 2.32 + 0.3) * 1.3;
        const leafRustleA1 =
          Math.sin(t * 1.92 + 0.4) * 5.8 + Math.sin(t * 3.65) * 2.2;
        const leafRustleA2 =
          Math.sin(t * 1.74 + 1.9) * 6.4 + Math.cos(t * 3.35 + 0.6) * 2.4;
        const bractBreathA = Math.sin(t * 1.58 - 0.3) * 2.8;

        const gustB =
          12 +
          Math.sin(t * 1.26 - 1.1) * 3.6 +
          Math.sin(t * 2.45 + 1.4) * 1.5;
        const headLagB = Math.sin(t * 1.26 - 1.55) * 2.4;
        const leafRustleB = Math.sin(t * 2.05 - 0.7) * 6.0;

        const gustC =
          Math.sin(t * 1.06 - 0.6) * -4.2 +
          Math.sin(t * 2.2 + 1.7) * -1.7 +
          Math.cos(t * 0.56 + 1.1) * -1.1;
        const headLagC =
          Math.sin(t * 1.06 - 1.08) * -2.7 +
          Math.sin(t * 2.2 + 1.2) * -1.3;
        const leafRustleC1 =
          Math.sin(t * 1.84 + 1.2) * -6.0 + Math.sin(t * 3.45 + 0.4) * -2.3;
        const leafRustleC2 =
          Math.sin(t * 1.66 + 2.6) * -6.5 + Math.cos(t * 3.15) * -2.2;
        const bractBreathC = Math.sin(t * 1.5 + 0.9) * 2.8;

        root.style.setProperty('--protea-a-stem', `${gustA.toFixed(2)}deg`);
        root.style.setProperty('--protea-a-head', `${headLagA.toFixed(2)}deg`);
        root.style.setProperty('--protea-a-leaf1', `${leafRustleA1.toFixed(2)}deg`);
        root.style.setProperty('--protea-a-leaf2', `${leafRustleA2.toFixed(2)}deg`);
        root.style.setProperty('--protea-a-bract', `${bractBreathA.toFixed(2)}deg`);

        root.style.setProperty('--protea-b-stem', `${gustB.toFixed(2)}deg`);
        root.style.setProperty('--protea-b-head', `${headLagB.toFixed(2)}deg`);
        root.style.setProperty('--protea-b-leaf1', `${leafRustleB.toFixed(2)}deg`);
        root.style.setProperty('--protea-b-leaf2', `${(-leafRustleB * 0.85).toFixed(2)}deg`);
        root.style.setProperty('--protea-b-bract', `${(bractBreathA * 0.9).toFixed(2)}deg`);

        root.style.setProperty('--protea-c-stem', `${gustC.toFixed(2)}deg`);
        root.style.setProperty('--protea-c-head', `${headLagC.toFixed(2)}deg`);
        root.style.setProperty('--protea-c-leaf1', `${leafRustleC1.toFixed(2)}deg`);
        root.style.setProperty('--protea-c-leaf2', `${leafRustleC2.toFixed(2)}deg`);
        root.style.setProperty('--protea-c-bract', `${bractBreathC.toFixed(2)}deg`);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div ref={containerRef} className="relative z-0 w-full">
      {/* Bottom-Left King Protea Botanical Cluster */}
      <div className="absolute left-[-12px] sm:left-1 lg:left-4 bottom-[-14px] flex items-end">
        <div
          style={{
            transformOrigin: '46% 98%',
            transform: 'rotate(var(--protea-a-stem, 0deg))',
          }}
          className="will-change-transform"
        >
          <WatercolorKingProteaSvg
            idPrefix="kp-left-hero"
            varPrefix="a"
            className="w-32 h-36 sm:w-48 sm:h-54 lg:w-56 lg:h-62 drop-shadow-[0_6px_14px_rgba(45,38,30,0.12)]"
          />
        </div>

        <div
          style={{
            transformOrigin: '46% 98%',
            transform: 'rotate(var(--protea-b-stem, 12deg))',
          }}
          className="hidden sm:block -ml-20 lg:-ml-24 mb-[-14px] will-change-transform"
        >
          <WatercolorKingProteaSvg
            idPrefix="kp-left-mate"
            varPrefix="b"
            className="w-30 h-34 lg:w-40 lg:h-46 opacity-95 drop-shadow-[0_4px_10px_rgba(45,38,30,0.10)]"
          />
        </div>
      </div>

      {/* Bottom-Right King Protea Botanical Cluster */}
      <div className="absolute right-[-12px] sm:right-1 lg:right-4 bottom-[-14px] flex items-end">
        <div
          style={{
            transformOrigin: '54% 98%',
            transform: 'rotate(var(--protea-c-stem, 0deg))',
          }}
          className="will-change-transform"
        >
          <WatercolorKingProteaSvg
            idPrefix="kp-right-hero"
            varPrefix="c"
            mirrored
            className="w-32 h-36 sm:w-46 sm:h-52 lg:w-54 lg:h-60 drop-shadow-[0_6px_14px_rgba(45,38,30,0.12)]"
          />
        </div>
      </div>
    </div>
  );
}

function WatercolorKingProteaSvg({
  idPrefix,
  varPrefix,
  mirrored = false,
  className,
}: {
  idPrefix: string;
  varPrefix: 'a' | 'b' | 'c';
  mirrored?: boolean;
  className?: string;
}) {
  // Double-ring staggered back bracts (outer + inner gap-filling ring, natural slight asymmetry)
  const outerBackBracts = [
    { deg: -66, len: 0.84, w: 1.0 },
    { deg: -50, len: 0.91, w: 1.02 },
    { deg: -34, len: 0.96, w: 1.04 },
    { deg: -17, len: 1.0, w: 1.05 },
    { deg: -1, len: 1.02, w: 1.04 },
    { deg: 16, len: 0.99, w: 1.05 },
    { deg: 33, len: 0.95, w: 1.03 },
    { deg: 49, len: 0.89, w: 1.0 },
    { deg: 64, len: 0.82, w: 0.96 },
  ];
  const innerBackBracts = [
    { deg: -58, len: 0.88 },
    { deg: -42, len: 0.94 },
    { deg: -25, len: 0.98 },
    { deg: -9, len: 1.01 },
    { deg: 8, len: 1.0 },
    { deg: 24, len: 0.97 },
    { deg: 41, len: 0.92 },
    { deg: 57, len: 0.85 },
  ];

  // Curved watercolor floret tufts converging toward a 3/4-tilted blush dimple at (133, 83)
  const floretAngles = Array.from({ length: 24 }, (_, idx) => (idx / 24) * Math.PI * 2);

  return (
    <svg
      viewBox="0 0 280 310"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
    >
      <defs>
        {/* Organic woody terracotta-sepia protea stem */}
        <linearGradient id={`${idPrefix}-stem`} x1="114" y1="180" x2="136" y2="290" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D3B2F" />
          <stop offset="50%" stopColor="#8B4D3D" />
          <stop offset="100%" stopColor="#5B3328" />
        </linearGradient>

        {/* Botanical watercolor sage & olive fynbos leaves (matching protea_corner_sprig.png) */}
        <linearGradient id={`${idPrefix}-sage-dark`} x1="40" y1="160" x2="130" y2="260" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6F8C69" />
          <stop offset="55%" stopColor="#4F6E4E" />
          <stop offset="100%" stopColor="#39533B" />
        </linearGradient>

        <linearGradient id={`${idPrefix}-sage-warm`} x1="220" y1="170" x2="128" y2="268" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9CAB6E" />
          <stop offset="52%" stopColor="#738A5C" />
          <stop offset="100%" stopColor="#4D6648" />
        </linearGradient>

        {/* Heirloom watercolor dusty-rose & antique carmine bracts */}
        <linearGradient id={`${idPrefix}-bract-outer`} x1="130" y1="18" x2="130" y2="132" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B84B60" />
          <stop offset="35%" stopColor="#D87485" />
          <stop offset="78%" stopColor="#EBB4BC" />
          <stop offset="100%" stopColor="#E4C6B4" />
        </linearGradient>

        <linearGradient id={`${idPrefix}-bract-inner`} x1="130" y1="24" x2="130" y2="132" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C9596E" />
          <stop offset="45%" stopColor="#E692A0" />
          <stop offset="90%" stopColor="#F6D7DB" />
          <stop offset="100%" stopColor="#ECD4C6" />
        </linearGradient>

        <linearGradient id={`${idPrefix}-cup-scale`} x1="130" y1="108" x2="130" y2="178" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CF6276" />
          <stop offset="50%" stopColor="#EA9DA9" />
          <stop offset="100%" stopColor="#F5DCE0" />
        </linearGradient>

        {/* 3/4-tilted hemispherical silky ivory floret cushion */}
        <radialGradient id={`${idPrefix}-dome`} cx="52%" cy="38%" r="60%">
          <stop offset="0%" stopColor="#FFFDF9" />
          <stop offset="48%" stopColor="#FBF5EC" />
          <stop offset="80%" stopColor="#E6DACB" />
          <stop offset="100%" stopColor="#C9B7A2" />
        </radialGradient>
      </defs>

      {/* === CURVED ORGANIC WOODY STEM === */}
      <path
        d="M132 162 C126 198, 121 246, 125 304 L137 304 C133 246, 137 198, 143 162 Z"
        fill={`url(#${idPrefix}-stem)`}
        stroke="#4A382E"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      <path
        d="M135 168 C130 206, 127 250, 129 298"
        stroke="#AD6B58"
        strokeOpacity="0.5"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* === LAYER 1: BACK FYNBOS SPRIGS & UPPER LEAVES (independent breeze rustle) === */}
      <g
        style={{
          transformOrigin: '132px 206px',
          transform: `rotate(var(--protea-${varPrefix}-leaf2, 0deg))`,
        }}
      >
        {/* Delicate left trailing eucalyptus/fynbos sprig */}
        <path d="M126 210 C96 184, 68 152, 42 124" stroke="#5E6E4E" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M96 182 C82 178, 72 168, 70 156 C82 158, 92 168, 96 182 Z" fill="#8D9F73" stroke="#4D453B" strokeOpacity="0.38" strokeWidth="0.85" />
        <path d="M74 160 C60 158, 48 148, 46 136 C58 138, 70 146, 74 160 Z" fill="#9CAE7E" stroke="#4D453B" strokeOpacity="0.36" strokeWidth="0.85" />
        <path d="M84 168 C84 154, 90 142, 98 134 C100 146, 94 158, 84 168 Z" fill="#788E68" stroke="#4D453B" strokeOpacity="0.36" strokeWidth="0.85" />
        <path d="M56 140 C44 136, 36 128, 34 118 C46 120, 54 128, 56 140 Z" fill="#A9B88C" stroke="#4D453B" strokeOpacity="0.34" strokeWidth="0.8" />

        {/* Right upper wavy obovate fynbos leaf */}
        <path
          d="M138 206 C162 182, 192 156, 218 146 C224 144, 227 152, 221 160 C202 184, 170 202, 138 212 Z"
          fill={`url(#${idPrefix}-sage-warm)`}
          stroke="#4D453B"
          strokeOpacity="0.44"
          strokeWidth="1"
        />
        <path d="M139 209 C167 190, 194 168, 219 151" stroke="#C6CE8C" strokeOpacity="0.72" strokeWidth="1.2" strokeLinecap="round" />
      </g>

      {/* === LAYER 2: FOREGROUND LEFT CUPPED FYNBOS FOLIAGE === */}
      <g
        style={{
          transformOrigin: '128px 256px',
          transform: `rotate(var(--protea-${varPrefix}-leaf1, 0deg))`,
        }}
      >
        {/* Broad lower-left olive leaf with organic wavy contour */}
        <path
          d="M128 268 C94 264, 54 246, 24 222 C16 215, 20 203, 32 203 C56 203, 76 214, 96 230 C110 242, 120 254, 129 262 Z"
          fill={`url(#${idPrefix}-sage-dark)`}
          stroke="#5C4438"
          strokeOpacity="0.48"
          strokeWidth="1.05"
        />
        {/* Sunlit upper half wash on leaf */}
        <path
          d="M128 264 C98 246, 64 220, 26 211 C30 204, 48 204, 72 214 C96 225, 115 244, 128 262 Z"
          fill="#8CA372"
          fillOpacity="0.45"
        />
        <path d="M127 264 C94 246, 60 226, 26 212" stroke="#C4CE8A" strokeOpacity="0.75" strokeWidth="1.35" strokeLinecap="round" />

        {/* Mid-left ascending cupped fynbos leaf */}
        <path
          d="M129 248 C100 228, 72 198, 60 170 C57 162, 65 156, 75 161 C99 173, 118 206, 131 242 Z"
          fill={`url(#${idPrefix}-sage-warm)`}
          stroke="#5C4438"
          strokeOpacity="0.46"
          strokeWidth="1"
        />
        <path d="M129 244 C105 218, 84 190, 66 164" stroke="#CFD698" strokeOpacity="0.75" strokeWidth="1.25" strokeLinecap="round" />

        {/* Small warm olive-ochre lower bract-leaf (matching protea_corner_sprig.png) */}
        <path
          d="M126 276 C102 280, 78 276, 60 266 C70 254, 96 256, 126 270 Z"
          fill="#9BA368"
          stroke="#52463A"
          strokeOpacity="0.44"
          strokeWidth="0.95"
        />
      </g>

      {/* === LAYER 3: FOREGROUND RIGHT CUPPED FYNBOS FOLIAGE & TRAILING SPRIG === */}
      <g
        style={{
          transformOrigin: '136px 258px',
          transform: `rotate(calc(var(--protea-${varPrefix}-leaf2, 0deg) * -0.88))`,
        }}
      >
        {/* Right trailing fine fynbos twig */}
        <path d="M136 244 C172 232, 208 214, 242 196" stroke="#5A6B4C" strokeWidth="1.25" strokeLinecap="round" />
        <path d="M188 224 C198 214, 210 210, 220 212 C212 222, 200 226, 188 224 Z" fill="#8B9E70" stroke="#4D453B" strokeOpacity="0.36" strokeWidth="0.8" />
        <path d="M210 212 C220 200, 232 196, 244 198 C234 208, 222 212, 210 212 Z" fill="#9EB082" stroke="#4D453B" strokeOpacity="0.35" strokeWidth="0.8" />

        {/* Broad lower-right deep sage fynbos leaf */}
        <path
          d="M134 268 C168 262, 208 246, 238 226 C246 220, 242 208, 230 208 C202 208, 164 232, 134 260 Z"
          fill={`url(#${idPrefix}-sage-dark)`}
          stroke="#5C4438"
          strokeOpacity="0.48"
          strokeWidth="1.05"
        />
        <path d="M135 264 C168 246, 204 228, 236 216" stroke="#BECA84" strokeOpacity="0.74" strokeWidth="1.35" strokeLinecap="round" />

        {/* Mid-right olive-sage leaf */}
        <path
          d="M135 244 C156 220, 178 192, 186 166 C188 159, 180 155, 171 160 C152 172, 141 206, 133 238 Z"
          fill="#63805B"
          stroke="#5C4438"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        <path d="M135 240 C152 214, 168 188, 180 163" stroke="#C5CE8C" strokeOpacity="0.7" strokeWidth="1.2" strokeLinecap="round" />
      </g>

      {/* === LAYER 4: SECONDARY NODDING 3/4-CUPPED KING PROTEA FLOWERHEAD === */}
      <g
        style={{
          transformOrigin: '136px 168px',
          transform: `rotate(var(--protea-${varPrefix}-head, 0deg))`,
        }}
      >
        {/* STAGGERED DOUBLE-RING ROYAL CROWN OF CUPPED WATERCOLOR BRACTS */}
        <g
          style={{
            transformOrigin: '134px 132px',
            transform: `rotate(calc(var(--protea-${varPrefix}-bract, 0deg) * 0.45))`,
          }}
        >
          {/* Outer back crown ring */}
          {outerBackBracts.map((b) => (
            <g
              key={`out-${b.deg}`}
              transform={`translate(134, 126) rotate(${b.deg}) scale(${b.w}, ${b.len})`}
            >
              <path
                d="M -13 4 C -18 -34, -12 -74, 0 -106 C 12 -74, 18 -34, 13 4 Z"
                fill={`url(#${idPrefix}-bract-outer)`}
                stroke="#633D42"
                strokeOpacity="0.38"
                strokeWidth="0.95"
                strokeLinejoin="round"
              />
              {/* Frosty silky white ciliate inner rim */}
              <path
                d="M -11.5 -6 C -15 -38, -10 -72, 0 -102 C 10 -72, 15 -38, 11.5 -6"
                stroke="#FFF7F8"
                strokeOpacity="0.72"
                strokeWidth="1.15"
                fill="none"
              />
            </g>
          ))}

          {/* Inner gap-filling crown ring (eliminates geometric wheel gaps!) */}
          {innerBackBracts.map((b) => (
            <g
              key={`in-${b.deg}`}
              transform={`translate(134, 126) rotate(${b.deg}) scale(0.96, ${b.len})`}
            >
              <path
                d="M -12 4 C -16 -32, -10 -68, 0 -98 C 10 -68, 16 -32, 12 4 Z"
                fill={`url(#${idPrefix}-bract-inner)`}
                stroke="#633D42"
                strokeOpacity="0.34"
                strokeWidth="0.9"
                strokeLinejoin="round"
              />
              <path
                d="M -10 -6 C -13 -35, -8 -66, 0 -94 C 8 -66, 13 -35, 10 -6"
                stroke="#FFF8F9"
                strokeOpacity="0.78"
                strokeWidth="1.1"
                fill="none"
              />
            </g>
          ))}
        </g>

        {/* OLIVE-GOLD & AMBER INNER STAMEN COLLAR AROUND CUSHION RIM (Photos 5, 6 & protea_corner_sprig.png) */}
        <ellipse cx="134" cy="112" rx="54" ry="34" fill="#9E823C" fillOpacity="0.78" />
        {Array.from({ length: 26 }).map((_, idx) => {
          const ang = Math.PI + (idx / 25) * Math.PI;
          const x1 = 134 + Math.cos(ang) * 53;
          const y1 = 112 + Math.sin(ang) * 32;
          const x2 = 134 + Math.cos(ang) * 44;
          const y2 = 110 + Math.sin(ang) * 24;
          return (
            <line
              key={idx}
              x1={x1.toFixed(1)}
              y1={y1.toFixed(1)}
              x2={x2.toFixed(1)}
              y2={y2.toFixed(1)}
              stroke={idx % 2 === 0 ? '#DFB65C' : '#6F6D32'}
              strokeWidth="1.35"
              strokeLinecap="round"
            />
          );
        })}

        {/* BROAD ROUNDED 3/4-TILTED VELVETY FLORET CUSHION (soft dome, never a sharp pointed cone) */}
        <ellipse
          cx="134"
          cy="106"
          rx="49"
          ry="37"
          fill={`url(#${idPrefix}-dome)`}
          stroke="#7A6558"
          strokeOpacity="0.28"
          strokeWidth="0.95"
        />

        {/* Soft blush-rose dimpled center swirl at (136, 93) + radiating curved watercolor floret strands */}
        <ellipse cx="136" cy="93" rx="14" ry="8" fill="#EBD0D2" fillOpacity="0.65" />
        {floretAngles.map((theta, idx) => {
          const outerRx = 46;
          const outerRy = 34;
          const sx = 134 + Math.cos(theta) * outerRx;
          const sy = 106 + Math.sin(theta) * outerRy;
          // Curve organically toward the 3/4-tilted apex (136, 92)
          const cx = 135 + Math.cos(theta + 0.18) * (outerRx * 0.54);
          const cy = 99 + Math.sin(theta + 0.18) * (outerRy * 0.54) - 4;
          const tx = 136 + Math.cos(theta) * 5.5;
          const ty = 92 + Math.sin(theta) * 3.5;
          return (
            <g key={idx}>
              <path
                d={`M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`}
                stroke={idx % 3 === 0 ? '#B7858B' : '#A89484'}
                strokeOpacity="0.46"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <path
                d={`M ${(sx - 0.8).toFixed(1)} ${(sy - 0.8).toFixed(1)} Q ${(cx - 0.6).toFixed(1)} ${(cy - 1).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}`}
                stroke="#FFFFFF"
                strokeOpacity="0.88"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {/* === FOREGROUND CUPPED CHALICE BRACTS & 3-ROW IMBRICATE SCALY BASE (like protea_corner_sprig.png & Photo 6) === */}
        {/* Left side cupping bracts (breathe with breeze) */}
        <g
          style={{
            transformOrigin: '104px 144px',
            transform: `rotate(calc(var(--protea-${varPrefix}-bract, 0deg) * -0.65))`,
          }}
        >
          <path
            d="M 96 142 C 70 128, 54 102, 52 72 C 68 88, 84 108, 102 132 Z"
            fill={`url(#${idPrefix}-bract-outer)`}
            stroke="#633D42"
            strokeOpacity="0.4"
            strokeWidth="0.95"
          />
          <path
            d="M 106 148 C 84 134, 72 110, 72 82 C 86 98, 100 118, 114 140 Z"
            fill={`url(#${idPrefix}-cup-scale)`}
            stroke="#633D42"
            strokeOpacity="0.38"
            strokeWidth="0.95"
          />
          <path
            d="M 73 84 C 86 100, 99 118, 112 138"
            stroke="#FFF7F8"
            strokeOpacity="0.78"
            strokeWidth="1.1"
          />
        </g>

        {/* Right side cupping bracts (breathe with breeze) */}
        <g
          style={{
            transformOrigin: '164px 144px',
            transform: `rotate(calc(var(--protea-${varPrefix}-bract, 0deg) * 0.65))`,
          }}
        >
          <path
            d="M 172 142 C 198 128, 214 102, 216 72 C 200 88, 184 108, 166 132 Z"
            fill={`url(#${idPrefix}-bract-outer)`}
            stroke="#633D42"
            strokeOpacity="0.4"
            strokeWidth="0.95"
          />
          <path
            d="M 162 148 C 184 134, 196 110, 196 82 C 182 98, 168 118, 154 140 Z"
            fill={`url(#${idPrefix}-cup-scale)`}
            stroke="#633D42"
            strokeOpacity="0.38"
            strokeWidth="0.95"
          />
          <path
            d="M 195 84 C 182 100, 169 118, 156 138"
            stroke="#FFF7F8"
            strokeOpacity="0.78"
            strokeWidth="1.1"
          />
        </g>

        {/* Upper front rim bracts hugging the white cushion */}
        {[
          { x: 108, tilt: -22, h: 48 },
          { x: 124, tilt: -8, h: 52 },
          { x: 142, tilt: 7, h: 52 },
          { x: 158, tilt: 21, h: 48 },
        ].map((p, idx) => (
          <g key={idx} transform={`translate(${p.x}, 148) rotate(${p.tilt})`}>
            <path
              d={`M -11 2 C -13 -16, -8 -${p.h - 12}, 0 -${p.h} C 8 -${p.h - 12}, 13 -16, 11 2 Z`}
              fill={`url(#${idPrefix}-cup-scale)`}
              stroke="#633D42"
              strokeOpacity="0.4"
              strokeWidth="0.95"
            />
            <path
              d={`M -9.5 -2 C -11 -17, -7 -${p.h - 13}, 0 -${p.h - 3} C 7 -${p.h - 13}, 11 -17, 9.5 -2`}
              stroke="#FFF8F9"
              strokeOpacity="0.82"
              strokeWidth="1.05"
              fill="none"
            />
          </g>
        ))}

        {/* Mid imbricate shingle scales (overlapping curved petals around belly of chalice) */}
        {[
          { x: 96, y: 150, tilt: -36 },
          { x: 114, y: 156, tilt: -16 },
          { x: 134, y: 158, tilt: 0 },
          { x: 154, y: 156, tilt: 16 },
          { x: 172, y: 150, tilt: 36 },
        ].map((s, idx) => (
          <g key={idx} transform={`translate(${s.x}, ${s.y}) rotate(${s.tilt})`}>
            <path
              d="M -12 4 C -14 -10, -8 -24, 0 -30 C 8 -24, 14 -10, 12 4 C 5 9, -5 9, -12 4 Z"
              fill={idx % 2 === 0 ? '#E595A2' : '#F0BFC7'}
              stroke="#633D42"
              strokeOpacity="0.42"
              strokeWidth="0.9"
            />
            <path
              d="M -10 1 C -11 -10, -6 -21, 0 -27 C 6 -21, 11 -10, 10 1"
              stroke="#FFF6F8"
              strokeOpacity="0.72"
              strokeWidth="0.95"
              fill="none"
            />
          </g>
        ))}

        {/* Basal receptacle scales (small blush-sage & carmine-brown scales meeting the stem) */}
        {[
          { x: 112, y: 164, tilt: -26, fill: '#CE828D' },
          { x: 126, y: 168, tilt: -10, fill: '#DF9FA8' },
          { x: 142, y: 168, tilt: 10, fill: '#D9949E' },
          { x: 156, y: 164, tilt: 26, fill: '#C87B86' },
          { x: 134, y: 171, tilt: 0, fill: '#B68A74' },
        ].map((b, idx) => (
          <g key={idx} transform={`translate(${b.x}, ${b.y}) rotate(${b.tilt})`}>
            <path
              d="M -9 3 C -10 -5, -5 -13, 0 -17 C 5 -13, 10 -5, 9 3 C 4 6, -4 6, -9 3 Z"
              fill={b.fill}
              stroke="#5A3B3D"
              strokeOpacity="0.45"
              strokeWidth="0.85"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}

/**
 * Zero-GPU Procedural 2D Canvas Table Bay Waves, Shorebreak Foam & Devil's Peak Sunrise Water Glints.
 */
export function TableBayWaterCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    let rafId = 0;
    let width = 0;
    let height = 0;

    const updateSize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    updateSize();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => updateSize())
        : null;
    ro?.observe(canvas);

    const beachEdgeY = (nx: number): number => {
      if (nx < 0.24) return 0.70 + (nx / 0.24) * 0.13;
      if (nx < 0.54) return 0.83 + ((nx - 0.24) / 0.30) * 0.06;
      if (nx < 0.78) return 0.89 + ((nx - 0.54) / 0.24) * 0.055;
      return 0.945 - ((nx - 0.78) / 0.22) * 0.035;
    };

    const harbourTopY = (nx: number): number => 0.648 - nx * 0.012;

    const renderFrame = (tSec: number) => {
      if (width <= 2 || height <= 2) return;
      ctx.clearRect(0, 0, width, height);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(width * 0.04, height * 0.67);
      ctx.lineTo(width * 0.46, height * 0.642);
      ctx.lineTo(width * 0.96, height * 0.638);
      ctx.lineTo(width * 0.97, height * 0.91);
      for (let s = 18; s >= 0; s--) {
        const nx = 0.04 + (s / 18) * 0.93;
        ctx.lineTo(width * nx, height * beachEdgeY(nx));
      }
      ctx.closePath();
      ctx.clip();

      // 1. Perspective-spaced rolling watercolor ocean swells
      const bandDepths = [0.08, 0.20, 0.34, 0.49, 0.64, 0.79, 0.91];
      for (let b = 0; b < bandDepths.length; b++) {
        const depth = bandDepths[b];
        const amp = (0.9 + depth * 2.4) * (height / 360);
        const speed = 0.65 + depth * 0.75;
        const freq = 0.016 - depth * 0.005;
        const xStart = width * (0.06 + (1 - depth) * 0.04);
        const xEnd = width * 0.95;

        ctx.beginPath();
        const stepPx = Math.max(8, Math.round(width / 90));
        let started = false;
        for (let x = xStart; x <= xEnd; x += stepPx) {
          const nx = x / width;
          const topY = harbourTopY(nx);
          const botY = beachEdgeY(nx);
          if (botY - topY < 0.03) continue;
          const baseY = (topY + (botY - topY) * depth) * height;
          const wave =
            Math.sin(x * freq - tSec * speed + b * 1.7) * amp +
            Math.sin(x * freq * 2.1 + tSec * speed * 0.6 + b) * (amp * 0.42);
          if (!started) {
            ctx.moveTo(x, baseY + wave);
            started = true;
          } else {
            ctx.lineTo(x, baseY + wave);
          }
        }
        ctx.strokeStyle = `rgba(34, 79, 98, ${(0.08 + depth * 0.09).toFixed(3)})`;
        ctx.lineWidth = 1.4 + depth * 2.1;
        ctx.lineCap = 'round';
        ctx.stroke();

        if (b >= 2) {
          const segCount = 3;
          for (let s = 0; s < segCount; s++) {
            const centerNx =
              0.16 +
              (((s * 0.27 + b * 0.13 + tSec * 0.014 * (s % 2 === 0 ? 1 : -1)) % 0.74) + 0.74) %
                0.74;
            const spanW = width * (0.055 + depth * 0.045);
            const pulse =
              0.5 + 0.5 * Math.sin(tSec * (0.9 + s * 0.3) + b * 2.1 + s * 1.9);
            const topY = harbourTopY(centerNx);
            const botY = beachEdgeY(centerNx);
            if (botY - topY < 0.05) continue;
            const cy = (topY + (botY - topY) * depth) * height - 1.2;

            ctx.beginPath();
            for (let dx = -spanW / 2; dx <= spanW / 2; dx += 6) {
              const x = centerNx * width + dx;
              const taper = Math.cos((dx / (spanW / 2)) * (Math.PI / 2));
              const wy =
                cy +
                Math.sin(x * freq - tSec * speed + b * 1.7) * amp * taper;
              if (dx === -spanW / 2) ctx.moveTo(x, wy);
              else ctx.lineTo(x, wy);
            }
            ctx.strokeStyle = `rgba(255, 253, 247, ${(0.24 + pulse * 0.4).toFixed(3)})`;
            ctx.lineWidth = 0.95 + depth * 1.2;
            ctx.stroke();
          }
        }
      }

      // 2. Gentle Blouberg Beach Shorebreak Foam
      for (let w = 0; w < 2; w++) {
        const cycle = (tSec * 0.18 + w * 0.5) % 1;
        const shorePull = 0.026 * (1 - cycle);
        const alpha = Math.sin(cycle * Math.PI) * 0.54;

        ctx.beginPath();
        let first = true;
        for (let i = 0; i <= 36; i++) {
          const nx = 0.08 + (i / 36) * 0.84;
          const ripple = Math.sin(i * 0.55 - tSec * 1.4 + w * 2.2) * 1.4;
          const y = (beachEdgeY(nx) - shorePull) * height + ripple;
          const x = nx * width;
          if (first) {
            ctx.moveTo(x, y);
            first = false;
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.strokeStyle = `rgba(255, 252, 244, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.65 - cycle * 0.6;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // 3. Devil's Peak Sunrise Water Caustics
      const glintRows = 14;
      for (let r = 0; r < glintRows; r++) {
        const frac = r / (glintRows - 1);
        const ny = 0.655 + frac * 0.225;
        const colCenter = 0.815 - frac * 0.015;
        const spread = 0.028 + frac * 0.048;
        const drift = Math.sin(tSec * 1.35 + r * 1.9) * spread * 0.55;
        const twinkle = 0.45 + 0.55 * Math.sin(tSec * 2.1 + r * 2.7);
        const gx = (colCenter + drift) * width;
        const gy = ny * height;
        const gw = width * (0.014 + frac * 0.024) * (0.7 + twinkle * 0.45);

        ctx.beginPath();
        ctx.moveTo(gx - gw / 2, gy);
        ctx.quadraticCurveTo(gx, gy - 0.8, gx + gw / 2, gy);
        ctx.strokeStyle = `rgba(255, 226, 138, ${(0.2 + twinkle * 0.35).toFixed(3)})`;
        ctx.lineWidth = 1.25 + frac * 1.1;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      ctx.restore();
    };

    if (reduced) {
      renderFrame(2.4);
      return () => ro?.disconnect();
    }

    const start = performance.now();
    const loop = (now: number) => {
      if (!document.hidden) {
        renderFrame((now - start) / 1000);
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="horizon-ambient-waves"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-10 w-full h-full block"
    />
  );
}
