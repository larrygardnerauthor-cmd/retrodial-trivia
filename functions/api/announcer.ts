type AnnouncerKind = 'question' | 'wrapup' | 'signoff';
type AnnouncerVoiceId = 'booth' | 'host' | 'hostess';

interface VoicePreset {
  voiceName: 'Charon' | 'Puck' | 'Kore';
  style: string;
}

interface PagesEnv {
  GEMINI_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: PagesEnv;
}

interface CachedAudio {
  audioBase64: string;
  mimeType: string;
}

interface AudioContentBlock {
  type?: unknown;
  data?: unknown;
  mime_type?: unknown;
}

interface InteractionStep {
  type?: unknown;
  content?: unknown;
}

interface InteractionApiResponse {
  output_audio?: AudioContentBlock;
  steps?: unknown;
  outputs?: unknown;
  error?: {
    message?: unknown;
    status?: unknown;
  };
}

const VOICE_PRESETS: Record<AnnouncerVoiceId, VoicePreset> = {
  booth: {
    voiceName: 'Charon',
    style:
      'Warm, authoritative 1970s American television network booth announcer, crisp mid-Atlantic broadcast projection, nostalgic prime-time cadence',
  },
  host: {
    voiceName: 'Puck',
    style:
      'Lively, charismatic 1970s television game show host, upbeat studio energy, crisp diction, warm prime-time excitement',
  },
  hostess: {
    voiceName: 'Kore',
    style:
      'Poised, warm 1970s network television hostess, expressive mid-century broadcast clarity and friendly prime-time charm',
  },
};

const AUDIO_CACHE_MAX = 60;
const audioCache = new Map<string, CachedAudio>();

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function getCachedAudio(key: string): CachedAudio | undefined {
  const hit = audioCache.get(key);
  if (!hit) return undefined;
  audioCache.delete(key);
  audioCache.set(key, hit);
  return hit;
}

function setCachedAudio(key: string, value: CachedAudio) {
  if (audioCache.has(key)) {
    audioCache.delete(key);
  } else if (audioCache.size >= AUDIO_CACHE_MAX) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey !== undefined) {
      audioCache.delete(oldestKey);
    }
  }
  audioCache.set(key, value);
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 25;
const rateLimitBuckets = new Map<string, number[]>();

function isRateLimited(clientKey: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (rateLimitBuckets.get(clientKey) || []).filter((ts) => ts > cutoff);
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitBuckets.set(clientKey, recent);
    return true;
  }
  recent.push(now);
  rateLimitBuckets.set(clientKey, recent);
  if (rateLimitBuckets.size > 500) {
    for (const [key, timestamps] of rateLimitBuckets.entries()) {
      if (timestamps.every((ts) => ts <= cutoff)) {
        rateLimitBuckets.delete(key);
      }
    }
  }
  return false;
}

function getClientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    'unknown'
  );
}

function sanitizeText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function clampInt(input: unknown, min: number, max: number, fallback: number): number {
  if (typeof input !== 'number' || !Number.isFinite(input)) return fallback;
  return Math.min(max, Math.max(min, Math.round(input)));
}

function buildAnnouncerScript(body: Record<string, unknown>, kind: AnnouncerKind): string | null {
  if (kind === 'question') {
    const question = sanitizeText(body.question, 380);
    if (!question) return null;
    const showTitle = sanitizeText(body.showTitle, 80);
    const channel = sanitizeText(body.channel, 20);
    const questionNumber = clampInt(body.questionNumber, 1, 50, 1);
    const totalQuestions = clampInt(body.totalQuestions, 1, 50, 5);

    const introParts: string[] = [];
    if (channel) introParts.push(channel);
    if (showTitle) introParts.push(showTitle);
    const intro = introParts.length > 0 ? `Now on ${introParts.join(', ')}! ` : '';
    return `${intro}Question ${questionNumber} of ${totalQuestions}: ${question}`;
  }

  if (kind === 'wrapup') {
    const modeLabel = sanitizeText(body.modeLabel, 80) || 'Prime-Time Trivia';
    const accuracy = clampInt(body.accuracy, 0, 50, 0);
    const totalQuestions = clampInt(body.totalQuestions, 1, 50, 5);
    const pointsEarned = clampInt(body.pointsEarned, 0, 10000, 0);
    const streak = clampInt(body.streak, 0, 10000, 0);
    const rank = sanitizeText(body.rank, 60) || 'Couch Potato';
    const masteredCount = clampInt(body.masteredCount, 0, 100, 0);
    const totalShows = clampInt(body.totalShows, 1, 100, 25);

    const dayLabel = streak === 1 ? 'day' : 'days';
    return (
      `And that wraps up ${modeLabel} on KRD-70! ` +
      `You answered ${accuracy} out of ${totalQuestions} correctly for ${pointsEarned} points. ` +
      `Your viewer rank is ${rank}, with a ${streak}-${dayLabel} streak and ${masteredCount} of ${totalShows} classic shows mastered. ` +
      `Keep your dial right here on RetroDial!`
    );
  }

  return (
    'This is KRD-70, the RetroDial Broadcast Network, concluding tonight’s prime-time trivia broadcast. ' +
    'Stand by as we warm up the picture tube for your official scorecard—and good night, America!'
  );
}

