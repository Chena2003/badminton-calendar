import {useTranslations} from 'next-intl';

interface Props {
	mobileOnly?: boolean;
}

const CanceledBadge = ({ mobileOnly }: Props) => {
	const t = useTranslations('All');

	return (
		<span className={`bg-red-600 inline-block md:w-full text-center rounded px-1.5 md:px-2 py-1 text-xsm text-white font-bold uppercase whitespace-nowrap ${mobileOnly ? "sm:hidden" : ""}`}>
			{t(`badges.canceled`)}
		</span>
	);
}

export default CanceledBadge;