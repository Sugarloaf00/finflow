import { useEffect, useRef } from 'react';

/**
 * Zero-GPU, Zero-Credit 2.5D Procedural Game Animation Engine for FinFlow's Login Horizon:
 * 1. Multi-jointed Flap-and-Glide Hadeda Ibis (Bostrychia hagedash) with iridescent emerald-turquoise
 *    wing coverts, white cheek stripe, pearl eye ring, and crimson culmen ridge.
 * 2. Multi-layered Wind-Rigged King Proteas (Protea cynaroides) with independent stem flex,
 *    rustling glossy fynbos leaves, imbricate scaly base cup, golden-ochre inner collar, silky white
 *    floret dome, and fluttering downy-edged rose bracts.
 * 3. Procedural 2D Canvas Table Bay Watercolor Swells, Beach Shorebreak & Sunrise Caustics
 *    matched to finflow_sa_mountain_horizon.webp.
 */

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * 2.5D Skeletal Hadeda Ibis (Bostrychia hagedash)
 * Driven by a lightweight rAF loop updating DOM transforms directly (zero React re-renders).
 */
export function LivingHadedaFlock() {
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
      refs: {
        flight: HTMLDivElement | null;
        body: SVGGElement | null;
        backWing: SVGGElement | null;
        backTip: SVGGElement | null;
        frontWing: SVGGElement | null;
        frontTip: SVGGElement | null;
      }
    ) => {
      if (!refs.flight) return;
      const localT = tSec + opts.timeOffset;
      const progress = ((localT % opts.cycleDuration) + opts.cycleDuration) / opts.cycleDuration;
      const wrapped = progress % 1;

      // Cross viewport from -18vw to +112vw with gentle thermal wave
      const xVw = -18 + wrapped * 130;
      const thermalY =
        opts.baseY +
        Math.sin(wrapped * Math.PI * 2.4) * opts.waveAmpY +
        Math.cos(wrapped * Math.PI * 5.1) * (opts.waveAmpY * 0.32);

      // Natural flap-and-glide cadence: ~3.6s active wingbeats followed by ~1.9s thermal soar
      const cadencePeriod = 5.5;
      const cadencePhase = (localT % cadencePeriod) / cadencePeriod;
      // Smooth cosine window: active flapping for [0..0.66], outstretched thermal glide for [0.66..1.0]
      let flapEnvelope = 1;
      if (cadencePhase > 0.62 && cadencePhase < 0.94) {
        const g = (cadencePhase - 0.62) / 0.32;
        // Smooth dip down to 0.08 during glide, then smooth ramp back up
        flapEnvelope = 1 - 0.92 * Math.sin(g * Math.PI);
      }

      const omega = localT * opts.flapFreq * Math.PI * 2;
      const primaryStroke = Math.sin(omega) * flapEnvelope;
      // Outer primary feathers lag the inner shoulder by ~0.68 rad (realistic whip/camber)
      const tipLagStroke = Math.sin(omega - 0.68) * flapEnvelope;

      // Body counter-recoil and subtle pitch into climbs
      const bodyLift = -primaryStroke * 3.4 - (1 - flapEnvelope) * 1.8;
      const pitchDeg =
        Math.cos(wrapped * Math.PI * 2.4) * -2.6 + primaryStroke * 1.6;

      // Soft fade in/out at screen edges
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

      // 2.5D wing foreshortening: upstroke lifts high (scaleY ~ 1.0, neg angle),
      // downstroke sweeps below body plane (scaleY flips/compresses smoothly & angles forward)
      const glideDihedral = (1 - flapEnvelope) * -7;
      if (refs.frontWing) {
        const rot = primaryStroke * 26 + glideDihedral;
        const sy = 0.86 - primaryStroke * 0.34;
        refs.frontWing.style.transform = `rotate(${rot.toFixed(2)}deg) scaleY(${sy.toFixed(3)})`;
      }
      if (refs.frontTip) {
        const tipRot = tipLagStroke * 19;
        refs.frontTip.style.transform = `rotate(${tipRot.toFixed(2)}deg)`;
      }
      if (refs.backWing) {
        const rot = primaryStroke * 20 + glideDihedral * 0.8 - 5;
        const sy = 0.88 - primaryStroke * 0.26;
        refs.backWing.style.transform = `rotate(${rot.toFixed(2)}deg) scaleY(${sy.toFixed(3)})`;
      }
      if (refs.backTip) {
        const tipRot = tipLagStroke * 15;
        refs.backTip.style.transform = `rotate(${tipRot.toFixed(2)}deg)`;
      }
    };

    const tick = (now: number) => {
      if (!document.hidden) {
        const tSec = (now - start) / 1000;
        animateBird(
          tSec,
          {
            cycleDuration: 21,
            timeOffset: 4.4,
            baseY: 6,
            waveAmpY: 11,
            scale: 1,
            flapFreq: 1.55,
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
            cycleDuration: 24.5,
            timeOffset: 15.2,
            baseY: 36,
            waveAmpY: 9,
            scale: 0.8,
            flapFreq: 1.68,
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
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="ff-birds-3d pointer-events-none fixed inset-x-0 top-2 sm:top-3 h-52 sm:h-56 overflow-hidden z-10"
    >
      <div
        ref={leadFlightRef}
        data-testid="hadeda-ibis"
        style={{ transform: 'translate3d(18vw, 8px, 0)' }}
        className="absolute top-1 sm:top-2 left-0 will-change-transform"
      >
        <RealisticHadedaSvg
          idPrefix="hadeda-lead"
          className="w-36 h-24 sm:w-46 sm:h-30 drop-shadow-[0_4px_8px_rgba(35,33,29,0.10)]"
          bodyRef={leadBodyRef}
          backWingRef={leadBackWingRef}
          backTipRef={leadBackTipRef}
          frontWingRef={leadFrontWingRef}
          frontTipRef={leadFrontTipRef}
        />
      </div>

      <div
        ref={mateFlightRef}
        style={{ transform: 'translate3d(58vw, 38px, 0) scale(0.8)' }}
        className="absolute top-6 sm:top-9 left-0 opacity-92 will-change-transform"
      >
        <RealisticHadedaSvg
          idPrefix="hadeda-mate"
          className="w-34 h-22 sm:w-42 sm:h-28 drop-shadow-[0_3px_6px_rgba(35,33,29,0.08)]"
          bodyRef={mateBodyRef}
          backWingRef={mateBackWingRef}
          backTipRef={mateBackTipRef}
          frontWingRef={mateFrontWingRef}
          frontTipRef={mateFrontTipRef}
        />
      </div>
    </div>
  );
}

function RealisticHadedaSvg({
  idPrefix,
  className,
  bodyRef,
  backWingRef,
  backTipRef,
  frontWingRef,
  frontTipRef,
}: {
  idPrefix: string;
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
        {/* Soft ash-brown & olive-taupe Hadeda body plumage */}
        <linearGradient id={`${idPrefix}-body`} x1="56" y1="62" x2="164" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C7265" />
          <stop offset="48%" stopColor="#6B6258" />
          <stop offset="100%" stopColor="#534C45" />
        </linearGradient>

        <linearGradient id={`${idPrefix}-neck`} x1="132" y1="56" x2="176" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8A8177" />
          <stop offset="60%" stopColor="#716961" />
          <stop offset="100%" stopColor="#5B554E" />
        </linearGradient>

        {/* Authentic metallic iridescent turquoise-emerald-bronze greater & median coverts */}
        <linearGradient id={`${idPrefix}-iridescent`} x1="118" y1="68" x2="54" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#738458" />
          <stop offset="28%" stopColor="#4B9A7C" />
          <stop offset="64%" stopColor="#64BFA0" />
          <stop offset="100%" stopColor="#2F6B57" />
        </linearGradient>

        {/* Charcoal-bronze flight primaries */}
        <linearGradient id={`${idPrefix}-primaries`} x1="94" y1="58" x2="22" y2="14" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#474E48" />
          <stop offset="55%" stopColor="#323836" />
          <stop offset="100%" stopColor="#232726" />
        </linearGradient>

        <linearGradient id={`${idPrefix}-backwing`} x1="108" y1="68" x2="36" y2="18" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B6D59" />
          <stop offset="50%" stopColor="#2D4A40" />
          <stop offset="100%" stopColor="#232827" />
        </linearGradient>
      </defs>

      <g ref={bodyRef} style={{ transformOrigin: '116px 76px' }}>
        {/* === FAR / BACK ARTICULATED WING === */}
        <g ref={backWingRef} style={{ transformOrigin: '108px 70px' }}>
          <path
            d="M114 70 C104 49, 86 33, 64 25 C72 42, 84 57, 98 72 Z"
            fill={`url(#${idPrefix}-backwing)`}
            stroke="#2E2A25"
            strokeOpacity="0.45"
            strokeWidth="1.1"
          />
          <g ref={backTipRef} style={{ transformOrigin: '68px 34px' }}>
            <path
              d="M72 34 C56 24, 41 19, 25 18 C31 23, 39 27, 46 30 L22 25 C28 30, 38 34, 47 36 L26 34 C34 39, 44 42, 54 44 L35 44 C46 49, 60 54, 76 58 Z"
              fill="#282E2C"
              stroke="#222524"
              strokeOpacity="0.45"
              strokeWidth="1"
              strokeLinejoin="round"
            />
          </g>
        </g>

        {/* === STREAMLINED TRAILING DARK LEGS (tucked cleanly beneath tail, zero cartoon red toes) === */}
        <path
          d="M66 84 C52 87, 38 90, 26 92 M68 86.5 C55 90, 42 93, 30 95"
          stroke="#2E3133"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M26 92 L19 91.5 M26 92 L20 94.2 M30 95 L23 95 M30 95 L24 97.4"
          stroke="#3A3D40"
          strokeWidth="1.2"
          strokeLinecap="round"
        />

        {/* === BROAD ROUNDED BRONZE-SLATE TAIL === */}
        <path
          d="M68 78 L31 74 C26 78, 28 85, 36 88 L66 86 Z"
          fill="#353B37"
          stroke="#282623"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M62 80 L34 78 M61 83 L36 83"
          stroke="#52685D"
          strokeOpacity="0.4"
          strokeWidth="0.9"
        />

        {/* === BODY, EXTENDED NECK & HEAD === */}
        <path
          d="M60 80 C70 65, 95 60, 124 65 C137 67, 147 64, 156 59 C163 55, 172 55, 177 60 C180 65, 176 72, 167 74 C156 76, 147 83, 132 88 C108 94, 80 92, 60 80 Z"
          fill={`url(#${idPrefix}-body)`}
          stroke="#2E2924"
          strokeOpacity="0.52"
          strokeWidth="1.25"
          strokeLinejoin="round"
        />

        {/* Soft grey-ash neck & breast feather sheen */}
        <path
          d="M126 66 C138 67, 149 64, 158 59 C164 56, 172 56, 176 61 C178 65, 174 71, 166 73 C156 75, 147 81, 135 85 C129 79, 126 72, 126 66 Z"
          fill={`url(#${idPrefix}-neck)`}
        />
        <path
          d="M84 87 C104 90, 124 87, 141 79"
          stroke="#9E9488"
          strokeOpacity="0.5"
          strokeWidth="1.5"
          strokeLinecap="round"
        />

        {/* Dark facial lores */}
        <path
          d="M166 59 C170 57.5, 175 58.5, 178 62 C176 65.5, 171 66.5, 166 64.5 Z"
          fill="#2D2B29"
        />

        {/* Authentic Hadeda Ivory-White Cheek / Moustache Stripe (Reference Photos 3 & 4) */}
        <path
          d="M161 65.2 C166.5 67.2, 172.5 67, 176.8 65.2 C173.5 68.8, 166.5 69.2, 160.2 66.8 Z"
          fill="#F6F1E7"
        />

        {/* Pearl-White Iris Ring & Dark Pupil (Reference Photo 4) */}
        <circle cx="169.5" cy="61.2" r="2.35" fill="#ECE7DF" stroke="#262422" strokeWidth="0.55" />
        <circle cx="169.7" cy="61.2" r="1.25" fill="#141618" />
        <circle cx="170.2" cy="60.7" r="0.45" fill="#FFFFFF" />

        {/* Long Slender Decurved Ibis Bill + Crimson-Red Culmen Ridge (Reference Photo 4) */}
        <path
          d="M176.5 60.5 C195 62.5, 213 73.5, 225 91.5 C224.2 92.2, 222.8 91.5, 221.4 89.8 C209.5 75.8, 193.5 67.2, 175.8 65.4 Z"
          fill="#25282B"
          stroke="#1B1D20"
          strokeOpacity="0.7"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
        {/* Crimson upper culmen streak along basal half of beak */}
        <path
          d="M177.2 61.1 C189 62.6, 200.5 68.2, 209.5 75.8"
          stroke="#C5413C"
          strokeWidth="1.65"
          strokeLinecap="round"
        />

        {/* === NEAR / FOREGROUND 2-JOINT ARTICULATED WING === */}
        <g ref={frontWingRef} style={{ transformOrigin: '116px 73px' }}>
          {/* Outer wrist + slotted primary flight feathers (lags inner wing for whip/camber) */}
          <g ref={frontTipRef} style={{ transformOrigin: '78px 44px' }}>
            <path
              d="M86 44 C66 28, 45 18, 20 14 C27 20, 36 25, 45 29 L16 23 C23 29, 34 34, 44 37 L19 34 C27 40, 39 45, 50 47 L26 46 C36 52, 48 56, 59 58 L38 58 C52 64, 70 69, 90 72 Z"
              fill={`url(#${idPrefix}-primaries)`}
              stroke="#232625"
              strokeOpacity="0.52"
              strokeWidth="1.05"
              strokeLinejoin="round"
            />
            {/* Delicate primary feather shafts */}
            <path
              d="M82 48 C63 35, 44 25, 25 18 M78 53 C59 42, 40 33, 22 27 M76 58 C58 50, 41 43, 25 38"
              stroke="#687870"
              strokeOpacity="0.38"
              strokeWidth="0.85"
              strokeLinecap="round"
            />
          </g>

          {/* Inner Wing Coverts: Iridescent Emerald-Turquoise Scalloped Plumage (Reference Photos 3 & 4) */}
          <path
            d="M122 73 C114 52, 95 34, 72 27 C67 39, 69 54, 78 66 C90 72, 106 76, 122 73 Z"
            fill={`url(#${idPrefix}-iridescent)`}
            stroke="#284237"
            strokeOpacity="0.45"
            strokeWidth="1.05"
            strokeLinejoin="round"
          />

          {/* Layered scalloped metallic feather rows */}
          <path
            d="M114 66 C104 54, 91 44, 76 39 M108 70 C97 60, 84 51, 72 47"
            stroke="#9BE3C8"
            strokeOpacity="0.5"
            strokeWidth="1.15"
            strokeLinecap="round"
          />
          <path
            d="M121 71 C114 57, 101 44, 86 37 C91 49, 98 61, 109 71 Z"
            fill="#7D8662"
            fillOpacity="0.58"
          />
          {/* Taupe lesser shoulder coverts blending smoothly into back */}
          <path
            d="M123 72 C118 60, 108 50, 96 45 C100 55, 107 65, 117 73 Z"
            fill="#7A7064"
            fillOpacity="0.82"
          />
        </g>
      </g>
    </svg>
  );
}

/**
 * Multi-Layered Wind-Rigged King Proteas (Protea cynaroides)
 * Built from Reference Photos 5 & 6:
 * - Woody crimson-terracotta stem
 * - Broad glossy fynbos leaves with chartreuse midribs & red-tinted margins (independent rustle!)
 * - Imbricate scaly base cup + pointed velvety rose bracts with frosty-white downy fringes
 * - Golden-ochre inner collar + domed snow-white silky floret cone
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

        // Compound Cape Doctor sea-breeze harmonics (organic wind gusts, never robotic)
        const gustA =
          Math.sin(t * 1.15) * 3.8 +
          Math.sin(t * 2.35 + 0.8) * 1.65 +
          Math.cos(t * 0.62) * 1.1;
        const headLagA =
          Math.sin(t * 1.15 - 0.45) * 2.5 +
          Math.sin(t * 2.35 + 0.3) * 1.25;
        const leafRustleA1 =
          Math.sin(t * 1.9 + 0.4) * 5.6 + Math.sin(t * 3.7) * 2.2;
        const leafRustleA2 =
          Math.sin(t * 1.75 + 1.9) * 6.2 + Math.cos(t * 3.4 + 0.6) * 2.4;
        const bractBreathA = Math.sin(t * 1.6 - 0.3) * 2.6;

        // Companion left protea (phase-offset)
        const gustB =
          10.5 +
          Math.sin(t * 1.28 - 1.1) * 3.5 +
          Math.sin(t * 2.5 + 1.4) * 1.5;
        const headLagB = Math.sin(t * 1.28 - 1.55) * 2.3;
        const leafRustleB = Math.sin(t * 2.05 - 0.7) * 5.8;

        // Right protea (mirror coastal gust)
        const gustC =
          Math.sin(t * 1.08 - 0.6) * -4.1 +
          Math.sin(t * 2.22 + 1.7) * -1.7 +
          Math.cos(t * 0.58 + 1.1) * -1.1;
        const headLagC =
          Math.sin(t * 1.08 - 1.05) * -2.6 +
          Math.sin(t * 2.22 + 1.2) * -1.2;
        const leafRustleC1 =
          Math.sin(t * 1.85 + 1.2) * -5.8 + Math.sin(t * 3.5 + 0.4) * -2.3;
        const leafRustleC2 =
          Math.sin(t * 1.68 + 2.6) * -6.4 + Math.cos(t * 3.2) * -2.2;
        const bractBreathC = Math.sin(t * 1.52 + 0.9) * 2.7;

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
      {/* Bottom-Left King Protea Cluster (Hero Open Bloom + Companion Bloom) */}
      <div className="absolute left-[-10px] sm:left-2 lg:left-5 bottom-[-12px] flex items-end">
        <div
          style={{
            transformOrigin: '50% 98%',
            transform: 'rotate(var(--protea-a-stem, 0deg))',
          }}
          className="will-change-transform"
        >
          <DetailedKingProteaSvg
            idPrefix="kp-left-hero"
            varPrefix="a"
            className="w-30 h-34 sm:w-46 sm:h-52 lg:w-54 lg:h-60 drop-shadow-[0_6px_14px_rgba(35,33,29,0.14)]"
          />
        </div>

        <div
          style={{
            transformOrigin: '48% 98%',
            transform: 'rotate(var(--protea-b-stem, 10deg))',
          }}
          className="hidden sm:block -ml-18 lg:-ml-22 mb-[-12px] will-change-transform"
        >
          <DetailedKingProteaSvg
            idPrefix="kp-left-mate"
            varPrefix="b"
            className="w-30 h-34 lg:w-38 lg:h-44 opacity-95 drop-shadow-[0_4px_10px_rgba(35,33,29,0.12)]"
          />
        </div>
      </div>

      {/* Bottom-Right King Protea Hero Bloom */}
      <div className="absolute right-[-10px] sm:right-2 lg:right-5 bottom-[-12px] flex items-end">
        <div
          style={{
            transformOrigin: '50% 98%',
            transform: 'rotate(var(--protea-c-stem, 0deg))',
          }}
          className="will-change-transform"
        >
          <DetailedKingProteaSvg
            idPrefix="kp-right-hero"
            varPrefix="c"
            mirrored
            className="w-30 h-34 sm:w-44 sm:h-50 lg:w-52 lg:h-58 drop-shadow-[0_6px_14px_rgba(35,33,29,0.14)]"
          />
        </div>
      </div>
    </div>
  );
}

