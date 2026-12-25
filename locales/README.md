# Localization

Supported locales are defined in a single registry at `src/config/locales.json` (currently 13 locales: `en`, `zh`, `zh-HK`, `id`, `ja`, `ko`, `ms`, `th`, `hi`, `da`, `de`, `es`, `fr`), with `en` as the canonical baseline.

Each `locales/<code>/localization.json` file must stay 100% aligned with `locales/en/localization.json`, including:

- All UI and metadata keys and `{placeholder}` variables
- All tournament names in `All.races`
- All 49 canonical host cities in `All.locations` (normalized via `src/utils/location-i18n.ts`)
- Compact filter labels in `All.filters` so the homepage filter bar fits on a single row at `1008px`

After adding or updating translations, run:

```bash
npm run validate:2027
npm test
```
