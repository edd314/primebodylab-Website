export const LOGO_INTRO_STORAGE_KEY = 'pbl-intro-seen-v2';

type ReadableStorage = {getItem(key: string): string | null};
type WritableStorage = {setItem(key: string, value: string): void};

/**
 * Storage can throw in private-browsing / blocked-storage contexts. Treating
 * that as "unseen" is the safe default: worst case, a visitor whose browser
 * blocks storage sees the intro again — never a crash.
 */
export function hasSeenLogoIntro(storage: ReadableStorage): boolean {
  try {
    return storage.getItem(LOGO_INTRO_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function markLogoIntroSeen(storage: WritableStorage): void {
  try {
    storage.setItem(LOGO_INTRO_STORAGE_KEY, '1');
  } catch {
    // Same reasoning as above — a blocked write just means the intro
    // replays next time, which is harmless.
  }
}
