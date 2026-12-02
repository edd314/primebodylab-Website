'use client';

import Image from 'next/image';
import {useEffect, useState} from 'react';
import {hasSeenLogoIntro, markLogoIntroSeen} from '@/lib/logoIntro';

const ENTER_MS = 800;
const HOLD_MS = 600;
const EXIT_MS = 600;

/**
 * First-visit-only. No skip control: total runtime is short enough
 * (~2s) that a skip button would be clutter, not a kindness.
 */
export function LogoIntro() {
  const [visible, setVisible] = useState(false);
  const [entered, setEntered] = useState(false);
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
    const exitTimer = window.setTimeout(() => setExiting(true), ENTER_MS + HOLD_MS);
    const unmountTimer = window.setTimeout(() => {
      markLogoIntroSeen(window.localStorage);
      setVisible(false);
    }, ENTER_MS + HOLD_MS + EXIT_MS);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(exitTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[60] flex items-center justify-center bg-bone transition-opacity ${
        exiting ? 'duration-[600ms]' : 'duration-[800ms]'
      } ${entered && !exiting ? 'opacity-100' : 'opacity-0'}`}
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
  );
}
