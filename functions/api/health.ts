interface PagesEnv {
  GEMINI_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: PagesEnv;
}

export function onRequestGet(_context: PagesContext): Response {
  return new Response(JSON.stringify({ ok: true, runtime: 'cloudflare-pages' }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}
