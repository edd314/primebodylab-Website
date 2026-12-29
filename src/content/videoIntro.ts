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
  },
  {
    src: '/videos/assisted-stretch-session.mp4',
    poster: '/images/assisted-stretch-session-poster.jpg',
    alt: {
      de: 'Eddie bei einer assistierten Dehnung der Hüfte und Beine im Studio',
      en: 'Eddie performing an assisted hip and leg stretch in the studio',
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
      de: 'Ich führe dich durch Dehnungen für Hüfte und Beine, die tiefer gehen, als du es allein schaffen würdest.',
      en: 'I guide you through hip and leg stretches that go deeper than you could reach alone.',
    },
    playLabel: {
      de: 'Video abspielen',
      en: 'Play video',
    },
  },
  {
    src: '/videos/thoracic-mobility-reel.mp4',
    poster: '/images/thoracic-mobility-poster.jpg',
    alt: {
      de: 'Eddie zeigt eine Mobilisationsübung für die Brustwirbelsäule mit einer Faszienrolle',
      en: 'Eddie demonstrating a thoracic spine mobility exercise using a foam roller',
    },
    eyebrow: {
      de: 'Mobility-Tipps',
      en: 'Mobility tips',
    },
    heading: {
      de: 'Lockere deinen oberen Rücken',
      en: 'Loosen up your upper back',
    },
    body: {
      de: 'Ich zeige dir, wie du Verspannungen in der Brustwirbelsäule, im oberen Rücken und in den Schultern mit einfachen Übungen selbst lösen kannst — dieselben Tipps, die ich auch meinen Klienten im Studio gebe.',
      en: 'I show you how to ease tightness in your thoracic spine, upper back and shoulders with simple exercises you can do yourself — the same tips I give my clients in the studio.',
    },
    playLabel: {
      de: 'Video abspielen',
      en: 'Play video',
    },
  },
];

export const videoIntros = data.map((entry) => videoIntroSchema.parse(entry));
