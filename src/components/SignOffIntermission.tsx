import {Mic, Square} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';

interface SignOffIntermissionProps {
  open: boolean;
  soundEnabled: boolean;
  onTurnBackOn: () => void;
  onSpeakSignOff?: () => void;
  onStopAnnouncer?: () => void;
  announcerBusy?: boolean;
  announcerPlaying?: boolean;
  announcerError?: string | null;
}

export function SignOffIntermission({
  open,
  soundEnabled,
  onTurnBackOn,
  onSpeakSignOff,
  onStopAnnouncer,
  announcerBusy = false,
  announcerPlaying = false,
  announcerError = null,
}: SignOffIntermissionProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const activeNodesRef = useRef<AudioNode[]>([]);
  const [phase, setPhase] = useState<'signoff' | 'snow'>('signoff');

  useEffect(() => {
    if (!open) {
      return;
    }

    setPhase('signoff');
    let animFrameId: number | null = null;
    let activePhase: 'signoff' | 'snow' = 'signoff';

    const stopAllAudio = () => {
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
    };

    const getAudioCtx = (): AudioContext | null => {
      if (!soundEnabled) return null;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
        if (!AudioCtx) return null;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        if (audioCtxRef.current.state === 'suspended') {
          void audioCtxRef.current.resume();
        }
        return audioCtxRef.current;
      } catch {
        return null;
      }
    };

    const shouldPlayTone = soundEnabled && !announcerBusy && !announcerPlaying;

    const playSignOffTone = () => {
      if (!shouldPlayTone) return;
      const ctx = getAudioCtx();
      if (!ctx) return;
      try {
        stopAllAudio();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1000, ctx.currentTime);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        activeNodesRef.current.push(osc, gain);
      } catch {
        // Ignore Web Audio errors on autoplay-restricted devices
      }
    };

    const playStaticSnowAudio = () => {
      if (!shouldPlayTone) return;
      const ctx = getAudioCtx();
      if (!ctx) return;
      try {
        stopAllAudio();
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
        gain.gain.setValueAtTime(0.05, ctx.currentTime);

        whiteNoise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        whiteNoise.start();
        activeNodesRef.current.push(whiteNoise, filter, gain);
      } catch {
        // Ignore Web Audio errors
      }
    };

    const drawTestPattern = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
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
    };

    const drawStaticSnow = () => {
      if (activePhase !== 'snow') return;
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

    drawTestPattern();
    playSignOffTone();

    const timer = window.setTimeout(() => {
      activePhase = 'snow';
      setPhase('snow');
      playStaticSnowAudio();
      drawStaticSnow();
    }, 2800);

    return () => {
      window.clearTimeout(timer);
      if (animFrameId !== null) {
        cancelAnimationFrame(animFrameId);
      }
      stopAllAudio();
    };
  }, [announcerBusy, announcerPlaying, open, soundEnabled]);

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
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs sm:text-base font-bold tracking-wider text-[#ffd166]">
          <span className="brass-plate rounded px-2 py-0.5 text-[11px] font-black text-[#1d1106] shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
            KRD-70
          </span>
          <span>
            {phase === 'signoff'
              ? 'BROADCAST SIGN-OFF • 5 QUESTIONS COMPLETE'
              : 'STATION OFF AIR • TURN SET BACK ON FOR RESULTS'}
          </span>
        </div>
      </div>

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
