'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import dayjs from 'dayjs';
import RaceModel from '../../models/RaceModel';
import { sessionEnd } from '../../utils/calendar-date';

export type CalendarFilterKey =
  | 'all'
  | 'major'
  | 'championship'
  | '1000'
  | '750'
  | '500'
  | '300'
  | '100';

interface LevelStyle {
  color: string;
  text: string;
  priority: number;
}

const LEVEL_STYLES: Record<string, LevelStyle> = {
  '1000': { color: '#f59e0b', text: '#111827', priority: 6 },
  finals: { color: '#f59e0b', text: '#111827', priority: 7 },
  championship: { color: '#1d4ed8', text: '#ffffff', priority: 6.5 },
  olympics: { color: '#7e22ce', text: '#ffffff', priority: 8 },
  asiangames: { color: '#7e22ce', text: '#ffffff', priority: 7 },
  '750': { color: '#4f46e5', text: '#ffffff', priority: 5 },
  '500': { color: '#059669', text: '#ffffff', priority: 4 },
  '300': { color: '#0284c7', text: '#ffffff', priority: 3 },
  '100': { color: '#6b7280', text: '#ffffff', priority: 2 },
};

const MONTH_NAMES_EN_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTH_NAMES_EN_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS_ZH = ['一', '二', '三', '四', '五', '六', '日'];
const WEEKDAYS_EN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const WEEKDAYS_FULL_ZH = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
const WEEKDAYS_FULL_ZH_HK = ['週日', '週一', '週二', '週三', '週四', '週五', '週六'];
const WEEKDAYS_FULL_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface HoverState {
  iso: string;
  races: RaceModel[];
  showDayHeader: boolean;
  anchorRect: DOMRect;
}

interface InspectorState {
  iso: string;
  races: RaceModel[];
}

