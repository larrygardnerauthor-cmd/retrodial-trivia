import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import {
  createStripeCheckoutSession,
  isStripeRateLimited,
  resolveSafeOrigin,
  restoreStripeAdFreeByEmail,
  verifyStripeCheckoutSession,
} from './src/lib/stripeServer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type AnnouncerKind = 'question' | 'wrapup' | 'signoff';
type AnnouncerVoiceId = 'booth' | 'host' | 'hostess';

interface VoicePreset {
  voiceName: 'Charon' | 'Puck' | 'Kore';
  style: string;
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

interface CachedAudio {
  audioBase64: string;
  mimeType: string;
}

const AUDIO_CACHE_MAX = 60;
const audioCache = new Map<string, CachedAudio>();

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

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || 'unknown';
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

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/announcer', async (req: Request, res: Response) => {
    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : null;

    if (!body) {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const kind = body.kind;
    if (kind !== 'question' && kind !== 'wrapup' && kind !== 'signoff') {
      res.status(400).json({ error: 'Unsupported announcement type.' });
      return;
    }

    const rawVoice = body.voiceId;
    const voiceId: AnnouncerVoiceId =
      rawVoice === 'host' || rawVoice === 'hostess' || rawVoice === 'booth' ? rawVoice : 'booth';
    const voicePreset = VOICE_PRESETS[voiceId];

    const script = buildAnnouncerScript(body, kind);
    if (!script) {
      res.status(400).json({ error: 'Missing required broadcast text.' });
      return;
    }

    const cacheKey = `${voiceId}::${kind}::${script}`;
    const cached = getCachedAudio(cacheKey);
    if (cached) {
      res.json({
        audioBase64: cached.audioBase64,
        mimeType: cached.mimeType,
        script,
        cached: true,
      });
      return;
    }

    if (isRateLimited(getClientIp(req))) {
      res.status(429).json({
        error: 'Announcer booth is taking a quick station break. Please wait a moment and try again.',
      });
      return;
    }

    const ai = getGenAIClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured. Check Settings > Secrets to enable the KRD-70 announcer.',
      });
      return;
    }

    try {
      const interaction = await ai.interactions.create({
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
      });

      const audio = interaction.output_audio;
      const audioBase64 = audio?.data;
      const mimeType = audio?.mime_type || 'audio/wav';

      if (!audioBase64) {
        res.status(502).json({
          error: 'The broadcast booth returned no audio signal. Please try again.',
        });
        return;
      }

      setCachedAudio(cacheKey, { audioBase64, mimeType });
      res.json({ audioBase64, mimeType, script, cached: false });
    } catch (err: unknown) {
      const errObj = err as { status?: number; message?: string };
      const status = typeof errObj?.status === 'number' ? errObj.status : 500;
      const msg = errObj?.message || 'Unable to reach the broadcast announcer service.';
      console.error('[announcer] Gemini API error:', status, msg);

      const isKeyError =
        status === 403 ||
        msg.includes('API_KEY') ||
        msg.includes('API key') ||
        msg.includes('PERMISSION_DENIED');

      if (isKeyError) {
        res.status(status === 400 ? 400 : 403).json({
          error: 'Check your Gemini API key in Settings > Secrets to use the spoken announcer.',
        });
        return;
      }

      if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error: 'Announcer booth is busy right now (rate limit reached). Please try again shortly.',
        });
        return;
      }

      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `Broadcast announcer error (${status}): ${msg}`,
      });
    }
  });

  app.post('/api/stripe/create-checkout-session', async (req: Request, res: Response) => {
    if (isStripeRateLimited(getClientIp(req))) {
      res.status(429).json({
        error: 'Too many checkout attempts. Please wait a moment and try again.',
      });
      return;
    }

    const hostHeader = req.get('host');
    const protoHeader = req.get('x-forwarded-proto') || req.protocol;
    const hostOrigin = hostHeader ? `${protoHeader}://${hostHeader}` : null;
    const origin = resolveSafeOrigin([
      req.get('origin'),
      hostOrigin,
      process.env.APP_URL,
    ]);

    const result = await createStripeCheckoutSession({
      secretKey: process.env.STRIPE_SECRET_KEY,
      priceId: process.env.STRIPE_ADFREE_PRICE_ID,
      origin,
    });
    res.status(result.status).json(result.body);
  });

  app.post('/api/stripe/verify-session', async (req: Request, res: Response) => {
    if (isStripeRateLimited(getClientIp(req))) {
      res.status(429).json({
        verified: false,
        error: 'Too many verification attempts. Please wait a moment.',
      });
      return;
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : null;

    const result = await verifyStripeCheckoutSession({
      secretKey: process.env.STRIPE_SECRET_KEY,
      priceId: process.env.STRIPE_ADFREE_PRICE_ID,
      sessionId: body?.sessionId,
    });
    res.status(result.status).json(result.body);
  });

  app.post('/api/stripe/restore', async (req: Request, res: Response) => {
    if (isStripeRateLimited(getClientIp(req))) {
      res.status(429).json({
        restored: false,
        error: 'Too many lookup attempts. Please wait a moment.',
      });
      return;
    }

    const body =
      req.body && typeof req.body === 'object' && !Array.isArray(req.body)
        ? (req.body as Record<string, unknown>)
        : null;

    const result = await restoreStripeAdFreeByEmail({
      secretKey: process.env.STRIPE_SECRET_KEY,
      priceId: process.env.STRIPE_ADFREE_PRICE_ID,
      email: body?.email,
    });
    res.status(result.status).json(result.body);
  });

  const httpServer = http.createServer(app);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`KRD-70 RetroDial server listening on port ${port}`);
  });
}

void startServer();
