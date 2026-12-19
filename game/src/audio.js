// Synthesised engine, wind, ring chime and crash thud via WebAudio. No audio files.
export function makeAudio() {
  let ctx = null, eng, engGain, windGain;
  function start() {
    if (ctx) { ctx.resume(); return; }
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    eng = ctx.createOscillator(); eng.type = 'sawtooth'; eng.frequency.value = 55;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    engGain = ctx.createGain(); engGain.gain.value = 0;
    eng.connect(lp).connect(engGain).connect(ctx.destination); eng.start();
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700;
    windGain = ctx.createGain(); windGain.gain.value = 0;
    src.connect(bp).connect(windGain).connect(ctx.destination); src.start();
  }
  function tone(f, t, dur, vol, type = 'sine') {
    if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(vol, ctx.currentTime + t);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + dur);
    o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + dur);
  }
  return {
    start,
    update(throttle, speed) {
      if (!ctx) return;
      eng.frequency.value = 48 + throttle * 95 + speed * 0.12;
      engGain.gain.value = 0.015 + throttle * 0.05;
      windGain.gain.value = Math.min(0.06, speed / 2600);
    },
    ring() { tone(880, 0, 0.35, 0.16); tone(1318, 0.09, 0.45, 0.14); },
    crash() { tone(70, 0, 0.7, 0.3, 'triangle'); tone(45, 0.05, 0.9, 0.25, 'sine'); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.13, 0.5, 0.15)); },
  };
}
