import React from 'react';
import { useTranslations } from 'next-intl';

interface Props {
  type?: string;
  category?: string;
}

const levelColors: Record<string, string> = {
  '1000': 'bg-amber-500 text-black',
  '750': 'bg-indigo-600 text-white',
  '500': 'bg-emerald-600 text-white',
  '300': 'bg-sky-600 text-white',
  '100': 'bg-gray-500 text-white',
  finals: 'bg-amber-500 text-black',
  championship: 'bg-blue-700 text-white',
  olympics: 'bg-purple-700 text-white',
  asiangames: 'bg-purple-700 text-white',
};

const EventLevelBadge: React.FC<Props> = ({ type, category }: Props) => {
  const t = useTranslations('All');

  if (!type) return null;

  const isOpenWithCategory = type === 'open' && Boolean(category);
  const key = isOpenWithCategory ? `categories.${category}` : `eventTypes.${type}`;
  const colorKey = isOpenWithCategory && category ? category : type;
  const colorClass = levelColors[colorKey] ?? 'bg-gray-500 text-white';

  return (
    <span
      className={`${colorClass} inline-block md:w-full text-center rounded px-1.5 md:px-2 py-1 text-xsm font-bold whitespace-nowrap`}
    >
      {t(key)}
    </span>
  );
};

export default EventLevelBadge;
