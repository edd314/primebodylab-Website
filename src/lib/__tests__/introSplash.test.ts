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