function DetailedKingProteaSvg({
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
  // Back crown bracts: angle in degrees around center (130, 120)
  const backBractAngles = [-68, -54, -40, -27, -13, 0, 13, 27, 40, 54, 68];

  // Silky white styles radiating cleanly from the golden collar toward the domed apex (130, 74)
  const styleOffsets = [-42, -35, -28, -21, -14, -7, 0, 7, 14, 21, 28, 35, 42];

  return (
    <svg
      viewBox="0 0 260 300"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
      style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
    >
      <defs>
        {/* Woody crimson-terracotta protea stem (Reference Photo 5) */}
        <linearGradient id={`${idPrefix}-stem`} x1="118" y1="200" x2="138" y2="200" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5C281E" />
          <stop offset="45%" stopColor="#863F30" />
          <stop offset="100%" stopColor="#682E23" />
        </linearGradient>

        {/* Glossy broad fynbos olive-emerald leaves */}
        <linearGradient id={`${idPrefix}-leaf-l`} x1="34" y1="180" x2="124" y2="262" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#688F52" />
          <stop offset="52%" stopColor="#466F42" />
          <stop offset="100%" stopColor="#2B4B2E" />
        </linearGradient>

        <linearGradient id={`${idPrefix}-leaf-r`} x1="224" y1="176" x2="128" y2="260" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#709758" />
          <stop offset="50%" stopColor="#4B7445" />
          <stop offset="100%" stopColor="#2E5031" />
        </linearGradient>

        {/* Velvety King Protea rose-carmine bract gradient */}
        <linearGradient id={`${idPrefix}-bract-back`} x1="130" y1="18" x2="130" y2="128" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#BE445E" />
          <stop offset="38%" stopColor="#DF6E84" />
          <stop offset="82%" stopColor="#F1A7B5" />
          <stop offset="100%" stopColor="#E6B6A8" />
        </linearGradient>

        <linearGradient id={`${idPrefix}-bract-front`} x1="130" y1="92" x2="130" y2="168" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D1546E" />
          <stop offset="48%" stopColor="#EB8D9E" />
          <stop offset="100%" stopColor="#F6CFD5" />
        </linearGradient>

        {/* Silky snow-white domed floret cone with soft spherical parchment shading */}
        <radialGradient id={`${idPrefix}-cone`} cx="46%" cy="34%" r="64%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="54%" stopColor="#FAF5EE" />
          <stop offset="84%" stopColor="#E6DDD0" />
          <stop offset="100%" stopColor="#CEBFA9" />
        </radialGradient>

        {/* Golden-ochre inner stamen collar at base of white dome (Reference Photos 5 & 6) */}
        <linearGradient id={`${idPrefix}-collar`} x1="80" y1="126" x2="180" y2="126" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9B6A23" />
          <stop offset="50%" stopColor="#D19A3E" />
          <stop offset="100%" stopColor="#956420" />
        </linearGradient>
      </defs>

      {/* === WOODY CRIMSON-TERRACOTTA STEM === */}
      <path
        d="M123 158 C121 200, 120 246, 122 296 L135 296 C133 246, 134 200, 136 158 Z"
        fill={`url(#${idPrefix}-stem)`}
      />
      <path
        d="M127 164 C125 206, 125 248, 126 292"
        stroke="#A95C49"
        strokeOpacity="0.55"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* === INDEPENDENTLY RUSTLING GLOSSY FYNBOS LEAVES (broad obovate with chartreuse midribs & red edges) === */}
      {/* Upper back leaves */}
      <g
        style={{
          transformOrigin: '126px 214px',
          transform: `rotate(var(--protea-${varPrefix}-leaf2, 0deg))`,
        }}
      >
        <path
          d="M125 216 C100 198, 76 174, 68 148 C67 142, 74 139, 82 144 C104 158, 118 184, 126 212 Z"
          fill="#3E643B"
          stroke="#7E4C3F"
          strokeOpacity="0.45"
          strokeWidth="1.1"
        />
        <path d="M124 213 C104 191, 88 168, 74 146" stroke="#A6BD68" strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" />

        <path
          d="M133 218 C158 198, 182 174, 192 148 C193 142, 186 139, 178 144 C156 158, 141 184, 133 214 Z"
          fill="#436B3F"
          stroke="#7E4C3F"
          strokeOpacity="0.45"
          strokeWidth="1.1"
        />
        <path d="M134 214 C154 192, 170 169, 185 146" stroke="#A6BD68" strokeOpacity="0.7" strokeWidth="1.3" strokeLinecap="round" />
      </g>

      {/* Broad foreground left fynbos leaves */}
      <g
        style={{
          transformOrigin: '124px 262px',
          transform: `rotate(var(--protea-${varPrefix}-leaf1, 0deg))`,
        }}
      >
        <path
          d="M124 268 C88 258, 46 236, 22 204 C16 196, 23 184, 36 186 C68 190, 102 222, 125 260 Z"
          fill={`url(#${idPrefix}-leaf-l)`}
          stroke="#864E40"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
        <path
          d="M123 263 C92 242, 58 216, 28 194"
          stroke="#B4C972"
          strokeOpacity="0.82"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M124 256 C98 232, 74 202, 64 174 C62 167, 70 162, 80 167 C102 180, 117 216, 126 250 Z"
          fill="#527B4A"
          stroke="#864E40"
          strokeOpacity="0.48"
          strokeWidth="1.1"
        />
        <path
          d="M124 251 C104 224, 86 196, 71 171"
          stroke="#B8CD78"
          strokeOpacity="0.75"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
      </g>

      {/* Broad foreground right fynbos leaves */}
      <g
        style={{
          transformOrigin: '133px 262px',
          transform: `rotate(calc(var(--protea-${varPrefix}-leaf2, 0deg) * -0.9))`,
        }}
      >
        <path
          d="M132 268 C168 258, 210 236, 236 204 C242 196, 235 184, 222 186 C190 190, 155 222, 132 260 Z"
          fill={`url(#${idPrefix}-leaf-r)`}
          stroke="#864E40"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
        <path
          d="M134 263 C165 242, 199 216, 229 194"
          stroke="#B4C972"
          strokeOpacity="0.82"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M133 254 C159 230, 183 200, 193 172 C195 165, 187 160, 177 165 C155 178, 140 214, 131 248 Z"
          fill="#56804D"
          stroke="#864E40"
          strokeOpacity="0.48"
          strokeWidth="1.1"
        />
        <path
          d="M133 249 C153 222, 171 194, 186 169"
          stroke="#B8CD78"
          strokeOpacity="0.75"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
      </g>

      {/* === SECONDARY NODDING KING PROTEA FLOWERHEAD === */}
      <g
        style={{
          transformOrigin: '130px 164px',
          transform: `rotate(var(--protea-${varPrefix}-head, 0deg))`,
        }}
      >
        {/* BACK ROYAL CROWN OF POINTED VELVETY ROSE BRACTS WITH SILKY WHITE FRINGE */}
        <g
          style={{
            transformOrigin: '130px 132px',
            transform: `scaleX(calc(1 + 0.004 * 0)) rotate(calc(var(--protea-${varPrefix}-bract, 0deg) * 0.45))`,
          }}
        >
          {backBractAngles.map((deg, idx) => {
            const distFromCenter = Math.abs(deg) / 68;
            const lenScale = 1 - distFromCenter * 0.14;
            return (
              <g
                key={deg}
                transform={`translate(130, 128) rotate(${deg}) scale(1, ${lenScale.toFixed(3)})`}
              >
                <path
                  d="M -13 0 C -17 -38, -11 -76, 0 -110 C 11 -76, 17 -38, 13 0 Z"
                  fill={`url(#${idPrefix}-bract-back)`}
                  fillOpacity={idx % 2 === 0 ? 0.96 : 0.88}
                  stroke="#FCEFF1"
                  strokeOpacity="0.82"
                  strokeWidth="1.35"
                  strokeLinejoin="round"
                />
                {/* Subtle velvet central ridge */}
                <path
                  d="M 0 -98 L 0 -18"
                  stroke="#A63850"
                  strokeOpacity="0.26"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </g>

        {/* GOLDEN-OCHRE INNER STAMEN COLLAR (visible ring between bracts and white dome in Photos 5 & 6) */}
        <ellipse
          cx="130"
          cy="118"
          rx="55"
          ry="24"
          fill={`url(#${idPrefix}-collar)`}
        />
        {/* Fine golden stamen spikes around base of white cushion */}
        {Array.from({ length: 21 }).map((_, idx) => {
          const x = 80 + idx * 5;
          const archY = 122 - Math.sin((idx / 20) * Math.PI) * 12;
          return (
            <line
              key={idx}
              x1={x}
              y1={archY + 9}
              x2={130 + (x - 130) * 0.82}
              y2={archY - 7}
              stroke={idx % 2 === 0 ? '#E8B85C' : '#8A5A19'}
              strokeWidth="1.35"
              strokeLinecap="round"
            />
          );
        })}

        {/* SILKY SNOW-WHITE DOMED FLORET CONE (Reference Photos 5 & 6) */}
        <path
          d="M 79 116 C 82 78, 105 56, 130 54 C 155 56, 178 78, 181 116 C 166 134, 94 134, 79 116 Z"
          fill={`url(#${idPrefix}-cone)`}
        />

        {/* Silky white & pearl-silver feathery styles converging cleanly to the dome apex */}
        {styleOffsets.map((dx, idx) => {
          const startX = 130 + dx * 1.16;
          const startY = 121 - (1 - Math.abs(dx) / 46) * 6;
          const ctrlX = 130 + dx * 0.72;
          const ctrlY = 78 + Math.abs(dx) * 0.24;
          const tipX = 130 + dx * 0.14;
          const tipY = 56 + Math.abs(dx) * 0.08;
          return (
            <g key={dx}>
              <path
                d={`M ${startX.toFixed(1)} ${startY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)}`}
                stroke={idx % 2 === 0 ? '#B7AA9B' : '#CFC3B4'}
                strokeOpacity="0.62"
                strokeWidth="1.35"
                strokeLinecap="round"
              />
              <path
                d={`M ${(startX - 1.2).toFixed(1)} ${(startY - 1).toFixed(1)} Q ${(ctrlX - 0.8).toFixed(1)} ${(ctrlY - 1.5).toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)}`}
                stroke="#FFFFFF"
                strokeOpacity="0.92"
                strokeWidth="1.55"
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {/* Soft blush-ivory tufted crown tip */}
        <ellipse cx="130" cy="57" rx="13" ry="4.5" fill="#F8E6E8" fillOpacity="0.72" />

        {/* FOREGROUND BOWL BRACTS CRADLING THE DOME (flutter subtly with wind gusts) */}
        <g
          style={{
            transformOrigin: '105px 144px',
            transform: `rotate(calc(var(--protea-${varPrefix}-bract, 0deg) * -0.7))`,
          }}
        >
          <path
            d="M 102 146 C 74 134, 54 110, 44 78 C 66 92, 86 114, 108 138 Z"
            fill={`url(#${idPrefix}-bract-front)`}
            stroke="#FFF4F6"
            strokeOpacity="0.82"
            strokeWidth="1.2"
          />
          <path
            d="M 114 150 C 92 138, 76 116, 72 88 C 90 102, 106 122, 120 144 Z"
            fill={`url(#${idPrefix}-bract-front)`}
            stroke="#FFF4F6"
            strokeOpacity="0.85"
            strokeWidth="1.2"
          />
        </g>

        <g
          style={{
            transformOrigin: '155px 144px',
            transform: `rotate(calc(var(--protea-${varPrefix}-bract, 0deg) * 0.7))`,
          }}
        >
          <path
            d="M 158 146 C 186 134, 206 110, 216 78 C 194 92, 174 114, 152 138 Z"
            fill={`url(#${idPrefix}-bract-front)`}
            stroke="#FFF4F6"
            strokeOpacity="0.82"
            strokeWidth="1.2"
          />
          <path
            d="M 146 150 C 168 138, 184 116, 188 88 C 170 102, 154 122, 140 144 Z"
            fill={`url(#${idPrefix}-bract-front)`}
            stroke="#FFF4F6"
            strokeOpacity="0.85"
            strokeWidth="1.2"
          />
        </g>

        {/* Center foreground petal */}
        <path
          d="M 120 152 C 118 132, 123 110, 130 94 C 137 110, 142 132, 140 152 Z"
          fill={`url(#${idPrefix}-bract-front)`}
          stroke="#FFF5F7"
          strokeOpacity="0.88"
          strokeWidth="1.2"
        />

        {/* IMBRICATE SCALY INVOLUCRAL BASE CUP (artichoke-like overlapping rose & sage scales from Photos 5 & 6) */}
        <path
          d="M 92 144 C 98 132, 108 126, 116 142 C 110 152, 98 152, 92 144 Z"
          fill="#E59AA7"
          stroke="#FFF2F4"
          strokeOpacity="0.7"
          strokeWidth="0.95"
        />
        <path
          d="M 168 144 C 162 132, 152 126, 144 142 C 150 152, 162 152, 168 144 Z"
          fill="#E59AA7"
          stroke="#FFF2F4"
          strokeOpacity="0.7"
          strokeWidth="0.95"
        />
        <path
          d="M 104 152 C 110 138, 120 134, 127 150 C 120 159, 110 158, 104 152 Z"
          fill="#F0BEC6"
          stroke="#FFF5F6"
          strokeOpacity="0.75"
          strokeWidth="0.95"
        />
        <path
          d="M 156 152 C 150 138, 140 134, 133 150 C 140 159, 150 158, 156 152 Z"
          fill="#F0BEC6"
          stroke="#FFF5F6"
          strokeOpacity="0.75"
          strokeWidth="0.95"
        />
        <path
          d="M 118 156 C 123 142, 137 142, 142 156 C 136 165, 124 165, 118 156 Z"
          fill="#F5D3D8"
          stroke="#9E5664"
          strokeOpacity="0.32"
          strokeWidth="0.95"
        />
        {/* Small sage-rose basal scales */}
        <path
          d="M 112 162 C 118 154, 126 155, 130 165 C 123 169, 115 167, 112 162 Z"
          fill="#C28D7E"
        />
        <path
          d="M 148 162 C 142 154, 134 155, 130 165 C 137 169, 145 167, 148 162 Z"
          fill="#B68072"
        />
      </g>
    </svg>
  );
}

/**
 * Zero-GPU Procedural 2D Canvas Table Bay Waves, Shorebreak Foam & Devil's Peak Sunrise Water Glints.
 * Mapped directly to the water geometry of finflow_sa_mountain_horizon.webp (no central yellow bars).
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

    // Diagonal Blouberg beach shoreline curve y(nx) in normalized [0..1] image coordinates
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
      // Clip strictly inside Table Bay's painted water basin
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

      // 1. Perspective-spaced rolling watercolor ocean swells (7 depth bands)
      const bandDepths = [0.08, 0.20, 0.34, 0.49, 0.64, 0.79, 0.91];
      for (let b = 0; b < bandDepths.length; b++) {
        const depth = bandDepths[b]; // 0 = far harbour, 1 = near shore
        const amp = (0.9 + depth * 2.4) * (height / 360);
        const speed = 0.65 + depth * 0.75;
        const freq = 0.016 - depth * 0.005;
        const xStart = width * (0.06 + (1 - depth) * 0.04);
        const xEnd = width * 0.95;

        // Soft slate-teal watercolor wave trough ribbon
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

        // Delicate sea-foam crest highlights on mid-to-near swells
        if (b >= 2) {
          const segCount = 3;
          for (let s = 0; s < segCount; s++) {
            const centerNx =
              0.16 +
              ((s * 0.27 + b * 0.13 + tSec * 0.014 * (s % 2 === 0 ? 1 : -1)) % 0.74 + 0.74) %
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
            ctx.strokeStyle = `rgba(255, 253, 247, ${(0.22 + pulse * 0.38).toFixed(3)})`;
            ctx.lineWidth = 0.9 + depth * 1.15;
            ctx.stroke();
          }
        }
      }

      // 2. Gentle Blouberg Beach Shorebreak Foam (washes softly onto the curved sandy beach)
      for (let w = 0; w < 2; w++) {
        const cycle = ((tSec * 0.18 + w * 0.5) % 1);
        // Push toward beach (cycle 0 -> 1 moves closer to beachEdgeY)
        const shorePull = 0.026 * (1 - cycle);
        const alpha = Math.sin(cycle * Math.PI) * 0.52;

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
        ctx.lineWidth = 1.6 - cycle * 0.6;
        ctx.lineCap = 'round';
        ctx.stroke();
      }

      // 3. Devil's Peak Sunrise Water Caustics / Glints (right-side sun column x = 0.72..0.90)
      const glintRows = 14;
      for (let r = 0; r < glintRows; r++) {
        const frac = r / (glintRows - 1);
        const ny = 0.655 + frac * 0.225;
        // Slight perspective widening closer to shore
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
        ctx.strokeStyle = `rgba(255, 226, 138, ${(0.18 + twinkle * 0.34).toFixed(3)})`;
        ctx.lineWidth = 1.2 + frac * 1.1;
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
