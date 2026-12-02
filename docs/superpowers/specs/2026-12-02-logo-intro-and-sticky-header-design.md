# Logo Intro and Sticky Header — Design

## Background

The homepage previously had a cinematic intro overlay (logo fade-in crossfading
into a video clip). Eddie reviewed it live and didn't like it — the video
portion felt too short and disconnected. That overlay has been removed
(`src/app/[locale]/page.tsx` no longer renders `IntroSplash`), but its code
(`IntroSplash.tsx`, `src/content/introSplash.ts`, their tests) is still in the
tree, unused.

Eddie wants two replacement/new features instead:

1. A first-visit logo moment — logo only, no video.
2. A header that reacts to scroll direction, site-wide.

These are independent features with no shared code beyond both touching
layout-adjacent components. They are specified together here because they
were brainstormed in one session, but implementation can proceed on either
independently.

## Feature 1: First-Visit Logo Intro

**Goal:** Replace the removed video intro with a shorter, logo-only moment —
a deliberate first impression without the "video felt disconnected" problem.

**Component:** New `src/components/sections/LogoIntro.tsx` (client
component). The old `IntroSplash.tsx` is deleted, along with
`src/content/introSplash.ts` and both of their test files
(`src/content/__tests__/introSplash.test.ts`,
`src/lib/__tests__/introSplash.test.ts`) and `src/lib/introSplash.ts` — their
logic was built around the logo→video handoff, which no longer exists, so
adapting them would leave dead complexity (phase state machine, video
preload coordination) behind. `LogoIntro` is a fresh, smaller component.

**Behavior:**
- Renders as a full-screen fixed overlay, `bg-bone` (matching the page
  background so there's no flash), covering the viewport on mount, above all
  other content (`z-50`).
- Shows `public/images/logo-mark.png` centered, using the same `<Image>`
  pattern as `Header.tsx`.
- Timing: fade in (~0.8s) → hold (~0.6s) → fade out (~0.6s) → unmount. Total
  ≈2 seconds from mount to fully revealing the homepage.
- No skip control. At ~2 seconds, there's nothing worth interrupting.
- `prefers-reduced-motion`: overlay never renders at all — the homepage shows
  immediately, no delay, no animation. (Not a fade-skip with instant logo
  flash — a full skip, same as how `IntroSplash` handled it previously.)

**Gating:** `localStorage` key `pbl-intro-seen-v2` (new key, not reusing the
old `IntroSplash`'s `pbl-intro-seen-v1` — this is a materially different
experience, so visitors who already saw the old video intro see this new one
once too, rather than it silently never showing for them). Same read/write
pattern as the removed component: check on mount, set when the overlay
starts exiting.

**Where it renders:** Homepage only
(`src/app/[locale]/page.tsx`), same mount point the old `IntroSplash` had —
first thing in the returned JSX, before `<Hero>`.

**Out of scope:** No interaction with `WelcomePopup`'s timing — the
`pbl:intro-dismissed` event coordination that existed between the old
`IntroSplash` and `WelcomePopup` is also removed, since `WelcomePopup` should
no longer wait on an intro that might not render the same way. `WelcomePopup`
reverts to starting its own show-delay on mount, unconditionally.

**Testing:** Vitest test for the component covering: renders on first visit,
does not render when the localStorage key is already set, does not render
(or renders without animation / disappears immediately) under
`prefers-reduced-motion`, sets the localStorage key when it exits.

## Feature 2: Scroll-Reactive Sticky Header

**Goal:** Keep the header reachable while scrolling without it permanently
occupying viewport space — hide on scroll down, reveal on scroll up.

**Component:** New `src/components/layout/StickyHeader.tsx` (client
component) wrapping the existing `Header.tsx`. `Header` itself stays a
server component with no behavioral changes — `StickyHeader` only manages
positioning and visibility around it. `src/app/[locale]/layout.tsx` renders
`<StickyHeader locale={locale}><Header locale={locale} /></StickyHeader>` (or
`StickyHeader` imports and renders `Header` directly — implementation detail
for the plan to decide, whichever keeps `Header`'s own file untouched).

**Behavior:**
- The header's container becomes `position: sticky; top: 0` (plus safe-area
  inset handling if any exists already — check `Header.tsx`'s current
  top padding).
- A scroll listener (attached via `useEffect`, throttled with
  `requestAnimationFrame` so it doesn't run more than once per frame) tracks
  scroll position and direction.
- Below a small threshold (e.g. first 80px of scroll from the top), the
  header always stays visible in its normal position — this avoids the
  header flickering in and out from tiny scroll jitters right at the top of
  a page.
- Past that threshold: scrolling down translates the header up and out of
  view (`transform: translateY(-110%)` or similar, enough to clear its own
  height plus shadow); scrolling up immediately translates it back to
  `translateY(0)`. Transition duration ~250ms, `ease-out`.
- No debounce delay on the reveal direction — scrolling up should feel
  immediate, not laggy.

**Scope:** Site-wide. `Header` is rendered once, in the shared
`[locale]/layout.tsx`, so wrapping it there applies the behavior to every
page automatically.

**Interaction with other fixed UI:** `MobileContactBar` is fixed to the
bottom of the viewport on small screens and is unaffected — it occupies the
opposite edge. No layout changes needed there.

**No new dependencies.** Plain scroll-event listener plus CSS transform/
transition, consistent with the rest of the codebase's client components
(`WelcomePopup`, the removed `IntroSplash`).

**Testing:**
- Vitest: a small logic test if the scroll-direction calculation is
  extracted into a pure function (e.g. `shouldShowHeader(prevY, currentY,
  threshold)`) — easier to unit test than the `useEffect` wiring itself.
- Manual/e2e check: confirm the existing `a11y.spec.ts` suite (one h1 per
  page, no console errors) and any booking-flow e2e tests that click header
  nav links still pass with the header now using `position: sticky` and a
  transform — click targets must remain reachable regardless of scroll
  position at the time of the click.

## Out of Scope / Explicitly Not Doing

- No changes to `Hero.tsx`'s own logo usage.
- No parallax or scroll-tied opacity effects on the logo itself outside the
  header (the "appears when visitors scroll" request is satisfied by the
  header becoming reachable on scroll-up, not by a separate fading logo
  effect elsewhere on the page).
- No new npm dependencies for either feature.
- No video content anywhere in the intro — that's the whole point of this
  redo.

## Global Constraints (carried over from project conventions)

- Every piece of user-facing text needs both `{de, en}` fields — N/A here,
  neither feature introduces new visible copy (the logo has no alt text
  needed beyond the existing empty `alt=""` pattern used in `Header.tsx` /
  `Hero.tsx`, since it's decorative alongside the "PrimeBodyLab" text).
- No new third-party scripts loaded on page load.
- Fonts remain self-hosted — N/A, no font changes.
- `npm test`, `npx tsc --noEmit`, and `npm run build` must all pass before
  either feature is considered done.
- Do not add `priority` to more than the single largest above-the-fold
  image — the logo intro's logo image should NOT get `priority`; it's a
  tiny, already-cached asset (also used in `Header.tsx`), not the page's
  main hero image.
