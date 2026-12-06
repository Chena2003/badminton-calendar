import {useTranslations} from 'next-intl';

interface Props {
	mobileOnly?: boolean;
}

const TBCBadge = ({ mobileOnly }: Props) => {
	const t = useTranslations('All');

	return (
		<span title={t(`badges.tbc_title`)} className={`bg-yellow-400 inline-block md:w-full text-center rounded px-1.5 md:px-2 py-1 text-xsm text-black font-bold whitespace-nowrap ${mobileOnly ? "sm:hidden" : ""}`}>
			{t(`badges.tbc`)}
		</span>
	);
}

export default TBCBadge;