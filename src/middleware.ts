import createMiddleware from 'next-intl/middleware';
import { NextRequest } from 'next/server';
import { routing } from './routing';

const intlMiddleware = createMiddleware(routing);
const crawlerIntlMiddleware = createMiddleware({
  ...routing,
  localeDetection: false,
});

const CRAWLER_UA_PATTERN =
  /googlebot|bingbot|applebot|baiduspider|yandexbot|duckduckbot|slurp|oai-searchbot|chatgpt-user|gptbot|perplexitybot|claudebot|claude-searchbot|claude-user|anthropic-ai|twitterbot|facebookexternalhit|linkedinbot|bytespider|petalbot/i;

export default function middleware(request: NextRequest) {
  // Get browser language from Accept-Language header
  const acceptLanguage = request.headers.get('accept-language');
  const userAgent = request.headers.get('user-agent') || '';
  const isCrawler = CRAWLER_UA_PATTERN.test(userAgent);

  // Skip automatic locale redirection for crawlers so canonical '/' stays indexable.
  if (isCrawler) {
    return crawlerIntlMiddleware(request);
  }

  // If user hasn't explicitly chosen a locale and we have browser language info
  if (acceptLanguage && !request.cookies.get('NEXT_LOCALE')) {
    const browserLang = acceptLanguage.split(',')[0].toLowerCase();

    // Map browser language to supported locales
    let detectedLocale = 'en'; // default fallback

    if (browserLang.startsWith('zh-hk') || browserLang.startsWith('zh-tw')) {
      detectedLocale = 'zh-HK';
    } else if (browserLang.startsWith('zh')) {
      detectedLocale = 'zh';
    } else if (browserLang.startsWith('en')) {
      detectedLocale = 'en';
    }

    // Create a new request with the detected locale
    const url = request.nextUrl.clone();
    if (url.pathname === '/' && detectedLocale !== 'en') {
      url.pathname = `/${detectedLocale}`;
      return Response.redirect(url);
    }
  }

  return intlMiddleware(request);
}

export const config = {
  // Match only internationalized pathnames
  matcher: ['/((?!api|_next|_vercel|robots.txt|workbox-\\w+\\.js|sw.js|.*\\..*).*)']
};