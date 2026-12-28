import {cookieConsentSchema} from './schema';

const data = {
  heading: {
    de: 'Analyse-Cookies',
    en: 'Analytics cookies',
  },
  body: {
    de: 'Wir nutzen Google Analytics, um zu verstehen, welche Seiten gut funktionieren. Das setzt Cookies. Du kannst zustimmen oder ablehnen — die Seite funktioniert in beiden Fällen genauso.',
    en: "We use Google Analytics to understand which pages work well. This sets cookies. You can accept or decline — the site works exactly the same either way.",
  },
  acceptLabel: {de: 'Akzeptieren', en: 'Accept'},
  declineLabel: {de: 'Ablehnen', en: 'Decline'},
};

export const cookieConsent = cookieConsentSchema.parse(data);
