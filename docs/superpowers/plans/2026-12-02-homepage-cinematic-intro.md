# Homepage Cinematic Intro Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a first-visit-only cinematic logo + video intro overlay to the PrimeBodyLab homepage, per `docs/superpowers/specs/2026-12-01-homepage-cinematic-intro-design.md`.

**Architecture:** A new client component `IntroSplash` renders as an overlay rendered alongside (not instead of) the existing server-rendered `Hero`. A small pure logic module handles the `localStorage` first-visit gating so it can be unit tested without a DOM. The component itself consumes that logic module plus two pieces of content: a new `introSplash` content entry (just the localized "Skip" label) and the already-existing `videoIntro` content (reused video/poster).

**Tech Stack:** Next.js App Router, TypeScript, Tailwind CSS (v4 `@theme` tokens in `src/styles/globals.css`), Zod content schemas, Vitest (`environment: 'node'` — no jsdom/React Testing Library in this repo).

## Global Constraints

- Every visitor-facing string needs both `de` and `en` (AGENTS.md rule 1) — use the existing `localizedText` / `localized()` Zod helpers from `src/content/schema.ts`.
- No new npm dependency, runtime or dev — the spec requires no new dependency, and this repo currently has **no** jsdom/React Testing Library/component-rendering test setup (`vitest.config.ts` runs `environment: 'node'`, and `package.json` has no `jsdom` or `@testing-library/*`). Do not add one for this feature. Where the spec's "Testing" section calls for behavior tests, this plan satisfies them via a DOM-free logic module tested under the existing Vitest node environment, plus a manual Playwright check (via the already-available `webapp-testing` skill/scripts) for the visual/animation behavior — not a new automated test suite.
- localStorage key is exactly `pbl-intro-seen-v1`.
- Hard ceiling of 4000ms (1000ms when `prefers-reduced-motion: reduce` is set) after which the overlay always exits, regardless of video/load state.
- No new image or video assets — reuse `/images/logo-mark.png` (already used in `src/components/sections/Hero.tsx`) and the existing `videoIntro` content object (`src/content/videoIntro.ts`).
- Any new German copy this feature introduces must be added as an id to `src/content/review.json` (via `pendingGermanReview`), per AGENTS.md's German-copy-approval rule.
- `npm test`, `npx tsc --noEmit`, and `npm run build` must all pass before any task is considered done.
- Do not add `priority` to the intro's logo `<Image>` beyond what's already used elsewhere — it's a small, already-used asset, not a new large above-the-fold photo, so this is a non-issue but keep it in mind if the image is resized.

---

### Task 1: `introSplash` content entry + schema + German-copy-review registration

**Files:**
- Modify: `src/content/schema.ts` (add schema + type, near `videoIntroSchema` around line 112-122)
- Create: `src/content/introSplash.ts`
- Modify: `src/content/review.json` (add id)
- Create: `src/content/__tests__/introSplash.test.ts`

**Interfaces:**
- Produces: `introSplashSchema` (Zod schema), `IntroSplash` (TypeScript type, shape `{skipLabel: {de: string; en: string}}`), and `introSplash` (the parsed content object, exported from `src/content/introSplash.ts`) — Task 3 imports `introSplash` and the `IntroSplash` type.

- [ ] **Step 1: Write the failing test**

Create `src/content/__tests__/introSplash.test.ts`:

```ts
import {describe, expect, it} from 'vitest';
import {introSplash} from '@/content/introSplash';
import {pendingGermanReview} from '@/content/review';

describe('introSplash content', () => {
  it('has a skip label in both locales', () => {
    expect(introSplash.skipLabel.de).toBe('Überspringen');
    expect(introSplash.skipLabel.en).toBe('Skip');
  });

  it('is flagged for German-copy approval', () => {
    expect(pendingGermanReview).toContain('introSplash');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/content/__tests__/introSplash.test.ts`
