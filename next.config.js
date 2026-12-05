// One source of truth for page defaults, metadata and client-side year selection.
const calendarConfig = require('./_db/badminton/config.json');
process.env.NEXT_PUBLIC_SITE_KEY = calendarConfig.siteKey;
process.env.NEXT_PUBLIC_CURRENT_YEAR = String(calendarConfig.calendarOutputYear);

const withPWA = require('@ducanh2912/next-pwa').default({
  dest: 'public',
  skipWaiting: true,
  register: true,
});
const withNextIntl = require('next-intl/plugin')();

module.exports = () => {
  // Move _public/:site_key to public
  require('./build/public-assets');

  return withNextIntl(
    withPWA({
      env: {
        NEXT_PUBLIC_SITE_KEY: calendarConfig.siteKey,
        NEXT_PUBLIC_CURRENT_YEAR: String(calendarConfig.calendarOutputYear),
      },
      typescript: {
        ignoreBuildErrors: true,
      },
      experimental: {
        allowedDevOrigins: ['192.168.1.219'],
      },
      webpack: (cfg) => {
        cfg.module.rules.push({
          test: /\.md$/,
          loader: 'ignore-loader',
        });
        return cfg;
      },
      redirects: async function redirects() {
        return [{
          source: '/download/:file*',
          destination: 'https://files-badminton.laijiachen2003.workers.dev/:file*',
          permanent: true,
        }];
      },
    }),
  );
};
