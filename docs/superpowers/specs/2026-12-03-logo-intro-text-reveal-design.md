# Logo Intro: Longer Timing + Brand Text Reveal — Design

## Background

`LogoIntro` (`src/components/sections/LogoIntro.tsx`) shipped as a ~2s,
logo-only first-visit overlay (fade in → hold → fade out). Eddie liked it
but wants two changes:

1. Stretch the total runtime to 7 seconds (originally 5s, then extended
   further per Eddie's feedback after seeing the 5s version live).
2. After the logo appears, have "PrimeBodyLab" and its slogan "Massage &
   Sports Recovery" fade in underneath it — the same brand text already
   shown in `Header.tsx`, not translated there either (it's an English
   tagline kept as-is on both the German and English sites), so no new
   `{de, en}` content fields are needed here either.

## Timing (7s total)

| Phase | Duration | Cumulative |
| --- | --- | --- |
| Logo fades in | 0.8s | 0.8s |
| Logo holds alone | 0.4s | 1.2s |
| Text fades in underneath the logo | 0.6s | 1.8s |
| Everything holds together | 4.2s | 6.0s |
| Everything fades out together | 1.0s | 7.0s |

This replaces the current `ENTER_MS`/`HOLD_MS`/`EXIT_MS` = 800/600/600
(≈2s) constants in `LogoIntro.tsx` with a timeline that has one additional
phase boundary (when the text starts fading in) between the existing
"entered" and "exiting" states.

## Text treatment

- Reuses the brand type treatment already used in `Header.tsx`: "PrimeBodyLab"
  in uppercase, tracked-out type; the slogan smaller and lighter underneath,
  in the same letter-spaced uppercase style. Scaled up for a full-screen
  moment and centered under the logo.
- Color: `text-ink` on the existing `bg-bone` overlay background — no new
  colors introduced.
- Fades in (not a typewriter effect — Eddie chose fade for a motion
  language consistent with the logo's own fade).
- The text is non-interactive and purely decorative, same as the logo
  image — the overlay as a whole stays `aria-hidden="true"`; this doesn't
  change.

## Implementation shape

`LogoIntro` gains one more boolean phase flag (e.g. `textVisible`) alongside
the existing `entered`/`exiting`, set via one more `setTimeout` in the same
effect that already schedules `exiting` and unmount. The text block is a
second `<div>` (or `<p>`/`<span>` pair) under the logo `<Image>`, with its
own `opacity-0` → `opacity-100` transition keyed off `textVisible`, and it
goes back to `opacity-0` whenever `exiting` is true (same as the logo),
so both fade out together in the final phase.

No new files, no new props, no new localStorage key (the existing
`pbl-intro-seen-v2` gating and reduced-motion skip behavior are unchanged —
reduced-motion visitors still see nothing at all, not even an instant
flash of the new text).

## Testing

No new automated test is needed — `LogoIntro` has no component-level tests
today (this codebase doesn't use a component-testing library; only pure
`lib/` functions are Vitest-tested, and the storage-gating logic this
change touches is unchanged). Verification is the same kind of scripted
Playwright check used when `LogoIntro` first shipped: confirm the overlay
still appears once on first visit and not on reload, still fully skips
under `prefers-reduced-motion`, and now takes ~5s end to end with the text
visible during the hold phase.

## Out of scope

- No changes to `Header.tsx` itself.
- No typewriter effect (explicitly declined).
- No new translated content.
