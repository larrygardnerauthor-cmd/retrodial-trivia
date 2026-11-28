export const DEFAULT_ADFREE_PRICE_ID = 'price_1Ugd9SAztkmJc27VdqLbpiXF';

interface StripeApiErrorBody {
  error?: {
    message?: string;
    type?: string;
    code?: string;
  };
}

interface StripeLineItem {
  price?: {
    id?: string;
  } | null;
}

interface StripeCheckoutSession {
  id: string;
  url?: string | null;
  status?: string | null;
  payment_status?: string | null;
  customer_details?: {
    email?: string | null;
  } | null;
  line_items?: {
    data?: StripeLineItem[];
  };
}

interface StripeListResponse<T> {
  data?: T[];
}

export interface StripeEndpointResult {
  status: number;
  body: Record<string, unknown>;
}

const STRIPE_RATE_WINDOW_MS = 60_000;
const STRIPE_RATE_MAX = 20;
const stripeRateBuckets = new Map<string, number[]>();

export function isStripeRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const cutoff = now - STRIPE_RATE_WINDOW_MS;
  const recent = (stripeRateBuckets.get(clientKey) || []).filter((ts) => ts > cutoff);
  if (recent.length >= STRIPE_RATE_MAX) {
    stripeRateBuckets.set(clientKey, recent);
    return true;
  }
  recent.push(now);
  stripeRateBuckets.set(clientKey, recent);
  if (stripeRateBuckets.size > 500) {
    for (const [key, timestamps] of stripeRateBuckets.entries()) {
      if (timestamps.every((ts) => ts <= cutoff)) {
        stripeRateBuckets.delete(key);
      }
    }
  }
  return false;
}

export function resolveSafeOrigin(candidates: Array<string | undefined | null>): string {
  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') continue;
      const host = parsed.hostname.toLowerCase();
      const isAllowed =
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host === 'retrodialinteractive.com' ||
        host === 'www.retrodialinteractive.com' ||
        host.endsWith('.pages.dev') ||
        host.endsWith('.run.app');
      if (isAllowed) {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed candidate URL
    }
  }
  return 'https://retrodialinteractive.com';
}

function getConfiguredPriceId(envPriceId?: string): string {
  const trimmed = envPriceId?.trim();
  if (trimmed && /^price_[A-Za-z0-9_]+$/.test(trimmed)) {
    return trimmed;
  }
  return DEFAULT_ADFREE_PRICE_ID;
}

function getUsableSecretKey(secretKey?: string): string | null {
  const trimmed = secretKey?.trim();
  if (!trimmed || trimmed === 'MY_STRIPE_SECRET_KEY' || !trimmed.startsWith('sk_')) {
    return null;
  }
  return trimmed;
}

export async function createStripeCheckoutSession(params: {
  secretKey?: string;
  priceId?: string;
  origin: string;
}): Promise<StripeEndpointResult> {
  const key = getUsableSecretKey(params.secretKey);
  if (!key) {
    return {
      status: 503,
      body: {
        error:
          'Stripe checkout is not configured yet. Add your STRIPE_SECRET_KEY in environment secrets.',
      },
    };
  }

  const priceId = getConfiguredPriceId(params.priceId);
  const form = new URLSearchParams();
  form.set('mode', 'payment');
  form.set('line_items[0][price]', priceId);
  form.set('line_items[0][quantity]', '1');
  form.set('allow_promotion_codes', 'true');
  form.set('customer_creation', 'if_required');
  form.set('metadata[product]', 'retrodial_adfree_lifetime');
  form.set('success_url', `${params.origin}/?stripe_status=success&session_id={CHECKOUT_SESSION_ID}`);
  form.set('cancel_url', `${params.origin}/?stripe_status=cancelled`);

  try {
    const response = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });

    const data = (await response.json().catch(() => null)) as
      | (StripeCheckoutSession & StripeApiErrorBody)
      | null;

    if (!response.ok || !data?.url) {
      const msg = data?.error?.message || `Stripe returned status ${response.status}.`;
      console.error('[stripe] create-checkout-session error:', response.status, msg);
      return {
        status: response.status >= 400 && response.status < 600 ? response.status : 502,
        body: {error: `Unable to start Stripe checkout: ${msg}`},
      };
    }

    return {
      status: 200,
      body: {url: data.url, sessionId: data.id},
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to reach Stripe.';
    console.error('[stripe] create-checkout-session fetch error:', msg);
    return {
      status: 502,
      body: {error: 'Unable to reach Stripe checkout right now. Please try again.'},
    };
  }
}

