import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'kitchenhub_sfx_enabled';

function readInitialSfxState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'false') return false;
    return true;
  } catch (_err) {
    return true;
  }
}

export function useKitchenSound() {
  const [sfxEnabled, setSfxEnabled] = useState(readInitialSfxState);
  const ctxRef = useRef(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(sfxEnabled));
    } catch (_err) {
      // Ignore storage failures (e.g. private mode restrictions)
    }
  }, [sfxEnabled]);

  const getContext = useCallback(() => {
    if (!sfxEnabled) return null;
    if (typeof window === 'undefined') return null;

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      if (!ctxRef.current) {
        ctxRef.current = new AudioCtx();
      }
      const ctx = ctxRef.current;
      if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
        // Safely handle iOS Safari promise rejection if autoplay/audio is restricted
        Promise.resolve(ctx.resume()).catch(() => {});
      }
      if (ctx.state === 'closed') {
        return null;
      }
      return ctx;
    } catch (_err) {
      return null;
    }
  }, [sfxEnabled]);

  const createNoiseBuffer = useCallback((ctx, durationSec) => {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }, []);

  // Pressure cooker whistle: brief rising airy steam hiss + soft harmonic whistle (~1.3s)
  const playWhistle = useCallback(() => {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Airy steam hiss (bandpass-filtered noise)
    const noise = ctx.createBufferSource();
    noise.buffer = createNoiseBuffer(ctx, 1.35);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.frequency.exponentialRampToValueAtTime(3600, now + 0.55);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 1.3);
    filter.Q.value = 2.5;

    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.0001, now);
    hissGain.gain.linearRampToValueAtTime(0.055, now + 0.16);
    hissGain.gain.setValueAtTime(0.045, now + 0.72);
    hissGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.32);

    noise.connect(filter);
    filter.connect(hissGain);
    hissGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 1.35);

    // 2. Soft harmonic whistle
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(980, now + 0.1);
    osc1.frequency.exponentialRampToValueAtTime(1460, now + 0.55);
    osc1.frequency.exponentialRampToValueAtTime(1320, now + 1.15);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(1960, now + 0.1);
    osc2.frequency.exponentialRampToValueAtTime(2920, now + 0.55);
    osc2.frequency.exponentialRampToValueAtTime(2640, now + 1.15);

    const whistleGain = ctx.createGain();
    whistleGain.gain.setValueAtTime(0.0001, now + 0.1);
    whistleGain.gain.linearRampToValueAtTime(0.032, now + 0.32);
    whistleGain.gain.setValueAtTime(0.028, now + 0.78);
    whistleGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.22;

    osc1.connect(whistleGain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(whistleGain);
    whistleGain.connect(ctx.destination);

    osc1.start(now + 0.1);
    osc2.start(now + 0.1);
    osc1.stop(now + 1.28);
    osc2.stop(now + 1.28);
  }, [createNoiseBuffer, getContext]);

  // Short soft metallic pan/pot clink
  const playClink = useCallback(() => {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const partials = [
      { freq: 920, gain: 0.055, dur: 0.22 },
      { freq: 1480, gain: 0.035, dur: 0.18 },
      { freq: 2340, gain: 0.018, dur: 0.12 },
    ];

    partials.forEach(({ freq, gain, dur }) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.97, now + dur);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gain, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    });
  }, [getContext]);

  // Soft mechanical cabinet / oven latch click + thud
  const playLatch = useCallback(() => {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(165, now);
    thud.frequency.exponentialRampToValueAtTime(72, now + 0.075);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.09, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    thud.connect(g);
    g.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.1);

    const click = ctx.createBufferSource();
    click.buffer = createNoiseBuffer(ctx, 0.03);
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;

    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.04, now);
    cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    click.connect(filter);
    filter.connect(cg);
    cg.connect(ctx.destination);
    click.start(now);
    click.stop(now + 0.032);
  }, [createNoiseBuffer, getContext]);

  // Muted wooden cutting-board tap
  const playChop = useCallback(() => {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(290, now);
    body.frequency.exponentialRampToValueAtTime(125, now + 0.055);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

    body.connect(g);
    g.connect(ctx.destination);
    body.start(now);
    body.stop(now + 0.08);

    const tap = ctx.createBufferSource();
    tap.buffer = createNoiseBuffer(ctx, 0.025);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1200;
    bp.Q.value = 1.6;

    const tg = ctx.createGain();
    tg.gain.setValueAtTime(0.045, now);
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    tap.connect(bp);
    bp.connect(tg);
    tg.connect(ctx.destination);
    tap.start(now);
    tap.stop(now + 0.028);
  }, [createNoiseBuffer, getContext]);

  // Subtle friendly UI pop / chime
  const playChime = useCallback(() => {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const notes = [
      { freq: 523.25, start: 0, dur: 0.14, gain: 0.045 }, // C5
      { freq: 659.25, start: 0.06, dur: 0.18, gain: 0.04 }, // E5
    ];

    notes.forEach(({ freq, start, dur, gain }) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + start);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + start);
      g.gain.linearRampToValueAtTime(gain, now + start + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);

      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.02);
    });
  }, [getContext]);

  const toggleSfx = useCallback(() => {
    setSfxEnabled((prev) => !prev);
  }, []);

  return {
    sfxEnabled,
    toggleSfx,
    playWhistle,
    playClink,
    playLatch,
    playChop,
    playChime,
  };
}
