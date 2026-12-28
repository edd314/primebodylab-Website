import {localAreaSchema, type LocalArea} from './schema';

/**
 * Munich district landing pages — wealthy residential/corporate areas and
 * outskirts, starting with Bogenhausen and Nymphenburg plus one affluent
 * outskirts suburb (Grünwald). Each page pitches the same corporate
 * calculator/offer as `/companies` (see `CompanyBand`), with district-specific
 * SEO copy so each area ranks on its own local search terms. Add more
 * districts here — no routing or page changes needed, the dynamic
 * `/mobile-massage/[area]` route picks up any new entry automatically.
 */
const data: LocalArea[] = [
  {
    slug: 'bogenhausen',
    name: 'Bogenhausen',
    metaTitle: {
      de: 'Mobile Massage Bogenhausen | PrimeBodyLab',
      en: 'Mobile Massage Bogenhausen | PrimeBodyLab',
    },
    metaDescription: {
      de: 'Sport- und Tiefengewebsmassage sowie assistiertes Stretching direkt bei Ihnen in Bogenhausen — im Büro oder zu Hause, ohne Anfahrt zu einem Studio.',
      en: 'Sports and deep-tissue massage plus assisted stretching, brought straight to you in Bogenhausen — at your office or home, no studio commute required.',
    },
    headline: {
      de: 'Mobile Massage für Bogenhausen',
      en: 'Mobile massage for Bogenhausen',
    },
    intro: {
      de: 'Für Unternehmen, Praxen und Privathaushalte in Bogenhausen: Sport- und Recovery-Massage sowie assistiertes Stretching kommen zu Ihnen — mit demselben Programm, das PrimeBodyLab bereits Firmenkunden im Raum Pfaffenhofen und München anbietet.',
      en: 'For companies, practices and private households in Bogenhausen: sports and recovery massage plus assisted stretching come to you — the same programme PrimeBodyLab already runs for corporate clients around Pfaffenhofen and Munich.',
    },
  },
  {
    slug: 'nymphenburg',
    name: 'Nymphenburg',
    metaTitle: {
      de: 'Mobile Massage Nymphenburg | PrimeBodyLab',
      en: 'Mobile Massage Nymphenburg | PrimeBodyLab',
    },
    metaDescription: {
      de: 'Sportmassage, Tiefengewebsmassage und assistiertes Stretching vor Ort in Nymphenburg — für Büros, Praxen und Privathaushalte.',
      en: 'Sports massage, deep-tissue massage and assisted stretching on-site in Nymphenburg — for offices, practices and private households.',
    },
    headline: {
      de: 'Mobile Massage für Nymphenburg',
      en: 'Mobile massage for Nymphenburg',
    },
    intro: {
      de: 'Für Unternehmen, Praxen und Privathaushalte in Nymphenburg: Sport- und Recovery-Massage sowie assistiertes Stretching kommen zu Ihnen — mit demselben Programm, das PrimeBodyLab bereits Firmenkunden im Raum Pfaffenhofen und München anbietet.',
      en: 'For companies, practices and private households in Nymphenburg: sports and recovery massage plus assisted stretching come to you — the same programme PrimeBodyLab already runs for corporate clients around Pfaffenhofen and Munich.',
    },
  },
  {
    slug: 'gruenwald',
    name: 'Grünwald',
    metaTitle: {
      de: 'Mobile Massage Grünwald | PrimeBodyLab',
      en: 'Mobile Massage Grünwald | PrimeBodyLab',
    },
    metaDescription: {
      de: 'Sportmassage, Tiefengewebsmassage und assistiertes Stretching vor Ort in Grünwald und den südlichen Münchner Vororten.',
      en: 'Sports massage, deep-tissue massage and assisted stretching on-site in Grünwald and the southern Munich suburbs.',
    },
    headline: {
      de: 'Mobile Massage für Grünwald',
      en: 'Mobile massage for Grünwald',
    },
    intro: {
      de: 'Für Unternehmen, Praxen und Privathaushalte in Grünwald und den südlichen Münchner Vororten: Sport- und Recovery-Massage sowie assistiertes Stretching kommen zu Ihnen — mit demselben Programm, das PrimeBodyLab bereits Firmenkunden im Raum Pfaffenhofen und München anbietet.',
      en: 'For companies, practices and private households in Grünwald and the southern Munich suburbs: sports and recovery massage plus assisted stretching come to you — the same programme PrimeBodyLab already runs for corporate clients around Pfaffenhofen and Munich.',
    },
  },
  {
    slug: 'harlaching',
    name: 'Harlaching',
    metaTitle: {
      de: 'Mobile Massage Harlaching | PrimeBodyLab',
      en: 'Mobile Massage Harlaching | PrimeBodyLab',
    },
    metaDescription: {
      de: 'Sportmassage, Tiefengewebsmassage und assistiertes Stretching vor Ort in Harlaching — für Unternehmen, Praxen und Privathaushalte.',
      en: 'Sports massage, deep-tissue massage and assisted stretching on-site in Harlaching — for companies, practices and private households.',
    },
    headline: {
      de: 'Mobile Massage für Harlaching',
      en: 'Mobile massage for Harlaching',
    },
    intro: {
      de: 'Für Unternehmen, Praxen und Privathaushalte in Harlaching: Sport- und Recovery-Massage sowie assistiertes Stretching kommen zu Ihnen — mit demselben Programm, das PrimeBodyLab bereits Firmenkunden im Raum Pfaffenhofen und München anbietet.',
      en: 'For companies, practices and private households in Harlaching: sports and recovery massage plus assisted stretching come to you — the same programme PrimeBodyLab already runs for corporate clients around Pfaffenhofen and Munich.',
    },
    travelNote: {
      de: 'Harlaching liegt außerhalb unseres Kernradius — zzgl. Anfahrtskosten, die wir im Erstgespräch nennen.',
      en: 'Harlaching sits outside our core radius — a travel cost applies, which we confirm on the initial call.',
    },
  },
  {
    slug: 'pullach',
    name: 'Pullach',
    metaTitle: {
      de: 'Mobile Massage Pullach | PrimeBodyLab',
      en: 'Mobile Massage Pullach | PrimeBodyLab',
    },
    metaDescription: {
      de: 'Sportmassage, Tiefengewebsmassage und assistiertes Stretching vor Ort in Pullach im Isartal — für Unternehmen, Praxen und Privathaushalte.',
      en: 'Sports massage, deep-tissue massage and assisted stretching on-site in Pullach im Isartal — for companies, practices and private households.',
    },
    headline: {
      de: 'Mobile Massage für Pullach',
      en: 'Mobile massage for Pullach',
    },
    intro: {
      de: 'Für Unternehmen, Praxen und Privathaushalte in Pullach im Isartal: Sport- und Recovery-Massage sowie assistiertes Stretching kommen zu Ihnen — mit demselben Programm, das PrimeBodyLab bereits Firmenkunden im Raum Pfaffenhofen und München anbietet.',
      en: 'For companies, practices and private households in Pullach im Isartal: sports and recovery massage plus assisted stretching come to you — the same programme PrimeBodyLab already runs for corporate clients around Pfaffenhofen and Munich.',
    },
    travelNote: {
      de: 'Pullach liegt außerhalb unseres Kernradius — zzgl. Anfahrtskosten, die wir im Erstgespräch nennen.',
      en: 'Pullach sits outside our core radius — a travel cost applies, which we confirm on the initial call.',
    },
  },
  {
    slug: 'baierbrunn',
    name: 'Baierbrunn',
    metaTitle: {
      de: 'Mobile Massage Baierbrunn | PrimeBodyLab',
      en: 'Mobile Massage Baierbrunn | PrimeBodyLab',
    },
    metaDescription: {
      de: 'Sportmassage, Tiefengewebsmassage und assistiertes Stretching vor Ort in Baierbrunn — für Unternehmen, Praxen und Privathaushalte.',
      en: 'Sports massage, deep-tissue massage and assisted stretching on-site in Baierbrunn — for companies, practices and private households.',
    },
    headline: {
      de: 'Mobile Massage für Baierbrunn',
      en: 'Mobile massage for Baierbrunn',
    },
    intro: {
      de: 'Für Unternehmen, Praxen und Privathaushalte in Baierbrunn: Sport- und Recovery-Massage sowie assistiertes Stretching kommen zu Ihnen — mit demselben Programm, das PrimeBodyLab bereits Firmenkunden im Raum Pfaffenhofen und München anbietet.',
      en: 'For companies, practices and private households in Baierbrunn: sports and recovery massage plus assisted stretching come to you — the same programme PrimeBodyLab already runs for corporate clients around Pfaffenhofen and Munich.',
    },
    travelNote: {
      de: 'Baierbrunn liegt außerhalb unseres Kernradius — zzgl. Anfahrtskosten, die wir im Erstgespräch nennen.',
      en: 'Baierbrunn sits outside our core radius — a travel cost applies, which we confirm on the initial call.',
    },
  },
  {
    slug: 'oberhaching',
    name: 'Oberhaching',
    metaTitle: {
      de: 'Mobile Massage Oberhaching | PrimeBodyLab',
      en: 'Mobile Massage Oberhaching | PrimeBodyLab',
    },
    metaDescription: {
      de: 'Sportmassage, Tiefengewebsmassage und assistiertes Stretching vor Ort in Oberhaching — für Unternehmen, Praxen und Privathaushalte.',
      en: 'Sports massage, deep-tissue massage and assisted stretching on-site in Oberhaching — for companies, practices and private households.',
    },
    headline: {
      de: 'Mobile Massage für Oberhaching',
      en: 'Mobile massage for Oberhaching',
    },
    intro: {
      de: 'Für Unternehmen, Praxen und Privathaushalte in Oberhaching: Sport- und Recovery-Massage sowie assistiertes Stretching kommen zu Ihnen — mit demselben Programm, das PrimeBodyLab bereits Firmenkunden im Raum Pfaffenhofen und München anbietet.',
      en: 'For companies, practices and private households in Oberhaching: sports and recovery massage plus assisted stretching come to you — the same programme PrimeBodyLab already runs for corporate clients around Pfaffenhofen and Munich.',
    },
    travelNote: {
      de: 'Oberhaching liegt außerhalb unseres Kernradius — zzgl. Anfahrtskosten, die wir im Erstgespräch nennen.',
      en: 'Oberhaching sits outside our core radius — a travel cost applies, which we confirm on the initial call.',
    },
  },
];

export const localAreas = localAreaSchema.array().parse(data);

export function getLocalArea(slug: string) {
  return localAreas.find((area) => area.slug === slug);
}
