/* Acordes+ · motor de audio dentro de YouTube (página propia o video insertado en Cifra Club).
 * - Tonalidad: cromagrama del audio (FFT) comparado con los perfiles de Krumhansl-Kessler (24 tonalidades).
 * - BPM: autocorrelación de la fuerza de los ataques (flujo espectral).
 * - Tono (pitch): pitch-core.js como AudioWorklet (o ScriptProcessor de respaldo). Velocidad: playbackRate sin cambiar el tono.
 * El video SOLO se conecta a WebAudio cuando el AudioContext ya suena; si no, quedaría mudo. */
(function () {
  'use strict';
  if (window.__ccxAudio) return;
  window.__ccxAudio = true;
  const ARRIBA = window.top === window;
  const EMBED = /^\/embed\//.test(location.pathname);
  if (!ARRIBA && !EMBED) return;
  const ext = (typeof browser !== 'undefined' && browser.runtime) ? browser : chrome;
  const ORIGEN_OK = /^https:\/\/([a-z0-9-]+\.)*cifraclub\.com(\.br)?$/;

  // ---------- Estado ----------
  const E = {
    ctx: null, src: null, video: null, nodo: null, metodo: '', an: null, an2: null,
    semis: 0, rate: 1, audio: 'off', error: '',
    analizando: false, seg: 0, croma: new Float64Array(12), key: null, bpm: 0,
    flujo: [], prev: null, bpms: [], timers: [], pendiente: null,
  };
  const fuentes = new WeakMap(); // video -> MediaElementAudioSourceNode (solo se puede crear una vez)

  function video() {
    const v = document.querySelector('video.html5-main-video') || document.querySelector('video');
    if (v && v !== E.video) cambiarVideo(v);
    return v;
  }
  function idVideo() {
    const m = /^\/(?:embed|shorts|live)\/([\w-]+)/.exec(location.pathname);
    return m ? m[1] : new URLSearchParams(location.search).get('v') || location.pathname;
  }
  function cambiarVideo(v) {
    E.id = idVideo();
    E.video = v;
    // Un anuncio carga otro video en el mismo <video>: solo se borra lo detectado si cambió la canción.
    v.addEventListener('loadeddata', () => { const id = idVideo(); if (id !== E.id) { E.id = id; reiniciarAnalisis(); } aplicarVelocidad(); avisar(); });
    v.addEventListener('ratechange', () => { if (Math.abs(v.playbackRate - E.rate) > 0.001 && !v.__ccxRate) { E.rate = v.playbackRate; avisar(); } });
    v.addEventListener('play', () => { aplicarVelocidad(); avisar(); });
    v.addEventListener('pause', avisar);
    aplicarVelocidad();
  }

  // ---------- AudioContext (con el permiso de sonido del navegador) ----------
  function esperar(p, ms) { return Promise.race([p, new Promise((r) => setTimeout(r, ms))]); }
  async function contexto() {
    if (!E.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      E.ctx = new AC({ latencyHint: 'playback' });
      E.ctx.onstatechange = () => { if (E.ctx.state === 'suspended' && E.src) E.ctx.resume().catch(() => {}); };
    }
    if (E.ctx.state !== 'running') { try { await esperar(E.ctx.resume(), 500); } catch (e) { /* */ } }
    return E.ctx.state === 'running';
  }
  // Si el navegador pide un gesto, el siguiente toque dentro del video activa el audio y sigue lo pendiente.
  function pedirGesto(accion) {
    E.audio = 'gesto'; E.pendiente = accion; avisar();
    const go = async () => {
      if (!(await contexto())) return;
      window.removeEventListener('pointerdown', go, true); window.removeEventListener('keydown', go, true);
      const a = E.pendiente; E.pendiente = null; E.audio = 'listo';
      if (a) await a(); else avisar();
    };
    window.addEventListener('pointerdown', go, true);
    window.addEventListener('keydown', go, true);
  }

  async function conectar() {
    const v = video();
    if (!v) throw new Error('no hay video');
    if (!(await contexto())) return false;
    const ctx = E.ctx;
    if (!fuentes.has(v)) fuentes.set(v, ctx.createMediaElementSource(v));
    const src = fuentes.get(v);
    if (E.src !== src) {
      E.src = src;
      E.an = ctx.createAnalyser(); E.an.fftSize = 16384; E.an.smoothingTimeConstant = 0;
      E.an2 = ctx.createAnalyser(); E.an2.fftSize = 2048; E.an2.smoothingTimeConstant = 0;
      src.connect(E.an); src.connect(E.an2);
    }
    await rutear();
    E.audio = 'listo';
    return true;
  }

  async function crearNodo() {
    const ctx = E.ctx;
    try {
      if (!ctx.audioWorklet) throw new Error('sin AudioWorklet');
      await ctx.audioWorklet.addModule(ext.runtime.getURL('pitch-core.js'));
      const n = new AudioWorkletNode(ctx, 'ccx-pitch', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2] });
      E.metodo = 'worklet';
      return { nodo: n, semis: (s) => n.port.postMessage({ semis: s }) };
    } catch (e) {
      const Core = globalThis.CCXPitchCore || window.CCXPitchCore;
      const sp = ctx.createScriptProcessor(2048, 2, 2);
      const core = Core(ctx.sampleRate, 2);
      sp.onaudioprocess = (ev) => {
        const ib = ev.inputBuffer, ob = ev.outputBuffer;
        const inp = [], out = [];
        for (let c = 0; c < ib.numberOfChannels; c++) inp.push(ib.getChannelData(c));
        for (let c = 0; c < ob.numberOfChannels; c++) out.push(ob.getChannelData(c));
        core.process(inp, out, ob.length);
      };
      E.metodo = 'script';
      return { nodo: sp, semis: (s) => core.setSemis(s) };
    }
  }

  // Con tono 0 el audio va directo (sin tocar la calidad); con tono distinto pasa por el cambiador.
  async function rutear() {
    const ctx = E.ctx, src = E.src;
    if (!src) return;
    if (E.semis && !E.nodo) { E.nodo = await crearNodo(); E.nodo.nodo.connect(ctx.destination); }
    try { src.disconnect(ctx.destination); } catch (e) { /* no estaba */ }
    if (E.nodo) { try { src.disconnect(E.nodo.nodo); } catch (e) { /* */ } }
    if (E.semis) { E.nodo.semis(E.semis); src.connect(E.nodo.nodo); } else src.connect(ctx.destination);
  }

  async function ponerTono(s) {
    E.semis = Math.max(-12, Math.min(12, Math.round(s) || 0));
    try {
      if (E.src) await rutear();
      else if (E.semis) {
        if (!(await conectar())) return pedirGesto(async () => { await conectar(); avisar(); });
      }
    } catch (e) { E.audio = 'error'; E.error = e.message || String(e); }
    avisar();
  }

  function aplicarVelocidad() {
    const v = E.video;
    if (!v) return;
    v.preservesPitch = true; v.mozPreservesPitch = true; v.webkitPreservesPitch = true;
    if (Math.abs(v.playbackRate - E.rate) > 0.001) { v.__ccxRate = true; v.playbackRate = E.rate; setTimeout(() => { v.__ccxRate = false; }, 50); }
  }
  function ponerVelocidad(r) { E.rate = Math.max(0.5, Math.min(1.5, +r || 1)); video(); aplicarVelocidad(); avisar(); }

  // ---------- Análisis ----------
  const KK_MAY = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
  const KK_MEN = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  function corr(a, b, rot) {
    let ma = 0, mb = 0;
    for (let i = 0; i < 12; i++) { ma += a[i]; mb += b[i]; }
    ma /= 12; mb /= 12;
    let n = 0, da = 0, db = 0;
    for (let i = 0; i < 12; i++) {
      const x = a[(i + rot) % 12] - ma, y = b[i] - mb;
      n += x * y; da += x * x; db += y * y;
    }
    return n / Math.sqrt(da * db || 1);
  }
  function tonalidad(cr) {
    const r = [];
    for (let pc = 0; pc < 12; pc++) { r.push({ pc, menor: false, r: corr(cr, KK_MAY, pc) }); r.push({ pc, menor: true, r: corr(cr, KK_MEN, pc) }); }
    r.sort((a, b) => b.r - a.r);
    // seguridad: peso de la mejor frente a las demás (softmax con temperatura baja)
    let s = 0; for (const x of r) s += Math.exp((x.r - r[0].r) / 0.04);
    return { pc: r[0].pc, menor: r[0].menor, conf: 1 / s, r: r[0].r, alt: { pc: r[1].pc, menor: r[1].menor } };
  }

  let mapa = null, fbuf = null, fbuf2 = null;
  function prepararMapa() {
    const an = E.an, sr = E.ctx.sampleRate, n = an.frequencyBinCount;
    mapa = []; fbuf = new Float32Array(n); fbuf2 = new Float32Array(E.an2.frequencyBinCount);
    for (let i = 1; i < n; i++) {
      const f = i * sr / an.fftSize;
      if (f < 60) continue;
      if (f > 2200) break;
      const midi = 69 + 12 * Math.log2(f / 440);
      const dev = midi - Math.round(midi);
      const w = Math.exp(-(dev * dev) / (2 * 0.18 * 0.18)); // solo cuenta lo que cae cerca de una nota
      if (w < 0.05) continue;
      mapa.push([i, ((Math.round(midi) % 12) + 12) % 12, w * (f < 200 ? 0.7 : 1)]);
    }
  }
  // Durante un anuncio de YouTube no se analiza (su música no es la de la canción).
  const anuncio = () => !!document.querySelector('.html5-video-player.ad-showing, .ad-showing, .ytp-ad-player-overlay');
  function cuadroCroma() {
    const v = E.video;
    if (!E.an || !v || v.paused || v.muted || v.volume === 0 || anuncio()) return;
    E.an.getFloatFrequencyData(fbuf);
    const c = new Float64Array(12);
    let tot = 0;
    for (const [i, pc, w] of mapa) {
      const db = fbuf[i];
      if (db < -100) continue;
      const m = Math.pow(10, db / 20);
      c[pc] += m * w; tot += m * w;
    }
    if (tot < 1e-4) return; // silencio
    for (let k = 0; k < 12; k++) E.croma[k] += Math.sqrt(c[k] / tot);
    E.seg += 0.1;
  }
  function cuadroFlujo() {
    const v = E.video;
    if (!E.an2 || !v || v.paused || anuncio()) return;
    E.an2.getFloatFrequencyData(fbuf2);
    const n = Math.min(fbuf2.length, 400);
    let f = 0;
    if (E.prev) for (let i = 1; i < n; i++) { const d = fbuf2[i] - E.prev[i]; if (d > 0 && fbuf2[i] > -90) f += d; }
    else E.prev = new Float32Array(fbuf2.length);
    E.prev.set(fbuf2);
    E.flujo.push([performance.now(), f]);
    if (E.flujo.length > 3000) E.flujo.splice(0, E.flujo.length - 3000);
  }
  function calcularBpm() {
    const fl = E.flujo;
    if (fl.length < 400) return;
    const t0 = fl[0][0], t1 = fl[fl.length - 1][0];
    const N = Math.floor((t1 - t0) / 10);
    if (N < 500) return;
    const x = new Float32Array(N);
    let j = 0;
    for (let i = 0; i < N; i++) { const t = t0 + i * 10; while (j < fl.length - 1 && fl[j + 1][0] <= t) j++; x[i] = fl[j][1]; }
    // quitar la tendencia (media móvil de 300 ms) y dejar solo los ataques
    const y = new Float32Array(N); let acc = 0;
    for (let i = 0; i < N; i++) { acc += x[i]; if (i >= 30) acc -= x[i - 30]; y[i] = Math.max(0, x[i] - acc / Math.min(i + 1, 30)); }
    let mejor = 0, lagM = 0; const sc = [];
    for (let lag = 30; lag <= 100; lag++) { // 200 .. 60 BPM
      let s = 0; for (let i = lag; i < N; i++) s += y[i] * y[i - lag];
      const bpm = 6000 / lag;
      s *= Math.exp(-0.5 * Math.pow(Math.log2(bpm / 115) / 0.8, 2));
      sc[lag] = s;
      if (s > mejor) { mejor = s; lagM = lag; }
    }
    if (!lagM) return;
    let lag = lagM;
    if (sc[lagM - 1] !== undefined && sc[lagM + 1] !== undefined) {
      const a = sc[lagM - 1], b = sc[lagM], c = sc[lagM + 1], d = a - 2 * b + c;
      if (d) lag = lagM + 0.5 * (a - c) / d;
    }
    E.bpms.push(6000 / lag / (E.rate || 1)); // BPM original (sin el cambio de velocidad)
    if (E.bpms.length > 9) E.bpms.shift();
    const o = [...E.bpms].sort((a, b) => a - b);
    E.bpm = o[Math.floor(o.length / 2)];
  }
  function reiniciarAnalisis() { E.croma = new Float64Array(12); E.seg = 0; E.key = null; E.bpm = 0; E.bpms = []; E.flujo = []; E.prev = null; }

  async function detectar() {
    try {
      if (!(await conectar())) return pedirGesto(detectar);
    } catch (e) { E.audio = 'error'; E.error = e.message || String(e); return avisar(); }
    parar(true);
    reiniciarAnalisis();
    prepararMapa();
    E.analizando = true;
    if (E.video && E.video.paused) E.video.play().catch(() => {});
    E.timers.push(setInterval(cuadroCroma, 100));
    E.timers.push(setInterval(cuadroFlujo, 10));
    E.timers.push(setInterval(() => {
      if (E.seg >= 4) E.key = tonalidad(E.croma);
      calcularBpm();
      if (E.seg >= 45) parar(); // ya es estable: dejar de gastar procesador
      avisar();
    }, 1000));
    avisar();
  }
  function parar(silencio) {
    E.timers.forEach(clearInterval); E.timers = [];
    if (E.analizando && E.seg >= 4) E.key = tonalidad(E.croma);
    E.analizando = false;
    if (!silencio) avisar();
  }

  // ---------- Estado hacia la interfaz ----------
  const oyentes = [];
  function estado() {
    const v = video();
    return {
      video: !!v, audio: E.audio, error: E.error, semis: E.semis, rate: E.rate, metodo: E.metodo,
      analizando: E.analizando, seg: E.seg, key: E.key, bpm: E.bpm, paused: v ? v.paused : true, anuncio: anuncio(),
    };
  }
  let tAviso = 0;
  function avisar() {
    clearTimeout(tAviso);
    tAviso = setTimeout(() => { const s = estado(); oyentes.forEach((f) => { try { f(s); } catch (e) { /* */ } }); }, 30);
  }
  function orden(m) {
    if (!m || !m.cmd) return;
    if (m.cmd === 'detectar') detectar();
    else if (m.cmd === 'parar') parar();
    else if (m.cmd === 'tono') ponerTono(m.semis);
    else if (m.cmd === 'velocidad') ponerVelocidad(m.rate);
    else if (m.cmd === 'config') { // al abrir el video: ajustes guardados de la canción
      if (typeof m.rate === 'number') ponerVelocidad(m.rate);
      if (typeof m.semis === 'number' && m.semis !== E.semis) ponerTono(m.semis);
      else avisar();
    } else avisar();
  }

  // ---------- Video dentro de Cifra Club: mensajes con la página de arriba ----------
  if (EMBED) {
    let padre = null, origen = '';
    window.addEventListener('message', (ev) => {
      const m = ev.data;
      if (!m || m.ccxAudio !== 'orden' || !ORIGEN_OK.test(ev.origin) || ev.source !== window.parent) return;
      padre = ev.source; origen = ev.origin;
      orden(m);
    });
    oyentes.push((s) => { if (padre) padre.postMessage({ ccxAudio: 'estado', estado: s }, origen); });
    return;
  }

  // ---------- youtube.com: los controles viven en el menú del ícono de la extensión (popup.js) ----------
  // Nada flotante en la página: el menú pide el estado cada medio segundo y manda las órdenes por aquí.
  try {
    ext.runtime.onMessage.addListener((m, _s, responder) => {
      if (!m || m.tipo !== 'ccx-audio') return false;
      if (m.cmd && m.cmd !== 'estado') orden(m);
      video();
      responder({ sitio: 'youtube', estado: estado() });
      return false;
    });
  } catch (e) { /* sin runtime */ }
  // YouTube cambia de video sin recargar: el análisis viejo ya no aplica.
  window.addEventListener('yt-navigate-finish', () => { parar(true); reiniciarAnalisis(); avisar(); });
})();
