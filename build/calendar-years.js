/**
 * @param {{availableYears: number[], calendarOutputYear: number, subscriptionYears?: number[]}} config
 * @returns {number[]}
 */
function getSubscriptionYears(config) {
  const years = config.subscriptionYears ?? [config.calendarOutputYear];
  if (!Array.isArray(years) || !years.length ||
      years.some(year => !Number.isInteger(year) || !config.availableYears.includes(year))) {
    throw new Error('subscriptionYears must contain available years');
  }
  return [...new Set(years)].sort((a, b) => a - b);
}
module.exports = {getSubscriptionYears};
