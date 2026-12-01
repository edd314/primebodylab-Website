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
