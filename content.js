/* Acordes+ para Cifra Club: edita cada acorde (nota, alteración, tipo, bajo) y transpone con la grafía que elijas. */
(function () {
  'use strict';
  if (window.__ccxLoaded) return;
  window.__ccxLoaded = true;

  const C = window.CCXChord;
  const store = (typeof browser !== 'undefined' && browser.storage) ? browser.storage.local : chrome.storage.local;
  const CHORD_SEL = 'pre[data-chord-content] b[data-chord-name], pre b[data-chord-name]';

  const QUALITIES = [
    ['Mayor', ''], ['m', 'm'], ['7', '7'], ['m7', 'm7'], ['7M', '7M'], ['maj7', 'maj7'],
    ['6', '6'], ['m6', 'm6'], ['9', '9'], ['m9', 'm9'], ['add9', 'add9'], ['7(9)', '7(9)'],
    ['sus2', 'sus2'], ['sus4', 'sus4'], ['4', '4'], ['7sus4', '7sus4'], ['5', '5'],
    ['dim', 'dim'], ['°7', '°7'], ['m7(b5)', 'm7(b5)'], ['aug', 'aug'], ['11', '11'], ['13', '13'],
  ];
  const BASS_NOTES = ['C', 'C#', 'Db', 'D', 'D#', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'G#', 'Ab', 'A', 'A#', 'Bb', 'B', 'Cb', 'Fb', 'E#', 'B#'];

  // overrides: { [chordIndex]: { base: nombre del sitio cuando se editó, to: acorde mostrado } }
  let state = { overrides: {}, pref: 'auto' };
  let settings = { editMode: true, collapsed: false };
  let pageKey = location.pathname;
  let applying = false;
  const isReady = () => document.documentElement.hasAttribute('data-ccx-ready');

  const keyFor = (p) => 'ccx:' + p;
  const save = () => store.set({ [keyFor(pageKey)]: state });
  const saveSettings = () => store.set({ 'ccx:settings': settings });

  function chords() { return [...document.querySelectorAll(CHORD_SEL)]; }
  function siteName(b) { return b.getAttribute('data-chord-name') || b.textContent.trim(); }
  // Clave = posición del acorde en la cifra (estable aunque el sitio cambie de tono).
  let posCache = null;
  function idx(b) {
    if (!posCache) { posCache = new Map(); chords().forEach((c, i) => posCache.set(c, String(i))); }
    if (!posCache.has(b)) { posCache = null; posCache = new Map(); chords().forEach((c, i) => posCache.set(c, String(i))); }
    return posCache.get(b) || '-1';
  }

  function textNode(b) {
    for (const n of b.childNodes) if (n.nodeType === 3) return n;
    const t = document.createTextNode('');
    b.appendChild(t);
    return t;
  }

  function display(b) {
    const o = state.overrides[idx(b)];
    return o ? o.to : siteName(b);
  }

  // Reaplica los cambios. Si el sitio cambió de tono, mueve el acorde editado el mismo intervalo.
  function reconcile() {
    if (applying) return;
    posCache = null;
    if (!isReady()) { updatePanel(); return; } // esperar a que React hidrate
    applying = true;
    let moved = false;
    try {
      for (const b of chords()) {
        const i = idx(b);
        const o = state.overrides[i];
        const site = siteName(b);
        const tn = textNode(b);
        if (!o) {
          if (b.hasAttribute('data-ccx')) {
            b.removeAttribute('data-ccx');
            b.removeAttribute('title');
            if (tn.nodeValue !== site) tn.nodeValue = site;
          }
          continue;
        }
        if (o.base !== site) {
          const semis = C.interval(o.base, site);
          const sp = C.parse(site);
          const pref = sp && sp.acc.includes('b') ? 'flat' : sp && sp.acc.includes('#') ? 'sharp' : 'auto';
          o.to = C.transpose(o.to, semis, pref);
          o.base = site;
          moved = true;
        }
        if (o.to === site) { delete state.overrides[i]; moved = true; b.removeAttribute('data-ccx'); b.removeAttribute('title'); if (tn.nodeValue !== site) tn.nodeValue = site; continue; }
        if (tn.nodeValue !== o.to) tn.nodeValue = o.to;
        b.setAttribute('data-ccx', '1');
        b.title = 'Original del sitio: ' + site;
      }
    } finally {
      applying = false;
    }
    if (moved) save();
    updatePanel();
  }

  function setChord(b, name) {
    const site = siteName(b);
    if (name === site) delete state.overrides[idx(b)];
    else state.overrides[idx(b)] = { base: site, to: name };
  }

  // ---------- UI (Shadow DOM para que el CSS del sitio no la rompa) ----------
  const host = document.createElement('div');
  host.id = 'ccx-host';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
  <style>
    :host { all: initial; }
    .raiz {
      --acento: #ff6a13; --acento-2: #f2560f; --acento-suave: rgba(255,106,19,.12);
      --fondo: #ffffff; --capa: #f5f5f7; --capa-2: #ebebef; --borde: rgba(0,0,0,.09);
      --texto: #1c1c1f; --suave: #6b6b73; --sombra: 0 1px 2px rgba(0,0,0,.06), 0 8px 24px rgba(0,0,0,.12), 0 24px 48px rgba(0,0,0,.08);
    }
    @media (prefers-color-scheme: dark) {
      .raiz { --fondo: #1d1e22; --capa: #2a2b31; --capa-2: #34353c; --borde: rgba(255,255,255,.08);
        --texto: #f1f1f3; --suave: #a0a0aa; --acento-suave: rgba(255,106,19,.2);
        --sombra: 0 1px 2px rgba(0,0,0,.4), 0 12px 32px rgba(0,0,0,.45); }
    }
    * { box-sizing: border-box; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
    button, select, input { font: inherit; color: inherit; }
    button { cursor: pointer; -webkit-tap-highlight-color: transparent; }
    button:focus-visible, select:focus-visible, input:focus-visible { outline: 2px solid var(--acento); outline-offset: 1px; }
    .mono, .mono button { font-family: ui-monospace, "SF Mono", "Cascadia Mono", Consolas, monospace; }

    /* ---------- Panel ---------- */
    .panel { position: fixed; right: 16px; bottom: 16px; z-index: 2147483646; width: 264px; background: var(--fondo); color: var(--texto);
      border-radius: 16px; box-shadow: var(--sombra); font-size: 13px; overflow: hidden; border: 1px solid var(--borde); }
    .panel.collapsed { width: auto; border-radius: 999px; }
    .panel.collapsed .body { display: none; }
    .head { display: flex; align-items: center; gap: 9px; width: 100%; border: 0; background: none; padding: 10px 12px; text-align: left; user-select: none; }
    .panel.collapsed .head { padding: 7px 12px 7px 7px; }
    .mark { width: 26px; height: 26px; border-radius: 8px; flex: none; display: grid; place-items: center;
      background: linear-gradient(145deg, #ff8a2b, var(--acento-2)); }
    .panel.collapsed .mark { border-radius: 50%; }
    .mark svg { width: 15px; height: 15px; }
    .name { font-weight: 650; font-size: 14px; letter-spacing: -.01em; flex: 1; }
    .badge { min-width: 20px; height: 20px; padding: 0 6px; border-radius: 99px; background: var(--acento-suave); color: var(--acento);
      font-size: 11.5px; font-weight: 700; display: none; align-items: center; justify-content: center; }
    .badge.on { display: inline-flex; }
    .tog { width: 16px; height: 16px; color: var(--suave); transition: transform .2s ease; flex: none; }
    .panel.collapsed .tog { transform: rotate(180deg); }
    .body { padding: 2px 12px 12px; display: grid; gap: 12px; max-height: calc(100vh - 80px); overflow: auto; overscroll-behavior: contain; }
    .lbl { font-size: 10.5px; color: var(--suave); text-transform: uppercase; letter-spacing: .07em; font-weight: 650; margin-bottom: 6px; }

    .sw { display: flex; align-items: center; justify-content: space-between; gap: 10px; cursor: pointer; padding: 9px 10px;
      background: var(--capa); border-radius: 10px; position: relative; }
    .sw input { position: absolute; opacity: 0; pointer-events: none; }
    .track { width: 34px; height: 20px; border-radius: 99px; background: var(--capa-2); position: relative; transition: background .2s; flex: none;
      box-shadow: inset 0 0 0 1px var(--borde); }
    .knob { position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%; background: #fff;
      box-shadow: 0 1px 3px rgba(0,0,0,.3); transition: transform .2s cubic-bezier(.3,.7,.4,1); }
    .sw input:checked + .track { background: var(--acento); box-shadow: none; }
    .sw input:checked + .track .knob { transform: translateX(14px); }
    .sw input:focus-visible + .track { outline: 2px solid var(--acento); outline-offset: 2px; }

    .seg { display: grid; gap: 3px; padding: 3px; background: var(--capa); border-radius: 10px; }
    .seg.four { grid-template-columns: repeat(4, 1fr); }
    .seg.three { grid-template-columns: repeat(3, 1fr); }
    .seg.two { grid-template-columns: repeat(2, 1fr); }
    .seg.seven { grid-template-columns: repeat(7, 1fr); }
    .seg button { border: 0; background: transparent; border-radius: 7px; padding: 6px 4px; font-weight: 600; font-size: 13px;
      color: var(--texto); transition: background .12s, color .12s, box-shadow .12s; min-height: 30px; }
    .seg button:hover { background: var(--capa-2); }
    .seg button:active { transform: scale(.96); }
    .seg button.on { background: var(--fondo); color: var(--acento); box-shadow: 0 1px 2px rgba(0,0,0,.12), 0 0 0 1px var(--borde); }
    .sym { font-size: 17px !important; line-height: 1; font-family: "Segoe UI Symbol", "Noto Music", "Apple Symbols", system-ui, sans-serif !important; }
    .duo { display: grid; grid-template-columns: 1fr 1.5fr; gap: 6px; }
    .btn { border: 1px solid var(--borde); background: var(--fondo); border-radius: 9px; padding: 7px 8px; font-weight: 550; font-size: 12.5px;
      transition: background .12s, border-color .12s; min-height: 32px; white-space: nowrap; }
    .btn:hover { background: var(--capa); }
    .btn:active { transform: scale(.98); }
    .cap { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .cap button { display: flex; align-items: center; justify-content: center; gap: 6px; }
    .cap svg { width: 15px; height: 15px; flex: none; }
    .capmsg { font-size: 11.5px; color: var(--suave); margin-top: 6px; min-height: 0; }
    .capmsg:empty { display: none; }
    .capmsg.error { color: #d93025; }
    .btn:disabled { opacity: .55; cursor: progress; }
    .foot { display: flex; align-items: center; justify-content: space-between; padding-top: 10px; border-top: 1px solid var(--borde); }
    .count { font-size: 12px; color: var(--suave); }
    .link { border: 0; background: none; color: var(--acento); font-weight: 600; font-size: 12.5px; padding: 4px 2px; }
    .link:hover { text-decoration: underline; }
    .link:disabled { color: var(--suave); opacity: .5; cursor: default; text-decoration: none; }

    /* ---------- Editor de un acorde ---------- */
    .pop { position: fixed; z-index: 2147483647; width: 344px; background: var(--fondo); color: var(--texto); border-radius: 16px;
      box-shadow: var(--sombra); border: 1px solid var(--borde); padding: 14px; display: none; font-size: 13px; gap: 12px; }
    .pop.open { display: grid; animation: entra .16s cubic-bezier(.2,.8,.3,1); }
    @keyframes entra { from { opacity: 0; transform: translateY(4px) scale(.98); } }
    .ptop { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
    .big { font-size: 30px; line-height: 1.05; font-weight: 750; color: var(--acento); letter-spacing: -.02em; word-break: break-all; }
    .from { font-size: 12px; color: var(--suave); margin-top: 4px; }
    .x { border: 0; background: var(--capa); width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; color: var(--suave); flex: none; }
    .x:hover { background: var(--capa-2); color: var(--texto); }
    .x svg { width: 14px; height: 14px; }
    .acc { display: grid; grid-template-columns: 1.4fr 1fr auto; gap: 6px; }
    .row { display: flex; gap: 6px; align-items: center; }
    .suffix { flex: 1; min-width: 0; border: 1px solid var(--borde); background: var(--capa); border-radius: 9px; padding: 7px 9px; min-height: 32px; }
    .suffix::placeholder { color: var(--suave); }
    .chips { display: flex; flex-wrap: wrap; gap: 5px; max-height: 118px; overflow: auto; padding: 1px; }
    .chips button { border: 1px solid var(--borde); background: var(--fondo); border-radius: 99px; padding: 4px 9px; font-size: 12px; font-weight: 600;
      font-family: ui-monospace, "SF Mono", "Cascadia Mono", Consolas, monospace; transition: background .12s, color .12s, border-color .12s; }
    .chips button:hover { background: var(--capa); }
    .chips button.on { background: var(--acento); border-color: var(--acento); color: #fff; }
    .bass { flex: 1; border: 1px solid var(--borde); background: var(--capa); border-radius: 9px; padding: 6px 8px; min-height: 32px; }
    .acts { display: grid; grid-template-columns: auto 1fr auto; gap: 6px; padding-top: 12px; border-top: 1px solid var(--borde); }
    .primary { border: 0; background: var(--acento); color: #fff; border-radius: 10px; padding: 9px 14px; font-weight: 650; min-height: 36px; }
    .primary:hover { background: var(--acento-2); }
    .secondary { border: 1px solid var(--acento); background: var(--acento-suave); color: var(--acento); border-radius: 10px; padding: 8px 10px;
      font-weight: 600; font-size: 12.5px; min-height: 36px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ghost { border: 0; background: none; color: var(--suave); border-radius: 10px; padding: 8px 6px; font-weight: 550; font-size: 12.5px; }
    .ghost:hover { color: var(--texto); background: var(--capa); }
    .primary:active, .secondary:active { transform: scale(.98); }

    /* ---------- Teléfono (Firefox para Android) ---------- */
    @media (max-width: 600px) {
      .panel { right: 10px; bottom: 10px; width: calc(100vw - 20px); max-width: 360px; }
      .panel.collapsed { width: auto; }
      .seg button, .btn { min-height: 40px; }
      .x { width: 40px; height: 40px; }
      .pop { left: 8px !important; right: 8px !important; top: auto !important; bottom: 8px; width: auto;
        max-height: 82vh; overflow: auto; border-radius: 20px; padding: 16px; }
      .chips { max-height: none; }
      .chips button { padding: 8px 12px; font-size: 13px; }
      .primary, .secondary, .ghost { min-height: 44px; }
    }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
  </style>
  <div class="raiz">
  <div class="panel" part="panel">
    <button class="head" type="button" aria-label="Mostrar u ocultar Acordes+">
      <span class="mark"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"><path d="M9.5 3.5v17M14.5 3.5v17M5 9.5l14-2.6M5 17.1l14-2.6"/></svg></span>
      <span class="name">Acordes+</span>
      <span class="badge"></span>
      <svg class="tog" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
    </button>
    <div class="body">
      <label class="sw"><span>Editar acorde al hacer clic</span><input type="checkbox" class="edit"><span class="track"><span class="knob"></span></span></label>
      <div>
        <div class="lbl">Transponer canción</div>
        <div class="seg four"><button data-g="-2" title="Bajar 1 tono">−1</button><button data-g="-1" title="Bajar ½ tono">−½</button><button data-g="1" title="Subir ½ tono">+½</button><button data-g="2" title="Subir 1 tono">+1</button></div>
      </div>
      <div>
        <div class="lbl">Escribir con</div>
        <div class="seg three pref"><button data-pref="auto">Auto</button><button class="sym" data-pref="sharp" title="Sostenidos">♯</button><button class="sym" data-pref="flat" title="Bemoles">♭</button></div>
      </div>
      <div>
        <div class="lbl">Toda la canción</div>
        <div class="duo"><button class="btn sym" data-all="enh" title="C# ⇄ Db en todos">♯ ⇄ ♭</button><button class="btn" data-all="minor">Mayor ⇄ menor</button></div>
      </div>
      <div>
        <div class="lbl">Guardar canción</div>
        <div class="cap">
          <button class="btn" data-cap="jpg" title="Título y cifra como imagen, sin anuncios ni menús"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-9 9"/></svg>Imagen JPG</button>
          <button class="btn" data-cap="pdf" title="Título y cifra en PDF (texto nítido, se puede imprimir)"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>PDF</button>
        </div>
        <div class="capmsg" aria-live="polite"></div>
      </div>
      <div class="foot"><span class="count"></span><button class="link reset" type="button">Restaurar todo</button></div>
    </div>
  </div>
  <div class="pop" role="dialog" aria-label="Editar acorde">
    <div class="ptop"><div><div class="big mono"></div><div class="from"></div></div>
      <button class="x" title="Cerrar (Esc)" aria-label="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div>
      <div class="lbl">Nota</div>
      <div class="seg seven letters mono"></div>
    </div>
    <div class="acc">
      <div class="seg three"><button class="sym" data-a="-1" title="Bajar alteración (C → Cb)">♭</button><button class="sym" data-a="0" title="Natural">♮</button><button class="sym" data-a="1" title="Subir alteración (C → C#)">♯</button></div>
      <div class="seg two"><button data-s="-1" title="Bajar ½ tono">−½</button><button data-s="1" title="Subir ½ tono">+½</button></div>
      <button class="btn" data-e="1" title="Enarmónico: C# ⇄ Db">Enarm.</button>
    </div>
    <div>
      <div class="lbl">Tipo</div>
      <div class="row" style="margin-bottom:7px"><button class="btn" data-m="1">Mayor ⇄ menor</button><input class="suffix mono" placeholder="Sufijo, ej. m7(9)" aria-label="Sufijo"></div>
      <div class="chips quals"></div>
    </div>
    <div class="row"><span class="lbl" style="margin:0 6px 0 0">Bajo</span><select class="bass mono"><option value="">Sin bajo</option></select></div>
    <div class="acts">
      <button class="ghost undo">Restaurar</button>
      <button class="secondary all"></button>
      <button class="primary one">Aplicar</button>
    </div>
  </div>
  </div>`;

  const $ = (s) => shadow.querySelector(s);
  const panel = $('.panel'), pop = $('.pop');
  const letters = $('.letters'), quals = $('.quals'), bassSel = $('.bass'), suffixIn = $('.suffix');
  C.LETTERS.forEach((L) => { const b = document.createElement('button'); b.textContent = L; b.dataset.l = L; letters.appendChild(b); });
  QUALITIES.forEach(([label, suf]) => { const b = document.createElement('button'); b.textContent = label; b.dataset.q = suf; quals.appendChild(b); });
  BASS_NOTES.forEach((n) => { const o = document.createElement('option'); o.value = n; o.textContent = '/' + n; bassSel.appendChild(o); });

  let target = null; // <b> que se edita
  let work = null;   // acorde parseado en edición

  function renderPop() {
    const name = C.format(work);
    $('.big').textContent = name;
    $('.from').textContent = 'Original: ' + siteName(target) + (display(target) !== siteName(target) ? '  ·  ahora: ' + display(target) : '');
    if (document.activeElement !== host || shadow.activeElement !== suffixIn) suffixIn.value = work.suffix;
    bassSel.value = work.bass ? C.noteStr(work.bass) : '';
    if (work.bass && bassSel.value !== C.noteStr(work.bass)) {
      const o = document.createElement('option'); o.value = o.textContent = C.noteStr(work.bass); bassSel.appendChild(o); bassSel.value = o.value;
    }
    letters.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.l === work.letter));
    quals.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.q === work.suffix));
    const cur = display(target);
    const same = chords().filter((b) => display(b) === cur).length;
    $('.all').textContent = `Todos los ${cur} (${same})`;
    $('.all').title = `Aplicar a los ${same} acordes ${cur} de la canción`;
  }

  function openPop(b) {
    target = b;
    work = C.parse(display(b)) || { letter: 'C', acc: '', suffix: '', bass: null };
    pop.classList.add('open');
    const r = b.getBoundingClientRect();
    const w = pop.offsetWidth || 344, h = pop.offsetHeight || 420;
    let left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8);
    let top = r.bottom + 8;
    if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 8);
    pop.style.left = left + 'px';
    pop.style.top = top + 'px';
    renderPop();
  }
  function closePop() { pop.classList.remove('open'); target = null; }

  function onPopClick(el) {
    const t = el.closest('button');
    if (!t || !work) return;
    const d = t.dataset;
    if (d.l) work.letter = d.l;
    else if (d.a !== undefined) {
      const nb = d.a === '0' ? { letter: work.letter, acc: '' } : C.bumpAcc(work, +d.a);
      work.letter = nb.letter; work.acc = nb.acc;
    } else if (d.s) {
      const pref = state.pref === 'auto' ? (+d.s > 0 ? 'sharp' : 'flat') : state.pref;
      const n = C.parse(C.transpose(C.format(work), +d.s, pref));
      Object.assign(work, n);
    } else if (d.e) {
      const n = C.enharmonic(work); work.letter = n.letter; work.acc = n.acc;
      if (work.bass) work.bass = C.enharmonic(work.bass);
    } else if (d.m) work.suffix = C.toggleMinor(work.suffix);
    else if (d.q !== undefined) work.suffix = d.q;
    else if (t.classList.contains('x')) return closePop();
    else if (t.classList.contains('one')) { setChord(target, C.format(work)); save(); reconcile(); return closePop(); }
    else if (t.classList.contains('all')) {
      const cur = display(target), name = C.format(work);
      chords().filter((b) => display(b) === cur).forEach((b) => setChord(b, name));
      save(); reconcile(); return closePop();
    } else if (t.classList.contains('undo')) { delete state.overrides[idx(target)]; save(); reconcile(); return closePop(); }
    renderPop();
  }
  suffixIn.addEventListener('input', () => { if (work) { work.suffix = suffixIn.value.replace(/\s/g, ''); renderPop(); } });
  suffixIn.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') $('.one').click(); });
  bassSel.addEventListener('change', () => { work.bass = bassSel.value ? C.parse(bassSel.value) : null; if (work.bass) work.bass = { letter: work.bass.letter, acc: work.bass.acc }; renderPop(); });

  // ---------- Panel ----------
  const editBox = $('.edit');
  editBox.addEventListener('change', () => { settings.editMode = editBox.checked; saveSettings(); });
  function onPanelClick(el) {
    if (el.closest('.head')) { settings.collapsed = !settings.collapsed; saveSettings(); updatePanel(); return; }
    const t = el.closest('button');
    if (!t) return;
    if (t.dataset.pref) { state.pref = t.dataset.pref; save(); updatePanel(); return; }
    if (t.dataset.cap) { guardarCaptura(t.dataset.cap); return; }
    if (t.dataset.g) {
      transponerTodo(+t.dataset.g, true);
      return;
    } else if (t.dataset.all === 'enh') {
      chords().forEach((b) => {
        const ch = C.parse(display(b)); if (!ch || !ch.acc) return;
        const n = C.enharmonic(ch); ch.letter = n.letter; ch.acc = n.acc;
        if (ch.bass && ch.bass.acc) ch.bass = C.enharmonic(ch.bass);
        setChord(b, C.format(ch));
      });
    } else if (t.dataset.all === 'minor') {
      chords().forEach((b) => { const ch = C.parse(display(b)); if (!ch) return; ch.suffix = C.toggleMinor(ch.suffix); setChord(b, C.format(ch)); });
    } else if (t.classList.contains('reset')) {
      state.overrides = {};
    } else return;
    save(); reconcile();
  }

  function transponerTodo(semis, guardarYa) {
    if (!semis) return;
    chords().forEach((b) => setChord(b, C.transpose(display(b), semis, state.pref)));
    if (guardarYa !== false) { save(); reconcile(); }
  }

  // ---------- Audio del video (el motor vive en el iframe de YouTube: audio.js) ----------
  // Los controles están en el menú del ícono de la extensión (popup.js); aquí solo se hace de puente.
  const YT_ORIGEN = /^https:\/\/(www\.)?youtube(-nocookie)?\.com$/;
  let ytConocido = null;
  let audioEstado = { video: false, analizando: false, anuncio: false };
  function iframeVideo() {
    return document.querySelector('iframe[src*="youtube.com/embed/"], iframe[src*="youtube-nocookie.com/embed/"]');
  }
  function enviarAudio(m) {
    const f = iframeVideo();
    if (!f || !f.contentWindow) { audioEstado = { video: false, analizando: false, anuncio: false }; return; }
    try { f.contentWindow.postMessage(Object.assign({ ccxAudio: 'orden' }, m), new URL(f.src).origin); } catch (e) { /* */ }
  }
  window.addEventListener('message', (ev) => {
    const m = ev.data;
    if (!m || m.ccxAudio !== 'estado' || !YT_ORIGEN.test(ev.origin)) return;
    const f = iframeVideo();
    if (!f || ev.source !== f.contentWindow) return;
    audioEstado = m.estado || {};
  });
  // Cada vez que aparece un video nuevo se le mandan los ajustes guardados de la canción.
  setInterval(() => {
    const f = iframeVideo();
    if (!f) { ytConocido = null; audioEstado = { video: false, analizando: false, anuncio: false }; return; }
    if (f !== ytConocido || f.src !== ytConocido.__ccxSrc) {
      ytConocido = f; f.__ccxSrc = f.src;
      const a = state.audio || {};
      enviarAudio({ cmd: 'config', semis: a.semis || 0, rate: a.rate || 1 });
    } else enviarAudio({ cmd: 'estado' });
  }, 1000);
  // Órdenes del menú de la extensión.
  function ordenAudio(m) {
    if (m.accion === 'transponer') transponerTodo(+m.semis || 0);
    else if (m.accion === 'sigue') { settings.audioSigue = !!m.valor; saveSettings(); }
    else if (m.accion === 'guardar') { state.audio = { semis: +m.semis || 0, rate: +m.rate || 1 }; save(); }
    if (m.cmd && m.cmd !== 'estado') {
      enviarAudio({ cmd: m.cmd, semis: m.semis, rate: m.rate });
      // el iframe contesta en el siguiente ciclo: mientras, el menú ve ya el valor nuevo
      if (m.cmd === 'tono') audioEstado = Object.assign({}, audioEstado, { semis: +m.semis || 0 });
      if (m.cmd === 'velocidad') audioEstado = Object.assign({}, audioEstado, { rate: +m.rate || 1 });
    }
    return { sitio: 'cifra', estado: audioEstado, tonoCifra: tonoActual(), sigue: !!settings.audioSigue, cifra: chords().length > 0, iframe: !!iframeVideo() };
  }

  // ---------- Guardar como imagen o PDF ----------
  // Tono que se imprime: el del sitio, o el nuevo si toda la canción se transpuso el mismo intervalo.
  function tonoActual() {
    const el = document.querySelector('[data-anchor="--chord-tone"], .IERZz button');
    const sitio = el ? el.textContent.trim() : '';
    if (!sitio || !Object.keys(state.overrides).length) return sitio;
    let d = null;
    for (const b of chords()) {
      const a = C.parse(siteName(b)), z = C.parse(display(b));
      if (!a || !z || a.suffix !== z.suffix) return '';
      const i = (C.interval(siteName(b), display(b)) + 12) % 12;
      if (d === null) d = i; else if (d !== i) return '';
    }
    if (!d) return sitio;
    const muestra = chords().map(display).find((n) => /[#b]/.test(n.slice(1, 3)));
    const pref = state.pref !== 'auto' ? state.pref : muestra && muestra[1] === 'b' ? 'flat' : 'sharp';
    return C.transpose(sitio, d, pref);
  }
  let capturando = false;
  async function guardarCaptura(formato) {
    if (capturando) return { error: 'Ya se está guardando' };
    capturando = true;
    const msg = $('.capmsg');
    const botones = shadow.querySelectorAll('[data-cap]');
    botones.forEach((b) => { b.disabled = true; });
    msg.classList.remove('error');
    msg.textContent = 'Preparando ' + (formato === 'pdf' ? 'PDF' : 'imagen') + '…';
    try {
      reconcile();
      const cap = globalThis.CCXCaptura || window.CCXCaptura; // en Firefox globalThis y window son distintos
      const r = await cap.guardar(formato, { tono: tonoActual() });
      msg.textContent = 'Guardado: ' + r.archivo + (r.paginas ? ' (' + r.paginas + (r.paginas === 1 ? ' página)' : ' páginas)') : '');
      return { ok: true, archivo: r.archivo };
    } catch (e) {
      console.warn('[Acordes+] captura', e);
      msg.classList.add('error');
      msg.textContent = 'No se pudo guardar: ' + (e && e.message || e);
      return { error: String(e && e.message || e) };
    } finally {
      capturando = false;
      botones.forEach((b) => { b.disabled = false; });
      clearTimeout(guardarCaptura.t);
      guardarCaptura.t = setTimeout(() => { if (!capturando) msg.textContent = ''; }, 6000);
    }
  }

  function updatePanel() {
    panel.classList.toggle('collapsed', !!settings.collapsed);
    $('.head').setAttribute('aria-expanded', String(!settings.collapsed));
    editBox.checked = !!settings.editMode;
    shadow.querySelectorAll('[data-pref]').forEach((b) => b.classList.toggle('on', b.dataset.pref === (state.pref || 'auto')));
    const n = Object.keys(state.overrides).length;
    $('.count').textContent = n ? `${n} acorde${n === 1 ? '' : 's'} cambiado${n === 1 ? '' : 's'}` : 'Sin cambios';
    $('.reset').disabled = !n;
    const badge = $('.badge'); badge.textContent = n; badge.classList.toggle('on', n > 0);
    host.style.display = chords().length && !settings.oculto ? '' : 'none';
    if (settings.oculto) closePop();
  }

  // Un solo listener en window (fase captura): corre antes que los del sitio,
  // que durante la carga cortan la propagación de clics en document.
  window.addEventListener('click', (e) => {
    const path = e.composedPath();
    if (path.includes(host)) {
      e.stopPropagation();
      const el = path[0];
      if (!el || !el.closest) return;
      if (pop.contains(el)) onPopClick(el);
      else if (panel.contains(el)) onPanelClick(el);
      return;
    }
    if (!settings.editMode || settings.oculto || e.altKey || !e.isTrusted) return;
    const b = e.target.closest && e.target.closest(CHORD_SEL);
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();
    openPop(b);
  }, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePop(); }, true);
  // En modo edición, el sitio no debe recibir los eventos de puntero del acorde
  // (si no, abre su propio menú o la promo PRO).
  for (const type of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'touchstart', 'touchend', 'dblclick']) {
    window.addEventListener(type, (e) => {
      if (!settings.editMode || settings.oculto || e.altKey || !e.isTrusted) return;
      if (e.composedPath().includes(host)) return;
      if (e.target.closest && e.target.closest(CHORD_SEL)) e.stopPropagation();
    }, true);
  }
  window.addEventListener('mousedown', (e) => {
    if (!pop.classList.contains('open')) return;
    if (e.composedPath().includes(host)) return;
    if (e.target.closest && e.target.closest(CHORD_SEL + ', [aria-modal="true"], #modal-root')) return; // cerrar un aviso del sitio no cierra el editor
    closePop();
  }, true);

  // ---------- Carga y observación ----------
  async function loadPage() {
    pageKey = location.pathname;
    let r = {};
    try { r = (await store.get([keyFor(pageKey), 'ccx:settings'])) || {}; } catch (e) { console.warn('[Acordes+] storage', e); }
    if (location.pathname !== pageKey) return;
    state = Object.assign({ overrides: {}, pref: 'auto' }, r[keyFor(pageKey)] || {});
    // En el teléfono el panel empieza contraído para no tapar la cifra.
    settings = Object.assign({ editMode: true, collapsed: window.innerWidth < 600 }, r['ccx:settings'] || {});
    reconcile();
  }

  let scheduled = false;
  const mo = new MutationObserver(() => {
    if (applying || scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      asegurarHost();
      if (location.pathname !== pageKey) { closePop(); loadPage(); } else reconcile();
    });
  });

  // Si el sitio vuelve a dibujar toda la página (pasa cuando otra extensión la modificó antes que React),
  // se lleva el panel: se vuelve a poner. Se vigila <html> completo, no solo <body>, porque <body> puede cambiar.
  function asegurarHost() {
    if (!host.isConnected) { document.documentElement.appendChild(host); updatePanel(); }
  }
  function start() {
    asegurarHost();
    updatePanel();
    mo.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['data-chord-name'] });
    setInterval(asegurarHost, 1000);
    new MutationObserver(() => { if (isReady()) reconcile(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-ccx-ready'] });
    loadPage();
  }
  // Guardar desde el botón de la extensión.
  try {
    (typeof chrome !== 'undefined' && chrome.runtime ? chrome.runtime : browser.runtime).onMessage.addListener((m, _s, responder) => {
      if (m && m.tipo === 'ccx-audio') { responder(ordenAudio(m)); return false; }
      if (!m || m.tipo !== 'ccx-captura') return false;
      if (!chords().length) { responder({ error: 'Esta página no tiene una cifra' }); return false; }
      guardarCaptura(m.formato === 'pdf' ? 'pdf' : 'jpg').then(responder);
      return true;
    });
  } catch (e) { /* sin runtime */ }
  // Cambios hechos desde el botón de la extensión (mostrar panel, editar al hacer clic).
  try {
    (typeof browser !== 'undefined' && browser.storage ? browser.storage : chrome.storage).onChanged.addListener((ch, area) => {
      if (area !== 'local' || !ch['ccx:settings']) return;
      settings = Object.assign(settings, ch['ccx:settings'].newValue || {});
      updatePanel();
    });
  } catch (e) { /* sin storage */ }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
