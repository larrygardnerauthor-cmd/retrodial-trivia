import {isStripeRateLimited, verifyStripeCheckoutSession} from '../../../src/lib/stripeServer';

interface PagesEnv {
  STRIPE_SECRET_KEY?: string;
  STRIPE_ADFREE_PRICE_ID?: string;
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
      {verified: false, error: 'Too many verification attempts. Please wait a moment.'},
      429
    );
  }

  let body: Record<string, unknown> | null = null;
  try {
    const parsed = await context.request.json();
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    body = null;
  }

  const result = await verifyStripeCheckoutSession({
    secretKey: context.env.STRIPE_SECRET_KEY,
    priceId: context.env.STRIPE_ADFREE_PRICE_ID,
    sessionId: body?.sessionId,
  });

  return jsonResponse(result.body, result.status);
}
