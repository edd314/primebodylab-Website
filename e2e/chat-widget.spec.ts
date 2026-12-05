import {expect, test} from '@playwright/test';

test('clicking the bubble opens a menu, not the quiz directly', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await expect(page.getByTestId('chat-widget-panel')).toBeVisible();
  await expect(page.getByText('Hallo, ich helfe dir gerne!')).toBeVisible();
  await expect(page.getByTestId('chat-menu-find-service')).toBeVisible();
  await expect(page.getByTestId('chat-menu-faq')).toBeVisible();
  await expect(page.getByTestId('chat-menu-book')).toBeVisible();
  await expect(page.getByTestId('chat-menu-talk')).toBeVisible();
});

test('walking the full quiz from the menu to a result deep-links the correct booking page', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await page.getByTestId('chat-menu-find-service').click();

  // Q1: goal -> "Relax and de-stress"
  await page.getByTestId('service-finder-option').filter({hasText: 'Entspannen'}).click();

  // Q2: massageType -> "Overall relaxation & stress relief"
  await page.getByTestId('service-finder-option').filter({hasText: 'Allgemeine Entspannung'}).click();

  // Q3: combine -> "No, just the treatment"
  await page.getByTestId('service-finder-option').filter({hasText: 'Nein, nur die Behandlung'}).click();

  // Q4: frequency -> "Just this once"
  await page.getByTestId('service-finder-option').filter({hasText: 'Nur dieses eine Mal'}).click();

  const result = page.getByTestId('service-finder-result');
  await expect(result).toBeVisible();
  await expect(result).toContainText('Wellness & Recovery Massage');

  await result.getByRole('link', {name: 'Termin buchen'}).click();
  await expect(page).toHaveURL(/\/buchen\?service=wellness-recovery-massage/);
});

test('answering "Not sure" recommends a Strategy Session instead of a service', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await page.getByTestId('chat-menu-find-service').click();
  await page.getByTestId('service-finder-option').filter({hasText: 'nicht sicher'}).click();

  await expect(page.getByText('Strategy Session buchen')).toBeVisible();
});

test('going back from the quiz’s first question returns to the menu', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await page.getByTestId('chat-menu-find-service').click();
  await page.getByTestId('service-finder-option').filter({hasText: 'Entspannen'}).click();
  // Q2 is now showing; go back once to Q1, then back again to reach the menu.
  const panel = page.getByTestId('chat-widget-panel');
  await panel.getByRole('button', {name: 'Zurück'}).click();
  await panel.getByRole('button', {name: 'Zurück'}).click();

  await expect(page.getByTestId('chat-menu-find-service')).toBeVisible();
});

test('the services page prompt still opens straight into the quiz, skipping the menu', async ({page}) => {
  await page.goto('/leistungen');
  await page.getByText('Nicht sicher, welche Leistung passt?').click();

  await expect(page.getByTestId('chat-widget-panel')).toBeVisible();
  await expect(page.getByTestId('chat-menu-find-service')).not.toBeVisible();
});

test('Escape closes the widget from the menu screen', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await expect(page.getByTestId('chat-widget-panel')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('chat-widget-panel')).not.toBeVisible();
});

test('the FAQ list shows a curated question, its answer, and a WhatsApp fallback', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await page.getByTestId('chat-menu-faq').click();

  await expect(page.getByTestId('chat-faq-list')).toBeVisible();
  await page.getByTestId('chat-faq-item').filter({hasText: 'Stornierungsrichtlinie'}).click();

  await expect(page.getByTestId('chat-faq-answer')).toContainText('24 Stunden');
  await expect(page.getByText('Deine Frage war nicht dabei?')).toBeVisible();

  const panel = page.getByTestId('chat-widget-panel');
  await panel.getByRole('button', {name: 'Zurück'}).click();
  await expect(page.getByTestId('chat-faq-list')).toBeVisible();

  await panel.getByRole('button', {name: 'Zurück'}).click();
  await expect(page.getByTestId('chat-menu-find-service')).toBeVisible();
});

test('Talk to Eddie shows working call and WhatsApp links', async ({page}) => {
  await page.goto('/');

  await page.getByTestId('chat-widget-bubble').click();
  await page.getByTestId('chat-menu-talk').click();

  const call = page.getByTestId('chat-talk-call');
  await expect(call).toHaveAttribute('href', 'tel:+4917628932107');

  const whatsapp = page.getByTestId('chat-talk-whatsapp');
  await expect(whatsapp).toHaveAttribute('href', 'https://wa.me/4917628932107');

  await page.getByTestId('chat-widget-panel').getByRole('button', {name: 'Zurück'}).click();
  await expect(page.getByTestId('chat-menu-find-service')).toBeVisible();
});