export interface YearCalendarProps {
  year: number;
  races: RaceModel[];
  previewFilter?: CalendarFilterKey | null;
  subduePastRaces?: boolean;
  currentTime?: Date;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(y: number, m: number, d: number): string {
  return `${y}-${pad2(m + 1)}-${pad2(d)}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d);
}

function getLevelKey(race: RaceModel): string {
  return race.type === 'open' && race.category ? race.category : race.type ?? '100';
}

function getLevelStyle(race: RaceModel): LevelStyle {
  return LEVEL_STYLES[getLevelKey(race)] ?? LEVEL_STYLES['100'];
}

function resolveDateRange(race: RaceModel): { start: string; end: string } | null {
  if (race.startDate && race.endDate) {
    return { start: race.startDate.slice(0, 10), end: race.endDate.slice(0, 10) };
  }
  const sessionValues = Object.values(race.sessions ?? {})
    .filter((v): v is string => typeof v === 'string' && v.length >= 10)
    .map((v) => v.slice(0, 10))
    .sort();
  if (sessionValues.length === 0) return null;
  return {
    start: race.startDate?.slice(0, 10) ?? sessionValues[0],
    end: race.endDate?.slice(0, 10) ?? sessionValues[sessionValues.length - 1],
  };
}

function getDayStage(
  race: RaceModel,
  iso: string,
): { totalDays: number; stageKey: string } {
  const entries = Object.entries(race.sessions ?? {}).filter(
    (entry): entry is [string, string] => typeof entry[1] === 'string',
  );
  const totalDays = entries.length;
  for (const [key, val] of entries) {
    if (val.slice(0, 10) === iso) {
      const stageKey = race.sessionTypes?.[key] ?? (key === 'final' ? 'final' : 'unknown');
      return { totalDays, stageKey };
    }
  }
  return { totalDays, stageKey: 'unknown' };
}

function formatCompactRange(startIso: string, endIso: string): string {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (s.getMonth() === e.getMonth()) {
    return `${pad2(s.getMonth() + 1)}/${pad2(s.getDate())}-${pad2(e.getDate())}`;
  }
  return `${pad2(s.getMonth() + 1)}/${pad2(s.getDate())}-${pad2(e.getMonth() + 1)}/${pad2(e.getDate())}`;
}

function formatReadableRange(
  startIso: string,
  endIso: string,
  isChinese: boolean,
): string {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (isChinese) {
    if (s.getMonth() === e.getMonth()) {
      return `${s.getMonth() + 1}月${s.getDate()}日 – ${e.getDate()}日`;
    }
    return `${s.getMonth() + 1}月${s.getDate()}日 – ${e.getMonth() + 1}月${e.getDate()}日`;
  }
  if (s.getMonth() === e.getMonth()) {
    return `${MONTH_NAMES_EN_SHORT[s.getMonth()]} ${s.getDate()} – ${e.getDate()}`;
  }
  return `${MONTH_NAMES_EN_SHORT[s.getMonth()]} ${s.getDate()} – ${MONTH_NAMES_EN_SHORT[e.getMonth()]} ${e.getDate()}`;
}

function formatFullDateHeader(iso: string, locale: string): string {
  const d = parseIsoDate(iso);
  if (locale === 'zh' || locale === 'zh-HK') {
    const weekdays = locale === 'zh-HK' ? WEEKDAYS_FULL_ZH_HK : WEEKDAYS_FULL_ZH;
    return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 · ${weekdays[d.getDay()]}`;
  }
  return `${WEEKDAYS_FULL_EN[d.getDay()]}, ${MONTH_NAMES_EN_SHORT[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

function formatMonthDay(iso: string, isChinese: boolean): string {
  const d = parseIsoDate(iso);
  return isChinese
    ? `${d.getMonth() + 1}月${d.getDate()}日`
    : `${MONTH_NAMES_EN_SHORT[d.getMonth()]} ${d.getDate()}`;
}

function matchesPreviewFilter(race: RaceModel, filter: CalendarFilterKey): boolean {
  if (filter === 'all') return false;
  if (filter === 'major') return Boolean(race.isMajor);
  if (filter === '1000') {
    const lv = getLevelKey(race);
    return lv === '1000' || lv === 'finals';
  }
  return getLevelKey(race) === filter;
}

const PinIcon = () => (
  <svg
    className="w-[13px] h-[13px] shrink-0 opacity-70"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);

const CalendarSmallIcon = () => (
  <svg
    className="w-[13px] h-[13px] shrink-0 opacity-70"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="4" width="18" height="18" rx="2" />
    <line x1="16" y1="2" x2="16" y2="6" />
    <line x1="8" y1="2" x2="8" y2="6" />
    <line x1="3" y1="10" x2="21" y2="10" />
  </svg>
);

function isRacePast(race: RaceModel, now: Date): boolean {
  const nowDayjs = dayjs(now);
  if (race.sessions) {
    const keys = Object.keys(race.sessions);
    const lastKey = keys.at(-1);
    if (lastKey && race.sessions[lastKey]) {
      return sessionEnd(race.sessions[lastKey]).isBefore(nowDayjs);
    }
  }
  const range = resolveDateRange(race);
  if (range) {
    return sessionEnd(range.end).isBefore(nowDayjs);
  }
  return false;
}

const YearCalendar: React.FC<YearCalendarProps> = ({
  year,
  races,
  previewFilter = null,
  subduePastRaces = false,
  currentTime,
}) => {
  const t = useTranslations('All');
  const locale = useLocale();
  const isChinese = locale === 'zh' || locale === 'zh-HK';

  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [hoverState, setHoverState] = useState<HoverState | null>(null);
  const [inspector, setInspector] = useState<InspectorState | null>(null);
  const [popoverPos, setPopoverPos] = useState<{ left: number; top: number }>({
    left: -9999,
    top: -9999,
  });

  const popoverRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelHidePopover = () => {
    if (hideTimerRef.current !== null) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const scheduleHidePopover = () => {
    cancelHidePopover();
    hideTimerRef.current = setTimeout(() => {
      setHoveredSlug(null);
      setHoverState(null);
      hideTimerRef.current = null;
    }, 160);
  };

  useEffect(() => {
    return () => cancelHidePopover();
  }, []);

  useEffect(() => {
    if (!hoverState) return;
    const onScroll = () => {
      cancelHidePopover();
      setHoveredSlug(null);
      setHoverState(null);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [hoverState]);

  const now = useMemo(() => currentTime ?? new Date(), [currentTime]);

  const todayIso = useMemo(() => {
    return toIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }, [now]);

  const pastSlugSet = useMemo(() => {
    const set = new Set<string>();
    if (!subduePastRaces) return set;
    for (const race of races) {
      if (isRacePast(race, now)) {
        set.add(race.slug);
      }
    }
    return set;
  }, [races, subduePastRaces, now]);

  const getRaceTitle = (race: RaceModel): string => {
    if (race.localeKey) {
      const translated = t(`races.${race.localeKey}`);
      if (translated !== `All.races.${race.localeKey}`) {
        return translated;
      }
    }
    if (locale === 'en' && race.englishName) {
      return race.englishName;
    }
    return race.name;
  };

  const getRaceLocation = (race: RaceModel): string => {
    const base =
      locale === 'en' && race.englishLocation
        ? race.englishLocation
        : race.location;
    if (race.locationTbc && !base.includes('待定') && !base.includes('TBC')) {
      return `${base} (${t('calendarView.tbcLocation')})`;
    }
    return base;
  };

  const getLevelLabel = (race: RaceModel): string => {
    if (race.type === 'open' && race.category) {
      return t(`categories.${race.category}`);
    }
    if (race.type) {
      return t(`eventTypes.${race.type}`);
    }
    return '';
  };

  const getStageLabel = (stageKey: string): string => {
    if (stageKey === 'final') {
      return t('calendarView.finalDay');
    }
    if (
      stageKey === 'group' ||
      stageKey === 'semifinal' ||
      stageKey === 'unknown'
    ) {
      return t(`sessionTypes.${stageKey}`);
    }
    return t('sessionTypes.unknown');
  };

  // Build date -> races lookup map, sorted by priority (major & higher level first)
  const dayMap = useMemo(() => {
    const map = new Map<string, RaceModel[]>();
    for (const race of races) {
      if (race.canceled) continue;
      const range = resolveDateRange(race);
      if (!range) continue;
      const cur = parseIsoDate(range.start);
      const end = parseIsoDate(range.end);
      while (cur <= end) {
        const iso = toIsoDate(cur.getFullYear(), cur.getMonth(), cur.getDate());
        const existing = map.get(iso);
        if (existing) {
          existing.push(race);
        } else {
          map.set(iso, [race]);
        }
        cur.setDate(cur.getDate() + 1);
      }
    }
    map.forEach((list) => {
      list.sort((a, b) => {
        const pa = getLevelStyle(a).priority + (a.isMajor ? 10 : 0);
        const pb = getLevelStyle(b).priority + (b.isMajor ? 10 : 0);
        return pb - pa;
      });
    });
    return map;
  }, [races]);

  // Precompute all 12 months data
  const months = useMemo(() => {
    return Array.from({ length: 12 }, (_, m) => {
      const firstDay = new Date(year, m, 1);
      const daysInMonth = new Date(year, m + 1, 0).getDate();
      const startOffset = (firstDay.getDay() + 6) % 7; // Monday-first

      const monthRaceMap = new Map<string, RaceModel>();
      const days = Array.from({ length: daysInMonth }, (_, idx) => {
        const day = idx + 1;
        const iso = toIsoDate(year, m, day);
        const list = dayMap.get(iso) ?? [];
        for (const r of list) {
          if (!monthRaceMap.has(r.slug)) {
            monthRaceMap.set(r.slug, r);
          }
        }
        return { day, iso, list };
      });

      const monthRaces = Array.from(monthRaceMap.values());
      const hasMajorMonth = monthRaces.some((r) => Boolean(r.isMajor));

      return {
        monthIndex: m,
        startOffset,
        days,
        monthRaces,
        hasMajorMonth,
      };
    });
  }, [year, dayMap]);

  // Keep hover popover clamped inside viewport at any zoom level
  useLayoutEffect(() => {
    if (!hoverState || !popoverRef.current) return;
    const popRect = popoverRef.current.getBoundingClientRect();
    const { anchorRect } = hoverState;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const gap = 8;

    let left = anchorRect.left + anchorRect.width / 2 - popRect.width / 2;
    if (left < 12) left = 12;
    if (left + popRect.width > vw - 12) left = vw - popRect.width - 12;

    let top = anchorRect.bottom + gap;
    if (top + popRect.height > vh - 12) {
      top = anchorRect.top - popRect.height - gap;
    }
    if (top < 12) top = 12;

    setPopoverPos({ left: Math.round(left), top: Math.round(top) });
  }, [hoverState]);

  // Close inspector modal on Escape
  useEffect(() => {
    if (!inspector) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInspector(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inspector]);

  const weekdays = isChinese ? WEEKDAYS_ZH : WEEKDAYS_EN;

  const isCellHighlighted = (list: RaceModel[]): boolean => {
    if (hoveredSlug) {
      return list.some((r) => r.slug === hoveredSlug);
    }
    if (previewFilter && previewFilter !== 'all') {
      return list.some((r) => matchesPreviewFilter(r, previewFilter));
    }
    return false;
  };

  const isCellDimmed = (list: RaceModel[]): boolean => {
    if (hoveredSlug) {
      return !list.some((r) => r.slug === hoveredSlug);
    }
    if (previewFilter && previewFilter !== 'all') {
      return !list.some((r) => matchesPreviewFilter(r, previewFilter));
    }
    return false;
  };

  const isRaceHighlighted = (race: RaceModel): boolean => {
    if (hoveredSlug) return race.slug === hoveredSlug;
    if (previewFilter && previewFilter !== 'all') {
      return matchesPreviewFilter(race, previewFilter);
    }
    return false;
  };

  const isRaceDimmed = (race: RaceModel): boolean => {
    if (hoveredSlug) return race.slug !== hoveredSlug;
    if (previewFilter && previewFilter !== 'all') {
      return !matchesPreviewFilter(race, previewFilter);
    }
    return false;
  };

  return (
    <div data-testid="year-calendar">
      <div
        className="grid gap-4 pb-12"
        style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}
      >
        {months.map(({ monthIndex, startOffset, days, monthRaces, hasMajorMonth }) => {
          const isCurrentMonth =
            year === now.getFullYear() && monthIndex === now.getMonth();
          const isPastMonth =
            subduePastRaces &&
            (year < now.getFullYear() ||
              (year === now.getFullYear() && monthIndex < now.getMonth()));
          return (
          <article
            key={monthIndex}
            data-testid={`cal-month-${monthIndex + 1}`}
            className={`flex flex-col rounded-xl p-2.5 pt-3 transition-colors border ${
              isCurrentMonth
                ? 'border-dark-green/45 dark:border-light-green/45'
                : ''
            }`}
            style={{
              backgroundColor: 'var(--cal-card-bg)',
              borderColor: isCurrentMonth ? undefined : 'var(--cal-card-border)',
            }}
          >
            {/* Month Header */}
            <div
              className="flex items-baseline justify-between px-1 pb-2 mb-1.5 border-b"
              style={{ borderColor: 'var(--cal-hairline)' }}
            >
              <div className="flex items-baseline gap-1.5">
                <span
                  className={`text-base font-extrabold tracking-tight tabular-nums ${
                    isPastMonth ? 'text-muted' : 'text-primary'
                  }`}
                >
                  {isChinese ? `${monthIndex + 1}月` : MONTH_NAMES_EN_FULL[monthIndex]}
                </span>
                {isChinese && (
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted">
                    {MONTH_NAMES_EN_SHORT[monthIndex]}
                  </span>
                )}
              </div>
              <span
                className={`text-[11px] font-semibold tabular-nums ${
                  hasMajorMonth && !isPastMonth
                    ? 'text-dark-green dark:text-light-green'
                    : 'text-muted'
                }`}
              >
                {monthRaces.length > 0
                  ? t('calendarView.eventCount', { count: monthRaces.length })
                  : t('calendarView.offSeason')}
              </span>
            </div>

            {/* Weekday Header (Mon - Sun) */}
            <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-muted mb-1 select-none">
              {weekdays.map((w, idx) => (
                <span key={w} className={idx >= 5 ? 'opacity-70' : ''}>
                  {w}
                </span>
              ))}
            </div>

            {/* Days Grid (Scheme B transparent minimalist matrix + red final dot + red major ring) */}
            <div className="grid grid-cols-7 gap-[3px]">
              {Array.from({ length: startOffset }, (_, idx) => (
                <div key={`empty-${idx}`} className="h-9 pointer-events-none" />
              ))}

              {days.map(({ day, iso, list }) => {
                const isToday = iso === todayIso;

                if (list.length === 0) {
                  return (
                    <div
                      key={iso}
                      className={`relative h-9 rounded-lg flex flex-col items-center justify-center text-[12.5px] tabular-nums select-none ${
                        isPastMonth ? 'text-muted' : 'text-primary'
                      }`}
                    >
                      <span
                        className={`inline-flex items-center justify-center w-[23px] h-[23px] rounded-full font-medium leading-none ${
                          isToday ? 'underline underline-offset-2 decoration-2' : ''
                        }`}
                      >
                        {day}
                      </span>
                    </div>
                  );
                }

                const primary = list[0];
                const primaryStyle = getLevelStyle(primary);
                const hasMajorToday = list.some((r) => Boolean(r.isMajor));
                const isFinalDay = list.some(
                  (r) => getDayStage(r, iso).stageKey === 'final',
                );
                const isDayPast =
                  subduePastRaces && list.every((r) => pastSlugSet.has(r.slug));
                const highlighted = isCellHighlighted(list);
                const dimmed = isCellDimmed(list);

                const opacityClass = dimmed
                  ? 'opacity-20'
                  : isDayPast && !highlighted
                    ? 'opacity-40'
                    : 'opacity-100';

                return (
                  <button
                    key={iso}
                    type="button"
                    data-testid={`cal-day-${iso}`}
                    data-past={isDayPast ? 'true' : 'false'}
                    onMouseEnter={(e) => {
                      cancelHidePopover();
                      setHoveredSlug(primary.slug);
                      setHoverState({
                        iso,
                        races: list,
                        showDayHeader: true,
                        anchorRect: e.currentTarget.getBoundingClientRect(),
                      });
                    }}
                    onMouseLeave={scheduleHidePopover}
                    onClick={() => {
                      cancelHidePopover();
                      setHoveredSlug(null);
                      setHoverState(null);
                      setInspector({ iso, races: list });
                    }}
                    className={`relative h-9 rounded-lg flex flex-col items-center justify-center text-[12.5px] tabular-nums select-none cursor-pointer transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-mid-green ${opacityClass}`}
                    style={{
                      backgroundColor: highlighted
                        ? 'var(--cal-day-hover)'
                        : undefined,
                    }}
                  >
                    {isFinalDay && (
                      <span
                        aria-label={t('calendarView.finalDay')}
                        className="absolute top-[3px] right-[3px] z-10 w-[5px] h-[5px] rounded-full bg-red-600 pointer-events-none"
                        style={{ boxShadow: '0 0 0 1.5px var(--bg-color)' }}
                      />
                    )}
                    <span
                      className={`relative z-[2] inline-flex items-center justify-center w-[23px] h-[23px] rounded-full leading-none transition-colors ${
                        highlighted
                          ? 'font-extrabold'
                          : hasMajorToday
                            ? 'font-bold'
                            : 'font-semibold'
                      } ${isToday ? 'underline underline-offset-2 decoration-2' : ''}`}
                      style={
                        highlighted
                          ? {
                              backgroundColor: primaryStyle.color,
                              color: primaryStyle.text,
                              border: `1.5px solid ${primaryStyle.color}`,
                            }
                          : hasMajorToday
                            ? { border: '1.5px solid #dc2626' }
                            : undefined
                      }
                    >
                      {day}
                    </span>
                    <span className="absolute bottom-[2px] z-[2] flex items-center justify-center gap-[2px] w-4/5">
                      {list.slice(0, 2).map((r) => (
                        <span
                          key={r.slug}
                          className="h-[3px] flex-1 max-w-[16px] rounded-full"
                          style={{ backgroundColor: getLevelStyle(r).color }}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Monthly Concise Tournament Directory */}
            <div
              className="mt-2.5 pt-2 border-t border-dashed flex flex-col gap-[3px]"
              style={{ borderColor: 'var(--cal-hairline)' }}
            >
              {monthRaces.length === 0 ? (
                <div className="text-[11.5px] text-muted px-1.5 py-0.5 opacity-75">
                  {t('calendarView.emptyMonth')}
                </div>
              ) : (
                monthRaces.map((race) => {
                  const style = getLevelStyle(race);
                  const range = resolveDateRange(race);
                  const isPast = pastSlugSet.has(race.slug);
                  const highlighted = isRaceHighlighted(race);
                  const dimmed = isRaceDimmed(race);
                  const startIso = range?.start ?? toIsoDate(year, monthIndex, 1);
                  const itemOpacityClass = dimmed
                    ? 'opacity-25'
                    : isPast && !highlighted
                      ? 'opacity-60'
                      : 'opacity-100';
                  return (
                    <button
                      key={race.slug}
                      type="button"
                      data-testid={`cal-list-${race.slug}`}
                      onMouseEnter={(e) => {
                        cancelHidePopover();
                        setHoveredSlug(race.slug);
                        setHoverState({
                          iso: startIso,
                          races: [race],
                          showDayHeader: false,
                          anchorRect: e.currentTarget.getBoundingClientRect(),
                        });
                      }}
                      onMouseLeave={scheduleHidePopover}
                      onClick={() => {
                        cancelHidePopover();
                        setHoveredSlug(null);
                        setHoverState(null);
                        setInspector({ iso: startIso, races: [race] });
                      }}
                      className={`flex items-center justify-between gap-1.5 px-1.5 py-[3.5px] rounded-md text-xs text-left cursor-pointer transition-all focus:outline-none focus-visible:ring-1 focus-visible:ring-mid-green ${itemOpacityClass}`}
                      style={{
                        backgroundColor: highlighted
                          ? 'var(--cal-item-hover)'
                          : undefined,
                      }}
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-[7px] h-[7px] rounded-full shrink-0"
                          style={{ backgroundColor: style.color }}
                        />
                        <span
                          className={`truncate ${
                            isPast && !highlighted
                              ? 'line-through text-muted'
                              : 'text-primary'
                          } ${race.isMajor ? 'font-bold' : 'font-normal'}`}
                        >
                          {getRaceTitle(race)}
                        </span>
                      </span>
                      {range && (
                        <span
                          className={`shrink-0 text-[11px] text-muted tabular-nums ${
                            isPast && !highlighted ? 'line-through' : ''
                          }`}
                        >
                          {formatCompactRange(range.start, range.end)}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </article>
          );
        })}
      </div>

      {/* Hover Detail Card (Interactive, viewport-clamped, localized name only) */}
      {hoverState && (
        <div
          ref={popoverRef}
          role="tooltip"
          data-testid="calendar-hover-popover"
          onMouseEnter={cancelHidePopover}
          onMouseLeave={scheduleHidePopover}
          className="fixed z-50 w-[292px] max-w-[calc(100vw-24px)] rounded-xl border px-3.5 py-3 pointer-events-auto select-text backdrop-blur-md"
          style={{
            left: popoverPos.left,
            top: popoverPos.top,
            backgroundColor: 'var(--cal-popover-bg)',
            borderColor: 'var(--cal-popover-border)',
            boxShadow: 'var(--cal-shadow)',
          }}
        >
          {hoverState.showDayHeader && (
            <div
              className="flex items-center justify-between text-xs font-bold text-muted pb-2 mb-2.5 border-b tabular-nums"
              style={{ borderColor: 'var(--cal-hairline)' }}
            >
              <span>{formatFullDateHeader(hoverState.iso, locale)}</span>
              {hoverState.races.length > 1 && (
                <span
                  className="text-[11px] font-semibold px-2 py-0.5 rounded-full text-dark-green dark:text-light-green"
                  style={{ backgroundColor: 'var(--cal-day-hover)' }}
                >
                  {t('calendarView.sameDayEvents', {
                    count: hoverState.races.length,
                  })}
                </span>
              )}
            </div>
          )}

          <div className="flex flex-col gap-3">
            {hoverState.races.map((race) => {
              const style = getLevelStyle(race);
              const range = resolveDateRange(race);
              const stage = getDayStage(race, hoverState.iso);
              const isFinal = stage.stageKey === 'final';
              return (
                <div
                  key={race.slug}
                  className="pl-2.5 border-l-[3px]"
                  style={{ borderLeftColor: style.color }}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <h4 className="text-[14.5px] font-extrabold text-primary leading-snug m-0 font-sans">
                      {getRaceTitle(race)}
                    </h4>
                    {hoverState.showDayHeader && (
                      <span
                        className={`shrink-0 inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border leading-tight whitespace-nowrap ${
                          isFinal
                            ? 'text-red-600 dark:text-red-400 border-red-600/35 bg-red-600/10'
                            : 'text-muted'
                        }`}
                        style={
                          isFinal
                            ? undefined
                            : { borderColor: 'var(--cal-hairline)' }
                        }
                      >
                        {isFinal && (
                          <span className="w-[5px] h-[5px] rounded-full bg-red-600 inline-block" />
                        )}
                        {getStageLabel(stage.stageKey)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 mb-2">
                    <span
                      className="inline-block rounded px-1.5 py-0.5 text-[11px] font-bold leading-tight whitespace-nowrap"
                      style={{ backgroundColor: style.color, color: style.text }}
                    >
                      {getLevelLabel(race)}
                    </span>
                    {race.isMajor && (
                      <span className="inline-block rounded px-1.5 py-0.5 text-[11px] font-bold leading-tight whitespace-nowrap bg-red-600 text-white">
                        {t('badges.major')}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-1 text-xs text-muted">
                    <div className="flex items-center gap-1.5">
                      <PinIcon />
                      <span>{getRaceLocation(race)}</span>
                    </div>
                    {range && (
                      <div className="flex items-center gap-1.5 tabular-nums">
                        <CalendarSmallIcon />
                        <span>
                          {formatReadableRange(range.start, range.end, isChinese)}
                          {stage.totalDays > 0
                            ? ` (${t('calendarView.daysCount', { count: stage.totalDays })})`
                            : ''}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Click-to-Pin Full Daily Schedule Modal */}
      {inspector && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="calendar-inspector-modal"
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[3px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInspector(null);
          }}
        >
          <div
            className="w-[420px] max-w-full max-h-[82vh] overflow-y-auto bg-card text-primary border border-themed rounded-2xl p-4 sm:p-5"
            style={{ boxShadow: 'var(--cal-shadow)' }}
          >
            <div
              className="flex items-center justify-between mb-3.5 pb-2.5 border-b"
              style={{ borderColor: 'var(--cal-hairline)' }}
            >
              <div>
                <div className="text-xs text-muted tabular-nums">
                  {formatFullDateHeader(inspector.iso, locale)}
                </div>
                <div className="text-base font-extrabold text-primary">
                  {t('calendarView.scheduleTitle')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspector(null)}
                aria-label={t('calendarView.close')}
                className="w-7 h-7 rounded-md border border-themed text-muted hover:text-primary hover:border-mid-green inline-flex items-center justify-center text-base cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="flex flex-col gap-4">
              {inspector.races.map((race) => {
                const style = getLevelStyle(race);
                const range = resolveDateRange(race);
                const sessionEntries = Object.entries(race.sessions ?? {}).filter(
                  (entry): entry is [string, string] => typeof entry[1] === 'string',
                );
                return (
                  <div
                    key={race.slug}
                    className="pl-2.5 border-l-[3px]"
                    style={{ borderLeftColor: style.color }}
                  >
                    <h4 className="text-[15.5px] font-extrabold text-primary leading-snug mb-1.5 font-sans">
                      {getRaceTitle(race)}
                    </h4>
                    <div className="flex flex-wrap items-center gap-1.5 mb-2">
                      <span
                        className="inline-block rounded px-1.5 py-0.5 text-[11px] font-bold leading-tight whitespace-nowrap"
                        style={{ backgroundColor: style.color, color: style.text }}
                      >
                        {getLevelLabel(race)}
                      </span>
                      {race.isMajor && (
                        <span className="inline-block rounded px-1.5 py-0.5 text-[11px] font-bold leading-tight whitespace-nowrap bg-red-600 text-white">
                          {t('badges.major')}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-col gap-1 text-xs text-muted mb-2.5">
                      <div className="flex items-center gap-1.5">
                        <PinIcon />
                        <span>{getRaceLocation(race)}</span>
                      </div>
                      {range && (
                        <div className="flex items-center gap-1.5 tabular-nums">
                          <CalendarSmallIcon />
                          <span>
                            {formatReadableRange(range.start, range.end, isChinese)}
                          </span>
                        </div>
                      )}
                    </div>

                    {sessionEntries.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {sessionEntries.map(([key, val]) => {
                          const sIso = val.slice(0, 10);
                          const stKey =
                            race.sessionTypes?.[key] ??
                            (key === 'final' ? 'final' : 'unknown');
                          const isFinal = stKey === 'final';
                          const isSelected = sIso === inspector.iso;
                          return (
                            <div
                              key={key}
                              className={`flex items-center justify-between px-2 py-1.5 rounded-md border text-[11.5px] tabular-nums ${
                                isSelected
                                  ? 'border-mid-green font-bold'
                                  : ''
                              }`}
                              style={{
                                borderColor: isSelected
                                  ? undefined
                                  : 'var(--cal-hairline)',
                                backgroundColor: isSelected
                                  ? 'var(--cal-day-hover)'
                                  : undefined,
                              }}
                            >
                              <span>{formatMonthDay(sIso, isChinese)}</span>
                              <span
                                className={`inline-flex items-center gap-1 ${
                                  isFinal
                                    ? 'text-red-600 dark:text-red-400 font-bold'
                                    : 'text-muted font-medium'
                                }`}
                              >
                                {isFinal && (
                                  <span className="w-[5px] h-[5px] rounded-full bg-red-600 inline-block" />
                                )}
                                {getStageLabel(stKey)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default YearCalendar;
