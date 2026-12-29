import localFont from 'next/font/local';

/**
 * Self-hosted instead of next/font/google so production builds never depend
 * on reaching Google's font servers at build time (a stale/unreachable fetch
 * there previously broke Vercel builds). Files are the official variable
 * TTFs from the google/fonts repo (SIL Open Font License — see the OFL.txt
 * next to each font in src/fonts/), so visuals are unchanged.
 *
 * The CSS variable names here must NOT match the Tailwind theme keys
 * (`--font-display` / `--font-body`), or `@theme` ends up defining a variable
 * in terms of itself and the font silently falls back.
 */
export const displayFont = localFont({
  src: [
    {path: '../fonts/Fraunces.ttf', weight: '400', style: 'normal'},
    {path: '../fonts/Fraunces-Italic.ttf', weight: '400', style: 'italic'},
  ],
  display: 'swap',
  variable: '--font-fraunces',
});

export const bodyFont = localFont({
  src: [{path: '../fonts/Inter.ttf', weight: '100 900', style: 'normal'}],
  display: 'swap',
  variable: '--font-inter',
});

/**
 * Used only on the Performance Coaching page's "Kinetic Lab" dark treatment
 * (technical headline face). Not applied at the root layout, so it's only
 * fetched when that page's wrapper opts in — see
 * src/app/[locale]/services/[slug]/page.tsx.
 */
export const kineticFont = localFont({
  src: [
    {path: '../fonts/SpaceGrotesk.ttf', weight: '500', style: 'normal'},
    {path: '../fonts/SpaceGrotesk.ttf', weight: '600', style: 'normal'},
    {path: '../fonts/SpaceGrotesk.ttf', weight: '700', style: 'normal'},
  ],
  display: 'swap',
  variable: '--font-space-grotesk',
});
