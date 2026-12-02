# Logo Intro and Sticky Header Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the removed video intro with a ~2s logo-only first-visit moment, and make the site header hide on scroll-down / reveal on scroll-up, site-wide.

**Architecture:** Two independent features. Feature 1 is a small client component (`LogoIntro`) gated by a `localStorage` flag, mirroring the storage-gating pattern already used elsewhere in this codebase. Feature 2 is a client wrapper (`StickyHeader`) around the existing (unmodified) `Header` server component, driven by a pure, unit-tested scroll-direction function plus a thin `useEffect` scroll listener.

**Tech Stack:** Next.js App Router, TypeScript, Tailwind CSS, Vitest. No new npm dependencies.

## Global Constraints

- `npm test`, `npx tsc --noEmit`, and `npm run build` must all pass before any task is considered done. (Note: at the time this plan was written, `npx tsc --noEmit` already fails on a pre-existing, unrelated error in `src/lib/__tests__/campaigns.test.ts` — not caused by this plan's changes. Confirm this plan introduces no *new* `tsc` errors; do not attempt to fix the pre-existing one as part of this work.)
- No new npm dependencies for either feature — plain scroll listener + CSS transform/transition only.
- Do not add `priority` to more than the single largest above-the-fold image. The logo intro's logo image must NOT have `priority`.
- No new user-facing copy is introduced by either feature, so no `{de, en}` content fields are needed.
- This is a solo-owner site where pushing to `main` auto-deploys to production. Do not push to `origin/main` as part of any task in this plan — that happens only after the whole plan is reviewed, tested locally, and approved.

---

### Task 1: Logo-intro storage gating (`src/lib/logoIntro.ts`)

**Files:**
- Create: `src/lib/logoIntro.ts`
- Test: `src/lib/__tests__/logoIntro.test.ts`

**Interfaces:**
- Produces: `LOGO_INTRO_STORAGE_KEY: string` (value `'pbl-intro-seen-v2'`), `hasSeenLogoIntro(storage: {getItem(key: string): string | null}): boolean`, `markLogoIntroSeen(storage: {setItem(key: string, value: string): void}): void`. Task 2's `LogoIntro` component consumes these three.

- [ ] **Step 1: Write the failing test**

Create `src/lib/__tests__/logoIntro.test.ts`:

```ts
import {describe, expect, it} from 'vitest';
import {hasSeenLogoIntro, markLogoIntroSeen} from '@/lib/logoIntro';

function createFakeStorage(initial: Record<string, string> = {}) {
  const store: Record<string, string> = {...initial};
  return {
    getItem: (key: string) => (key in store ? store[key] : null),
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
  };
}

describe('logoIntro storage gating', () => {
  it('reports unseen when the flag is absent', () => {
    expect(hasSeenLogoIntro(createFakeStorage())).toBe(false);
  });

  it('reports seen once the flag has been set', () => {
    const storage = createFakeStorage();
    markLogoIntroSeen(storage);
    expect(hasSeenLogoIntro(storage)).toBe(true);
  });

  it('ignores an unrelated stored value', () => {
    const storage = createFakeStorage({'pbl-intro-seen-v2': 'something-else'});
    expect(hasSeenLogoIntro(storage)).toBe(false);
  });

  it('treats a throwing storage.getItem as unseen rather than crashing', () => {
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
    };
    expect(hasSeenLogoIntro(throwing)).toBe(false);
  });

  it('does not throw when storage.setItem is blocked', () => {
    const throwing = {
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(() => markLogoIntroSeen(throwing)).not.toThrow();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/__tests__/logoIntro.test.ts`
Expected: FAIL — `Cannot find module '@/lib/logoIntro'`

- [ ] **Step 3: Write the implementation**

Create `src/lib/logoIntro.ts`:

```ts
export const LOGO_INTRO_STORAGE_KEY = 'pbl-intro-seen-v2';

type ReadableStorage = {getItem(key: string): string | null};
type WritableStorage = {setItem(key: string, value: string): void};

/**
 * Storage can throw in private-browsing / blocked-storage contexts. Treating
 * that as "unseen" is the safe default: worst case, a visitor whose browser
 * blocks storage sees the intro again — never a crash.
 */
export function hasSeenLogoIntro(storage: ReadableStorage): boolean {
  try {
    return storage.getItem(LOGO_INTRO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markLogoIntroSeen(storage: WritableStorage): void {
  try {
    storage.setItem(LOGO_INTRO_STORAGE_KEY, '1');
  } catch {
    // Same reasoning as above — a blocked write just means the intro
    // replays next time, which is harmless.
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/__tests__/logoIntro.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/logoIntro.ts src/lib/__tests__/logoIntro.test.ts
git commit -m "feat: add storage gating for the logo-only intro"
```

---

### Task 2: `LogoIntro` component, wired into the homepage; delete old `IntroSplash`

**Files:**
- Create: `src/components/sections/LogoIntro.tsx`
- Modify: `src/app/[locale]/page.tsx`
- Modify: `src/content/schema.ts` (remove `introSplashSchema` / `IntroSplash` type — lines 124-128 as of this writing)
- Delete: `src/components/sections/IntroSplash.tsx`
- Delete: `src/content/introSplash.ts`
- Delete: `src/content/__tests__/introSplash.test.ts`
- Delete: `src/lib/introSplash.ts`
- Delete: `src/lib/__tests__/introSplash.test.ts`

**Interfaces:**
- Consumes: `LOGO_INTRO_STORAGE_KEY`, `hasSeenLogoIntro`, `markLogoIntroSeen` from `@/lib/logoIntro` (Task 1).
- Produces: `LogoIntro` — a component with **no props** (it has no locale-dependent copy and no video to receive).

- [ ] **Step 1: Delete the old intro files**

```bash
git rm src/components/sections/IntroSplash.tsx
git rm src/content/introSplash.ts
git rm src/content/__tests__/introSplash.test.ts
git rm src/lib/introSplash.ts
git rm src/lib/__tests__/introSplash.test.ts
```

- [ ] **Step 2: Remove the now-unused schema types**

In `src/content/schema.ts`, delete these lines (locate by searching for `introSplashSchema`):

```ts
export const introSplashSchema = z.object({
  skipLabel: localizedText,
});

export type IntroSplash = z.infer<typeof introSplashSchema>;
```

Leave the blank line before/after tidy (don't leave two consecutive blank lines where this block was).

- [ ] **Step 3: Write the component**

Create `src/components/sections/LogoIntro.tsx`:

```tsx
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
```

- [ ] **Step 4: Wire it into the homepage**

In `src/app/[locale]/page.tsx`, add the import alongside the other section imports:

```ts
import {LogoIntro} from '@/components/sections/LogoIntro';
```

And render it first inside the returned fragment, before `<Hero ...>`:

```tsx
return (
  <>
    <LogoIntro />
    <Hero
      locale={locale}
      ...
```

- [ ] **Step 5: Run the full test suite**

Run: `npm test`
Expected: PASS — all suites pass, including the new `logoIntro.test.ts` from Task 1. No test should still reference `introSplash`.

- [ ] **Step 6: Type-check**

Run: `npx tsc --noEmit`
Expected: The only error is the pre-existing `src/lib/__tests__/campaigns.test.ts` one noted in Global Constraints. No error mentioning `introSplash`, `IntroSplash`, or `LogoIntro`.

- [ ] **Step 7: Build**

Run: `npm run build`
Expected: Build succeeds with no errors.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: replace video intro with a logo-only first-visit moment"
```

---

### Task 3: Revert `WelcomePopup` to its own unconditional show-delay

**Files:**
- Modify: `src/components/WelcomePopup.tsx`

**Interfaces:**
- Consumes: nothing from Tasks 1-2. `WelcomePopup` no longer depends on `LogoIntro`'s lifecycle in any way.

**Why:** The old `IntroSplash` dispatched a `pbl:intro-dismissed` window event so `WelcomePopup` could wait for it before starting its own show-delay. `LogoIntro` has no reason to coordinate with `WelcomePopup` — the two are now fully independent first-visit UI elements, and `WelcomePopup` should simply start its own timer on mount as it did before that coordination existed.

- [ ] **Step 1: Remove the `hasSeenIntro` import**

In `src/components/WelcomePopup.tsx`, delete this line:

```ts
import {hasSeenIntro} from '@/lib/introSplash';
```

(This import would now be a broken reference anyway, since Task 2 deleted `src/lib/introSplash.ts`.)

- [ ] **Step 2: Simplify the mount effect**

Replace:

```ts
  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY)) return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const startTimer = () => {
      timer = setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    };

    // On a first visit the intro overlay is about to play; wait for it to
    // finish rather than popping up behind/underneath it with no transition.
    // On a repeat visit (intro already seen, or never shown) start as before.
    if (hasSeenIntro(window.localStorage)) {
      startTimer();
    } else {
      window.addEventListener('pbl:intro-dismissed', startTimer, {once: true});
    }

    return () => {
      clearTimeout(timer);
      window.removeEventListener('pbl:intro-dismissed', startTimer);
    };
  }, []);
