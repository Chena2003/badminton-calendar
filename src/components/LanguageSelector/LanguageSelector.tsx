"use client"

import React, { FunctionComponent } from "react";
import i18nConfig from "../../i18nConfig.js";
import {useLocale, useTranslations} from 'next-intl';
import { usePathname, useRouter } from 'next/navigation';
import {usePlausible} from "next-plausible";

const LanguageSelector: FunctionComponent = () => {
	const t = useTranslations('All');
	const locale = useLocale();
	const pathname = usePathname();
	const router = useRouter();
	const plausible = usePlausible();

	const onChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
		const language = event.target.value;
		const segments = pathname ? pathname.split('/').slice(1) : [];
		if (i18nConfig.locales.includes(segments[0])) {
			segments.shift();
		}
		const targetPath = [language, ...segments].filter(Boolean).join('/');
		router.push(`/${targetPath}`);

		plausible("Changed Language", {
			props: {
				language
			}
		});
	};

	const {languageNames} = i18nConfig;

	return (
		<div>
			<label htmlFor="language" className="sr-only">
				{t("languageSelector")}
			</label>
			<select
				aria-label="Language"
				name="language"
				onChange={onChange}
				value={locale}
				className="bg-white text-gray-900 pl-3 pr-9 py-1 text-base
				border-gray-300 focus:outline-none focus:ring-indigo-500
				focus:border-indigo-500 sm:text-sm rounded-md"
			>
				{Object.entries(languageNames).map(([language, name]) => (
					<option value={language} key={language}>{name}</option>
				))}
			</select>
		</div>
	);
}

export default LanguageSelector;
