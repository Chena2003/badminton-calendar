# AGENTS.md

Badminton tournament schedule & ICS calendar subscription app (Next.js 15, React 19, TypeScript, Tailwind CSS 4, `next-intl` for `zh`/`zh-HK`/`en`, Vitest).

## Commands

```bash
npm run dev                  # Local dev server
npm test                     # Vitest unit & API tests
npm run validate:2027        # Validate 2027 dataset, translations & config
npx tsc --noEmit             # Type check
npx eslint src/              # Lint
npm run build                # Production build
node build/generate-icons.js && npm run setPublicAssets  # Rebuild icons from _public/badminton/logo.png
```

## Architecture & Key Paths

- **Data & config**: `_db/badminton/config.json` (`calendarOutputYear`, `availableYears`, `subscriptionYears`), `_db/badminton/{2025,2026,2027}.json`, `locales/{zh,zh-HK,en}/localization.json`.
- **Pages**: `src/app/[locale]/` (default year via `getDefaultDisplayYear()` in `src/utils/calendar-data.ts`).
- **Dynamic ICS API**: `src/app/api/badminton-calendar/route.ts` + `src/utils/calendar-ics.ts`.
- **Legacy ICS feeds (210 URLs)**: `next.config.js` rewrites `/download/:feed+` to `src/pages/api/badminton-calendar/legacy/[...feed].ts` + `src/utils/legacy-calendar.ts`.
- **Deployment**: Vercel (`https://badmintoncalendar.vercel.app`) serves web + all ICS feeds. Cloudflare Worker `files-badminton` (`wrangler.ics.jsonc` -> `build/legacy-feed-forwarder.mjs`) only forwards the old Worker hostname to Vercel.

## Critical Rules

- **Code style**: Strict TypeScript; no `as any` or `@ts-ignore`. Client components require `'use client'`. Use Conventional Commits.
- **Data stability**: Never reorder tournaments in existing seasons—legacy ICS UIDs encode `year`, array `index`, and session key (`http://{year}.badminton-calendar.com/#E{index}_{year}_{key}`).
- **`isMajor` rule**: `true` only for Super 1000 (`type: "open"` + `category: "1000"`), `championship`, `finals`, and `olympics`.
- **Calendar semantics**:
  - Legacy `_alarm` = 30 min before; `_alarm-0` = 0 min; keep both API and legacy UIDs unchanged.
  - `dateOnly: true` events must stay all-day (`VALUE=DATE`, next-day `DTEND`) with no fabricated start times or alarms.
  - Subscription changes must verify `zh`/`en`, rolling & fixed years, `200` + `ETag`/`304`, `HEAD`, `Last-Modified`, and `Range` requests.
- **2027 data**: Read `docs/2027-upgrade.md` before editing `_db/badminton/2027.json`. Run `npm run validate:2027`, `npm test`, `npx tsc --noEmit`, and `npm run build` after changes.
