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
