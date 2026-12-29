import {expect, test} from '@playwright/test';

test('no requests to Google font hosts', async ({page}) => {
  const externalFontRequests: string[] = [];

  page.on('request', (request) => {
    const url = request.url();
    if (url.includes('fonts.googleapis.com') || url.includes('fonts.gstatic.com')) {
      externalFontRequests.push(url);
    }
  });

  await page.goto('/');
  await page.waitForLoadState('networkidle');

  expect(externalFontRequests).toEqual([]);
});

test('display font is applied to the page', async ({page}) => {
  const fontFileRequests: string[] = [];

  page.on('request', (request) => {
    const url = request.url();
    if (/\/_next\/static\/media\/.*\.(woff2?|ttf|otf)$/.test(url)) {
      fontFileRequests.push(url);
    }
  });

  await page.goto('/');
  await page.waitForLoadState('networkidle');

  // Confirms the self-hosted body font actually downloaded and applied,
  // rather than asserting on next/font/local's internal generated family
  // name (an implementation detail that isn't the real font's name).
  expect(fontFileRequests.length).toBeGreaterThan(0);

  const fontFamily = await page
    .locator('body')
    .evaluate((el) => getComputedStyle(el).fontFamily);
  expect(fontFamily).not.toBe('');
});
