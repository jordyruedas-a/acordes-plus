/* Acordes+ · cambio de tono (pitch) sin cambiar la velocidad.
 * Método granular de línea de retardo: dos lecturas que avanzan a otra velocidad que la escritura,
 * desfasadas medio ciclo y mezcladas con ventanas seno/coseno de potencia constante (sin cortes ni baja de volumen).
 * El mismo archivo sirve como AudioWorklet (registerProcessor) y como respaldo para ScriptProcessor. */
(function (g) {
  'use strict';

  function PitchCore(sampleRate, channels) {
    const win = Math.round(sampleRate * 0.08);   // ventana de 80 ms
    const len = 1 << Math.ceil(Math.log2(win * 2 + 8));
    const mask = len - 1;
    const bufs = [];
    for (let c = 0; c < (channels || 2); c++) bufs.push(new Float32Array(len));
    let w = 0, phase = 0, ratio = 1;

    function read(buf, pos) {
      const i = Math.floor(pos), f = pos - i;
      const a = buf[i & mask], b = buf[(i + 1) & mask];
      return a + (b - a) * f;
    }

    return {
      setSemis(s) { ratio = Math.pow(2, (s || 0) / 12); },
      // inp/out: arreglos de Float32Array por canal; n: muestras.
      process(inp, out, n) {
        const nc = out.length;
        const step = (1 - ratio) / win; // cuánto cambia el retardo (en ventanas) por muestra
        for (let k = 0; k < n; k++) {
          for (let c = 0; c < nc; c++) {
            const src = inp[c] || inp[0];
            bufs[c][(w + k) & mask] = src ? src[k] : 0;
          }
          let p1 = phase, p2 = phase + 0.5; if (p2 >= 1) p2 -= 1;
          const g1 = Math.sin(Math.PI * p1), g2 = Math.sin(Math.PI * p2); // potencia constante (sen² + cos² = 1)
          const r1 = w + k - 2 - p1 * win, r2 = w + k - 2 - p2 * win;
          for (let c = 0; c < nc; c++) {
            const b = bufs[c];
            out[c][k] = read(b, r1 + len) * g1 + read(b, r2 + len) * g2;
          }
          phase += step;
          if (phase >= 1) phase -= 1; else if (phase < 0) phase += 1;
        }
        w = (w + n) & mask;
      },
    };
  }

  if (typeof registerProcessor === 'function' && typeof AudioWorkletProcessor !== 'undefined') {
    class CCXPitch extends AudioWorkletProcessor {
      constructor() {
        super();
        this.core = PitchCore(sampleRate, 2);
        this.port.onmessage = (e) => { if (e.data && typeof e.data.semis === 'number') this.core.setSemis(e.data.semis); };
      }
      process(inputs, outputs) {
        const inp = inputs[0], out = outputs[0];
        if (!out || !out.length) return true;
        if (!inp || !inp.length) { for (const ch of out) ch.fill(0); return true; }
        this.core.process(inp, out, out[0].length);
        return true;
      }
    }
    registerProcessor('ccx-pitch', CCXPitch);
  } else {
    g.CCXPitchCore = PitchCore;
    try { if (typeof window !== 'undefined') window.CCXPitchCore = PitchCore; } catch (e) { /* sin window */ }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
