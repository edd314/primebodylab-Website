# Homepage Cinematic Intro — Design

## Goal

On a visitor's first-ever visit to the homepage, show a brief (~3-4s), skippable
cinematic intro — logo fade-in with a subtle 3D/parallax feel, crossfading into
the existing client video — before revealing the normal homepage. Repeat
visitors never see it again.

## Why

Eddie wants the homepage to open with a cinematic brand moment (logo reveal +
quick showcase of his work) rather than landing cold on the Hero section. This
must not cost the things the site already depends on: fast load for local
search visitors (GSC data shows this site lives or dies on "wellness
pfaffenhofen" / "massage pfaffenhofen" search traffic) and good Core Web
Vitals (LCP).

## Non-goals

- Not a real 3D-rendered logo (no Three.js/WebGL). The "3D" feel comes from
  CSS perspective, shadow, and pointer-tracked tilt — enough to read as
  dimensional without adding a rendering library.
- Not shown on every visit — only ever once per device/browser.
- Not shown to search crawlers in any way that delays indexable content — the
  real homepage content is always present in the DOM immediately; the intro
  is a purely client-side overlay on top of it.
- No new video footage — reuses the same clip already used by the existing
  `VideoIntro` section further down the homepage.

## Architecture

A single new client component, `IntroSplash`, is rendered once at the top of
`src/app/[locale]/page.tsx`, as a sibling before `<Hero />` — not replacing
it. The rest of the homepage (Hero, ServiceTicker, Gallery, VideoIntro, etc.)
always renders normally and immediately in the server-rendered HTML. This
means:

- Googlebot and Core Web Vitals measurements see the same fast homepage as
  today — nothing about server rendering or initial HTML changes.
- Only a real browser, after hydration, may show the overlay on top of that
  already-rendered content, and only for a first-time visitor.

### `IntroSplash` component behavior

1. On mount, check `localStorage.getItem('pbl-intro-seen-v1')`.
   - If present: render `null`. Nothing is shown, no flash, no layout shift.
   - If absent: render the overlay and begin the sequence below.
2. If `window.matchMedia('(prefers-reduced-motion: reduce)').matches` is
   true: show a static (non-animated, no tilt, no autoplay video) logo for
   ~1 second, then exit — skip the video phase and pointer-tracking
   entirely.
3. Otherwise, play the full sequence:
   - **Logo phase (~0-1.2s):** logo image fades and scales in
     (`opacity`/`transform` CSS transition), with a soft drop-shadow for
     depth. On pointer-capable devices, a `mousemove` listener (throttled via
     `requestAnimationFrame`) drives a small `rotateX`/`rotateY` tilt via CSS
     `perspective` + `transform`, capped to a few degrees so it reads as
     subtle depth, not a gimmick. On touch devices (no `mousemove`), the logo
     instead performs one slow, gentle autonomous float/tilt.
   - **Video phase (~1.2-3.5s):** crossfades to the same video already used
     by `VideoIntro` (`videoIntro.src` / `videoIntro.poster`, imported from
     `src/content/videoIntro.ts` exactly as `page.tsx` already does), shown
     muted, `autoPlay`, `loop`, `playsInline`, no controls, inside a card
     with a fixed slight `perspective`/`rotate` for the same tilted-depth
     look as the logo phase (static tilt here, not pointer-tracked — keeps
     the video readable).
   - **Exit (~0.3s):** fade/scale-down transition, then the component sets
     `localStorage.setItem('pbl-intro-seen-v1', '1')` and unmounts
     (`display: none` / conditional render removal).
4. A small "Skip" text control (localized, see Content below) is visible
   from roughly 0.4s in (not the very first frame, so it doesn't compete
   with the logo's own fade-in). Clicking/tapping it, or anywhere else on
   the overlay, immediately triggers the exit step above.
5. A hard ceiling timer of 4 seconds total always fires the exit step,
   regardless of video load state — if the video errors or stalls, the
   visitor is never stuck looking at a broken/frozen overlay.

### Why an overlay instead of conditionally rendering the Hero

Keeping Hero (and everything else) always server-rendered means this feature
can never regress page-speed or SEO, even if the intro component itself has a
bug — worst case, a visitor sees a stuck overlay for up to 4 seconds (capped
by the ceiling timer above) and the real page was already there underneath
the whole time.

## Content / i18n

Per AGENTS.md rule 1, every piece of visitor-facing text needs both `de` and
`en`. The only new copy this feature needs is the "Skip" label. Add it to
`src/content/videoIntro.ts` (or a small sibling content file, decided at
implementation time) following the existing `{de, en}` pattern used
throughout `src/content/`.

No new image or video assets are required:
- Logo: reuses the existing `/images/logo-mark.png` already used in
  `Hero.tsx`.
- Video: reuses the existing `videoIntro` content object (`src`, `poster`,
  `alt`) already imported in `src/app/[locale]/page.tsx`.

## Performance & accessibility guardrails

These are part of the design, not optional follow-ups:

- No new npm dependency — plain CSS transitions/transforms and a small
  amount of vanilla JS for the pointer-tracking and timers.
- No new network weight — same logo and video assets already loaded
  elsewhere on the page.
- `prefers-reduced-motion: reduce` disables the tilt and the autoplaying
  video entirely (static logo, short hold, exit).
- 4-second hard ceiling guarantees the overlay always clears, even on
  video load failure.
- `localStorage`, not cookies — consistent with the site's existing
  no-cookie-banner approach (`BookingGate.tsx`'s click-to-load pattern is
  the same philosophy: don't take on cookie/consent complexity that isn't
  needed).
- Does not add `priority` to any new image (only the logo, which is tiny and
  already used elsewhere) — keeps to the existing single-largest-image
  `priority` rule in AGENTS.md.

## Testing

- New Vitest test(s) for `IntroSplash` alongside the existing test patterns
  in the repo:
  - First visit (no localStorage flag): overlay renders.
  - Repeat visit (flag present): overlay renders nothing.
  - Skip control and ceiling timer both result in the flag being set and the
    overlay unmounting.
  - `prefers-reduced-motion`: video/tilt logic is skipped.
- `npm test` and `npm run build` must both still pass, per existing project
  workflow.

## Open questions

None — Eddie approved the frequency (first-visit-only), content source
(reuse existing client video), 3D treatment (depth/parallax, not a real 3D
model), and skip/duration behavior (skippable, ~3-4s) during brainstorming.
