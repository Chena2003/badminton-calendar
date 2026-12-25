'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';

type PlatformKey = 'apple' | 'google' | 'outlook';

export default function SubscriptionPlatformGuide() {
  const t = useTranslations('All');
  const [platform, setPlatform] = useState<PlatformKey>('apple');

  const tabs: Array<{ key: PlatformKey; label: string }> = [
    { key: 'apple', label: t('guidePage.tabApple') },
    { key: 'google', label: t('guidePage.tabGoogle') },
    { key: 'outlook', label: t('guidePage.tabOutlook') },
  ];

  const stepsByPlatform: Record<PlatformKey, string[]> = {
    apple: [
      t('guidePage.appleSteps.1'),
      t('guidePage.appleSteps.2'),
      t('guidePage.appleSteps.3'),
    ],
    google: [
      t('guidePage.googleSteps.1'),
      t('guidePage.googleSteps.2'),
      t('guidePage.googleSteps.3'),
    ],
    outlook: [
      t('guidePage.outlookSteps.1'),
      t('guidePage.outlookSteps.2'),
      t('guidePage.outlookSteps.3'),
    ],
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label={t('guidePage.breadcrumb')}
        className="flex flex-wrap gap-2 mb-4"
      >
        {tabs.map((tab) => {
          const isActive = platform === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setPlatform(tab.key)}
              className={`px-3.5 py-2 rounded-md border text-sm font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-dark-green text-white border-dark-green shadow-xs'
                  : 'bg-input text-primary border-themed hover:border-mid-green'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <ol className="list-decimal pl-5 space-y-2 text-sm leading-relaxed">
        {stepsByPlatform[platform].map((step, index) => (
          <li key={`${platform}-${index}`}>{step}</li>
        ))}
      </ol>
    </div>
  );
}
