// signoff-intermission.js
// Drop-in 1970s Console TV Sign-Off & Static Snow Intermission for RetroDial KRD-70
// Plays after every 5 questions with an immediate, high-contrast "Turn TV Back On" button.

(function () {
  const INTERMISSION_INTERVAL = 5;
  let totalAnsweredInSession = 0;
  let audioCtx = null;
  let activeNodes = [];
  let animFrameId = null;
  let signOffTimeout = null;
  let phase = "off"; // "signoff" | "snow" | "off"

  // Inject high-contrast retro styles
  const style = document.createElement("style");
  style.textContent = `
    #krd70-signoff-overlay {
      display: none;
      position: fixed;
      inset: 0;
      z-index: 9999;
      background: rgba(20, 16, 13, 0.96);
      color: #fff8e7;
      font-family: 'Courier New', Courier, monospace;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 16px;
      text-align: center;
      overflow-y: auto;
    }
    #krd70-signoff-overlay.active {
      display: flex;
    }
    .krd70-cabinet {
      background: linear-gradient(145deg, #5c3a21, #3b2312);
      border: 5px solid #261509;
      border-radius: 22px;
      padding: clamp(12px, 3vw, 22px);
      max-width: 540px;
      width: 100%;
      box-shadow: 0 18px 45px rgba(0, 0, 0, 0.85), inset 0 2px 6px rgba(255, 220, 180, 0.2);
    }
    .krd70-bezel {
      background: #1b1b1b;
      border: 6px solid #8a7f70;
      border-radius: 22px;
      padding: 8px;
      position: relative;
      overflow: hidden;
    }
    #krd70-crt-canvas {
      display: block;
      width: 100%;
      height: auto;
      aspect-ratio: 480 / 290;
      max-height: 45dvh;
      border-radius: 14px;
      background: #0a0a0a;
    }
    .krd70-scanlines {
      pointer-events: none;
      position: absolute;
      inset: 8px;
      border-radius: 14px;
      background: repeating-linear-gradient(
        to bottom,
        rgba(0, 0, 0, 0) 0px,
        rgba(0, 0, 0, 0) 2px,
        rgba(0, 0, 0, 0.28) 3px,
        rgba(0, 0, 0, 0.28) 4px
      );
    }
    .krd70-status-banner {
      margin-top: 12px;
      font-size: clamp(0.88rem, 2.8vw, 1.12rem);
      font-weight: bold;
      letter-spacing: 0.8px;
      color: #ffd166;
      line-height: 1.35;
    }
    #krd70-turn-on-btn {
      margin-top: 14px;
      width: 100%;
      max-width: 540px;
      padding: clamp(12px, 2.8vw, 18px) 18px;
      font-size: clamp(1rem, 3.2vw, 1.25rem);
      font-weight: 900;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #14100d;
      background: #ffb703;
      border: 4px solid #fff8e7;
      border-radius: 14px;
      cursor: pointer;
      box-shadow: 0 6px 0 #9e6b00, 0 10px 20px rgba(0, 0, 0, 0.6);
      transition: transform 0.08s ease, background 0.15s ease;
    }
    #krd70-turn-on-btn:hover,
    #krd70-turn-on-btn:focus {
      background: #ffd166;
      outline: 3px solid #ffffff;
    }
    #krd70-turn-on-btn:active {
      transform: translateY(4px);
      box-shadow: 0 2px 0 #9e6b00;
    }
  `;
  document.head.appendChild(style);

  // Build Overlay DOM
  const overlay = document.createElement("div");
  overlay.id = "krd70-signoff-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "KRD-70 Station Sign-Off Intermission");
  overlay.innerHTML = `
    <div class="krd70-cabinet">
      <div class="krd70-bezel">
        <canvas id="krd70-crt-canvas" width="480" height="290"></canvas>
        <div class="krd70-scanlines"></div>
      </div>
      <div class="krd70-status-banner" id="krd70-status-text">
        KRD-70 BROADCAST DAY COMPLETE • 5 QUESTIONS ANSWERED
      </div>
    </div>
    <button id="krd70-turn-on-btn" type="button">
      Turn TV Back On (View Results)
    </button>
  `;
  document.body.appendChild(overlay);

  const canvas = document.getElementById("krd70-crt-canvas");
  const ctx = canvas.getContext("2d");
  const statusText = document.getElementById("krd70-status-text");
  const turnOnBtn = document.getElementById("krd70-turn-on-btn");

  let overrideSoundEnabled = null;

  function isSoundEnabled() {
    if (typeof overrideSoundEnabled === "boolean") return overrideSoundEnabled;
    const soundBtn = document.getElementById("soundToggleBtn");
    if (soundBtn && soundBtn.textContent.includes("OFF")) return false;
    const bodyText = document.body ? document.body.innerText : "";
    if (bodyText.includes("TV Sound: OFF")) return false;
    return true;
  }

  function stopAllAudio() {
    activeNodes.forEach((node) => {
      try {
        if (typeof node.stop === "function") node.stop();
        if (typeof node.disconnect === "function") node.disconnect();
      } catch (e) {}
    });
    activeNodes = [];
  }

  function playSignOffTone() {
    if (!isSoundEnabled()) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === "suspended") audioCtx.resume();

      stopAllAudio();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1000, audioCtx.currentTime); // Classic 1kHz test tone
      gain.gain.setValueAtTime(0.06, audioCtx.currentTime);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      activeNodes.push(osc, gain);
    } catch (e) {}
  }

  function playStaticSnowAudio() {
    if (!isSoundEnabled()) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!audioCtx) audioCtx = new AudioContextClass();
      if (audioCtx.state === "suspended") audioCtx.resume();

      stopAllAudio();
      const bufferSize = audioCtx.sampleRate * 2;
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = audioCtx.createBufferSource();
      whiteNoise.buffer = noiseBuffer;
      whiteNoise.loop = true;

      const filter = audioCtx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.value = 1200;

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);
      whiteNoise.start();
      activeNodes.push(whiteNoise, filter, gain);
    } catch (e) {}
  }

  function drawTestPattern() {
    const w = canvas.width;
    const h = canvas.height;
    const colors = ["#ffffff", "#ffd166", "#06d6a0", "#118ab2", "#ef476f", "#8338ec", "#073b4c"];
    const barW = w / colors.length;

    colors.forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.fillRect(idx * barW, 0, barW, h * 0.72);
    });

    ctx.fillStyle = "#111111";
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    ctx.fillStyle = "rgba(0, 0, 0, 0.78)";
    ctx.fillRect(w * 0.14, h * 0.24, w * 0.72, h * 0.36);
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.14, h * 0.24, w * 0.72, h * 0.36);

    ctx.fillStyle = "#fff8e7";
    ctx.font = "bold 22px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText("KRD-70 RETRODIAL", w / 2, h * 0.38);
    ctx.font = "bold 16px 'Courier New', monospace";
    ctx.fillStyle = "#ffd166";
    ctx.fillText("SIGNING OFF • GOOD NIGHT", w / 2, h * 0.50);
  }

  function drawStaticSnow() {
    if (phase !== "snow") return;
    const w = canvas.width;
    const h = canvas.height;
    const imgData = ctx.createImageData(w, h);
    const buffer = new Uint32Array(imgData.data.buffer);

    for (let i = 0; i < buffer.length; i++) {
      const shade = (Math.random() * 255) | 0;
      buffer[i] = (255 << 24) | (shade << 16) | (shade << 8) | shade;
    }
    ctx.putImageData(imgData, 0, 0);

    // Subtle "NO SIGNAL" badge
    ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
    ctx.fillRect(w / 2 - 110, h / 2 - 22, 220, 44);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText("OFF AIR • SNOW", w / 2, h / 2 + 7);

    animFrameId = requestAnimationFrame(drawStaticSnow);
  }

  let resumeCallback = null;

  function showSignOffIntermission(onResume, options) {
    resumeCallback = typeof onResume === "function" ? onResume : null;
    overrideSoundEnabled = options && typeof options.soundEnabled === "boolean" ? options.soundEnabled : null;
    phase = "signoff";
    statusText.textContent = "KRD-70 SIGNING OFF • 5 QUESTIONS COMPLETE";
    overlay.classList.add("active");
    turnOnBtn.focus();

    drawTestPattern();
    playSignOffTone();

    clearTimeout(signOffTimeout);
    signOffTimeout = setTimeout(() => {
      if (phase === "signoff") {
        phase = "snow";
        statusText.textContent = "STATION OFF AIR • TAP BELOW TO TURN TV BACK ON";
        playStaticSnowAudio();
        drawStaticSnow();
      }
    }, 2800);
  }

  function hideSignOffIntermission() {
    phase = "off";
    overrideSoundEnabled = null;
    clearTimeout(signOffTimeout);
    if (animFrameId) cancelAnimationFrame(animFrameId);
    stopAllAudio();
    overlay.classList.remove("active");

    if (resumeCallback) {
      const cb = resumeCallback;
      resumeCallback = null;
      cb();
    }
  }

  turnOnBtn.addEventListener("click", hideSignOffIntermission);

  // Public API for RetroDial KRD-70
  window.RetroDialSignOff = {
    recordAnsweredQuestion: function (onContinueCallback) {
      totalAnsweredInSession += 1;
      if (totalAnsweredInSession % INTERMISSION_INTERVAL === 0) {
        showSignOffIntermission(onContinueCallback);
        return true;
      }
      if (typeof onContinueCallback === "function") {
        onContinueCallback();
      }
      return false;
    },
    triggerNow: showSignOffIntermission,
    closeNow: hideSignOffIntermission,
    resetCounter: function () {
      totalAnsweredInSession = 0;
    }
  };
})();
