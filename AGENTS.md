# AGENTS.md

Badminton tournament schedule & ICS calendar subscription app (Next.js 15, React 19, TypeScript, Tailwind CSS 4, `next-intl` across 13 locales, Vitest).

## Commands

```bash
npm run dev                  # Local dev server
npm test                     # Vitest unit & API tests
npm run validate:2027        # Validate 2027 dataset, 13-locale translations, cities & config
npx tsc --noEmit             # Type check
npx eslint src/              # Lint
npm run build                # Production build
node build/generate-icons.js && npm run setPublicAssets  # Rebuild centered icons from _public/badminton/logo.png
```

## Architecture & Key Paths

- **Data & config**: `_db/badminton/config.json` (`calendarOutputYear`, `availableYears`, `subscriptionYears`), `_db/badminton/{2025,2026,2027}.json`.
- **i18n single source of truth**: `src/config/locales.json` & `src/utils/locale-registry.ts` (13 locales: `en`, `zh`, `zh-HK`, `id`, `ja`, `ko`, `ms`, `th`, `hi`, `da`, `de`, `es`, `fr`), `locales/*/localization.json`, `src/utils/location-i18n.ts` (49 canonical host-city keys + alias normalization), `src/utils/locale-format.ts` (hydration-safe native `Intl.DateTimeFormat`).
- **Pages**: `src/app/[locale]/` (default year via `getDefaultDisplayYear()` in `src/utils/calendar-data.ts`). Homepage uses `revalidate = 86400`; static content pages and `/llms*.txt` are pure static; `/[locale]/tournament/[slug]` pre-renders `calendarOutputYear` at build time and caches historical seasons on demand (`dynamicParams = true`).
- **APIs & social cards**:
  - Dynamic ICS API: `src/app/api/badminton-calendar/route.ts` loads season data and serializes localized events with `ics`.
  - Static OG share cards: `src/app/api/share/[locale]/[card]/route.tsx` builds `2400×1260` HiDPI cards using the centered app icon (`_public/badminton/apple-touch-icon.png`), per-locale subset fonts for non-Latin scripts (`zh`, `zh-HK`, `ja`, `ko`, `th`), and clean English fallback for Devanagari (`hi`).
- **Branding**: `_public/badminton/logo.png` is the `1024×1024` calendar-centered master logo used by `Logo.tsx` and `build/generate-icons.js`.
- **Deployment**: Vercel serves the site and calendar API at https://badminton-calendar.com.

## Critical Rules

- **Code style**: Strict TypeScript; no `as any` or `@ts-ignore`. Client components require `'use client'`. Use Conventional Commits.
- **Data stability**: Keep published tournament slugs and session keys stable. Event UIDs use `{year}-{slug}-{dayKey}`. Do not modify `_db/badminton/*.json` schemas for localization; localize cities via `All.locations` and `src/utils/location-i18n.ts`.
- **i18n parity**: Every locale in `src/config/locales.json` must maintain 100% key and placeholder parity with `locales/en/localization.json`, cover all 2025–2027 `races`, `locations`, and `schedule` keys, and keep `All.filters` compact so the homepage filter bar stays on a single row at `1008px`.
- **`isMajor` rule**: `true` only for Super 1000 (`type: "open"` + `category: "1000"`), `championship`, `finals`, and `olympics`.
- **Calendar semantics**:
  - `dateOnly: true` events must stay all-day (`VALUE=DATE`, next-day `DTEND`) with no fabricated start times or alarms.
  - Verify language, rolling and fixed years, filters, reminders and event UIDs when changing subscriptions.
- **2027 data**: Read `docs/2027-upgrade.md` before editing `_db/badminton/2027.json`. Run `npm run validate:2027`, `npm test`, `npx tsc --noEmit`, `npx eslint src/`, and `npm run build` after changes.
