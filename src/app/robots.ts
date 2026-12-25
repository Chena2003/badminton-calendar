import type { MetadataRoute } from 'next';
import { calendarConfig } from '../utils/calendar-data';

const AI_SEARCH_BOTS = [
  'Googlebot',
  'Bingbot',
  'Applebot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'PerplexityBot',
  'Claude-SearchBot',
  'Claude-User',
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
      },
      ...AI_SEARCH_BOTS.map((userAgent) => ({
        userAgent,
        allow: '/',
      })),
    ],
    sitemap: `https://${calendarConfig.url}/sitemap.xml`,
    host: `https://${calendarConfig.url}`,
  };
}
