import Logo from "../Logo/Logo";
import { useLocale, useTranslations } from 'next-intl';
import { localizedPath } from '../../utils/page-alternates';
import Link from "next/link";
import CTABar from "../CTABar/CTABar";

export interface HeaderProps {
  year?: string | number;
  showCTABar?: boolean;
  scheduleIntro?: { heading: string; description: string };
}

const Header = ({ year, showCTABar, scheduleIntro }: HeaderProps) => {
	const locale = useLocale();
	const t = useTranslations('All');
	const title = t(`${process.env.NEXT_PUBLIC_SITE_KEY}.title`);
	const subtitle = t(`${process.env.NEXT_PUBLIC_SITE_KEY}.subtitle`, { year });

	return (
		<div className="w-full bg-dark-green mb-4">
			<header className="max-w-screen-lg mx-auto font-sans py-4 px-2">
				<div className="flex md:justify-between">
					<div className="flex flex-col md:flex-row justify-center items-center md:justify-between w-full md:w-auto mb-4 gap-3 md:gap-5">
						<Link href={localizedPath(locale)} className="shrink-0" title={title}>
							<Logo />
						</Link>

						{scheduleIntro ? (
							<div className="text-center md:text-left">
								<h1 className="mb-1 text-white font-bold text-2xl md:text-3xl leading-tight tracking-wide">
									{scheduleIntro.heading}
								</h1>
								<p className="max-w-3xl text-sm md:text-base text-white">
									{scheduleIntro.description}
								</p>
							</div>
						) : (
							<div className="text-center md:text-left uppercase">
								<h1 className="mb-1 tracking-wider">
									<Link href={localizedPath(locale)} title={title} className="text-white hover:text-white font-bold text-2xl md:text-3xl leading-tight">
										{title}&nbsp;
										{year && <span>{year}</span>}
									</Link>
								</h1>
								<h2 className="text-sm md:text-base font-normal tracking-wider">
									<Link href={localizedPath(locale)} title={title} className="text-light-green hover:text-light-green">
										{subtitle}
									</Link>
								</h2>
							</div>
						)}
					</div>

					<div className="hidden md:inline-block">
					</div>
				</div>
				{showCTABar && <CTABar />}
			</header>
		</div>
	);
};

export default Header;
