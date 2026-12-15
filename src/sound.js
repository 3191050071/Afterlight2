// Original score and console sounds. A single, gesture-activated Web Audio graph.
const Sound = (() => {
  'use strict';
  let ctx, master, score, effects, leaves, felt, reed, tick, sleep;
  let mode = 'all', muted = false, room = 0, bar = 0, next = 0, failed = false;
  const last = Object.create(null);
  const beat = 60 / 67;
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const rnd = () => Math.random() * 2 - 1;

  function gain(value, dest) {
    const node = ctx.createGain();
    node.gain.value = value;
    if (dest) node.connect(dest);
    return node;
  }
  function panAt(p, dest) {
    if (!ctx.createStereoPanner) return dest;
    const node = ctx.createStereoPanner();
    node.pan.value = clamp(p, -1, 1);
    node.connect(dest);
    return node;
  }
  function bus(times, brightness) {
    const out = gain(0, master), input = gain(1, out);
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = brightness;
    damp.Q.value = 0.2;
    input.connect(damp);
    // Separate returns let the music be muted without leaving a lingering trail.
    times.forEach((seconds, i) => {
      const delay = ctx.createDelay(1);
      delay.delayTime.value = seconds;
      damp.connect(delay);
      delay.connect(gain(i ? .115 : .16, panAt(i ? .65 : -.65, out)));
      delay.connect(gain(.22, delay));
    });
    return {input, volume: out.gain};
  }
  function shape(weights) {
    return ctx.createPeriodicWave(new Float32Array(weights.length), new Float32Array(weights));
  }
  function breeze() {
    const n = Math.floor(4.3 * ctx.sampleRate), buf = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < n; i++) data[i] = rnd();
    }
    const air = ctx.createBufferSource(), sweep = ctx.createOscillator();
    air.buffer = buf;
    air.loop = true;
    leaves = ctx.createBiquadFilter();
    leaves.type = 'bandpass';
    leaves.Q.value = .88;
    leaves.frequency.value = 930;
    sweep.frequency.value = .073;
    sweep.connect(gain(450, leaves.frequency));
    air.connect(leaves);
    leaves.connect(gain(.021, score.input));
    air.start();
    sweep.start();
  }
  function fade(param, target, seconds = .04) {
    param.cancelScheduledValues(ctx.currentTime);
    param.setTargetAtTime(target, ctx.currentTime, seconds);
  }
  function voice(dest, start, f, volume, length, attack, wave, pan = 0, to = 0) {
    const o = ctx.createOscillator(), env = ctx.createGain();
    if (typeof wave === 'string') o.type = wave;
    else o.setPeriodicWave(wave);
    o.frequency.setValueAtTime(f, start);
    if (to) o.frequency.exponentialRampToValueAtTime(to, start + length * .86);
    const end = start + length;
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(volume, start + attack);
    env.gain.exponentialRampToValueAtTime(volume * .003, end);
    env.gain.linearRampToValueAtTime(0, end + .015);
    o.connect(env);
    env.connect(panAt(pan, dest));
    o.start(start);
    o.stop(end + .03);
  }

  // D major, with suspended voicings so the room changes never interrupt a phrase.
  const chords = [
    [43, 50, 59, 66], [42, 50, 57, 64], [35, 47, 54, 62], [33, 52, 59, 62],
    [40, 47, 55, 62], [38, 50, 57, 64], [45, 52, 59, 66], [35, 45, 54, 62]
  ];
  const changes = [
    [0, 1, 2, 3, 4, 0, 3, 5],
    [2, 7, 0, 1, 4, 7, 3, 6],
    [4, 0, 5, 1, 7, 0, 4, 3],
    [0, 3, 2, 1, 4, 0, 6, 5]
  ];
  // Pairs of beat offset and MIDI key. Empty bars let the room breathe.
  const themes = [
    [[.17, 69, 1.67, 74, 2.46, 76], [.08, 78, 2.67, 76], [1.04, 74], [],
     [.15, 71, 2.55, 69], [.04, 66, 1.54, 69], [0, 64], []],
    [[], [2.48, 66, 3.02, 69], [.04, 71, 2.02, 78], [1.11, 76],
     [0, 74, 2.5, 71, 3.1, 69], [.02, 66], [], [3.03, 64]],
    [[.12, 66, 2.51, 69], [.03, 71, 1.78, 74], [0, 76, 2.64, 78], [0, 81],
     [], [1, 78, 1.75, 76, 2.42, 74], [.04, 71], []],
    [[.11, 74, 1.5, 69], [0, 71], [1.59, 69, 2.57, 66], [], [0, 64, 2, 62],
     [1.65, 66, 2.67, 69], [.04, 76, 2, 74], []]
  ];
  function measure(t, index) {
    const zone = room < 3 ? 0 : room < 6 ? 1 : room < 8 ? 2 : 3;
    const j = index % 8, cycle = Math.floor(index / 8);
    const chord = chords[changes[zone][j]];
    const tune = themes[(zone + cycle) % 4][j];
    const bed = score.input;
    // Slowly opening fifths and a slightly detuned upper voice.
    voice(bed, t, hz(chord[0]), .091, 6.4, .68, reed);
    voice(bed, t + .045, hz(chord[1]), .049, 6.85, .9, reed, -.3);
    voice(bed, t + .12, hz(chord[2]) * 1.0017, .037, 6.6, 1.02, 'sine', .32);
    const keys = zone === 1 ? [0, 1.51, 2.55] : j % 3 === 1 ? [.07, 2.06] : [.1, 2.58];
    for (let i = 0; i < keys.length; i++) {
      const n = chord[1 + ((i + index + cycle) % 3)];
      voice(bed, t + keys[i] * beat + rnd() * .014, hz(n), .036 + rnd() * .007, 2.65, .024, felt, i ? .4 : -.4);
    }
    for (let i = 0; i < tune.length; i += 2) {
      const time = t + tune[i] * beat + .024 + rnd() * .017;
      const freq = hz(tune[i + 1]);
      const pan = .18 * Math.sin(index * .53 + i * .4);
      const level = (.057 - i * .004 + rnd() * .004) * (freq > 680 ? .78 : 1);
      voice(bed, time, freq, level, 3.25, .015, felt, pan);
      voice(bed, time + .012, freq * 1.0021, level * .29, 3.58, .095, 'sine', -.44 - pan);
      if (zone === 2 || zone === 3) {
        voice(bed, time + .01, freq * 2.008, level * .16, 1.64, .02, 'sine', .45);
      }
    }
  }
  function schedule() {
    if (mode !== 'all' || muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (next < now) next = now + .06;
    if (next <= now + .34) {
      measure(next, bar++);
      next += 4 * beat;
    }
  }
  function configure() {
    if (!ctx) return;
    clearTimeout(sleep);
    clearInterval(tick);
    const playing = !muted && mode !== 'off';
    fade(master.gain, playing ? .74 : 0, .018);
    fade(effects.volume, mode === 'off' ? 0 : 1, .021);
    fade(score.volume, mode === 'all' ? .85 : 0);
    if (!playing) {
      sleep = setTimeout(() => {
        if ((muted || mode === 'off') && ctx.state === 'running') ctx.suspend().catch(() => {});
      }, 155);
      return;
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (mode === 'all') {
      schedule();
      tick = setInterval(schedule, 125);
    }
  }
  function start() {
    if (failed) return;
    if (ctx) {
      if (ctx.state !== 'running' && !muted && mode !== 'off') ctx.resume().catch(() => {});
      return;
    }
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) { failed = true; return; }
      ctx = new Audio({ latencyHint: 'interactive' });
      master = gain(0, ctx.destination);
      score = bus([beat * .75, beat], 2000);
      effects = bus([.113, .217], 3000);
      felt = shape([0, 1, .21, .093, .028, .013]);
      reed = shape([0, 1, .32, .09, .04]);
      breeze();
      zone(room);
      configure();
    } catch (_) {
      failed = true;
      if (ctx) ctx.close().catch(() => {});
      ctx = null;
    }
  }
  function set(value) {
    if (mode === value || !['all', 'fx', 'off'].includes(value)) return;
    mode = value;
    configure();
  }
  function pause(value) {
    if (muted === !!value) return;
    muted = !!value;
    configure();
  }
  function zone(value) {
    room = clamp(value | 0, 0, 9);
    if (ctx) fade(leaves.frequency, [900, 1020, 840, 640, 590, 730, 1350, 1550, 1180, 980][room], .8);
  }
  function fx(name) {
    if (!ctx || muted || mode === 'off' || ctx.state === 'closed') return;
    const t = ctx.currentTime + .006;
    if (t - last[name] < (name === 'land' ? .115 : .046)) return;
    last[name] = t;
    const blip = (from, to, duration, level, offset = 0, color = 'sine') =>
      voice(effects.input, t + offset, from, level, duration, .006, color, 0, to);
    const chime = (keys, spacing, level = .093, length = .62) => {
      keys.forEach((key, i) => voice(effects.input, t + i * spacing, hz(key), level * (1 - i * .065),
        length, .011, felt, i % 2 ? .17 : -.17));
    };
    switch (name) {
      case 'fire': blip(840, 310, .105, .052); break;
      case 'launch': blip(135, 330, .18, .031); break;
      case 'start': blip(530, 790, .12, .073); break;
      case 'expired': blip(670, 330, .23, .039); break;
      case 'jump': blip(255, 520, .18, .082, 0, felt); break;
      case 'land': blip(142, 54, .108, .092, 0, reed); blip(720, 410, .046, .029); break;
      case 'phase': blip(174, 735, .43, .085, 0, reed); chime([74, 81], .102, .056); break;
      case 'close': blip(508, 132, .32, .077, 0, felt); break;
      case 'deny': blip(175, 119, .145, .068, 0, 'triangle'); blip(137, 98, .16, .059, .09, 'triangle'); break;
      case 'echo': blip(750, 157, .44, .075); chime([81, 76, 74, 69], .081, .082); break;
      case 'reset': blip(337, 108, .25, .062); break;
      case 'click': blip(1000, 730, .072, .057, 0, felt); break;
      case 'pad': blip(120, 77, .13, .1); chime([62, 69], .048, .085, .31); break;
      case 'grav': blip(123, 660, .48, .098, 0, reed); blip(314, 987, .34, .046, .03); break;
      case 'drop': blip(509, 78, .355, .103, 0, reed); break;
      case 'light': chime([78, 81, 88], .073, .071, .87); break;
      case 'shard': chime([74, 78, 83, 86], .082, .094, 1.08); break;
      case 'win': chime([62, 69, 76, 78, 81], .092, .118, 1.16); break;
      case 'end': chime([50, 57, 62, 66, 69, 76, 74], .2, .122, 2.35); break;
    }
  }
  return { start, set, pause, zone, fx };
})();
