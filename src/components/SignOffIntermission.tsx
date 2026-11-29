import {Mic, SkipForward, Square, Volume2} from 'lucide-react';
import type {MutableRefObject} from 'react';
import {useCallback, useEffect, useRef, useState} from 'react';

type SignOffPhase = 'anthem' | 'testpattern' | 'snow';

interface SignOffIntermissionProps {
  open: boolean;
  soundEnabled: boolean;
  sharedAudioCtxRef?: MutableRefObject<AudioContext | null>;
  onTurnBackOn: () => void;
  onSpeakSignOff?: () => void;
  onStopAnnouncer?: () => void;
  announcerBusy?: boolean;
  announcerPlaying?: boolean;
  announcerError?: string | null;
}

interface AnthemNote {
  freq: number;
  dur: number;
}

// Iconic opening & closing cadence of "The Star-Spangled Banner" in C major (~10.7s)
const ANTHEM_NOTES: AnthemNote[] = [
  {freq: 392.0, dur: 0.3}, // O
  {freq: 329.63, dur: 0.2}, // say
  {freq: 261.63, dur: 0.42}, // can
  {freq: 329.63, dur: 0.42}, // you
  {freq: 392.0, dur: 0.42}, // see,
  {freq: 523.25, dur: 0.84}, // by
  {freq: 659.25, dur: 0.3}, // the
  {freq: 587.33, dur: 0.2}, // dawn's
  {freq: 523.25, dur: 0.42}, // ear-
  {freq: 329.63, dur: 0.42}, // ly
  {freq: 369.99, dur: 0.42}, // light,
  {freq: 392.0, dur: 0.84}, // what
  {freq: 392.0, dur: 0.22}, // so
  {freq: 392.0, dur: 0.22}, // proud-
  {freq: 659.25, dur: 0.62}, // ly
  {freq: 587.33, dur: 0.22}, // we
  {freq: 523.25, dur: 0.42}, // hailed
  {freq: 493.88, dur: 0.82}, // at
  {freq: 440.0, dur: 0.22}, // the
  {freq: 493.88, dur: 0.22}, // twi-
  {freq: 523.25, dur: 0.42}, // light's
  {freq: 523.25, dur: 0.42}, // last
  {freq: 392.0, dur: 0.42}, // gleam-
  {freq: 329.63, dur: 0.42}, // ing
  {freq: 261.63, dur: 0.78}, // ...
];

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

function createFlatFlagCanvas(width: number, height: number): HTMLCanvasElement {
  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext('2d');
  if (!ctx) return offscreen;

  const stripeH = height / 13;
  for (let i = 0; i < 13; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#b22234' : '#f8f5ec';
    ctx.fillRect(0, i * stripeH, width, stripeH + 0.6);
  }

  const cantonW = width * 0.4;
  const cantonH = stripeH * 7;
  ctx.fillStyle = '#1d356b';
  ctx.fillRect(0, 0, cantonW, cantonH);

  ctx.fillStyle = '#fffdf7';
  const rowCount = 9;
  const rowStep = cantonH / (rowCount + 1);
  const colStep6 = cantonW / 7;
  const starOuter = Math.max(2.2, Math.min(stripeH * 0.34, 4.2));
  const starInner = starOuter * 0.42;

  for (let row = 0; row < rowCount; row++) {
    const isSix = row % 2 === 0;
    const cols = isSix ? 6 : 5;
    const y = rowStep * (row + 1);
    for (let col = 0; col < cols; col++) {
      const x = isSix ? colStep6 * (col + 1) : colStep6 * (col + 1.5);
      drawFivePointStar(ctx, x, y, starOuter, starInner);
    }
  }

  return offscreen;
}

