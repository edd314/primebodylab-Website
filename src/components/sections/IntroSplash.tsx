'use client';

import Image from 'next/image';
import {useEffect, useRef, useState} from 'react';
import {hasSeenIntro, markIntroSeen} from '@/lib/introSplash';
import type {IntroSplash as IntroSplashContent, Locale, VideoIntro as VideoIntroContent} from '@/content/schema';

const LOGO_PHASE_MS = 1200;
const CEILING_MS = 4000;
const REDUCED_MOTION_HOLD_MS = 1000;
const EXIT_MS = 300;
const SKIP_VISIBLE_DELAY_MS = 400;

type Phase = 'logo' | 'video' | 'exiting';

export function IntroSplash({
  locale,
  copy,
  video,
}: {
  locale: Locale;
  copy: IntroSplashContent;
  video: VideoIntroContent;
}) {
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState<Phase>('logo');
  const [skipVisible, setSkipVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [tilt, setTilt] = useState({x: 0, y: 0});
  const exitedRef = useRef(false);
  const exitRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (hasSeenIntro(window.localStorage)) return;

    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const prefersReduced = media.matches;
    setReducedMotion(prefersReduced);
    setVisible(true);

    const exit = () => {
      if (exitedRef.current) return;
      exitedRef.current = true;
      setPhase('exiting');
      markIntroSeen(window.localStorage);
      // Lets WelcomePopup (otherwise idle on first visit) start its own
      // show-delay only once the intro is actually gone, instead of
      // appearing the instant this overlay unmounts.
      window.dispatchEvent(new Event('pbl:intro-dismissed'));
      window.setTimeout(() => setVisible(false), EXIT_MS);
    };
    exitRef.current = exit;

    const skipTimer = window.setTimeout(() => setSkipVisible(true), SKIP_VISIBLE_DELAY_MS);
    const ceilingTimer = window.setTimeout(exit, prefersReduced ? REDUCED_MOTION_HOLD_MS : CEILING_MS);
    const videoTimer = prefersReduced
      ? undefined
      : window.setTimeout(() => setPhase('video'), LOGO_PHASE_MS);

    return () => {
      window.clearTimeout(skipTimer);
      window.clearTimeout(ceilingTimer);
      if (videoTimer) window.clearTimeout(videoTimer);
    };
    // Intentionally empty: this sequence only ever runs once, on first mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!visible) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') exitRef.current();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible]);

  useEffect(() => {
    if (!visible || reducedMotion) return;

    let frame = 0;
    const handlePointerMove = (event: PointerEvent) => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        const xRatio = event.clientX / window.innerWidth - 0.5;
        const yRatio = event.clientY / window.innerHeight - 0.5;
        setTilt({x: xRatio * 10, y: yRatio * -10});
        frame = 0;
      });
    };

    window.addEventListener('pointermove', handlePointerMove);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [visible, reducedMotion]);

  if (!visible) return null;

  const handleSkip = () => exitRef.current();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="PrimeBodyLab"
      onClick={handleSkip}
      className={`fixed inset-0 z-[60] flex items-center justify-center overflow-hidden bg-ink transition-opacity duration-300 ${
        phase === 'exiting' ? 'opacity-0' : 'opacity-100'
      }`}
      style={{perspective: '1000px'}}
    >
      <div
        className={`absolute transition-opacity duration-500 ${phase === 'logo' ? 'opacity-100' : 'opacity-0'}`}
        style={{
          transform: reducedMotion ? undefined : `rotateX(${tilt.y}deg) rotateY(${tilt.x}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        <Image
          src="/images/logo-mark.png"
          alt=""
          width={240}
          height={160}
          aria-hidden="true"
          // No `priority` here on purpose: Hero's portrait is already the
          // page's one `priority` image (AGENTS.md caps it at a single
          // image, since preloading several full srcsets stalled the e2e
          // suite badly in the past). This logo is tiny and still renders
          // fast lazily.
          className={`${
            reducedMotion ? '' : 'animate-[intro-logo-in_1s_ease-out] '
          }drop-shadow-[0_24px_48px_rgba(0,0,0,0.45)]`}
        />
      </div>

      {/* Mounted only once the logo phase ends, not just hidden via opacity —
          an always-mounted `autoPlay` video would start fetching immediately
          on page load and compete with Hero's own LCP image underneath. */}
      {!reducedMotion && (phase === 'video' || phase === 'exiting') && (
        <div
          className="absolute opacity-100 transition-opacity duration-500"
          style={{transform: 'rotateY(-4deg) rotateX(2deg)', transformStyle: 'preserve-3d'}}
        >
          <video
            src={video.src}
            poster={video.poster}
            aria-hidden="true"
            muted
            autoPlay
            loop
            playsInline
            className="h-[60vh] max-h-[420px] w-auto rounded-2xl object-cover shadow-[0_32px_64px_rgba(0,0,0,0.5)]"
          />
        </div>
      )}

      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          handleSkip();
        }}
        className={`absolute right-8 bottom-8 text-sm text-bone/80 transition-opacity duration-300 hover:underline ${
          skipVisible ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {copy.skipLabel[locale]}
      </button>
    </div>
  );
}
