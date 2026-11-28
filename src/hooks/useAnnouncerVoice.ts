import { useCallback, useEffect, useRef, useState } from 'react';

export type AnnouncerKind = 'question' | 'wrapup' | 'signoff';
export type AnnouncerVoiceId = 'booth' | 'host' | 'hostess';

export interface AnnouncerRequest {
  kind: AnnouncerKind;
  voiceId: AnnouncerVoiceId;
  showTitle?: string;
  channel?: string;
  question?: string;
  modeLabel?: string;
  questionNumber?: number;
  totalQuestions?: number;
  accuracy?: number;
  pointsEarned?: number;
  streak?: number;
  rank?: string;
  masteredCount?: number;
  totalShows?: number;
}

interface CachedClip {
  audioBase64: string;
  mimeType: string;
}

const CLIENT_CACHE_MAX = 30;

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = window.atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export function useAnnouncerVoice(soundOn: boolean) {
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeKind, setActiveKind] = useState<AnnouncerKind | null>(null);
  const [error, setError] = useState<string | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const htmlAudioRef = useRef<HTMLAudioElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const playbackSessionRef = useRef(0);
  const clipCacheRef = useRef<Map<string, CachedClip>>(new Map());

  const stop = useCallback(() => {
    playbackSessionRef.current += 1;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.onended = null;
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch {
        // Ignore already-stopped node errors
      }
      sourceNodeRef.current = null;
    }

    if (htmlAudioRef.current) {
      try {
        htmlAudioRef.current.pause();
        htmlAudioRef.current.currentTime = 0;
        htmlAudioRef.current.src = '';
      } catch {
        // Ignore HTML audio cleanup errors
      }
      htmlAudioRef.current = null;
    }

    setIsLoading(false);
    setIsPlaying(false);
    setActiveKind(null);
  }, []);

  useEffect(() => {
    if (!soundOn) {
      stop();
    }
  }, [soundOn, stop]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const playClip = useCallback(
    async (clip: CachedClip, kind: AnnouncerKind, sessionId: number) => {
      if (sessionId !== playbackSessionRef.current) return;

      // Play through a subtle 1970s console television speaker filter chain when AudioContext is available
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

        if (AudioCtx) {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioCtx();
          }
          const ctx = audioCtxRef.current;
          if (ctx.state === 'suspended') {
            await ctx.resume();
          }
          if (sessionId !== playbackSessionRef.current) return;

          const arrayBuf = base64ToArrayBuffer(clip.audioBase64);
          const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
          if (sessionId !== playbackSessionRef.current) return;

          const src = ctx.createBufferSource();
          src.buffer = decoded;

          const highpass = ctx.createBiquadFilter();
          highpass.type = 'highpass';
          highpass.frequency.value = 175;

          const midPresence = ctx.createBiquadFilter();
          midPresence.type = 'peaking';
          midPresence.frequency.value = 1550;
          midPresence.Q.value = 1.1;
          midPresence.gain.value = 3.8;

          const lowpass = ctx.createBiquadFilter();
          lowpass.type = 'lowpass';
          lowpass.frequency.value = 5400;

          const masterGain = ctx.createGain();
          masterGain.gain.value = 0.95;

          src.connect(highpass);
          highpass.connect(midPresence);
          midPresence.connect(lowpass);
          lowpass.connect(masterGain);
          masterGain.connect(ctx.destination);

          sourceNodeRef.current = src;
          setIsLoading(false);
          setIsPlaying(true);
          setActiveKind(kind);

          src.onended = () => {
            if (sessionId === playbackSessionRef.current) {
              sourceNodeRef.current = null;
              setIsPlaying(false);
              setActiveKind(null);
            }
          };

          src.start(0);
          return;
        }
      } catch {
        // Fallback cleanly to standard HTMLAudioElement playback
      }

      if (sessionId !== playbackSessionRef.current) return;

      const audio = new Audio(`data:${clip.mimeType};base64,${clip.audioBase64}`);
      htmlAudioRef.current = audio;
      setIsLoading(false);
      setIsPlaying(true);
      setActiveKind(kind);

      audio.onended = () => {
        if (sessionId === playbackSessionRef.current) {
          htmlAudioRef.current = null;
          setIsPlaying(false);
          setActiveKind(null);
        }
      };
      audio.onerror = () => {
        if (sessionId === playbackSessionRef.current) {
          htmlAudioRef.current = null;
          setIsPlaying(false);
          setActiveKind(null);
          setError('Unable to play broadcast audio in this browser.');
        }
      };

      try {
        await audio.play();
      } catch {
        if (sessionId === playbackSessionRef.current) {
          setIsPlaying(false);
          setActiveKind(null);
        }
      }
    },
    []
  );

  const speak = useCallback(
    async (req: AnnouncerRequest) => {
      if (!soundOn) {
        setError('Turn TV Sound ON to hear the 1970s broadcast announcer.');
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setError('Broadcast booth offline — connect to the internet for live announcer voice.');
        return;
      }

      stop();
      const sessionId = playbackSessionRef.current;
      setError(null);
      setActiveKind(req.kind);
      setIsLoading(true);

      const cacheKey = JSON.stringify(req);
      const cached = clipCacheRef.current.get(cacheKey);
      if (cached) {
        await playClip(cached, req.kind, sessionId);
        return;
      }

      const controller = new AbortController();
      abortControllerRef.current = controller;

      try {
        const res = await fetch('/api/announcer', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(req),
          signal: controller.signal,
        });

        const data = (await res.json().catch(() => ({}))) as {
          audioBase64?: string;
          mimeType?: string;
          error?: string;
        };

        if (sessionId !== playbackSessionRef.current) return;

        if (!res.ok || !data.audioBase64) {
          setIsLoading(false);
          setActiveKind(null);
          setError(data.error || 'Broadcast booth is unavailable right now.');
          return;
        }

        const clip: CachedClip = {
          audioBase64: data.audioBase64,
          mimeType: data.mimeType || 'audio/wav',
        };

        if (clipCacheRef.current.size >= CLIENT_CACHE_MAX) {
          const oldest = clipCacheRef.current.keys().next().value;
          if (oldest !== undefined) clipCacheRef.current.delete(oldest);
        }
        clipCacheRef.current.set(cacheKey, clip);

        await playClip(clip, req.kind, sessionId);
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        if (sessionId === playbackSessionRef.current) {
          setIsLoading(false);
          setActiveKind(null);
          setError('Could not connect to the KRD-70 announcer booth.');
        }
      }
    },
    [playClip, soundOn, stop]
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    isLoading,
    isPlaying,
    activeKind,
    error,
    speak,
    stop,
    clearError,
  };
}
