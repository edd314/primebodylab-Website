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
