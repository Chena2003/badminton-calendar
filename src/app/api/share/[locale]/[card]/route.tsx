import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import i18nConfig from '../../../../../i18nConfig';
import { calendarConfig } from '../../../../../utils/calendar-data';

export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  const cards = ['subscribe.png', ...calendarConfig.availableYears.map(year => `${year}.png`)];
  return i18nConfig.locales.flatMap(locale => cards.map(card => ({ locale, card })));
}

export async function GET(_request: Request, { params }: { params: Promise<{ locale: string; card: string }> }) {
  const { locale, card } = await params;
  const subscribe = card === 'subscribe.png';
  const year = card.slice(0, -4);
  const t = await getTranslations({ locale, namespace: 'All' });
  const section = subscribe ? 'share.subscribe' : 'share.season';
  const ink = subscribe ? '#123f42' : '#114d37';

  return new ImageResponse(
    <div lang={locale === 'zh' ? 'zh-CN' : locale} style={{
      width: '100%', height: '100%', display: 'flex', color: ink,
      background: subscribe ? '#f1f8f6' : '#f7f8ee',
    }}>
      <div style={{
        display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
        width: 780, padding: '54px 54px 48px 64px',
      }}>
        <span style={{ fontSize: 28 }}>{t('badminton.title')}</span>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 64, lineHeight: 1.16 }}>{t(`${section}.title`, { year })}</div>
          <div style={{ marginTop: 26, fontSize: 29, lineHeight: 1.45 }}>{t(`${section}.description`, { year })}</div>
        </div>
        <span style={{ fontSize: 25 }}>{calendarConfig.url}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 1, background: ink }}>
        {subscribe ? (
          <svg width="330" height="340" viewBox="0 0 330 340" fill="none">
            <rect x="25" y="65" width="248" height="224" rx="24" stroke="#def3e6" strokeWidth="9" />
            <path d="M25 132h248M84 46v46m129-46v46" stroke="#def3e6" strokeWidth="10" strokeLinecap="round" />
            <path d="M68 181h35m41 0h35M68 227h35" stroke="#86cbb4" strokeWidth="12" strokeLinecap="round" />
            <circle cx="259" cy="263" r="60" fill="#a7e8bb" stroke="#123f42" strokeWidth="10" />
            <path d="M259 236v54m-27-27h54" stroke="#123f42" strokeWidth="10" strokeLinecap="round" />
          </svg>
        ) : (
          <svg width="300" height="480" viewBox="0 0 300 480" fill="none">
            <rect x="30" y="16" width="240" height="448" stroke="#def3db" strokeWidth="5" />
            <path d="M48 16v448M252 16v448M30 42h240M30 438h240M30 175h240M30 305h240M150 16v159m0 130v159" stroke="#a4ceb4" strokeWidth="3" />
            <path d="M18 240h264" stroke="#ebefa2" strokeWidth="6" />
          </svg>
        )}
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
