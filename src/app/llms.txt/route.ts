import { NextResponse } from 'next/server';
import { generateLlmsTxt } from '../../utils/llms-txt';

export const revalidate = 3600;

export async function GET() {
  const content = await generateLlmsTxt();
  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
