import React, { FunctionComponent, PropsWithChildren } from 'react';
import { useTranslations } from 'next-intl';
import TopBar from 'components/TopBar/TopBar';
import Header, { type HeaderProps } from 'components/Header/Header';
import Footer from 'components/Footer/Footer';

type Props = PropsWithChildren<
  HeaderProps & {
    selectedYear?: string | number;
  }
>;

const Layout: FunctionComponent<Props> = ({
  showCTABar,
  scheduleIntro,
  children,
  year,
  selectedYear,
}: Props) => {
  const t = useTranslations('All');

  return (
    <>
      <noscript>
        <div className="noscript">{t('javascript')}</div>
      </noscript>

      <TopBar year={selectedYear ?? year} />

      <Header showCTABar={showCTABar} year={year} scheduleIntro={scheduleIntro} />

      <main className="max-w-screen-lg mx-auto font-sans px-2">{children}</main>

      <Footer />
    </>
  );
};

export default Layout;