```

with:

```ts
  useEffect(() => {
    if (localStorage.getItem(STORAGE_KEY)) return;

    const timer = setTimeout(() => setVisible(true), SHOW_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);
```

- [ ] **Step 3: Run the full test suite**

Run: `npm test`
Expected: PASS (no test file exercises `WelcomePopup` directly today, so this step confirms nothing else broke).

- [ ] **Step 4: Type-check**

Run: `npx tsc --noEmit`
Expected: Same single pre-existing `campaigns.test.ts` error as before, nothing new.

- [ ] **Step 5: Commit**

```bash
git add src/components/WelcomePopup.tsx
git commit -m "fix: revert WelcomePopup to its own unconditional show-delay"
```

---

### Task 4: Scroll-direction decision function (`src/lib/scroll.ts`)

**Files:**
- Create: `src/lib/scroll.ts`
- Test: `src/lib/__tests__/scroll.test.ts`

**Interfaces:**
- Produces: `HEADER_REVEAL_THRESHOLD_PX: number` (value `80`), `shouldShowHeader(previousScrollY: number, currentScrollY: number, threshold: number): boolean`. Task 5's `StickyHeader` component consumes both.

- [ ] **Step 1: Write the failing test**

Create `src/lib/__tests__/scroll.test.ts`:

```ts
import {describe, expect, it} from 'vitest';
import {shouldShowHeader} from '@/lib/scroll';

describe('shouldShowHeader', () => {
  it('stays visible at the very top of the page', () => {
    expect(shouldShowHeader(0, 0, 80)).toBe(true);
  });

  it('stays visible within the no-hide threshold even while scrolling down', () => {
    expect(shouldShowHeader(10, 50, 80)).toBe(true);
  });

  it('stays visible exactly at the threshold boundary', () => {
    expect(shouldShowHeader(70, 80, 80)).toBe(true);
  });

  it('hides when scrolling down past the threshold', () => {
    expect(shouldShowHeader(100, 150, 80)).toBe(false);
  });

  it('reappears immediately when scrolling up, even far down the page', () => {
    expect(shouldShowHeader(1500, 1400, 80)).toBe(true);
  });

  it('keeps hiding while continuing to scroll down past the threshold', () => {
    expect(shouldShowHeader(500, 600, 80)).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/__tests__/scroll.test.ts`
Expected: FAIL — `Cannot find module '@/lib/scroll'`

- [ ] **Step 3: Write the implementation**

Create `src/lib/scroll.ts`:

```ts
export const HEADER_REVEAL_THRESHOLD_PX = 80;

/**
 * Pure decision function, kept separate from the scroll-event wiring so it's
 * trivially unit-testable: given where the page was and where it is now,
 * should the header be visible?
 *
 * Near the top of the page the header always stays put — otherwise tiny
 * scroll jitter right at the top would flicker it in and out. Past that,
 * scrolling up reveals it immediately; scrolling down hides it.
 */
export function shouldShowHeader(
  previousScrollY: number,
  currentScrollY: number,
  threshold: number,
): boolean {
  if (currentScrollY <= threshold) return true;
  return currentScrollY < previousScrollY;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/__tests__/scroll.test.ts`
Expected: PASS (6 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/scroll.ts src/lib/__tests__/scroll.test.ts
git commit -m "feat: add pure scroll-direction decision function for the sticky header"
```

---

### Task 5: `StickyHeader` wrapper, wired site-wide

**Files:**
- Create: `src/components/layout/StickyHeader.tsx`
- Modify: `src/app/[locale]/layout.tsx`

**Interfaces:**
- Consumes: `HEADER_REVEAL_THRESHOLD_PX`, `shouldShowHeader` from `@/lib/scroll` (Task 4).
- Produces: `StickyHeader` — a component taking `children: ReactNode` and rendering them inside a sticky, scroll-reactive wrapper. Does not modify `Header.tsx` itself.

- [ ] **Step 1: Write the component**

Create `src/components/layout/StickyHeader.tsx`:

```tsx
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
```

- [ ] **Step 2: Wire it into the shared layout**

In `src/app/[locale]/layout.tsx`, add the import:

```ts
import {StickyHeader} from '@/components/layout/StickyHeader';
```

Replace:

```tsx
          <Header locale={locale} />
```

with:

```tsx
          <StickyHeader>
            <Header locale={locale} />
          </StickyHeader>
```

- [ ] **Step 3: Run the full test suite**

Run: `npm test`
Expected: PASS — all suites pass, including the new `scroll.test.ts` from Task 4.

- [ ] **Step 4: Type-check**

Run: `npx tsc --noEmit`
Expected: Same single pre-existing `campaigns.test.ts` error as before, nothing new.

- [ ] **Step 5: Build**

Run: `npm run build`
Expected: Build succeeds with no errors.

- [ ] **Step 6: Commit**

```bash
git add src/components/layout/StickyHeader.tsx "src/app/[locale]/layout.tsx"
git commit -m "feat: hide header on scroll-down, reveal on scroll-up, site-wide"
```

---

### Task 6: Full regression check (dev server + existing e2e suite)

**Files:** None created or modified — verification only.

**Interfaces:** None.

- [ ] **Step 1: Run the full automated suite one more time, end to end**

```bash
npm test
npx tsc --noEmit
npm run build
```

Expected: `npm test` and `npm run build` pass clean. `npx tsc --noEmit` shows only the pre-existing `campaigns.test.ts` error noted in Global Constraints — if any *other* error appears, stop and fix it before continuing.

- [ ] **Step 2: Run the existing Playwright suites that exercise the header and homepage**

```bash
npx playwright test e2e/layout.spec.ts e2e/a11y.spec.ts
```

Expected: `layout.spec.ts` passes fully (it checks header nav links are visible right after `page.goto`, before any scrolling — the sticky wrapper must not hide the header on initial load). `a11y.spec.ts`'s "exactly one h1" and document-title checks should pass on all 5 routes as before. Its "logs no console errors" checks were already failing before this plan (tracked in GitHub issue #15, a pre-existing CI-only 404 unrelated to this branch) — confirm the failure signature, if any, is unchanged, not new or different.

- [ ] **Step 3: Manual check in a real browser**

Start the app locally (`npm run dev` or `npm run build && npm run start`), then in a browser:
- Load the homepage in a private/incognito window (clean `localStorage`). Confirm the logo fades in, holds briefly, and fades out to reveal the homepage, in roughly 2 seconds, with no video.
- Reload the homepage. Confirm the logo intro does NOT play again (the `localStorage` flag persists across reloads).
- Scroll down on the homepage (or any other page). Confirm the header slides out of view.
- Scroll up. Confirm the header slides back into view immediately.
- Confirm the header stays visible while near the very top of the page even with small scroll jitters.
- On a narrow (mobile-width) viewport, confirm the sticky header and the fixed-bottom call/WhatsApp bar (`MobileContactBar`) don't visually overlap or interfere with each other.
- In OS/browser settings, enable "reduce motion", reload the homepage in a fresh private window, and confirm the logo intro does not appear at all (no flash, no delay).

- [ ] **Step 4: Report results**

No commit for this task — it's verification only. Report back whether every check in Steps 1-3 passed, and flag anything that didn't before moving on to finishing-a-development-branch.
