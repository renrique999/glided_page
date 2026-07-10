import { useEffect, useRef, useState } from "react";

type Sound = "off" | "morning" | "rain" | "ocean" | "fireplace" | "forest" | "library" | "coffeeshop" | "night";

const PREF_KEY = "between-us:ambient";

interface Pref { sound: Sound; volume: number }

function loadPref(): Pref {
  if (typeof window === "undefined") return { sound: "off", volume: 0.4 };
  try {
    const raw = window.localStorage.getItem(PREF_KEY);
    if (raw) return JSON.parse(raw);
  } catch {/* ignore */}
  return { sound: "off", volume: 0.4 };
}

function savePref(p: Pref) {
  try { window.localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch {/* ignore */}
}

/** Build a noise buffer of `seconds` seconds, white noise. */
function makeNoiseBuffer(ctx: AudioContext, seconds = 2): AudioBuffer {
  const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  return buf;
}

interface Voice {
  stop: () => void;
}

function startRain(ctx: AudioContext, gain: GainNode): Voice {
  const noise = ctx.createBufferSource();
  noise.buffer = makeNoiseBuffer(ctx, 4);
  noise.loop = true;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass"; hp.frequency.value = 700;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass"; lp.frequency.value = 5000;
  noise.connect(hp).connect(lp).connect(gain);
  noise.start();
  return { stop: () => { try { noise.stop(); } catch {/* */} } };
}

function startOcean(ctx: AudioContext, gain: GainNode): Voice {
  const noise = ctx.createBufferSource();
  noise.buffer = makeNoiseBuffer(ctx, 4);
  noise.loop = true;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass"; lp.frequency.value = 400;
  // gentle swell via LFO on gain
  const swell = ctx.createGain(); swell.gain.value = 0.7;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.12;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.4;
  lfo.connect(lfoGain).connect(swell.gain);
  lfo.start();
  noise.connect(lp).connect(swell).connect(gain);
  noise.start();
  return { stop: () => { try { noise.stop(); lfo.stop(); } catch {/* */} } };
}

function startFireplace(ctx: AudioContext, gain: GainNode): Voice {
  const noise = ctx.createBufferSource();
  noise.buffer = makeNoiseBuffer(ctx, 4);
  noise.loop = true;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass"; lp.frequency.value = 800;
  // crackle: random tiny pops
  const crackleGain = ctx.createGain(); crackleGain.gain.value = 0;
  noise.connect(lp).connect(gain);
  noise.start();
  const popTimer = setInterval(() => {
    const t = ctx.currentTime;
    crackleGain.gain.cancelScheduledValues(t);
    crackleGain.gain.setValueAtTime(0, t);
    crackleGain.gain.linearRampToValueAtTime(0.6, t + 0.005);
    crackleGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
  }, 250);
  const pop = ctx.createBufferSource();
  pop.buffer = makeNoiseBuffer(ctx, 0.5);
  pop.loop = true;
  pop.connect(crackleGain).connect(gain);
  pop.start();
  return { stop: () => { clearInterval(popTimer); try { noise.stop(); pop.stop(); } catch {/* */} } };
}

function startForest(ctx: AudioContext, gain: GainNode): Voice {
  // Soft wind + occasional bird chirp
  const wind = ctx.createBufferSource();
  wind.buffer = makeNoiseBuffer(ctx, 4);
  wind.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 600;
  wind.connect(lp).connect(gain);
  wind.start();
  const chirpTimer = setInterval(() => {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain(); g.gain.value = 0;
    osc.type = "sine";
    const base = 1800 + Math.random() * 1400;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.4, t + 0.12);
    g.gain.linearRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    osc.connect(g).connect(gain);
    osc.start(t);
    osc.stop(t + 0.22);
  }, 1800 + Math.random() * 2200);
  return { stop: () => { clearInterval(chirpTimer); try { wind.stop(); } catch {/* */} } };
}

