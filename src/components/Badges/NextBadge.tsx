import {useTranslations} from 'next-intl';

interface Props {
	mobileOnly?: boolean;
}

const NextBadge = ({ mobileOnly }: Props) => {
	const t = useTranslations('All');

	return (
		<span className={`bg-yellow-500 rounded px-1.5 md:px-2 py-1 text-xsm text-black font-bold whitespace-nowrap ${mobileOnly ? "sm:hidden" : ""}`}>
			{t(`badges.next`)}
		</span>
	);
}

export default NextBadge;