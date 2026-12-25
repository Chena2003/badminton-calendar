"use client"

import config from "../../../_db/badminton/config.json";
import { getDefaultDisplayYear } from "../../utils/calendar-data";
import { useLocale, useTranslations } from 'next-intl';
import { localizedPath } from '../../utils/page-alternates';
import { useRouter, useParams} from 'next/navigation'
import {usePlausible} from "next-plausible";

export interface YearSelectorProps {
	year?: string | number;
}

const YearSelector = ({ year: pageYear }: YearSelectorProps) => {
	const plausible = usePlausible();
	const router = useRouter()
    const params = useParams<{ year: string; }>()

	
	const locale = useLocale();
	const t = useTranslations('All');
	
	// If we only have 1 year then don't show the year selector
	if(config.availableYears.length < 2){
		return (<></>);
	}
	
	const defaultYear = getDefaultDisplayYear();
	const currentValue = params.year ?? (pageYear !== undefined ? String(pageYear) : String(defaultYear));

	const onChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
		
		plausible("Changed Year", {
			props: {
				year: event.target.value
			}
		});
		
		if(Number(event.target.value) === defaultYear){
			router.push(localizedPath(locale));
		} else {
			router.push(localizedPath(locale, `/year/${event.target.value}`));
		}
	};

	return (
		<div>
			<label htmlFor="year" className="sr-only">
				{t("years.title")}
			</label>
			<select
				aria-label="Year"
				name="year"
				onChange={onChange}
				value={currentValue}
				className="bg-white text-gray-900 pl-3 pr-8 py-1 text-base
				border-gray-300 focus:outline-none focus:ring-indigo-500
				focus:border-indigo-500 sm:text-sm rounded-md"
			>
				{config.availableYears.map(year => (
					<option value={year} key={year}>{year}</option>
				))}
			</select>
		</div>
	);
}

export default YearSelector;