function startMorning(ctx: AudioContext, gain: GainNode): Voice {
  // Soft air + occasional bird chirp — brighter than forest
  const wind = ctx.createBufferSource();
  wind.buffer = makeNoiseBuffer(ctx, 4);
  wind.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900;
  const airGain = ctx.createGain(); airGain.gain.value = 0.4;
  wind.connect(lp).connect(airGain).connect(gain);
  wind.start();
  const chirpTimer = setInterval(() => {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain(); g.gain.value = 0;
    osc.type = "sine";
    const base = 2200 + Math.random() * 1600;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.5, t + 0.09);
    g.gain.linearRampToValueAtTime(0.3, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g).connect(gain);
    osc.start(t); osc.stop(t + 0.2);
  }, 900 + Math.random() * 1400);
  return { stop: () => { clearInterval(chirpTimer); try { wind.stop(); } catch {/* */} } };
}

function startLibrary(ctx: AudioContext, gain: GainNode): Voice {
  // Very quiet room tone + rare page rustle
  const noise = ctx.createBufferSource();
  noise.buffer = makeNoiseBuffer(ctx, 4);
  noise.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 300;
  const roomGain = ctx.createGain(); roomGain.gain.value = 0.25;
  noise.connect(lp).connect(roomGain).connect(gain);
  noise.start();
  const rustle = ctx.createBufferSource();
  rustle.buffer = makeNoiseBuffer(ctx, 0.4);
  rustle.loop = true;
  const rustleGain = ctx.createGain(); rustleGain.gain.value = 0;
  const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2000;
  rustle.connect(hp).connect(rustleGain).connect(gain);
  rustle.start();
  const timer = setInterval(() => {
    const t = ctx.currentTime;
    rustleGain.gain.cancelScheduledValues(t);
    rustleGain.gain.setValueAtTime(0, t);
    rustleGain.gain.linearRampToValueAtTime(0.15, t + 0.05);
    rustleGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  }, 6000 + Math.random() * 5000);
  return { stop: () => { clearInterval(timer); try { noise.stop(); rustle.stop(); } catch {/* */} } };
}