export async function verifyStripeCheckoutSession(params: {
  secretKey?: string;
  priceId?: string;
  sessionId: unknown;
}): Promise<StripeEndpointResult> {
  const key = getUsableSecretKey(params.secretKey);
  if (!key) {
    return {
      status: 503,
      body: {
        verified: false,
        error: 'Stripe verification is not configured yet.',
      },
    };
  }

  const rawId = typeof params.sessionId === 'string' ? params.sessionId.trim() : '';
  if (!/^cs_(test|live)_[A-Za-z0-9_]+$/.test(rawId)) {
    return {
      status: 400,
      body: {verified: false, error: 'Invalid Stripe checkout session ID.'},
    };
  }

  const expectedPriceId = getConfiguredPriceId(params.priceId);

  try {
    const response = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(rawId)}?expand[]=line_items`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${key}`,
        },
      }
    );

    const session = (await response.json().catch(() => null)) as
      | (StripeCheckoutSession & StripeApiErrorBody)
      | null;

    if (!response.ok || !session) {
      const msg = session?.error?.message || `Stripe returned status ${response.status}.`;
      console.error('[stripe] verify-session error:', response.status, msg);
      return {
        status: response.status >= 400 && response.status < 600 ? response.status : 502,
        body: {verified: false, error: `Could not verify checkout session: ${msg}`},
      };
    }

    const isPaid =
      session.status === 'complete' &&
      (session.payment_status === 'paid' || session.payment_status === 'no_payment_required');
    const hasAdFreeItem = Boolean(
      session.line_items?.data?.some((item) => item.price?.id === expectedPriceId)
    );

    if (!isPaid || !hasAdFreeItem) {
      return {
        status: 402,
        body: {
          verified: false,
          error: 'Payment has not been completed for RetroDial Ad-Free Lifetime.',
        },
      };
    }

    return {
      status: 200,
      body: {
        verified: true,
        customerEmail: session.customer_details?.email || null,
      },
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to reach Stripe.';
    console.error('[stripe] verify-session fetch error:', msg);
    return {
      status: 502,
      body: {verified: false, error: 'Unable to verify payment with Stripe right now.'},
    };
  }
}

export async function restoreStripeAdFreeByEmail(params: {
  secretKey?: string;
  priceId?: string;
  email: unknown;
}): Promise<StripeEndpointResult> {
  const key = getUsableSecretKey(params.secretKey);
  if (!key) {
    return {
      status: 503,
      body: {
        restored: false,
        error: 'Stripe purchase lookup is not configured yet.',
      },
    };
  }

  const normalizedEmail = typeof params.email === 'string' ? params.email.trim().toLowerCase() : '';
  if (
    !normalizedEmail ||
    normalizedEmail.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)
  ) {
    return {
      status: 400,
      body: {restored: false, error: 'Please enter a valid email address.'},
    };
  }

  const expectedPriceId = getConfiguredPriceId(params.priceId);

  try {
    const listUrl = new URL('https://api.stripe.com/v1/checkout/sessions');
    listUrl.searchParams.set('customer_details[email]', normalizedEmail);
    listUrl.searchParams.set('limit', '10');

    const listResponse = await fetch(listUrl.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${key}`,
      },
    });

    const listData = (await listResponse.json().catch(() => null)) as
      | (StripeListResponse<StripeCheckoutSession> & StripeApiErrorBody)
      | null;

    if (!listResponse.ok || !listData) {
      const msg = listData?.error?.message || `Stripe returned status ${listResponse.status}.`;
      console.error('[stripe] restore list error:', listResponse.status, msg);
      return {
        status: listResponse.status >= 400 && listResponse.status < 600 ? listResponse.status : 502,
        body: {restored: false, error: 'Unable to look up purchases right now.'},
      };
    }

    const paidSessions = (listData.data || [])
      .filter(
        (s) =>
          s.status === 'complete' &&
          (s.payment_status === 'paid' || s.payment_status === 'no_payment_required')
      )
      .slice(0, 5);

    for (const session of paidSessions) {
      const lineItemsResponse = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(session.id)}/line_items?limit=10`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${key}`,
          },
        }
      );

      if (!lineItemsResponse.ok) continue;
      const lineItemsData = (await lineItemsResponse.json().catch(() => null)) as
        | StripeListResponse<StripeLineItem>
        | null;

      const matched = Boolean(
        lineItemsData?.data?.some((item) => item.price?.id === expectedPriceId)
      );
      if (matched) {
        return {
          status: 200,
          body: {restored: true},
        };
      }
    }

    return {
      status: 200,
      body: {
        restored: false,
        message: 'No completed RetroDial Ad-Free Lifetime purchase was found for that email.',
      },
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to reach Stripe.';
    console.error('[stripe] restore fetch error:', msg);
    return {
      status: 502,
      body: {restored: false, error: 'Unable to look up purchases with Stripe right now.'},
    };
  }
}
