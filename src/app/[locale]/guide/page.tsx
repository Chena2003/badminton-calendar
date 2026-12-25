import Link from 'next/link';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import Layout from 'components/Layout/Layout';
import SubscriptionPlatformGuide from 'components/Guide/SubscriptionPlatformGuide';
import i18nConfig from '../../../i18nConfig.js';
import { calendarConfig } from '../../../utils/calendar-data';
import { localizedPath } from '../../../utils/page-alternates';
import { pageMetadata } from '../../../utils/page-metadata';
import {
  buildGuideGraphJsonLd,
  serializeJsonLd,
} from '../../../utils/structured-data';

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateStaticParams(): Array<{ locale: string }> {
  return i18nConfig.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, '/guide', 'share.guide');
}

export default async function SubscriptionGuidePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations('All');
  const origin = `https://${calendarConfig.url}`;
  const outputYear = calendarConfig.calendarOutputYear;

  const faqs = [
    { question: t('guidePage.faq1Q'), answer: t('guidePage.faq1A') },
    { question: t('guidePage.faq2Q'), answer: t('guidePage.faq2A') },
    { question: t('guidePage.faq3Q'), answer: t('guidePage.faq3A') },
    { question: t('guidePage.faq4Q'), answer: t('guidePage.faq4A') },
  ];

  const steps = [
    { name: t('guidePage.tabApple'), text: t('guidePage.appleSteps.1') },
    { name: t('guidePage.tabGoogle'), text: t('guidePage.googleSteps.2') },
    { name: t('guidePage.tabOutlook'), text: t('guidePage.outlookSteps.2') },
  ];

  const jsonLd = buildGuideGraphJsonLd({
    locale,
    title: t('guidePage.h1'),
    description: t('guidePage.subtitle'),
    breadcrumbs: [
      { name: t('tournamentPage.home'), url: `${origin}${localizedPath(locale)}` },
      {
        name: t('guidePage.breadcrumb'),
        url: `${origin}${localizedPath(locale, '/guide')}`,
      },
    ],
    steps,
    faqs,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }}
      />
      <Layout selectedYear={outputYear}>
        <article className="bg-card border border-themed rounded-lg p-5 md:p-6 mb-4 shadow-xs">
          <h2 className="text-2xl md:text-3xl font-extrabold normal-case leading-snug mb-2">
            {t('guidePage.h1')}
          </h2>
          <p className="text-sm text-muted mb-5 leading-relaxed">
            {t('guidePage.subtitle')}
          </p>

          <SubscriptionPlatformGuide />

          <div className="mt-5 pt-4 border-t border-themed flex flex-wrap items-center gap-3">
            <Link
              href={localizedPath(locale, '/generate')}
              className="btn inline-flex"
            >
              {t('guidePage.openGeneratorCta')}
            </Link>
            <Link
              href={localizedPath(locale, '/series/super-1000')}
              className="inline-flex items-center px-4 py-2 rounded border border-themed text-sm font-semibold text-primary hover:border-mid-green transition-colors"
            >
              {t('guidePage.viewSuper1000Cta', { year: String(outputYear) })}
            </Link>
          </div>
        </article>

        <section className="bg-card border border-themed rounded-lg p-5 md:p-6 mb-4 shadow-xs">
          <h3 className="text-lg font-bold normal-case mb-3">
            {t('guidePage.faqTitle')}
          </h3>
          <div className="space-y-2.5">
            {faqs.map((faq, index) => (
              <details
                key={faq.question}
                open={index === 0}
                className="rounded-lg border border-themed bg-input px-4 py-3"
              >
                <summary className="font-bold text-sm cursor-pointer text-primary">
                  {faq.question}
                </summary>
                <p className="mt-2 text-sm text-muted leading-relaxed">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </section>
      </Layout>
    </>
  );
}

export const revalidate = 3600;
