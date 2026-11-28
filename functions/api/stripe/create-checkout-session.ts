import {
  createStripeCheckoutSession,
  isStripeRateLimited,
  resolveSafeOrigin,
} from '../../../src/lib/stripeServer';

interface PagesEnv {
  STRIPE_SECRET_KEY?: string;
  STRIPE_ADFREE_PRICE_ID?: string;
  APP_URL?: string;
}

interface PagesContext {
  request: Request;
  env: PagesEnv;
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  const clientIp =
    context.request.headers.get('cf-connecting-ip') ||
    context.request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    'unknown';

  if (isStripeRateLimited(clientIp)) {
    return jsonResponse(
      {error: 'Too many checkout attempts. Please wait a moment and try again.'},
      429
    );
  }

  const reqUrl = new URL(context.request.url);
  const origin = resolveSafeOrigin([
    context.request.headers.get('origin'),
    reqUrl.origin,
    context.env.APP_URL,
  ]);

  const result = await createStripeCheckoutSession({
    secretKey: context.env.STRIPE_SECRET_KEY,
    priceId: context.env.STRIPE_ADFREE_PRICE_ID,
    origin,
  });

  return jsonResponse(result.body, result.status);
}
