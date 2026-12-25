'use client';

import dynamic from 'next/dynamic';

const LanguageSelector = dynamic(
  () => import('../../components/LanguageSelector/LanguageSelector'),
  { ssr: false },
);

const YearSelector = dynamic(
  () => import('../../components/YearSelector/YearSelector'),
  { ssr: false },
);

interface TopBarProps {
  year?: string | number;
}

function TopBar({ year }: TopBarProps) {
  return (
    <div className="w-full bg-dark-green">
      <div className="max-w-screen-lg mx-auto py-4 px-2 flex items-center justify-center md:justify-end gap-2">
        <YearSelector year={year} />
        <LanguageSelector />
      </div>
    </div>
  );
}

export default TopBar;
