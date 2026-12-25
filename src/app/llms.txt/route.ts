import { NextResponse } from 'next/server';
import { generateLlmsTxt } from '../../utils/llms-txt';

export const dynamic = 'force-static';

export async function GET() {
  const content = await generateLlmsTxt();
  return new NextResponse(content, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
    },
  });
}
