// Prueba sin navegador de pitch-core.js: un seno de 440 Hz con +12/−12/+3 semitonos debe salir a 880/220/523 Hz.
require('../pitch-core.js');
const Core = globalThis.CCXPitchCore;
const sr = 48000;
function freq(x) { // cruces por cero ascendentes
  let n = 0, a = -1, b = -1;
  for (let i = 1; i < x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) { if (a < 0) a = i; b = i; n++; }
  return (n - 1) * sr / (b - a);
}
for (const s of [0, 12, -12, 3, -5]) {
  const c = Core(sr, 1); c.setSemis(s);
  const N = sr * 2, out = new Float32Array(N);
  for (let k = 0; k < N; k += 128) {
    const inp = new Float32Array(128); for (let i = 0; i < 128; i++) inp[i] = Math.sin(2 * Math.PI * 440 * (k + i) / sr);
    const o = new Float32Array(128); c.process([inp], [o], 128); out.set(o, k);
  }
  const f = freq(out.subarray(sr / 2));
  let rms = 0; for (const v of out.subarray(sr / 2)) rms += v * v; rms = Math.sqrt(rms / (N - sr / 2));
  console.log(`semis ${s}: esperado ${(440 * 2 ** (s / 12)).toFixed(1)} Hz, salió ${f.toFixed(1)} Hz, rms ${rms.toFixed(3)} (entrada 0.707)`);
}
