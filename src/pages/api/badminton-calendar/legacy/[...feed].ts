import type { IncomingMessage, ServerResponse } from 'node:http';
import { parseLegacyFeed, legacyCalendar } from '../../../../utils/legacy-calendar';

// Pages API keeps Content-Length on HEAD and byte-range responses.
export default async function handler(
  req: IncomingMessage & { query: { feed?: string | string[] } },
  res: ServerResponse,
) {
  const feed = Array.isArray(req.query.feed) && parseLegacyFeed(req.query.feed);
  if (!feed) { res.writeHead(404).end(); return; }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  // Next embeds this instant at build time, so cold starts share validators and DTSTAMP.
  const published = new Date(process.env.CALENDAR_BUILD_TIME);
  const lastModified = published.toUTCString();
  const etag = `"${published.getTime()}-${feed.language}-${feed.filename}"`;
  res.setHeader('ETag', etag);
  res.setHeader('Last-Modified', lastModified);
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('Accept-Ranges', 'bytes');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `inline; filename="${feed.filename}"`);

  const tags = req.headers['if-none-match'];
  const unchanged = tags !== undefined
    ? tags.split(',').some(tag => tag.trim() === '*' || tag.trim().replace(/^W\//, '') === etag)
    : Date.parse(req.headers['if-modified-since']) >= Date.parse(lastModified);
  if (unchanged) { res.writeHead(304).end(); return; }

  const bytes = Buffer.from(await legacyCalendar(feed, published.getTime()));
  const size = bytes.length;
  const ifRange = req.headers['if-range'];
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
  if (range && (range[1] || range[2]) && (!ifRange || ifRange === etag || ifRange === lastModified)) {
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
      return;
    }
    res.writeHead(206, { 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
    res.end(req.method === 'HEAD' ? undefined : bytes.subarray(start, end + 1));
    return;
  }
  res.writeHead(200, { 'Content-Length': size });
  res.end(req.method === 'HEAD' ? undefined : bytes);
}
