import {notFound} from 'next/navigation';
import {setRequestLocale} from 'next-intl/server';
import {getLocalArea, localAreas} from '@/content/localAreas';
import {companies} from '@/content/companies';
import {getService} from '@/content/services';
import {getCompanyRatePerMinute} from '@/lib/pricing';
import {CompanyBand} from '@/components/sections/CompanyBand';
import {buildMetadata, SITE_URL} from '@/lib/metadata';
import {JsonLd} from '@/components/seo/JsonLd';
import {routing} from '@/i18n/routing';
import {site} from '@/content/site';
import type {Metadata} from 'next';
import type {Locale} from '@/content/schema';

const wellnessService = getService('wellness-recovery-massage');
if (!wellnessService) {
  throw new Error('Expected wellness-recovery-massage service to exist');
}
const companyRatePerMinute = getCompanyRatePerMinute(wellnessService);

export function generateStaticParams() {
  return routing.locales.flatMap((locale) => localAreas.map((area) => ({locale, area: area.slug})));
}

type Props = {params: Promise<{locale: string; area: string}>};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale: raw, area: slug} = await params;
  const locale = raw as Locale;
  const area = getLocalArea(slug);
  if (!area) return {};

  return buildMetadata({
    locale,
    href: {pathname: '/mobile-massage/[area]', params: {area: slug}},
    title: area.metaTitle[locale],
    description: area.metaDescription[locale],
  });
}

export default async function LocalAreaPage({params}: Props) {
  const {locale: raw, area: slug} = await params;
  setRequestLocale(raw);
  const locale = raw as Locale;

  const area = getLocalArea(slug);
  if (!area) notFound();

  return (
    <section className="mx-auto max-w-3xl px-6 pt-16 pb-20 sm:pt-20 sm:pb-24">
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Service',
          serviceType: locale === 'de' ? 'Mobile Massage & Sportregeneration' : 'Mobile Massage & Sports Recovery',
          name: area.metaTitle[locale],
          description: area.metaDescription[locale],
          url: SITE_URL + `/mobile-massage/${area.slug}`,
          areaServed: {
            '@type': 'Place',
            name: area.name,
            containedInPlace: {'@type': 'City', name: 'München'},
          },
          provider: {
            '@type': 'HealthAndBeautyBusiness',
            name: 'PrimeBodyLab',
            url: SITE_URL,
            telephone: site.phone,
          },
        }}
      />

      <h1 className="font-display text-4xl sm:text-5xl">{area.headline[locale]}</h1>
      <p className="mt-6 max-w-[58ch] text-base leading-relaxed text-muted">{area.intro[locale]}</p>

      {area.travelNote && (
        <p className="mt-4 max-w-[58ch] rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">
          {area.travelNote[locale]}
        </p>
      )}

      <CompanyBand locale={locale} companies={companies} ratePerMinute={companyRatePerMinute} />
    </section>
  );
}
