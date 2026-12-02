'use client';

import {useEffect, useRef, useState} from 'react';
import type {ReactNode} from 'react';
import {HEADER_REVEAL_THRESHOLD_PX, shouldShowHeader} from '@/lib/scroll';

/**
 * Wraps the (server-rendered, unmodified) Header in a sticky container that
 * hides on scroll-down and reveals on scroll-up. The direction/threshold
 * decision itself lives in `shouldShowHeader` (lib/scroll.ts) so it can be
 * unit-tested without a DOM; this component is just the scroll-event wiring.
 */
export function StickyHeader({children}: {children: ReactNode}) {
  const [visible, setVisible] = useState(true);
  const lastScrollYRef = useRef(0);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    lastScrollYRef.current = window.scrollY;

    function handleScroll() {
      if (frameRef.current !== null) return;
      frameRef.current = window.requestAnimationFrame(() => {
        const currentScrollY = window.scrollY;
        setVisible(shouldShowHeader(lastScrollYRef.current, currentScrollY, HEADER_REVEAL_THRESHOLD_PX));
        lastScrollYRef.current = currentScrollY;
        frameRef.current = null;
      });
    }

    window.addEventListener('scroll', handleScroll, {passive: true});
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    };
  }, []);

  return (
    <div
      className={`sticky top-0 z-30 transition-transform duration-[250ms] ease-out ${
        visible ? 'translate-y-0' : '-translate-y-[110%]'
      }`}
    >
      {children}
    </div>
  );
}
