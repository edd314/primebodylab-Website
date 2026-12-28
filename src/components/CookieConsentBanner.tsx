'use client';

import {useEffect, useState} from 'react';
import {cookieConsent} from '@/content/cookieConsent';
import type {Locale} from '@/content/schema';

const STORAGE_KEY = 'pbl-cookie-consent';
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

function loadGoogleAnalytics() {
  if (!GA_MEASUREMENT_ID || document.getElementById('ga4-script')) return;

  const script = document.createElement('script');
  script.id = 'ga4-script';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  }
  gtag('js', new Date());
  gtag('config', GA_MEASUREMENT_ID);
}

/**
 * The only tracking-cookie prompt on the site, and only rendered at all
 * when GA4 is actually configured (`NEXT_PUBLIC_GA_MEASUREMENT_ID` set in
 * Vercel). Every other piece of client-side state on this site (WelcomePopup,
 * the logo intro, the chat widget menu) uses localStorage only and sends
 * nothing anywhere, so none of it needed this. GA4 does send data, so it's
 * gated on explicit accept/decline — nothing loads until the visitor
 * chooses, and declining is permanent (no re-prompting every visit).
 */
export function CookieConsentBanner({locale}: {locale: Locale}) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!GA_MEASUREMENT_ID) return;

    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'accepted') {
      loadGoogleAnalytics();
      return;
    }
    if (stored === 'declined') return;

    setVisible(true);
  }, []);

  if (!GA_MEASUREMENT_ID || !visible) return null;

  function accept() {
    localStorage.setItem(STORAGE_KEY, 'accepted');
    loadGoogleAnalytics();
    setVisible(false);
  }

  function decline() {
    localStorage.setItem(STORAGE_KEY, 'declined');
    setVisible(false);
  }

  return (
    <div
      role="region"
      aria-label={cookieConsent.heading[locale]}
      className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface px-6 py-4 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] sm:flex sm:items-center sm:justify-between sm:gap-6"
    >
      <p className="text-sm leading-relaxed text-muted">
        <span className="font-semibold text-ink">{cookieConsent.heading[locale]}</span>{' '}
        {cookieConsent.body[locale]}
      </p>
      <div className="mt-3 flex gap-3 sm:mt-0 sm:shrink-0">
        <button
          type="button"
          onClick={decline}
          className="rounded-full border border-line px-5 py-2 text-xs font-semibold text-ink transition-colors hover:border-sage"
        >
          {cookieConsent.declineLabel[locale]}
        </button>
        <button
          type="button"
          onClick={accept}
          className="rounded-full bg-forest px-5 py-2 text-xs font-semibold text-bone transition-opacity hover:opacity-90"
        >
          {cookieConsent.acceptLabel[locale]}
        </button>
      </div>
    </div>
  );
}
