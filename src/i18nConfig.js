const localesConfig = require('./config/locales.json');

const locales = localesConfig.locales.map((item) => item.code);
const languageNames = Object.fromEntries(
  localesConfig.locales.map((item) => [item.code, item.nativeName]),
);

module.exports = {
  locales,
  languageNames,
  defaultLocale: localesConfig.defaultLocale,
};
