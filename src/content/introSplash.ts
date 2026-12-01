import {introSplashSchema, type IntroSplash} from './schema';

const data: IntroSplash = {
  skipLabel: {
    de: 'Überspringen',
    en: 'Skip',
  },
};

export const introSplash = introSplashSchema.parse(data);