function startCoffeeshop(ctx: AudioContext, gain: GainNode): Voice {
  // Warm murmur (band-limited noise) + gentle clinks
  const noise = ctx.createBufferSource();
  noise.buffer = makeNoiseBuffer(ctx, 4);
  noise.loop = true;
  const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 500; bp.Q.value = 0.7;
  const g1 = ctx.createGain(); g1.gain.value = 0.55;
  noise.connect(bp).connect(g1).connect(gain);
  noise.start();
  const clinkTimer = setInterval(() => {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain(); g.gain.value = 0;
    osc.type = "triangle";
    osc.frequency.value = 1800 + Math.random() * 1400;
    g.gain.linearRampToValueAtTime(0.12, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    osc.connect(g).connect(gain);
    osc.start(t); osc.stop(t + 0.3);
  }, 3500 + Math.random() * 3500);
  return { stop: () => { clearInterval(clinkTimer); try { noise.stop(); } catch {/* */} } };
}

function startNight(ctx: AudioContext, gain: GainNode): Voice {
  // Low room tone + cricket trill
  const noise = ctx.createBufferSource();
  noise.buffer = makeNoiseBuffer(ctx, 4);
  noise.loop = true;
  const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 250;
  const g1 = ctx.createGain(); g1.gain.value = 0.3;
  noise.connect(lp).connect(g1).connect(gain);
  noise.start();
  const trillTimer = setInterval(() => {
    const t = ctx.currentTime;
    for (let i = 0; i < 5; i++) {
      const start = t + i * 0.07;
      const osc = ctx.createOscillator();
      const g = ctx.createGain(); g.gain.value = 0;
      osc.type = "sine"; osc.frequency.value = 4200;
      g.gain.linearRampToValueAtTime(0.08, start + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.05);
      osc.connect(g).connect(gain);
      osc.start(start); osc.stop(start + 0.06);
    }
  }, 2200 + Math.random() * 2400);
  return { stop: () => { clearInterval(trillTimer); try { noise.stop(); } catch {/* */} } };
}

const STARTERS: Record<Exclude<Sound, "off">, (ctx: AudioContext, g: GainNode) => Voice> = {
  morning: startMorning,
  rain: startRain,
  ocean: startOcean,
  forest: startForest,
  library: startLibrary,
  fireplace: startFireplace,
  coffeeshop: startCoffeeshop,
  night: startNight,
};

const LABELS: Record<Sound, string> = {
  off: "Silence",
  morning: "Morning",
  rain: "Rain",
  ocean: "Ocean",
  forest: "Forest",
  library: "Library",
  fireplace: "Fireplace",
  coffeeshop: "Coffee shop",
  night: "Night",
};

export function AmbientPlayer() {
  const [pref, setPref] = useState<Pref>(() => loadPref());
  const [open, setOpen] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const voiceRef = useRef<Voice | null>(null);

  useEffect(() => {
    return () => {
      voiceRef.current?.stop();
      ctxRef.current?.close().catch(() => {});
    };
  }, []);

  useEffect(() => { savePref(pref); }, [pref]);

  // Drive audio from pref
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (pref.sound === "off") {
        if (gainRef.current && ctxRef.current) {
          const g = gainRef.current; const ctx = ctxRef.current;
          g.gain.cancelScheduledValues(ctx.currentTime);
          g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6);
          setTimeout(() => { if (cancelled) return; voiceRef.current?.stop(); voiceRef.current = null; }, 700);
        }
        return;
      }
      if (!ctxRef.current) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        ctxRef.current = new AC();
        gainRef.current = ctxRef.current.createGain();
        gainRef.current.gain.value = 0;
        gainRef.current.connect(ctxRef.current.destination);
      }
      const ctx = ctxRef.current!;
      const gain = gainRef.current!;
      if (ctx.state === "suspended") await ctx.resume();
      voiceRef.current?.stop();
      voiceRef.current = STARTERS[pref.sound](ctx, gain);
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.linearRampToValueAtTime(pref.volume, ctx.currentTime + 0.8);
    })();
    return () => { cancelled = true; };
  }, [pref.sound]);

  useEffect(() => {
    const g = gainRef.current; const ctx = ctxRef.current;
    if (g && ctx && pref.sound !== "off") {
      g.gain.cancelScheduledValues(ctx.currentTime);
      g.gain.linearRampToValueAtTime(pref.volume, ctx.currentTime + 0.2);
    }
  }, [pref.volume, pref.sound]);

  return (
    <div className="fixed bottom-6 right-6 z-40">
      {open && (
        <div className="paper-plain animate-fade-up mb-3 w-64 rounded-2xl p-4 text-ink">
          <p className="font-hand text-xl text-ink-soft">ambience</p>
          <div className="mt-2 grid grid-cols-2 gap-1.5">
            {(Object.keys(LABELS) as Sound[]).map((s) => (
              <button
                key={s}
                onClick={() => setPref((p) => ({ ...p, sound: s }))}
                className={`rounded-full border px-3 py-1 text-xs font-serif transition ${
                  pref.sound === s
                    ? "border-ink/30 bg-ink/5 text-ink"
                    : "border-transparent text-ink-soft hover:border-ink/15"
                }`}
              >
                {LABELS[s]}
              </button>
            ))}
          </div>
          <label className="mt-4 block">
            <span className="text-[10px] uppercase tracking-[0.25em] text-ink-soft">volume</span>
            <input
              type="range" min={0} max={1} step={0.01}
              value={pref.volume}
              onChange={(e) => setPref((p) => ({ ...p, volume: Number(e.target.value) }))}
              className="mt-1 w-full accent-rose"
            />
          </label>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Ambient sound"
        className="paper-plain flex h-12 w-12 items-center justify-center rounded-full text-ink transition hover:shadow-photo"
      >
        {pref.sound === "off" ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M4 9v6h4l5 4V5L8 9H4z" />
            <line x1="17" y1="9" x2="22" y2="14" /><line x1="22" y1="9" x2="17" y2="14" />
          </svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M4 9v6h4l5 4V5L8 9H4z" />
            <path d="M16 8.5a4 4 0 0 1 0 7" /><path d="M19 6a7 7 0 0 1 0 12" />
          </svg>
        )}
      </button>
    </div>
  );
}