function extractAudioFromInteraction(payload: InteractionApiResponse): CachedAudio | null {
  if (payload.output_audio && typeof payload.output_audio.data === 'string' && payload.output_audio.data) {
    return {
      audioBase64: payload.output_audio.data,
      mimeType:
        typeof payload.output_audio.mime_type === 'string' && payload.output_audio.mime_type
          ? payload.output_audio.mime_type
          : 'audio/wav',
    };
  }

  if (Array.isArray(payload.steps)) {
    for (let i = payload.steps.length - 1; i >= 0; i--) {
      const step = payload.steps[i] as InteractionStep;
      if (!step || typeof step !== 'object') continue;
      if (step.type === 'user_input') break;
      if (step.type === 'model_output' && Array.isArray(step.content)) {
        for (let j = step.content.length - 1; j >= 0; j--) {
          const item = step.content[j] as AudioContentBlock;
          if (item && item.type === 'audio' && typeof item.data === 'string' && item.data) {
            return {
              audioBase64: item.data,
              mimeType:
                typeof item.mime_type === 'string' && item.mime_type ? item.mime_type : 'audio/wav',
            };
          }
        }
      }
    }
  }

  if (Array.isArray(payload.outputs)) {
    for (let j = payload.outputs.length - 1; j >= 0; j--) {
      const item = payload.outputs[j] as AudioContentBlock;
      if (item && item.type === 'audio' && typeof item.data === 'string' && item.data) {
        return {
          audioBase64: item.data,
          mimeType:
            typeof item.mime_type === 'string' && item.mime_type ? item.mime_type : 'audio/wav',
        };
      }
    }
  }

  return null;
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  let rawBody: unknown;
  try {
    const contentLength = context.request.headers.get('content-length');
    if (contentLength && Number(contentLength) > 32768) {
      return jsonResponse({ error: 'Request payload is too large.' }, 413);
    }
    rawBody = await context.request.json();
  } catch {
    return jsonResponse({ error: 'Invalid request payload.' }, 400);
  }

  const body =
    rawBody && typeof rawBody === 'object' && !Array.isArray(rawBody)
      ? (rawBody as Record<string, unknown>)
      : null;

  if (!body) {
    return jsonResponse({ error: 'Invalid request payload.' }, 400);
  }

  const kind = body.kind;
  if (kind !== 'question' && kind !== 'wrapup' && kind !== 'signoff') {
    return jsonResponse({ error: 'Unsupported announcement type.' }, 400);
  }

  const rawVoice = body.voiceId;
  const voiceId: AnnouncerVoiceId =
    rawVoice === 'host' || rawVoice === 'hostess' || rawVoice === 'booth' ? rawVoice : 'booth';
  const voicePreset = VOICE_PRESETS[voiceId];

  const script = buildAnnouncerScript(body, kind);
  if (!script) {
    return jsonResponse({ error: 'Missing required broadcast text.' }, 400);
  }

  const cacheKey = `${voiceId}::${kind}::${script}`;
  const cached = getCachedAudio(cacheKey);
  if (cached) {
    return jsonResponse({
      audioBase64: cached.audioBase64,
      mimeType: cached.mimeType,
      script,
      cached: true,
    });
  }

  if (isRateLimited(getClientIp(context.request))) {
    return jsonResponse(
      {
        error: 'Announcer booth is taking a quick station break. Please wait a moment and try again.',
      },
      429
    );
  }

  const apiKey = context.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return jsonResponse(
      {
        error:
          'Gemini API key is not configured in Cloudflare Pages environment variables (GEMINI_API_KEY).',
      },
      503
    );
  }

  try {
    const upstreamResponse = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/interactions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
          'User-Agent': 'aistudio-build',
        },
        body: JSON.stringify({
          model: 'gemini-3.8-flash-lite-tts',
          store: false,
          input: [
            {
              type: 'text',
              text: script,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: voicePreset.style,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: 'en-US',
                voice: voicePreset.voiceName,
              },
            ],
          },
        }),
      }
    );

    const upstreamJson = (await upstreamResponse.json().catch(() => null)) as InteractionApiResponse | null;

    if (!upstreamResponse.ok) {
      const status = upstreamResponse.status;
      const msg =
        (upstreamJson &&
          upstreamJson.error &&
          typeof upstreamJson.error.message === 'string' &&
          upstreamJson.error.message) ||
        `Upstream status ${status}`;
      console.error('[announcer-cf] Gemini API error:', status, msg);

      const isKeyError =
        status === 403 ||
        msg.includes('API_KEY') ||
        msg.includes('API key') ||
        msg.includes('PERMISSION_DENIED');

      if (isKeyError) {
        return jsonResponse(
          {
            error:
              'Check your GEMINI_API_KEY secret in Cloudflare Pages Settings > Environment variables to use the spoken announcer.',
          },
          status === 400 ? 400 : 403
        );
      }

      if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
        return jsonResponse(
          {
            error: 'Announcer booth is busy right now (rate limit reached). Please try again shortly.',
          },
          429
        );
      }

      return jsonResponse(
        {
          error: `Broadcast announcer error (${status}): ${msg}`,
        },
        status >= 400 && status < 600 ? status : 500
      );
    }

    const audio = upstreamJson ? extractAudioFromInteraction(upstreamJson) : null;
    if (!audio) {
      return jsonResponse(
        {
          error: 'The broadcast booth returned no audio signal. Please try again.',
        },
        502
      );
    }

    setCachedAudio(cacheKey, audio);
    return jsonResponse({
      audioBase64: audio.audioBase64,
      mimeType: audio.mimeType,
      script,
      cached: false,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unable to reach the broadcast announcer service.';
    console.error('[announcer-cf] Unexpected error:', msg);
    return jsonResponse({ error: `Broadcast announcer error: ${msg}` }, 502);
  }
}
