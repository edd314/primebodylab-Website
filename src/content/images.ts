import {imageSchema, type SiteImage} from './schema';

/**
 * Every photograph on the site, in one place.
 *
 * `placeholder: false` — Eddie's own photography, taken from his current site.
 * `placeholder: true`  — licensed stock standing in until his shoot is done.
 *                        These render with a visible "Platzhalter" chip so no
 *                        visitor mistakes stock for his studio or his clients.
 *
 * To swap in a real photo: drop the file into public/images/, point `src` at it,
 * and set `placeholder: false`. Nothing else needs to change — the layouts are
 * already sized for these crops.
 *
 * Stock sources are Unsplash (Unsplash License: free for commercial use, no
 * attribution required). Recorded here so they can be traced and replaced.
 */
export const images = {
  founder: imageSchema.parse({
    src: '/images/eddie-founder.jpg',
    alt: {
      de: 'Eddie Ekanem, Gründer von PrimeBodyLab',
      en: 'Eddie Ekanem, founder of PrimeBodyLab',
    },
    placeholder: false,
  }),

  heroPortrait: imageSchema.parse({
    src: '/images/eddie-hero.jpg',
    alt: {
      de: 'Eddie Ekanem, Gründer von PrimeBodyLab',
      en: 'Eddie Ekanem, founder of PrimeBodyLab',
    },
    placeholder: false,
    // Source photo has generous headroom above the head and a chair/stool
    // in frame below the arms — biasing the crop toward the top keeps the
    // whole head in frame on the tall 4/5–3/4 hero crop instead of the
    // default center crop cutting into the top of the head.
    focus: 'center 12%',
  }),

  wellnessMassage: imageSchema.parse({
    src: '/images/eddie-wellness-massage.jpg',
    alt: {
      de: 'Eddie bei einer Wellness & Recovery Massage',
      en: 'Eddie performing a Wellness & Recovery Massage',
    },
    placeholder: false,
    // Source photo is a tall portrait but the service-detail box is a very
    // wide 16/9–21/9 band, so a default center crop only shows the
    // forearm/plant area. Biasing low keeps the hands-on-back action in frame.
    focus: 'center 85%',
  }),

  wellnessMassageDetail: imageSchema.parse({
    src: '/images/eddie-wellness-massage-detail.jpg',
    alt: {
      de: 'Eddie bei einer Wellness & Recovery Massage',
      en: 'Eddie performing a Wellness & Recovery Massage',
    },
    placeholder: false,
    // Same tall portrait photo as `wellnessMassage`, but this one renders in
    // an even wider 16/9–21/9 band on the service-detail page, so it needs
    // the same low crop bias to keep the hands-on-back action in frame.
    focus: 'center 85%',
  }),

  massage: imageSchema.parse({
    src: '/images/eddie-massage.jpg',
    alt: {
      de: 'Eddie bei einer Performance & Recovery Massage',
      en: 'Eddie performing a Performance & Recovery Massage',
    },
    placeholder: false,
  }),

  stretch: imageSchema.parse({
    src: '/images/eddie-stretch.jpg',
    alt: {
      de: 'Eddie bei der Behandlung eines Klienten',
      en: 'Eddie treating a client',
    },
    placeholder: false,
  }),

  coaching: imageSchema.parse({
    src: '/images/eddie-coaching.jpg',
    alt: {
      de: 'Eddie beim Kraftraining im Clever Fit Studio',
      en: 'Eddie strength training at Clever Fit',
    },
    placeholder: false,
    focus: 'center 25%',
  }),

  coachingAthletic: imageSchema.parse({
    src: '/images/eddie-coaching-athletic.jpg',
    alt: {
      de: 'Eddie, Gründer von PrimeBodyLab, im Studio',
      en: 'Eddie, founder of PrimeBodyLab, in the studio',
    },
    placeholder: false,
    focus: 'center 15%',
  }),

  coachingBooking: imageSchema.parse({
    src: '/images/eddie-coaching-booking.jpg',
    alt: {
      de: 'Eddie im Fitnessstudio',
      en: 'Eddie at the gym',
    },
    placeholder: false,
    // Source photo is a tall, centered full-body mirror shot with empty
    // floor/equipment above and below; biasing down slightly keeps the
    // figure centered on the booking page's wide 16:9 crop.
    focus: 'center 55%',
  }),

  bundle: imageSchema.parse({
    src: '/images/eddie-bundle-assisted-stretch.jpg',
    alt: {
      de: 'Eddie beim assistierten Stretching',
      en: 'Eddie performing an assisted stretch',
    },
    placeholder: false,
  }),

  // Client-submitted progress photos, used with her permission (client's
  // name deliberately kept out of the filename/alt text/on-page copy — see
  // TransformationSection). Face is cropped/blurred in both.
  transformationBefore: imageSchema.parse({
    src: '/images/client-transformation-before.jpg',
    alt: {
      de: 'Klientin vor ihrem Trainingsprogramm mit Eddie (Gesicht unkenntlich gemacht)',
      en: 'Client before her training programme with Eddie (face blurred)',
    },
    placeholder: false,
  }),
  transformationAfter: imageSchema.parse({
    src: '/images/client-transformation-after.jpg',
    alt: {
      de: 'Klientin nach ihrem Trainingsprogramm mit Eddie (Gesicht unkenntlich gemacht)',
      en: 'Client after her training programme with Eddie (face blurred)',
    },
    placeholder: false,
  }),
} satisfies Record<string, SiteImage>;
