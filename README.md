# Badminton Calendar

[![Calendar validation](https://github.com/Chena2003/badminton-calendar/actions/workflows/calendar-validation.yml/badge.svg?event=pull_request)](https://github.com/Chena2003/badminton-calendar/actions/workflows/calendar-validation.yml)
[![Node.js 22.x](https://img.shields.io/badge/Node.js-22.x-43853d)](package.json)
[![MIT License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[View the calendar](https://badminton-calendar.com/) · [中文文档](README.zh-CN.md)

A badminton tournament calendar built with Next.js 15, featuring multi-language support, timezone conversion, calendar export, dark mode, and PWA capabilities.

![Badminton Calendar](_public/badminton/android-chrome-192x192.png)

## Features

- **Tournament Schedule** — Browse the 2025–2027 BWF seasons as a list or a full-year calendar
- **Calendar Export** — Generate custom ICS calendar files, subscribe via WebCal, or add to Google Calendar
- **Multi-language** — Supports 13 languages (`en`, `zh`, `zh-HK`, `id`, `ja`, `ko`, `ms`, `th`, `hi`, `da`, `de`, `es`, `fr`) with localized tournament names, host cities, dates, ICS feeds, and HiDPI OG share cards
- **Flexible Filtering** — Filter by event type (Open / Championships / Finals / Olympics / Asian Games), category (1000 / 750 / 500 / 300 / 100), and stage (Group / Semifinal / Final)
- **Timezone Support** — Auto-detect user timezone with manual override; 12h / 24h format toggle
- **Pre-match Reminders** — Set reminders 30 / 60 / 90 / 120 minutes before timed matches. Matches with only a published date export as all-day events
- **Dark Mode** — Light and dark theme toggle
- **PWA** — Installable on desktop and mobile with offline support
- **Responsive** — Optimized for all screen sizes

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | [Next.js 15](https://nextjs.org/) (App Router) with React 19 |
| Language | TypeScript (strict mode) |
| Styling | Tailwind CSS 4.x + PostCSS |
| i18n | [next-intl](https://next-intl.dev/) |
| Date/Time | [dayjs](https://day.js.org/) with UTC & timezone plugins |
| State | React Context API |
| Calendar | [ics](https://github.com/adamgibbons/ics) (iCalendar format) |
| PWA | [@ducanh2912/next-pwa](https://github.com/AceMiracle/next-pwa) |
| Analytics | [Plausible](https://plausible.io/) via next-plausible |
| Testing | [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) |
| Linting | ESLint + Prettier |

## Getting Started

### Prerequisites

- Node.js 22.x
- npm

### Installation

```bash
git clone https://github.com/Chena2003/badminton-calendar.git
cd badminton-calendar
npm ci
```

Next.js reads the site key and year from `_db/badminton/config.json` and copies the public assets during development and production builds. The home page shows the current year when available and otherwise uses `calendarOutputYear`.

### Development

```bash
npm run dev        # Start dev server
npm run build      # Production build
npm start          # Start production server
npm test           # Run tests
npm run test:watch # Run tests in watch mode
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

For local-only access, run `npm run dev -- --hostname localhost`. Binding to `127.0.0.1` can cause a rewrite loop on localized pages because Next.js normalizes the middleware hostname to `localhost`.

## Project Structure

```
badminton-calendar/
├── _db/                        # Data files
│   └── badminton/
│       ├── config.json         # Site config (event types, categories, sessions)
│       ├── 2025.json           # 2025 tournament data
│       ├── 2026.json           # 2026 tournament data
│       └── 2027.json           # Generated from the BWF calendar snapshot
├── locales/                    # 13 i18n translation packs (UI, races, 49 canonical host cities)
│   ├── en/                     # English (default canonical `/`)
│   ├── zh/                     # Simplified Chinese
│   ├── zh-HK/                  # Traditional Chinese
│   └── {id,ja,ko,ms,th,hi,da,de,es,fr}/
├── src/
│   ├── config/
│   │   └── locales.json        # Single source of truth for all 13 locales
│   ├── app/
│   │   ├── [locale]/           # Locale-based routing
│   │   │   ├── page.tsx        # Home (list and 12-month calendar views)
│   │   │   ├── generate/       # Calendar subscription generator
│   │   │   ├── guide/          # Subscription guide & FAQ
│   │   │   ├── series/super-1000/  # BWF Super 1000 hub
│   │   │   ├── tournament/[slug]/  # Individual tournament detail pages
│   │   │   ├── timezone/       # Timezone views
│   │   │   ├── year/           # Season pages
│   │   │   ├── globals.css     # Global styles & theme variables
│   │   │   └── layout.tsx      # Locale layout
│   │   ├── api/
│   │   │   ├── badminton-calendar/route.ts  # Dynamic ICS API
│   │   │   └── share/[locale]/[card]/route.tsx  # Static 2400×1260 OG share cards
│   │   ├── llms.txt/route.ts   # AI discovery summary
│   │   ├── llms-full.txt/route.ts  # Full Markdown schedule export
│   │   ├── layout.tsx          # Root layout
│   │   ├── sitemap.ts          # Multilingual SEO sitemap with hreflang
│   │   └── robots.ts           # SEO & AI crawler robots.txt
│   ├── components/             # React components
│   │   ├── Badges/             # Event status & level badges
│   │   ├── Calendar/           # Full-year calendar view
│   │   ├── Guide/              # Platform subscription guide tabs
│   │   ├── Race/               # Tournament row components
│   │   ├── OptionsBar/         # Settings bar (timezone, format, theme)
│   │   ├── Layout/             # Page layout
│   │   ├── Footer/             # Footer
│   │   ├── Header/             # Header
│   │   ├── ThemeToggle/        # Dark/light mode toggle
│   │   └── UserContext.tsx     # User preferences context
│   ├── utils/                  # Locale registry, city i18n, Intl formatters, SEO & JSON-LD
│   ├── models/                 # Data models
│   │   ├── RaceModel.ts
│   │   └── Sessions.ts
│   ├── __tests__/              # Unit, API, and SEO/GEO tests
│   ├── middleware.ts           # Accept-Language routing & crawler passthrough
│   └── i18n.ts                 # next-intl request config
├── vitest.config.ts            # Vitest configuration
├── next.config.js              # Next.js configuration
├── tsconfig.json               # TypeScript configuration
└── package.json
```

## Calendar API

Generate a custom calendar file:

```
GET /api/badminton-calendar?o=1&lc=1000&c=1&f=1&sg=1&ss=1&sf=1&a=60&lang=en
```

### Query Parameters

| Param | Description | Values |
|-------|-------------|--------|
| `o` | Include open events | `1` / `0` |
| `lc` | Minimum category | `1000` / `750` / `500` / `300` / `100` / `all` |
| `c` | Include championships | `1` / `0` |
| `f` | Include finals | `1` / `0` |
| `y` | Include Olympics | `1` / `0` |
| `g` | Include Asian Games | `1` / `0` |
| `m` | Major events only | `1` / `0` |
| `sg` | Include group stage | `1` / `0` |
| `ss` | Include semifinals | `1` / `0` |
| `sf` | Include finals stage | `1` / `0` |
| `su` | Include days with unpublished rounds | `1` (default) / `0` |
| `year` | Fixed season. Omit for the rolling 2026–2027 feed | `2025` / `2026` / `2027` |
| `a` | Reminder in minutes before a timed match | Integer from 0 to 10080. `0` disables reminders |
| `lang` | Language (13 locales) | `en` / `zh` / `zh-HK` / `id` / `ja` / `ko` / `ms` / `th` / `hi` / `da` / `de` / `es` / `fr` |

## Adding Tournament Data

For 2027, update the [BWF calendar snapshot](_db/badminton/sources/bwf-calendar-2027.json) and translations (`All.races` and `All.locations`) across all 13 packs in `locales/*/localization.json`, then regenerate and validate the season. See the [2027 season notes](docs/2027-upgrade.md) for sources and data conventions.

```bash
npm run data:2027
npm run validate:2027
npm test
```

Keep published tournament slugs and session keys stable. Subscribers identify events by `{year}-{slug}-{dayKey}`.

## Theme Customization

Themes are defined via CSS variables in `src/app/[locale]/globals.css`:

```css
:root {
  --bg-color: #f5f5f5;
  --text-color: #1a1a1a;
  --card-bg: #ffffff;
  /* ... */
}

.dark {
  --bg-color: #000000;
  --text-color: #ffffff;
  --card-bg: #151515;
  /* ... */
}
```

## Deployment

Vercel builds and serves the Next.js application from GitHub. Calendar clients subscribe to `/api/badminton-calendar`. The same endpoint exports a single season with `year=YYYY`.

```mermaid
flowchart LR
    Repo["GitHub · code and season data"] --> CI["GitHub Actions · validate data, test and build"]
    Repo --> App["Vercel · Next.js App Router"]
    Browser -->|HTTPS| App
    Calendar["Calendar client"] -->|HTTPS| App
    App --> Site["Website"]
    App --> API["Dynamic ICS API"]
    Site --> Data["Bundled season data"]
    API --> Data
```

## Testing

The project uses Vitest with Testing Library for component testing:

```bash
npm test           # Run all tests once
npm run test:watch # Run in watch mode
```

Test files are co-located with components in `__tests__/` directories. Coverage includes:

- **UserContext** — State management, localStorage persistence, timezone normalization
- **Badges** — NextBadge, TBCBadge, CanceledBadge rendering
- **Race / RaceTR** — Tournament display, expand/collapse, past race styling
- **OptionsBar** — Settings panel toggle, timezone/format pickers
- **Footer / Layout** — Content rendering, component composition
- **Scroll behavior** — CSS regression tests for scroll fix

## Contributing

Contributions are welcome! Please open a Pull Request.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License — see [LICENSE](LICENSE) for details.

## Acknowledgments

- Tournament data sourced from [BWF](https://bwfbadminton.com/) (Badminton World Federation)
- Built by [Chena](https://github.com/Chena2003)
