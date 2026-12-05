export default {
  async fetch(request) {
    const { pathname, search } = new URL(request.url);
    if (!/^\/(?:zh\/)?badminton-calendar_[\w-]+\.ics$/.test(pathname)) {
      return new Response(null, { status: 404 });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }

    // Some calendar clients retained this host after the old permanent redirect.
    const headers = new Headers();
    for (const key of ['If-None-Match', 'If-Modified-Since', 'Range', 'If-Range']) {
      if (request.headers.has(key)) headers.set(key, request.headers.get(key));
    }
    return fetch('https://badmintoncalendar.vercel.app/download' + pathname + search, {
      method: request.method,
      headers,
      redirect: 'manual',
    });
  },
};
