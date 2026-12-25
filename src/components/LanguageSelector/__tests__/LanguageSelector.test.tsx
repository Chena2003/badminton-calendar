import { fireEvent, render, screen } from '@testing-library/react';
import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockPush = vi.fn();
const mockReplace = vi.fn();
const mockPrefetch = vi.fn();
let mockPathname = '/zh';
let mockLocale = 'zh';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
    prefetch: mockPrefetch,
  }),
  usePathname: () => mockPathname,
  redirect: vi.fn(),
  permanentRedirect: vi.fn(),
}));

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => mockLocale,
}));

vi.mock('use-intl', () => ({
  useLocale: () => mockLocale,
}));

import LanguageSelector from '../LanguageSelector';
import middleware from '../../../middleware';

describe('LanguageSelector and locale switching', () => {
  beforeEach(() => {
    mockPush.mockReset();
    mockReplace.mockReset();
    mockPrefetch.mockReset();
    mockPathname = '/zh';
    mockLocale = 'zh';
    document.cookie = 'NEXT_LOCALE=; max-age=0; path=/';
  });

  it('syncs NEXT_LOCALE cookie and switches from Chinese homepage to English without redirecting back', () => {
    render(<LanguageSelector />);

    const select = screen.getByLabelText('Language');
    expect(select).toHaveValue('zh');

    fireEvent.change(select, { target: { value: 'en' } });

    expect(document.cookie).toContain('NEXT_LOCALE=en');
    expect(mockPush).toHaveBeenCalledWith('/en');

    // Simulate soft navigation (Sec-Fetch-Dest: empty) from a zh-CN browser
    const firstHop = middleware(
      new NextRequest('https://badminton-calendar.com/en', {
        headers: {
          'accept-language': 'zh-CN,zh;q=0.9',
          'sec-fetch-dest': 'empty',
          cookie: 'NEXT_LOCALE=en',
        },
      }),
    );
    expect(firstHop.status).toBe(307);
    expect(firstHop.headers.get('location')).toBe('https://badminton-calendar.com/');

    const secondHop = middleware(
      new NextRequest('https://badminton-calendar.com/', {
        headers: {
          'accept-language': 'zh-CN,zh;q=0.9',
          'sec-fetch-dest': 'empty',
          cookie: 'NEXT_LOCALE=en',
        },
      }),
    );
    expect(secondHop.status).toBe(200);
    expect(secondHop.headers.get('x-middleware-rewrite')).toBe(
      'https://badminton-calendar.com/en',
    );
  });

  it('switches subpages from Chinese to English while keeping the route path', () => {
    mockPathname = '/zh/year/2027';
    mockLocale = 'zh';

    render(<LanguageSelector />);
    fireEvent.change(screen.getByLabelText('Language'), {
      target: { value: 'en' },
    });

    expect(document.cookie).toContain('NEXT_LOCALE=en');
    expect(mockPush).toHaveBeenCalledWith('/en/year/2027');

    const secondHop = middleware(
      new NextRequest('https://badminton-calendar.com/year/2027', {
        headers: {
          'accept-language': 'zh-CN,zh;q=0.9',
          'sec-fetch-dest': 'empty',
          cookie: 'NEXT_LOCALE=en',
        },
      }),
    );
    expect(secondHop.status).toBe(200);
    expect(secondHop.headers.get('x-middleware-rewrite')).toBe(
      'https://badminton-calendar.com/en/year/2027',
    );
  });

  it('syncs NEXT_LOCALE cookie when switching from English to zh-HK', () => {
    mockPathname = '/generate';
    mockLocale = 'en';

    render(<LanguageSelector />);
    fireEvent.change(screen.getByLabelText('Language'), {
      target: { value: 'zh-HK' },
    });

    expect(document.cookie).toContain('NEXT_LOCALE=zh-HK');
    expect(mockPush).toHaveBeenCalledWith('/zh-HK/generate');
  });

  it('still redirects first-time Chinese browser visits from / to the matching locale when no cookie is set', () => {
    const zhResponse = middleware(
      new NextRequest('https://badminton-calendar.com/', {
        headers: { 'accept-language': 'zh-CN,zh;q=0.9' },
      }),
    );
    expect(zhResponse.status).toBe(302);
    expect(zhResponse.headers.get('location')).toBe('https://badminton-calendar.com/zh');

    const twResponse = middleware(
      new NextRequest('https://badminton-calendar.com/', {
        headers: { 'accept-language': 'zh-TW,zh;q=0.9' },
      }),
    );
    expect(twResponse.status).toBe(302);
    expect(twResponse.headers.get('location')).toBe('https://badminton-calendar.com/zh-HK');
  });
});
