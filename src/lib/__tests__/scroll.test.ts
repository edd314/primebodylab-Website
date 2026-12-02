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
