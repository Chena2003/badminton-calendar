import type { MetadataRoute } from 'next';
import { calendarConfig } from '../utils/calendar-data';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: `https://${calendarConfig.url}/sitemap.xml`,
  };
}
