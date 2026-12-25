import createMiddleware from 'next-intl/middleware';
import { NextRequest } from 'next/server';
import { routing } from './routing';
import {
  DEFAULT_LOCALE,
  detectLocaleFromAcceptLanguage,
} from './utils/locale-registry';

const intlMiddleware = createMiddleware(routing);
const crawlerIntlMiddleware = createMiddleware({
  ...routing,
  localeDetection: false,
});

const CRAWLER_UA_PATTERN =
  /googlebot|bingbot|applebot|baiduspider|yandexbot|duckduckbot|slurp|oai-searchbot|chatgpt-user|gptbot|perplexitybot|claudebot|claude-searchbot|claude-user|anthropic-ai|twitterbot|facebookexternalhit|linkedinbot|bytespider|petalbot/i;

export default function middleware(request: NextRequest) {
  const acceptLanguage = request.headers.get('accept-language');
  const userAgent = request.headers.get('user-agent') || '';
  const isCrawler = CRAWLER_UA_PATTERN.test(userAgent);

  // Skip automatic locale redirection for crawlers so canonical '/' stays indexable.
  if (isCrawler) {
    return crawlerIntlMiddleware(request);
  }

  // If user hasn't explicitly chosen a locale and we have browser language info
  if (acceptLanguage && !request.cookies.get('NEXT_LOCALE')) {
    const detectedLocale = detectLocaleFromAcceptLanguage(acceptLanguage);

    const url = request.nextUrl.clone();
    if (url.pathname === '/' && detectedLocale !== DEFAULT_LOCALE) {
      url.pathname = `/${detectedLocale}`;
      return Response.redirect(url);
    }
  }

  return intlMiddleware(request);
}

export const config = {
  // Match only internationalized pathnames
  matcher: ['/((?!api|_next|_vercel|robots.txt|workbox-\\w+\\.js|sw.js|.*\\..*).*)'],
};
