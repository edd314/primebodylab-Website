import {videoIntroSchema, type VideoIntro} from './schema';

const data: VideoIntro[] = [
  {
    src: '/videos/home-intro-reel.mp4',
    poster: '/images/home-intro-poster.jpg',
    alt: {
      de: 'Eddie bei einer Nacken- und Schulterbehandlung, einer Lymphdrainage und einer unterstützten Dehnung',
      en: 'Eddie performing a neck and shoulder treatment, a lymphatic drainage session and an assisted stretch',
    },
    eyebrow: {
      de: 'Einblick',
      en: 'See it for yourself',
    },
    heading: {
      de: 'So fühlt sich eine Behandlung an',
      en: 'See what a session actually looks like',
    },
    playLabel: {
      de: 'Video abspielen',
      en: 'Play video',
    },
    aspect: 'portrait',
  },
  {
    src: '/videos/assisted-stretch-reel.mp4',
    poster: '/images/assisted-stretch-poster.jpg',
    alt: {
      de: 'Eddie bei einer assistierten Dehnung der Hüfte im Studio',
      en: 'Eddie performing an assisted hip stretch in the studio',
    },
    eyebrow: {
      de: 'Assistiertes Dehnen',
      en: 'Assisted stretching',
    },
    heading: {
      de: 'Beweglichkeit, die du allein nicht erreichst',
      en: "Mobility you can't reach on your own",
    },
    body: {
      de: 'Eddie führt dich durch eine Dehnung, die tiefer geht, als du es allein schaffen würdest.',
      en: 'Eddie guides you through a stretch that goes deeper than you could reach alone.',
    },
    playLabel: {
      de: 'Video abspielen',
      en: 'Play video',
    },
    aspect: 'landscape',
  },
  {
    src: '/videos/leg-stretch-reel.mp4',
    poster: '/images/leg-stretch-poster.jpg',
    alt: {
      de: 'Eddie bei einer assistierten Bein- und Hüftdehnung im Studio',
      en: 'Eddie performing an assisted leg and hip stretch in the studio',
    },
    eyebrow: {
      de: 'Assistiertes Dehnen',
      en: 'Assisted stretching',
    },
    heading: {
      de: 'Entspannung für Hüfte und Beine',
      en: 'Release for your hips and legs',
    },
    body: {
      de: 'Eine geführte Dehnung für Hüfte und Beine, die Verspannungen löst, an die du allein nicht herankommst.',
      en: 'A guided hip and leg stretch that releases tension you can\'t get to on your own.',
    },
    playLabel: {
      de: 'Video abspielen',
      en: 'Play video',
    },
    aspect: 'landscape',
  },
];

export const videoIntros = data.map((entry) => videoIntroSchema.parse(entry));
