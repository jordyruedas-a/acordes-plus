/* Acordes+ · controles de "Audio del video": detectar tonalidad y BPM, subir/bajar el tono (pitch) y la velocidad.
 * Los muestra el menú del ícono de la extensión (popup.js), en Cifra Club y en YouTube.
 * transporte = { send(msg), on(fn(estado)) }  ·  opciones = { tonoCifra(), transponer(semis) } (solo Cifra Club). */
(function (g) {
  'use strict';

  const MAY = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const MEN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
  const ES = ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
  const ES_MEN = ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'Si♭', 'Si'];
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

  function nombreTono(pc, menor) {
    pc = ((pc % 12) + 12) % 12;
    return menor ? { corto: MEN[pc] + 'm', largo: ES_MEN[pc] + ' menor' } : { corto: MAY[pc], largo: ES[pc] + ' mayor' };
  }
  // "Em", "C#", "Bbm", "F#m7" -> { pc, menor }
  function leerTono(s) {
    const m = /^\s*([A-G])(#|b)?(m(?!aj))?/.exec(String(s || ''));
    if (!m) return null;
    let pc = PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
    return { pc: ((pc % 12) + 12) % 12, menor: !!m[3] };
  }
  // Tónica del mayor relativo (Em -> G) para comparar tonalidades que comparten notas.
  const relMayor = (t) => (t.pc + (t.menor ? 3 : 0)) % 12;
  const corto = (d) => { d = ((d % 12) + 12) % 12; return d > 6 ? d - 12 : d; };
  const semTxt = (s) => (s > 0 ? '+' : s < 0 ? '−' : '') + Math.abs(s);
  // 1 -> "½ tono", 2 -> "1 tono", 3 -> "1½ tonos"
  const tonosTxt = (s) => { const a = Math.abs(s), e = Math.floor(a / 2); return (e || '') + (a % 2 ? '½' : '') + (a <= 2 ? ' tono' : ' tonos'); };

  const CSS = `
  .au { --acento: #ff6a13; --acento-2: #f2560f; --acento-suave: rgba(255,106,19,.13); --fondo: #fff; --capa: #f4f4f6; --capa-2: #e8e8ed;
    --borde: rgba(0,0,0,.08); --texto: #1c1c1f; --suave: #6b6b73; --ok: #15803d; --aviso: #b45309;
    display: grid; gap: 12px; color: var(--texto); }
  @media (prefers-color-scheme: dark) { .au { --fondo: #1d1e22; --capa: #26272c; --capa-2: #34353c; --borde: rgba(255,255,255,.09);
    --texto: #f1f1f3; --suave: #a0a0aa; --acento-suave: rgba(255,106,19,.2); --ok: #4ade80; --aviso: #fbbf24; } }
  .au button { font: inherit; color: inherit; cursor: pointer; }
  .au button:disabled { opacity: .45; cursor: default; }
  .au button:focus-visible, .au input:focus-visible { outline: 2px solid var(--acento); outline-offset: 2px; }
  .au .lbl { font-size: 10.5px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--suave); }

  /* Tarjeta de la tonalidad */
  .aucard { position: relative; overflow: hidden; display: grid; gap: 10px; padding: 14px 14px 12px; border-radius: 18px;
    background: radial-gradient(120% 140% at 0% 0%, rgba(255,138,43,.22), transparent 55%), var(--capa);
    border: 1px solid rgba(255,106,19,.18); }
  .autop { display: flex; align-items: center; gap: 12px; }
  .aukey { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .aunom { font-size: 42px; line-height: 1; font-weight: 800; letter-spacing: -.03em; color: var(--acento); }
  .aunom.vacio { color: var(--suave); opacity: .55; }
  .aularg { font-weight: 650; font-size: 13.5px; }
  .auinfo { font-size: 11.5px; color: var(--suave); }
  .auring { position: relative; width: 58px; height: 58px; flex: none; display: grid; place-items: center; margin-bottom: 10px; }
  .auring svg { position: absolute; inset: 0; transform: rotate(-90deg); }
  .auring circle { fill: none; stroke-width: 5; }
  .auring .bg { stroke: var(--capa-2); }
  .auring .fg { stroke: var(--acento); stroke-linecap: round; transition: stroke-dashoffset .6s cubic-bezier(.3,.7,.4,1); }
  .auring b { font-size: 14px; font-weight: 750; font-variant-numeric: tabular-nums; line-height: 1; }
  .auring small { position: absolute; bottom: -15px; font-size: 9.5px; color: var(--suave); white-space: nowrap; }
  .auring.vacio { display: none; }
  .auchips { display: flex; flex-wrap: wrap; gap: 6px; }
  .auchips:empty { display: none; }
  .chip { display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border-radius: 99px; font-size: 11.5px; font-weight: 650;
    background: var(--fondo); border: 1px solid var(--borde); }
  .chip svg { width: 13px; height: 13px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .chip.ac { background: var(--acento); border-color: var(--acento); color: #fff; }
  .aueq { display: none; align-items: flex-end; gap: 3px; height: 22px; flex: none; }
  .aucard.escucha .aueq { display: flex; }
  .aueq i { width: 4px; border-radius: 2px; background: var(--acento); animation: aueq 1s ease-in-out infinite; }
  .aueq i:nth-child(2) { animation-delay: -.2s; } .aueq i:nth-child(3) { animation-delay: -.45s; }
  .aueq i:nth-child(4) { animation-delay: -.7s; } .aueq i:nth-child(5) { animation-delay: -.35s; }
  @keyframes aueq { 0%, 100% { height: 25%; } 50% { height: 100%; } }
  .aubar { height: 4px; border-radius: 99px; background: var(--capa-2); overflow: hidden; display: none; }
  .aucard.escucha .aubar { display: block; }
  .aubar i { display: block; height: 100%; width: 0; border-radius: inherit; background: linear-gradient(90deg, #ff8a2b, var(--acento-2)); transition: width .5s ease; }

  /* Botón principal */
  .audet { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; min-height: 42px; border: 0; border-radius: 12px;
    background: linear-gradient(145deg, #ff8a2b, var(--acento-2)); color: #fff !important; font-weight: 700 !important; font-size: 13.5px;
    box-shadow: 0 6px 16px -6px rgba(242,86,15,.65); transition: transform .12s ease, filter .15s; }
  .audet:hover:not(:disabled) { filter: brightness(1.06); }
  .audet:active:not(:disabled) { transform: scale(.98); }
  .audet .ico { display: grid; }
  .audet svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  .audet.on { background: var(--acento-suave); color: var(--acento) !important; box-shadow: inset 0 0 0 1.5px var(--acento); }

  .aumsg { padding: 9px 11px; border-radius: 12px; background: var(--capa); font-size: 12px; line-height: 1.4; color: var(--suave); }
  .aumsg:empty { display: none; }
  .aumsg.aviso { color: var(--aviso); background: rgba(245,158,11,.12); }
  .aucmp { display: grid; gap: 8px; padding: 11px; border-radius: 14px; border: 1px dashed var(--borde); font-size: 12px; line-height: 1.4; }
  .aucmp:empty { display: none; }
  .aucmp .ok { color: var(--ok); font-weight: 650; }
  .aucmp .dos { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .aucmp .btn { border: 1px solid var(--borde); background: var(--fondo); border-radius: 10px; padding: 8px; font-weight: 600; font-size: 12px; line-height: 1.25; }
  .aucmp .btn:hover { border-color: var(--acento); color: var(--acento); }

  /* Controles de tono y velocidad */
  .auctl { display: grid; gap: 9px; padding: 12px; border-radius: 16px; background: var(--capa); }
  .auctlh { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .pill { font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: 99px; background: var(--fondo); border: 1px solid var(--borde);
    font-variant-numeric: tabular-nums; }
  .pill.mov { background: var(--acento-suave); border-color: transparent; color: var(--acento); }
  .seg { display: grid; gap: 4px; }
  .seg.five { grid-template-columns: repeat(5, 1fr); }
  .seg button { border: 0; border-radius: 10px; min-height: 36px; background: var(--fondo); font-weight: 700; font-size: 13.5px;
    box-shadow: 0 1px 2px rgba(0,0,0,.06), inset 0 0 0 1px var(--borde); transition: transform .1s ease, background .15s; }
  .seg button:hover:not(:disabled) { background: var(--acento-suave); color: var(--acento); }
  .seg button:active:not(:disabled) { transform: scale(.95); }
  .seg .val { color: var(--suave); font-size: 12px; }
  .auvelr { display: grid; grid-template-columns: 34px 1fr 34px; align-items: center; gap: 10px; }
  .auvelr button { border: 0; width: 34px; height: 34px; border-radius: 50%; background: var(--fondo); font-size: 17px; font-weight: 700;
    box-shadow: 0 1px 2px rgba(0,0,0,.06), inset 0 0 0 1px var(--borde); }
  .auvelr button:hover:not(:disabled) { color: var(--acento); }
  .aurango { -webkit-appearance: none; appearance: none; width: 100%; height: 6px; border-radius: 99px; margin: 0; cursor: pointer;
    background: linear-gradient(90deg, var(--acento) var(--p, 50%), var(--capa-2) var(--p, 50%)); }
  .aurango::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 20px; border-radius: 50%; background: #fff; border: 0;
    box-shadow: 0 1px 4px rgba(0,0,0,.35), 0 0 0 4px var(--acento-suave); }
  .aurango::-moz-range-thumb { width: 20px; height: 20px; border-radius: 50%; background: #fff; border: 0;
    box-shadow: 0 1px 4px rgba(0,0,0,.35), 0 0 0 4px var(--acento-suave); }
  .aurango:disabled { opacity: .45; cursor: default; }
  .auescala { display: flex; justify-content: space-between; font-size: 10px; color: var(--suave); padding: 0 40px; }
  .ausig { display: flex; align-items: center; justify-content: space-between; gap: 10px; cursor: pointer; font-size: 12.5px; font-weight: 600;
    padding-top: 9px; border-top: 1px solid var(--borde); position: relative; }
  .ausig input { position: absolute; opacity: 0; pointer-events: none; }
  .ausig .track { width: 36px; height: 22px; border-radius: 99px; background: var(--capa-2); position: relative; flex: none; transition: background .2s; }
  .ausig .knob { position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff;
    box-shadow: 0 1px 3px rgba(0,0,0,.3); transition: transform .2s cubic-bezier(.3,.7,.4,1); }
  .ausig input:checked + .track { background: var(--acento); }
  .ausig input:checked + .track .knob { transform: translateX(14px); }
  .ausig input:focus-visible + .track { outline: 2px solid var(--acento); outline-offset: 2px; }
  @media (hover: none) { .seg button, .audet { min-height: 46px; } .auvelr { grid-template-columns: 42px 1fr 42px; }
    .auvelr button { width: 42px; height: 42px; } .auescala { padding: 0 48px; } }
  @media (prefers-reduced-motion: reduce) { .au * { transition: none !important; animation: none !important; } }
  `;
  const ICO_MIC = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h2M7 8v8M11 4v16M15 7v10M19 10v4"/></svg>';
  const ICO_STOP = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>';
  const ICO_BPM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12h4l3-7 4 14 3-7h6"/></svg>';
  const ANILLO = 2 * Math.PI * 24;

  function mount(root, tr, op) {
    op = op || {};
    const cifra = typeof op.tonoCifra === 'function';
    root.innerHTML = `<style>${CSS}</style>
    <div class="au">
      <section class="aucard">
        <div class="autop">
          <div class="aukey">
            <div class="aunom vacio">—</div>
            <div class="aularg">Tonalidad sin detectar</div>
            <div class="auinfo">Reproduce el video y pulsa Detectar</div>
          </div>
          <div class="auring vacio" title="Qué tan segura es la detección">
            <svg viewBox="0 0 58 58"><circle class="bg" cx="29" cy="29" r="24"/><circle class="fg" cx="29" cy="29" r="24" stroke-dasharray="${ANILLO}" stroke-dashoffset="${ANILLO}"/></svg>
            <b>0%</b><small>seguridad</small>
          </div>
          <div class="aueq" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        </div>
        <div class="auchips"></div>
        <div class="aubar"><i></i></div>
      </section>
      <button class="audet" type="button" data-au="detectar"><span class="ico"></span><span class="t">Detectar tono y BPM</span></button>
      <div class="aumsg" aria-live="polite"></div>
      <div class="aucmp"></div>
      <section class="auctl">
        <div class="auctlh"><span class="lbl">Tono del audio</span><span class="pill aupsv">Original</span></div>
        <div class="seg five ausem"><button data-ps="-2" title="Bajar 1 tono">−1</button><button data-ps="-1" title="Bajar ½ tono">−½</button><button class="val" data-ps="0" title="Volver al tono original">0</button><button data-ps="1" title="Subir ½ tono">+½</button><button data-ps="2" title="Subir 1 tono">+1</button></div>
        ${cifra ? '<label class="ausig"><span>Mover también los acordes</span><input type="checkbox" class="ausigue"><span class="track"><span class="knob"></span></span></label>' : ''}
      </section>
      <section class="auctl">
        <div class="auctlh"><span class="lbl">Velocidad</span><button class="pill auvelv" type="button" data-vel="0" title="Volver a la velocidad normal">100%</button></div>
        <div class="auvelr"><button data-vel="-0.05" title="Más lento (−5%)" aria-label="Más lento">−</button><input class="aurango" type="range" min="50" max="150" step="5" value="100" aria-label="Velocidad"><button data-vel="0.05" title="Más rápido (+5%)" aria-label="Más rápido">+</button></div>
        <div class="auescala"><span>50%</span><span>100%</span><span>150%</span></div>
      </section>
    </div>`;
    const $ = (s) => root.querySelector(s);
    let est = { video: false, audio: 'off', semis: 0, rate: 1 };
    let moviendo = false; // el usuario arrastra la barra de velocidad
    const sigue = () => (typeof op.sigue === 'function' ? op.sigue() : !!op.sigue);
    const chip = (html, cls) => `<span class="chip${cls ? ' ' + cls : ''}">${html}</span>`;

    function pintar() {
      const e = est;
      if ($('.ausigue')) $('.ausigue').checked = sigue();
      const k = e.key;
      const nom = $('.aunom'), ring = $('.auring'), card = $('.aucard');
      const chips = [];
      card.classList.toggle('escucha', !!e.analizando);
      if (k) {
        const t = nombreTono(k.pc, k.menor);
        nom.textContent = t.corto; nom.classList.remove('vacio');
        $('.aularg').textContent = t.largo;
        $('.auinfo').textContent = e.analizando ? 'Afinando la detección…' : 'Tonalidad original del audio';
        const c = Math.max(0, Math.min(1, k.conf || 0));
        ring.classList.toggle('vacio', !!e.analizando);
        ring.querySelector('.fg').setAttribute('stroke-dashoffset', String(ANILLO * (1 - c)));
        ring.querySelector('b').textContent = Math.round(c * 100) + '%';
        if (e.semis) chips.push(chip('Suena en ' + nombreTono(k.pc + e.semis, k.menor).corto, 'ac'));
        if (k.alt) chips.push(chip('Alternativa: ' + nombreTono(k.alt.pc, k.alt.menor).corto));
      } else {
        nom.textContent = '—'; nom.classList.add('vacio');
        ring.classList.add('vacio');
        $('.aularg').textContent = e.analizando ? 'Escuchando…' : 'Tonalidad sin detectar';
        $('.auinfo').textContent = e.analizando ? 'Deja sonar la canción unos segundos' : 'Reproduce el video y pulsa Detectar';
      }
      if (e.bpm) chips.unshift(chip(ICO_BPM + Math.round(e.bpm) + ' BPM'));
      const htmlChips = chips.join('');
      if ($('.auchips').innerHTML !== htmlChips) $('.auchips').innerHTML = htmlChips;
      card.dataset.metodo = e.metodo || '';
      $('.aubar i').style.width = Math.min(100, (e.seg || 0) / 30 * 100) + '%';
      const det = $('.audet');
      det.classList.toggle('on', !!e.analizando);
      if (det.dataset.ico !== String(!!e.analizando)) { det.dataset.ico = String(!!e.analizando); det.querySelector('.ico').innerHTML = e.analizando ? ICO_STOP : ICO_MIC; }
      det.querySelector('.t').textContent = e.analizando ? 'Detener · ' + Math.round(e.seg || 0) + ' s' : (k ? 'Volver a detectar' : 'Detectar tono y BPM');
      const pv = $('.aupsv');
      pv.textContent = e.semis ? semTxt(e.semis) + ' · ' + (e.semis > 0 ? 'subido ' : 'bajado ') + tonosTxt(e.semis) : 'Original';
      pv.classList.toggle('mov', !!e.semis);
      if (!moviendo) {
        const r = Math.round((e.rate || 1) * 100);
        const rv = $('.auvelv');
        rv.textContent = r + '%';
        rv.classList.toggle('mov', r !== 100);
        const rango = $('.aurango');
        rango.value = r;
        rango.style.setProperty('--p', (r - 50) + '%');
      }
      root.querySelectorAll('[data-ps],[data-vel],.audet,.aurango').forEach((b) => { b.disabled = !e.video; });

      const msg = $('.aumsg');
      msg.classList.remove('aviso');
      if (!e.video) msg.textContent = op.sinVideo || 'Abre el video de la canción para usar estas funciones.';
      else if (e.audio === 'gesto') { msg.classList.add('aviso'); msg.textContent = 'Toca una vez dentro del video (pausa y play) para activar el audio.'; }
      else if (e.audio === 'error') { msg.classList.add('aviso'); msg.textContent = 'No se pudo tomar el audio: ' + (e.error || 'error'); }
      else if (e.anuncio) msg.textContent = e.analizando ? 'Hay un anuncio: se empieza a escuchar cuando termine.' : 'Hay un anuncio en el video.';
      else if (e.analizando && e.paused) msg.textContent = 'El video está en pausa: dale play para seguir escuchando.';
      else msg.textContent = '';

      const cmp = $('.aucmp');
      let htmlCmp = '';
      let dOrig = 0, dSuena = 0;
      if (cifra && k && (!e.analizando || (e.seg >= 12 && k.conf >= 0.8))) {
        const tc = leerTono(op.tonoCifra());
        if (tc) {
          dOrig = corto(relMayor(k) - relMayor(tc));     // audio original vs cifra
          dSuena = corto(dOrig + (e.semis || 0));         // audio como suena ahora vs cifra
          const nomC = nombreTono(tc.pc, tc.menor).corto;
          if (dSuena === 0) htmlCmp = `<div class="ok">✓ El audio suena en el tono de la cifra (${nomC}).</div>`;
          else htmlCmp = `<div>El audio suena ${Math.abs(dSuena)} semitono${Math.abs(dSuena) === 1 ? '' : 's'} ${dSuena > 0 ? 'más arriba' : 'más abajo'} que la cifra (${nomC}).</div>`
            + `<div class="dos" data-dorig="${dOrig}" data-dsuena="${dSuena}"><button class="btn" data-cmp="audio">Llevar el audio a ${nomC}</button><button class="btn" data-cmp="acordes">Llevar los acordes a ${nombreTono(k.pc + (e.semis || 0), k.menor).corto}</button></div>`;
        }
      }
      if (cmp.innerHTML !== htmlCmp) cmp.innerHTML = htmlCmp; // sin rehacer los botones en cada consulta (no se pierde el clic)
    }

    function velocidad(r) {
      r = Math.round(Math.max(0.5, Math.min(1.5, r)) * 100) / 100;
      est.rate = r; pintar();
      tr.send({ cmd: 'velocidad', rate: r });
      if (op.guardar) op.guardar({ semis: est.semis, rate: r });
    }

    function semis(n) {
      n = Math.max(-12, Math.min(12, n));
      const d = n - (est.semis || 0);
      if (!d) return;
      est.semis = n; pintar();
      tr.send({ cmd: 'tono', semis: n });
      if (sigue() && cifra && op.transponer) op.transponer(d);
      if (op.guardar) op.guardar({ semis: n, rate: est.rate });
    }

    function clic(el) {
      const b = el && el.closest && el.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.au === 'detectar') { tr.send({ cmd: est.analizando ? 'parar' : 'detectar' }); return; }
      if (b.dataset.ps !== undefined) { const p = +b.dataset.ps; semis(p === 0 ? 0 : (est.semis || 0) + p); return; }
      if (b.dataset.vel !== undefined) { const p = +b.dataset.vel; velocidad(p === 0 ? 1 : (est.rate || 1) + p); return; }
      if (b.dataset.cmp) {
        const dos = b.parentElement;
        if (b.dataset.cmp === 'audio') semis(-(+dos.dataset.dorig));
        else if (op.transponer) op.transponer(+dos.dataset.dsuena);
        setTimeout(pintar, 50);
      }
    }
    if (!op.sinClic) root.addEventListener('click', (ev) => clic(ev.target));
    const rango = $('.aurango');
    rango.addEventListener('input', () => { moviendo = true; const v = +rango.value; $('.auvelv').textContent = v + '%'; rango.style.setProperty('--p', (v - 50) + '%'); });
    rango.addEventListener('change', () => { moviendo = false; velocidad(+rango.value / 100); });
    if ($('.ausigue')) $('.ausigue').addEventListener('change', (ev) => { if (op.cambioSigue) op.cambioSigue(ev.target.checked); });

    tr.on((e) => { est = Object.assign({}, est, e); pintar(); });
    pintar();
    return { pintar, clic, estado: () => est };
  }

  const api = { mount, leerTono, nombreTono };
  g.CCXAudioUI = api;
  try { if (typeof window !== 'undefined') window.CCXAudioUI = api; } catch (e) { /* */ }
})(typeof globalThis !== 'undefined' ? globalThis : this);
