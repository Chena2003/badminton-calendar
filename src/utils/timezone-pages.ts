import { getAllTimezones } from 'countries-and-timezones';

export const timezonePages = Object.keys(getAllTimezones()).map(timezone => {
  const name = timezone === 'Europe/Kiev' ? 'Europe/Kyiv' : timezone;
  return { timezone, name, slug: name.replace(/\//g, '-') };
});
