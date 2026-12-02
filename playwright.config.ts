import {defineConfig} from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  // Next optimises images on first request, so the first hit on an image-heavy
  // page is genuinely slow on a cold cache. 30s is too tight for that.
  timeout: 60_000,
  use: {
    baseURL: 'http://localhost:3000',
    // The homepage shows a first-visit-only logo overlay (`LogoIntro`)
    // gated on the `pbl-intro-seen-v2` localStorage flag. None of these
    // specs test the intro itself (that's covered separately by manual
    // verification) — they test the page behind it. Pre-seeding this flag
    // via storageState means every fresh context in the suite already
    // looks "intro seen" before its first `page.goto`, so the overlay
    // never mounts and never adds latency/flakiness — or pointer-event
    // interception — to unrelated assertions. See AGENTS.md's warning
    // about e2e-runtime regressions from unnecessary page-load delays.
    storageState: {
      cookies: [],
      origins: [
        {
          origin: 'http://localhost:3000',
          localStorage: [{name: 'pbl-intro-seen-v2', value: '1'}],
        },
      ],
    },
  },
  webServer: {
    command: 'npm run build && npm run start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