Expected: FAIL — `Cannot find module '@/content/introSplash'` (the file doesn't exist yet).

- [ ] **Step 3: Add the schema**

In `src/content/schema.ts`, directly after the existing `videoIntroSchema` block (after line 122, `export type VideoIntro = z.infer<typeof videoIntroSchema>;`), add:

```ts
export const introSplashSchema = z.object({
  skipLabel: localizedText,
});

export type IntroSplash = z.infer<typeof introSplashSchema>;
```

- [ ] **Step 4: Create the content file**

Create `src/content/introSplash.ts`:

```ts
import {introSplashSchema, type IntroSplash} from './schema';

const data: IntroSplash = {
  skipLabel: {
    de: 'Überspringen',
    en: 'Skip',
  },
};

export const introSplash = introSplashSchema.parse(data);
```

- [ ] **Step 5: Register the German copy for approval**

In `src/content/review.json`, add `"introSplash"` as a new array entry (next to the existing `"videoIntro"` entry, so the two stay easy to find together):

```json
  "videoIntro",
  "introSplash",
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run src/content/__tests__/introSplash.test.ts`
Expected: PASS (2 tests)

- [ ] **Step 7: Commit**

```bash
git add src/content/schema.ts src/content/introSplash.ts src/content/review.json src/content/__tests__/introSplash.test.ts
git commit -m "feat: add introSplash content entry for homepage intro skip label

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 2: First-visit storage-gating logic module

**Files:**
- Create: `src/lib/introSplash.ts`
- Create: `src/lib/__tests__/introSplash.test.ts`

**Interfaces:**
- Consumes: nothing from earlier tasks.
- Produces: `hasSeenIntro(storage: Pick<Storage, 'getItem'>): boolean` and `markIntroSeen(storage: Pick<Storage, 'setItem'>): void`, both exported from `src/lib/introSplash.ts` — Task 3's `IntroSplash` component calls these with `window.localStorage`.

- [ ] **Step 1: Write the failing test**

Create `src/lib/__tests__/introSplash.test.ts`:

```ts
import {describe, expect, it} from 'vitest';
import {hasSeenIntro, markIntroSeen} from '@/lib/introSplash';

function createFakeStorage(initial: Record<string, string> = {}) {
  const store: Record<string, string> = {...initial};
  return {
    getItem: (key: string) => (key in store ? store[key] : null),
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
  };
}

describe('introSplash storage gating', () => {
  it('reports unseen when the flag is absent', () => {
    expect(hasSeenIntro(createFakeStorage())).toBe(false);
  });

  it('reports seen once the flag has been set', () => {
    const storage = createFakeStorage();
    markIntroSeen(storage);
    expect(hasSeenIntro(storage)).toBe(true);
  });

  it('ignores an unrelated stored value', () => {
    const storage = createFakeStorage({'pbl-intro-seen-v1': 'something-else'});
    expect(hasSeenIntro(storage)).toBe(false);
  });

  it('treats a throwing storage.getItem as unseen rather than crashing', () => {
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
    };
    expect(hasSeenIntro(throwing)).toBe(false);
  });

  it('does not throw when storage.setItem is blocked', () => {
    const throwing = {
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(() => markIntroSeen(throwing)).not.toThrow();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/lib/__tests__/introSplash.test.ts`
Expected: FAIL — `Cannot find module '@/lib/introSplash'`.

- [ ] **Step 3: Write the implementation**

Create `src/lib/introSplash.ts`:

```ts
export const INTRO_SPLASH_STORAGE_KEY = 'pbl-intro-seen-v1';

type ReadableStorage = {getItem(key: string): string | null};
type WritableStorage = {setItem(key: string, value: string): void};

/**
 * Storage can throw in private-browsing / blocked-storage contexts. Treating
 * that as "unseen" is the safe default: worst case, a visitor whose browser
 * blocks storage sees the intro again — never a crash.
 */
export function hasSeenIntro(storage: ReadableStorage): boolean {
  try {
    return storage.getItem(INTRO_SPLASH_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeen(storage: WritableStorage): void {
  try {
    storage.setItem(INTRO_SPLASH_STORAGE_KEY, '1');
  } catch {
    // Same reasoning as above — a blocked write just means the intro
    // replays next time, which is harmless.
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/lib/__tests__/introSplash.test.ts`
Expected: PASS (5 tests)

- [ ] **Step 5: Commit**

```bash
git add src/lib/introSplash.ts src/lib/__tests__/introSplash.test.ts
git commit -m "feat: add first-visit storage gating for homepage intro

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 3: `IntroSplash` component

**Files:**
- Create: `src/components/sections/IntroSplash.tsx`
- Modify: `src/styles/globals.css` (add the logo entrance keyframe)

**Interfaces:**
- Consumes:
  - `hasSeenIntro`, `markIntroSeen` from `src/lib/introSplash.ts` (Task 2)
  - `introSplash` (content) and `IntroSplash` (type) from `src/content/introSplash.ts` (Task 1)
  - `VideoIntro` (type) from `src/content/schema.ts` (already exists)
  - `Locale` (type) from `src/content/schema.ts` (already exists)
- Produces: `IntroSplash({locale, copy, video}: {locale: Locale; copy: IntroSplashContent; video: VideoIntroContent})` — a React component, default export is **not** used (named export `IntroSplash`, matching every other file in `src/components/sections/`). Task 4 imports `{IntroSplash}` from `@/components/sections/IntroSplash` and renders it with `locale`, `copy={introSplash}`, `video={videoIntro}`.

**Note on testing for this task:** this repo has no component-rendering test infrastructure (see Global Constraints). This task is verified by `npx tsc --noEmit`, `npm run build`, and a manual Playwright check (Step 5) instead of a Vitest component test — do not add jsdom/React Testing Library to make one.

- [ ] **Step 1: Add the logo entrance keyframe**

In `src/styles/globals.css`, after the existing `h1, h2, h3 { ... }` block (after line 52), add:

```css
@keyframes intro-logo-in {
  from {
    opacity: 0;
    transform: scale(0.92);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}
```

- [ ] **Step 2: Create the component**

Create `src/components/sections/IntroSplash.tsx`:

```tsx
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
      role="presentation"
      onClick={handleSkip}
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-ink transition-opacity duration-300 ${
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
          className="animate-[intro-logo-in_1s_ease-out] drop-shadow-[0_24px_48px_rgba(0,0,0,0.45)]"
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
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors in `src/components/sections/IntroSplash.tsx` or any file it touches.

- [ ] **Step 4: Build**

Run: `npm run build`
Expected: build succeeds.

This component isn't mounted into any page yet, so there's nothing to load in a browser until Task 4 wires it into `page.tsx` — the Playwright-based visual check happens there (Task 4, Step 4), not here.

- [ ] **Step 5: Commit**

```bash
git add src/components/sections/IntroSplash.tsx src/styles/globals.css
git commit -m "feat: add IntroSplash component for homepage cinematic intro

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 4: Wire `IntroSplash` into the homepage and verify end-to-end

**Files:**
- Modify: `src/app/[locale]/page.tsx`

**Interfaces:**
- Consumes: `IntroSplash` component (Task 3), `introSplash` content (Task 1) — both already exist; this task only wires them together. No new interfaces produced (this is the final task).

- [ ] **Step 1: Import the new pieces**

In `src/app/[locale]/page.tsx`, add two imports. After line 6 (`import {videoIntro} from '@/content/videoIntro';`), add:

```ts
import {introSplash} from '@/content/introSplash';
```

After line 9 (`import {Hero} from '@/components/sections/Hero';`), add:

```ts
import {IntroSplash} from '@/components/sections/IntroSplash';
```

- [ ] **Step 2: Render it above the Hero**

In the same file, the current return statement (lines 58-77) starts with:

```tsx
  return (
    <>
      <Hero
```

Change it to render `IntroSplash` as a sibling immediately before `Hero`:

```tsx
  return (
    <>
      <IntroSplash locale={locale} copy={introSplash} video={videoIntro} />
      <Hero
```

Leave everything else in the file (the rest of the JSX tree, `generateMetadata`, etc.) unchanged.

- [ ] **Step 3: Type-check and build**

Run: `npx tsc --noEmit && npm run build`
Expected: both succeed with no errors.

- [ ] **Step 4: Manual verification with Playwright**

This is the real check that the intro behaves as designed, now that it's actually on the page. Use the `webapp-testing` skill's helper. First, run `python scripts/with_server.py --help` (from the skill's directory under `C:\Users\eddie\.claude\plugins\cache\anthropic-agent-skills\example-skills\1780c5e5a552\skills\webapp-testing`) to confirm usage, then write a throwaway script (not committed — delete it after, it's scratch, not part of the repo) along these lines and run it via that helper against `npm run dev` on port 3000:

```python
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)

    # First visit: overlay should appear.
    context = browser.new_context()
    page = context.new_page()
    page.goto('http://localhost:3000/')
    page.wait_for_timeout(300)
    overlay = page.locator('[role="presentation"]')
    assert overlay.count() == 1, 'expected the intro overlay on first visit'
    page.screenshot(path='/tmp/intro_first_visit.png')

    # Click to skip, then reload: overlay should NOT reappear.
    overlay.click()
    page.wait_for_timeout(500)
    page.reload()
    page.wait_for_timeout(300)
    assert page.locator('[role="presentation"]').count() == 0, 'overlay should not replay after being seen'
    page.screenshot(path='/tmp/intro_second_visit.png')

    # Reduced motion: overlay should appear but skip the video phase and tilt.
    context2 = browser.new_context(reduced_motion='reduce')
    page2 = context2.new_page()
    page2.goto('http://localhost:3000/')
    page2.wait_for_timeout(300)
    assert page2.locator('[role="presentation"]').count() == 1, 'expected the intro overlay under reduced motion too'
    assert page2.locator('video').count() == 0, 'reduced motion should skip the video phase entirely'
    page2.wait_for_timeout(1200)
    assert page2.locator('[role="presentation"]').count() == 0, 'reduced-motion overlay should self-clear quickly'

    browser.close()
    print('All IntroSplash checks passed.')
```

Expected: script prints `All IntroSplash checks passed.` with no assertion errors. Read the two screenshots to confirm the logo/video actually look right (cinematic fade, tilt, legible skip link) — this is the one step in this plan that needs a human/visual judgment call, not just a pass/fail assertion.

If anything fails here, fix `IntroSplash.tsx` and re-run this step before moving on — do not commit a version that hasn't passed this check.

- [ ] **Step 5: Run the full verification suite**

Run: `npm test && npx tsc --noEmit && npm run build`
Expected: all three succeed.

- [ ] **Step 6: Commit**

```bash
git add src/app/\[locale\]/page.tsx
git commit -m "feat: show cinematic intro overlay on first homepage visit

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

- [ ] **Step 7: Note the open approval item**

Remind Eddie (in chat, not in a file) that `introSplash`'s German "Skip" label (`Überspringen`) is flagged in `src/content/review.json` pending his approval, same as any other new German copy — `npm run check:release` will fail until he either approves it (delete the id) or asks for different wording.
