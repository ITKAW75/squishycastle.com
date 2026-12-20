'use strict'
// All voices share a D major pentatonic scale, so neighboring toys harmonize.
const SFX = (() => {
  let ctx, volume, reelVolume, musicVolume, timer, muted = false, paused = false;
  // The Playroom temporarily uses its own speaker setting. Null means gameplay.
  let roomMuted = null;
  const quiet = () => paused || (roomMuted ?? muted);
  let beat = 0, nextBeat = 0, shot = 0;
  const last = Object.create(null);
  const hz = midi => 440 * 2 ** ((midi - 69) / 12);
  const ready = () => !!ctx && !quiet() && ctx.state === 'running';

  // Note, attack pitch ratio, overtone ratio & strength, decay, answering note.
  const toys = {
    pink:    [71, 0.72, 2,    0.21, 0.28, 74],
    frost:   [78, 1.02, 3.02, 0.28, 0.57, 81],
    fire:    [62, 1.62, 3,    0.35, 0.21, 69],
    gold:    [74, 1.00, 2.76, 0.30, 0.62, 69],
    glitter: [81, 0.95, 2.02, 0.25, 0.32, 86],
    leaf:    [66, 1.16, 4,    0.24, 0.25, 71],
    bubble:  [69, 0.44, 2,    0.13, 0.22, 76],
    storm:   [59, 1.32, 2.98, 0.39, 0.42, 66],
    moon:    [64, 0.99, 1.50, 0.31, 0.74, 71],
    berry:   [74, 0.63, 3,    0.19, 0.21, 71],
    sunny:   [69, 1.04, 2,    0.34, 0.45, 78],
    rainbow: [76, 0.82, 1.50, 0.24, 0.49, 81],
    pearl:   [71, 1.01, 3.52, 0.20, 0.64, 78],
    mint:    [76, 1.28, 4,    0.12, 0.26, 74],
    star:    [78, 0.91, 2.66, 0.29, 0.46, 86],
    dream:   [66, 0.96, 1.51, 0.34, 0.81, 74],
    blossom: [74, 0.92, 2.01, 0.18, 0.56, 78],
    honey:   [64, 0.84, 1.04, 0.37, 0.45, 69],
    cocoa:   [57, 1.14, 2,    0.33, 0.51, 64],
    vanilla: [78, 1.09, 3.5,  0.16, 0.29, 76],
    splash:  [59, 0.55, 1.50, 0.29, 0.70, 66],
    coral:   [69, 1.01, 2.51, 0.27, 0.68, 64],
    melon:   [62, 1.42, 4.01, 0.23, 0.30, 66],
    scoop:   [76, 1.00, 3.01, 0.26, 0.41, 69],
    marmalade: [71, 0.76, 2.04, 0.36, 0.47, 66],
    peach:   [66, 0.87, 2,    0.14, 0.36, 69],
    crystal: [81, 1.00, 2.69, 0.23, 0.77, 78],
    silver:  [76, 1.03, 3.85, 0.15, 0.52, 83],
    axolotl: [74, 0.48, 1.98, 0.16, 0.31, 81],
    narwhal: [64, 0.69, 2.5,  0.22, 0.78, 76],
    frog:    [54, 1.92, 3.01, 0.36, 0.27, 62],
    unicorn: [78, 0.81, 1.5,  0.31, 0.72, 83]
  };

  function voice(freq, level, t, length, bend = 1, attack = 0.012, output = volume) {
    const osc = ctx.createOscillator(), env = ctx.createGain();
    osc.frequency.setValueAtTime(freq * bend, t);
    if (bend !== 1) osc.frequency.exponentialRampToValueAtTime(freq, t + Math.min(length * 0.42, 0.086));
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(level, t + attack);
    env.gain.exponentialRampToValueAtTime(level * 0.004, t + length);
    env.gain.linearRampToValueAtTime(0, t + length + 0.02);
    osc.connect(env);
    env.connect(output);
    osc.start(t);
    osc.stop(t + length + 0.025);
  }

  function toy(type, gesture) {
    if (!ready()) return;
    const firing = gesture === 'shoot', landing = gesture === 'place';
    if (!allow(gesture, firing ? 0.125 : 0.07)) return;
    const [note, bend, partial, strength, decay, reply] = toys[type] || toys.pink;
    const t = ctx.currentTime + 0.005;
    const freq = hz(firing && ++shot % 3 === 0 ? reply : note);
    const peak = firing ? 0.065 : 0.145;
    const len = decay * (firing ? 0.8 : 1.25);
    voice(freq, peak, t, len, bend);
    voice(freq * partial, peak * strength, t, len * 0.54, bend);
    if (!firing) {
      // A soft rubbery thunk under a placed toy and a matching two-note call.
      if (landing) voice(hz(note - 24), 0.18, t, 0.25, 1.78);
      voice(hz(reply), peak * 0.65, t + (landing ? 0.10 : 0.075), len, Math.sqrt(bend));
    }
  }

  function allow(event, gap) {
    if (!ready() || ctx.currentTime - (last[event] ?? -100) < gap) return false;
    last[event] = ctx.currentTime;
    return true;
  }

  function tune(notes, spacing, level = 0.14, decay = 0.65, bend = 1) {
    if (!ready()) return;
    const start = ctx.currentTime + 0.006;
    notes.forEach((note, i) => {
      const t = start + i * spacing;
      voice(hz(note), level, t, decay, bend);
      voice(hz(note + 12), level * 0.17, t, decay * 0.55, bend);
    });
  }

  let spinning = false, rolling = null, stopped = 0, wood;
  // Twelve overlapping wooden resonances with rounded attacks and silent ends.
  // The short seamless loop can coast down without ever producing a click.
  function makeRoll() {
    const rate = ctx.sampleRate, loop = ctx.createBuffer(1, Math.round(rate * 1.5), rate);
    const data = loop.getChannelData(0);
    const notes = [151, 167, 146, 157, 171, 144, 152, 161, 140, 158, 171, 147];
    notes.forEach((f, k) => {
      const start = Math.round(k * rate / 8);
      const size = 0.17 * rate;
      for (let i = 0; i < size; i++) {
        const t = i / rate, u = i / size, a = 2 * Math.PI * f * t;
        const env = Math.sin(Math.PI * u) ** 2 * Math.exp(-3.8 * u) * (k % 3 ? 3 : 3.8);
        data[(start + i) % data.length] += env * (Math.sin(a) + 0.22 * Math.sin(2.13 * a));
      }
    });
    return loop;
  }
  function hushRoll() {
    if (!rolling) return;
    const t = ctx.currentTime;
    rolling.level.gain.setTargetAtTime(0, t, 0.013);
    rolling.src.stop(t + 0.09);
    rolling = null;
  }
  function spinRoll(active, progress) {
    if (!spinning || (stopped & 4) || !active || !ready() || progress >= 1) {
      hushRoll();
      return;
    }
    const p = Math.max(0, progress), now = ctx.currentTime;
    const rate = 0.88 + 0.16 * Math.min(1, p * 8) - 0.28 * p ** 4;
    const gain = stopped & 2 ? 0.022 : stopped & 1 ? 0.037 : 0.058;
    if (!rolling) {
      const src = ctx.createBufferSource(), level = ctx.createGain();
      src.buffer = wood ??= makeRoll();
      src.loop = true;
      src.playbackRate.value = rate;
      level.gain.value = 0;
      src.connect(level);
      level.connect(reelVolume);
      src.start(now, 3 * p % wood.duration);
      rolling = {src, level};
    }
    rolling.src.playbackRate.setTargetAtTime(rate, now, 0.05);
    rolling.level.gain.setTargetAtTime(gain, now, 0.044);
  }
  function spinStart() {
    if (spinning) return;
    spinning = true;
    stopped = 0;
    spinRoll(true, 0);
  }
  function spinStop(index) {
    const bit = 1 << index;
    if (!spinning || (stopped & bit)) return;
    stopped |= bit;
    if (index === 2) hushRoll();
    if (!ready()) return;
    // Each drum settles with a small, descending rubbery plop.
    const t = ctx.currentTime + 0.003, f = hz([57, 54, 50][index]);
    voice(f, 0.104, t, 0.34, 1.28, 0.025, reelVolume);
    voice(f * 2, 0.018, t, 0.21, 1.12, 0.032, reelVolume);
  }
  function spinEnd(won) {
    hushRoll();
    if (!spinning) return;
    spinning = false;
    if (!won || !ready()) return;
    // Soft mallets on a low D major chord. Leave room for the final plop.
    const t = ctx.currentTime + 0.17;
    [50, 54, 57, 62].forEach((n, i) => {
      voice(hz(n), 0.066 - i * 0.005, t + i * 0.085, 0.80, 1, 0.041, reelVolume);
    });
    nextBeat = t + 0.97;
  }

  // A sparse music-box phrase with room for the toys to answer.
  const melody = [
    66, 0, 69, 71, 74, 0, 0, 0,   71, 0, 69, 0, 64, 0, 0, 0,
    62, 0, 66, 0, 69, 0, 71, 0,   66, 0, 64, 0, 62, 0, 0, 0,
     0, 0,  0,  0,  0, 0, 0, 0,   69, 0, 74, 0, 76, 0, 0, 0,
    74, 0, 71, 69, 66, 0, 64, 0,   62, 0,  0, 0,  0, 0, 0, 0
  ];
  const bass = [50, 52, 47, 50, 0, 45, 47, 50];
  function chime(freq, level, length, attack) {
    voice(freq, level, nextBeat, length, 1, attack, musicVolume);
  }
  function music() {
    if (!ready() || (spinning && roomMuted === null)) return;
    const now = ctx.currentTime;
    if (nextBeat < now) nextBeat = now + 0.055;
    if (nextBeat > now + 0.18) return;
    const low = bass[beat >> 3], high = melody[beat];
    if (low && beat % 8 === 0) chime(hz(low), 0.065, 2.8, 0.14);
    if (low && beat % 8 === 4) chime(hz(low + 7), 0.043, 1.8, 0.09);
    if (high) {
      chime(hz(high), 0.046, 1.4, 0.033);
      chime(hz(high) * 2.003, 0.006, 0.72);
    }
    beat = (beat + 1) % melody.length;
    nextBeat += 0.38;
    if (beat === 0) nextBeat += 6.08;
  }

  function mix() {
    if (!ctx) return;
    const silent = quiet();
    // Keep the running phrase in time and fade only its notes under the squeezes.
    musicVolume.gain.setTargetAtTime(roomMuted === null ? 1 : 0.70, ctx.currentTime, 0.065);
    volume.gain.setTargetAtTime(silent ? 0 : 0.46, ctx.currentTime, 0.018);
    reelVolume.gain.setTargetAtTime(silent ? 0 : 0.24, ctx.currentTime, 0.018);
    if (silent) {
      hushRoll();
      clearInterval(timer);
      timer = null;
    } else if (timer == null) {
      nextBeat = ctx.currentTime + 0.44;
      timer = setInterval(music, 100);
    }
  }

  function compressorFor(threshold) {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = threshold;
    compressor.knee.value = 10;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.18;
    return compressor;
  }

  function unlock() {
    try {
      if (!ctx) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        // Separate dynamics keep the reels from changing the music or toy sounds.
        const mixOut = ctx.createGain();
        mixOut.connect(ctx.destination);
        volume = ctx.createGain();
        volume.gain.value = 0;
        volume.connect(compressorFor(-18)).connect(mixOut);
        musicVolume = ctx.createGain();
        musicVolume.gain.value = roomMuted === null ? 1 : 0.70;
        musicVolume.connect(volume);

        reelVolume = ctx.createGain();
        reelVolume.gain.value = 0;
        const warmth = ctx.createBiquadFilter();
        warmth.type = 'lowpass';
        warmth.frequency.value = 610;
        warmth.Q.value = -3;
        const trim = ctx.createGain();
        trim.gain.value = 0.5;
        reelVolume.connect(warmth).connect(compressorFor(-28)).connect(trim).connect(mixOut);
        mix();
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch {
      clearInterval(timer);
      timer = null;
      ctx = null;
    }
  }

  return {
    unlock,
    spinStart, spinRoll, spinStop, spinEnd,
    playroom(active, off = false) { roomMuted = active ? !!off : null; mix(); },
    mute(value) { muted = !!value; mix(); },
    pause(value) { paused = !!value; mix(); },
    select: type => toy(type, 'select'),
    place: type => toy(type, 'place'),
    shoot: type => toy(type, 'shoot'),
    pop() { if (allow('pop', 0.16)) tune([62], 0, 0.105, 0.20, 1.9); },
    pair() { if (allow('pair', 0.45)) tune([69, 74, 78], 0.095, 0.12, 0.74); },
    start() { tune([62, 66, 69, 74], 0.11); },
    hurt() { if (allow('hurt', 0.35)) tune([59, 54], 0.14, 0.155, 0.41, 1.2); },
    win() { tune([62, 66, 69, 71, 74, 78, 81], 0.14, 0.15, 1.04); },
    lose() { tune([69, 66, 64, 62], 0.25, 0.12, 0.92, 1.04); },
    reward() { tune([74, 78, 81, 86], 0.09, 0.11, 0.85); },
    tap() { if (allow('tap', 0.08)) tune([69], 0, 0.1, 0.15, 0.62); }
  };
})();
