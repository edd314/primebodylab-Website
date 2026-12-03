'use client';

import Image from 'next/image';
import {useEffect, useState} from 'react';
import {hasSeenLogoIntro, markLogoIntroSeen} from '@/lib/logoIntro';

const ENTER_MS = 800;
const LOGO_ALONE_MS = 400;
const TEXT_ENTER_MS = 600;
const HOLD_MS = 4200;
const EXIT_MS = 1000;

/**
 * First-visit-only. No skip control: at 7s it's a deliberate brand
 * moment, not a long enough wait to need an escape hatch.
 */
export function LogoIntro() {
  const [visible, setVisible] = useState(false);
  const [entered, setEntered] = useState(false);
  const [textVisible, setTextVisible] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (hasSeenLogoIntro(window.localStorage)) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      // No overlay at all for reduced-motion visitors — not even an
      // instant flash. Straight to the homepage.
      markLogoIntroSeen(window.localStorage);
      return;
    }

    setVisible(true);
  }, []);

  useEffect(() => {
    if (!visible) return;

    const raf = window.requestAnimationFrame(() => setEntered(true));
    const textTimer = window.setTimeout(() => setTextVisible(true), ENTER_MS + LOGO_ALONE_MS);
    const exitTimer = window.setTimeout(
      () => setExiting(true),
      ENTER_MS + LOGO_ALONE_MS + TEXT_ENTER_MS + HOLD_MS,
    );
    const unmountTimer = window.setTimeout(() => {
      markLogoIntroSeen(window.localStorage);
      setVisible(false);
    }, ENTER_MS + LOGO_ALONE_MS + TEXT_ENTER_MS + HOLD_MS + EXIT_MS);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(textTimer);
      window.clearTimeout(exitTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-bone"
    >
      <div
        className={`transition-opacity ${exiting ? 'duration-[1000ms]' : 'duration-[800ms]'} ${
          entered && !exiting ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <Image
          src="/images/logo-mark.png"
          alt=""
          width={240}
          height={160}
          // No `priority` here on purpose: Hero's portrait is already the
          // page's one `priority` image (AGENTS.md caps it at a single
          // image — preloading several full srcsets stalled the e2e suite
          // badly in the past). This logo is tiny and still renders fast
          // lazily.
          className="drop-shadow-[0_24px_48px_rgba(0,0,0,0.25)]"
        />
      </div>

      <div
        className={`flex flex-col items-center leading-none transition-opacity ${
          exiting ? 'duration-[1000ms]' : 'duration-[600ms]'
        } ${textVisible && !exiting ? 'opacity-100' : 'opacity-0'}`}
      >
        <span className="text-2xl uppercase tracking-tight text-ink sm:text-3xl">PrimeBodyLab</span>
        <span className="mt-2 text-xs tracking-[0.25em] text-muted uppercase sm:text-sm">
          Massage &amp; Sports Recovery
        </span>
      </div>
    </div>
  );
}