export function SignOffIntermission({
  open,
  soundEnabled,
  sharedAudioCtxRef,
  onTurnBackOn,
  onSpeakSignOff,
  onStopAnnouncer,
  announcerBusy = false,
  announcerPlaying = false,
  announcerError = null,
}: SignOffIntermissionProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const localAudioCtxRef = useRef<AudioContext | null>(null);
  const activeNodesRef = useRef<AudioNode[]>([]);
  const flagSpriteRef = useRef<HTMLCanvasElement | null>(null);

  const [phase, setPhase] = useState<SignOffPhase>('anthem');
  const [audioNeedsTap, setAudioNeedsTap] = useState(false);
  const [audioUnlockTick, setAudioUnlockTick] = useState(0);

  const getAudioCtx = useCallback((): AudioContext | null => {
    if (!soundEnabled) return null;
    try {
      const existing = sharedAudioCtxRef?.current || localAudioCtxRef.current;
      if (existing) {
        if (sharedAudioCtxRef && !sharedAudioCtxRef.current) {
          sharedAudioCtxRef.current = existing;
        }
        return existing;
      }
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return null;
      const created = new AudioCtx();
      localAudioCtxRef.current = created;
      if (sharedAudioCtxRef) {
        sharedAudioCtxRef.current = created;
      }
      return created;
    } catch {
      return null;
    }
  }, [sharedAudioCtxRef, soundEnabled]);

  const stopAllAudio = useCallback(() => {
    activeNodesRef.current.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as AudioScheduledSourceNode).stop === 'function') {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore audio cleanup errors when node already stopped
      }
    });
    activeNodesRef.current = [];
  }, []);

  // Reset phase when dialog opens and auto-advance Anthem -> Test Pattern -> Snow
  useEffect(() => {
    if (!open) {
      setAudioNeedsTap(false);
      return;
    }
    setPhase('anthem');
  }, [open]);

  useEffect(() => {
    if (!open) return;

    if (phase === 'anthem') {
      const timer = window.setTimeout(() => {
        setPhase('testpattern');
      }, 11500);
      return () => window.clearTimeout(timer);
    }

    if (phase === 'testpattern') {
      const timer = window.setTimeout(() => {
        setPhase('snow');
      }, 2800);
      return () => window.clearTimeout(timer);
    }
  }, [open, phase]);

  // Visual CRT Renderer for Flag Anthem, SMPTE Test Pattern, and Snow
  useEffect(() => {
    if (!open) return;

    let animFrameId: number | null = null;
    let cancelled = false;

    if (phase === 'anthem') {
      if (!flagSpriteRef.current) {
        flagSpriteRef.current = createFlatFlagCanvas(260, 146);
      }
      const flagSprite = flagSpriteRef.current;
      const startTime = performance.now();

      const drawFlagFrame = (now: number) => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const w = canvas.width;
        const h = canvas.height;
        const t = (now - startTime) / 1000;

        // 1970s broadcast twilight sky gradient
        const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
        skyGrad.addColorStop(0, '#071430');
        skyGrad.addColorStop(0.62, '#1a3f75');
        skyGrad.addColorStop(1, '#365884');
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, h);

        // Warm horizon glow
        const horizonGlow = ctx.createRadialGradient(w * 0.52, h * 0.85, 10, w * 0.52, h * 0.85, w * 0.6);
        horizonGlow.addColorStop(0, 'rgba(255, 200, 120, 0.28)');
        horizonGlow.addColorStop(1, 'rgba(255, 200, 120, 0)');
        ctx.fillStyle = horizonGlow;
        ctx.fillRect(0, 0, w, h);

        // Flagpole + brass finial
        const poleX = 96;
        const poleTop = 44;
        const poleBottom = h - 52;
        const poleGrad = ctx.createLinearGradient(poleX - 4, 0, poleX + 4, 0);
        poleGrad.addColorStop(0, '#6e5a3a');
        poleGrad.addColorStop(0.45, '#f2dfa8');
        poleGrad.addColorStop(1, '#544225');
        ctx.fillStyle = poleGrad;
        ctx.fillRect(poleX - 3, poleTop, 6, poleBottom - poleTop);

        ctx.beginPath();
        ctx.arc(poleX, poleTop - 4, 7, 0, Math.PI * 2);
        ctx.fillStyle = '#f2c14e';
        ctx.fill();
        ctx.strokeStyle = '#6c4d12';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Draw waving flag strip-by-strip
        const flagX = poleX + 3;
        const flagY = poleTop + 12;
        const flagW = flagSprite.width;
        const flagH = flagSprite.height;
        const sliceW = 2;

        for (let sx = 0; sx < flagW; sx += sliceW) {
          const u = sx / flagW;
          const waveY =
            Math.sin(t * 3.3 - u * 5.4) * (2.5 + u * 8.5) +
            Math.sin(t * 2.1 - u * 9.0) * (1.4 * u);
          const shade = Math.cos(t * 3.3 - u * 5.4);

          ctx.drawImage(
            flagSprite,
            sx,
            0,
            sliceW,
            flagH,
            flagX + sx,
            flagY + waveY,
            sliceW + 0.5,
            flagH
          );

          if (shade > 0) {
            ctx.fillStyle = `rgba(255, 250, 235, ${(shade * 0.14 * u).toFixed(3)})`;
            ctx.fillRect(flagX + sx, flagY + waveY, sliceW + 0.5, flagH);
          } else {
            ctx.fillStyle = `rgba(8, 12, 28, ${(-shade * 0.22 * u).toFixed(3)})`;
            ctx.fillRect(flagX + sx, flagY + waveY, sliceW + 0.5, flagH);
          }
        }

        // 1970s broadcast sign-off lower chyron
        ctx.fillStyle = 'rgba(10, 12, 22, 0.78)';
        ctx.fillRect(0, h - 54, w, 54);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(0, h - 54, w, 2);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff8e7';
        ctx.font = "bold 16px 'Courier New', monospace";
        ctx.fillText('KRD-70 RETRODIAL • SIGNING OFF', w / 2, h - 30);
        ctx.fillStyle = '#ffd166';
        ctx.font = "bold 13px 'Courier New', monospace";
        ctx.fillText('THE STAR-SPANGLED BANNER', w / 2, h - 11);

        animFrameId = requestAnimationFrame(drawFlagFrame);
      };

      animFrameId = requestAnimationFrame(drawFlagFrame);
    } else if (phase === 'testpattern') {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (canvas && ctx) {
        const w = canvas.width;
        const h = canvas.height;
        const colors = ['#ffffff', '#ffd166', '#06d6a0', '#118ab2', '#ef476f', '#8338ec', '#073b4c'];
        const barW = w / colors.length;

        colors.forEach((c, idx) => {
          ctx.fillStyle = c;
          ctx.fillRect(idx * barW, 0, barW, h * 0.72);
        });

        ctx.fillStyle = '#111111';
        ctx.fillRect(0, h * 0.72, w, h * 0.28);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
        ctx.fillRect(w * 0.14, h * 0.24, w * 0.72, h * 0.36);
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        ctx.strokeRect(w * 0.14, h * 0.24, w * 0.72, h * 0.36);

        ctx.fillStyle = '#fff8e7';
        ctx.font = "bold 22px 'Courier New', monospace";
        ctx.textAlign = 'center';
        ctx.fillText('KRD-70 RETRODIAL', w / 2, h * 0.38);
        ctx.font = "bold 16px 'Courier New', monospace";
        ctx.fillStyle = '#ffd166';
        ctx.fillText('SIGNING OFF • GOOD NIGHT', w / 2, h * 0.5);
      }
    } else {
      const drawStaticSnow = () => {
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;
        const imgData = ctx.createImageData(w, h);
        const buffer = new Uint32Array(imgData.data.buffer);

        for (let i = 0; i < buffer.length; i++) {
          const shade = (Math.random() * 255) | 0;
          buffer[i] = (255 << 24) | (shade << 16) | (shade << 8) | shade;
        }
        ctx.putImageData(imgData, 0, 0);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
        ctx.fillRect(w / 2 - 110, h / 2 - 22, 220, 44);
        ctx.fillStyle = '#ffffff';
        ctx.font = "bold 20px 'Courier New', monospace";
        ctx.textAlign = 'center';
        ctx.fillText('OFF AIR • SNOW', w / 2, h / 2 + 7);

        animFrameId = requestAnimationFrame(drawStaticSnow);
      };

      animFrameId = requestAnimationFrame(drawStaticSnow);
    }

    return () => {
      cancelled = true;
      if (animFrameId !== null) {
        cancelAnimationFrame(animFrameId);
      }
    };
  }, [open, phase]);

  // Web Audio Playback for Anthem, 1kHz Tone, and Snow Static
  useEffect(() => {
    if (!open) {
      stopAllAudio();
      return;
    }

    const shouldPlay = soundEnabled && !announcerBusy && !announcerPlaying;
    if (!shouldPlay) {
      stopAllAudio();
      return;
    }

    const ctx = getAudioCtx();
    if (!ctx) return;

    let cancelled = false;

    const startAudioForPhase = () => {
      if (cancelled) return;
      stopAllAudio();

      if (phase === 'anthem') {
        try {
          const master = ctx.createGain();
          master.gain.setValueAtTime(0.18, ctx.currentTime);

          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1750, ctx.currentTime);

          filter.connect(master);
          master.connect(ctx.destination);
          activeNodesRef.current.push(filter, master);

          let cursor = ctx.currentTime + 0.08;
          for (const note of ANTHEM_NOTES) {
            const voice1 = ctx.createOscillator();
            const voice2 = ctx.createOscillator();
            const env = ctx.createGain();

            voice1.type = 'triangle';
            voice1.frequency.setValueAtTime(note.freq, cursor);

            voice2.type = 'sine';
            voice2.frequency.setValueAtTime(note.freq * 0.5, cursor);

            const sustainEnd = Math.max(cursor + 0.05, cursor + note.dur - 0.04);
            env.gain.setValueAtTime(0.001, cursor);
            env.gain.linearRampToValueAtTime(0.32, cursor + 0.035);
            env.gain.setValueAtTime(0.28, sustainEnd);
            env.gain.exponentialRampToValueAtTime(0.001, cursor + note.dur);

            voice1.connect(env);
            voice2.connect(env);
            env.connect(filter);

            voice1.start(cursor);
            voice2.start(cursor);
            voice1.stop(cursor + note.dur + 0.02);
            voice2.stop(cursor + note.dur + 0.02);

            activeNodesRef.current.push(voice1, voice2, env);
            cursor += note.dur;
          }
        } catch {
          // Ignore Web Audio errors
        }
      } else if (phase === 'testpattern') {
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(1000, ctx.currentTime);
          gain.gain.setValueAtTime(0.055, ctx.currentTime);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          activeNodesRef.current.push(osc, gain);
        } catch {
          // Ignore Web Audio errors
        }
      } else {
        try {
          const bufferSize = ctx.sampleRate * 2;
          const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const output = noiseBuffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
          }
          const whiteNoise = ctx.createBufferSource();
          whiteNoise.buffer = noiseBuffer;
          whiteNoise.loop = true;

          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.value = 1200;

          const gain = ctx.createGain();
          gain.gain.setValueAtTime(0.045, ctx.currentTime);

          whiteNoise.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          whiteNoise.start();
          activeNodesRef.current.push(whiteNoise, filter, gain);
        } catch {
          // Ignore Web Audio errors
        }
      }
    };

    if (ctx.state === 'suspended') {
      setAudioNeedsTap(true);
      ctx
        .resume()
        .then(() => {
          if (!cancelled && ctx.state === 'running') {
            setAudioNeedsTap(false);
            startAudioForPhase();
          }
        })
        .catch(() => {
          if (!cancelled) setAudioNeedsTap(true);
        });
    } else {
      setAudioNeedsTap(false);
      startAudioForPhase();
    }

    return () => {
      cancelled = true;
      stopAllAudio();
    };
  }, [
    announcerBusy,
    announcerPlaying,
    audioUnlockTick,
    getAudioCtx,
    open,
    phase,
    soundEnabled,
    stopAllAudio,
  ]);

  const handleManualAudioUnlock = async () => {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      await ctx.resume();
      setAudioNeedsTap(false);
      setAudioUnlockTick((prev) => prev + 1);
    } catch {
      // Ignore error
    }
  };

  const handleAdvancePhase = () => {
    if (phase === 'anthem') {
      setPhase('testpattern');
    } else if (phase === 'testpattern') {
      setPhase('snow');
    }
  };

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="KRD-70 Station Sign-Off Intermission"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-[#120b06]/95 p-4 text-center font-mono-retro text-[#fff8e7]"
    >
      <div className="tv-walnut-cabinet w-full max-w-[560px] rounded-[24px] border-[4px] border-[#1c0d04] p-3.5 sm:p-5 shadow-[0_24px_55px_rgba(0,0,0,0.88),inset_0_2px_4px_rgba(255,220,165,0.22)]">
        <div className="tv-brushed-bezel relative overflow-hidden rounded-[20px] border-[3px] border-[#5f5547] p-2.5 shadow-[inset_0_2px_6px_rgba(255,255,255,0.6)]">
          <div className="relative overflow-hidden rounded-[14px] border-[4px] border-[#261b12] bg-[#0a0a0a]">
            <canvas
              ref={canvasRef}
              width={480}
              height={290}
              className="block w-full h-auto aspect-[480/290] max-h-[45dvh] bg-[#0a0a0a]"
            />
            <div className="krd70-scanlines pointer-events-none absolute inset-0" />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm font-bold tracking-wider text-[#ffd166]">
          <span className="brass-plate rounded px-2 py-0.5 text-[11px] font-black text-[#1d1106] shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
            KRD-70
          </span>
          <span>
            {phase === 'anthem'
              ? 'NATIONAL ANTHEM SIGN-OFF • 5 QUESTIONS COMPLETE'
              : phase === 'testpattern'
                ? 'BROADCAST TEST PATTERN • SIGNING OFF'
                : 'STATION OFF AIR • TURN SET BACK ON FOR RESULTS'}
          </span>
          {phase !== 'snow' && (
            <button
              type="button"
              onClick={handleAdvancePhase}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#ffd166]/60 bg-[#1a0e06] px-2 py-0.5 text-[11px] font-bold text-[#ffe5a3] hover:bg-[#2d180b]"
            >
              <span>{phase === 'anthem' ? 'Skip Anthem' : 'Skip Tone'}</span>
              <SkipForward className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {soundEnabled && audioNeedsTap && !announcerPlaying && !announcerBusy && (
        <button
          type="button"
          onClick={() => void handleManualAudioUnlock()}
          className="mt-3 inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-[10px] border-2 border-[#ffd166] bg-[#362010] px-4 py-2 text-xs sm:text-sm font-black uppercase tracking-wider text-[#ffd166] shadow-md transition hover:bg-[#4b2d17]"
        >
          <Volume2 className="h-4 w-4" />
          <span>
            {phase === 'anthem' ? 'Tap to Hear National Anthem' : 'Tap to Enable Sign-Off Audio'}
          </span>
        </button>
      )}

      <div className="mt-4 flex w-full max-w-[560px] flex-col gap-2.5 sm:flex-row">
        {onSpeakSignOff && (
          <button
            type="button"
            disabled={announcerBusy}
            onClick={announcerPlaying && onStopAnnouncer ? onStopAnnouncer : onSpeakSignOff}
            className="inline-flex min-h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-[12px] border-[3px] border-[#ffd166] bg-[#24140a] px-4 py-3 text-sm sm:text-base font-black uppercase tracking-wider text-[#ffd166] shadow-[0_4px_0_#0f0703] transition hover:bg-[#361e0f] active:translate-y-0.5 disabled:cursor-wait disabled:opacity-75"
          >
            {announcerPlaying ? (
              <>
                <Square className="h-4 w-4 fill-current" />
                <span>Stop Sign-Off Voice</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" />
                <span>{announcerBusy ? 'Tuning Booth...' : 'Hear Station Sign-Off'}</span>
              </>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={onTurnBackOn}
          className="min-h-[48px] flex-1 cursor-pointer rounded-[12px] border-[3px] border-[#fff3d6] bg-[#d4551d] px-5 py-3 text-base sm:text-lg font-black uppercase tracking-wider text-white shadow-[0_5px_0_#7c2c0b,0_12px_24px_rgba(0,0,0,0.65)] transition hover:bg-[#b84414] active:translate-y-1 active:shadow-[0_1px_0_#7c2c0b]"
        >
          Turn TV Back On (View Results)
        </button>
      </div>

      {announcerError && (
        <p className="mt-2.5 max-w-[560px] rounded-lg border border-[#ffd166]/60 bg-[#2b150c] px-3 py-2 text-xs font-bold text-[#ffd98e]">
          {announcerError}
        </p>
      )}
    </div>
  );
}
